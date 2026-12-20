-- Frage: Welche Produktkategorien sind am stärksten von Verspätungen betroffen?
-- Ebene: Bestellung x Kategorie (DISTINCT), damit Artikelzeilen die Quote nicht verzerren.
-- Kategorienamen englisch über die Übersetzungstabelle; nicht übersetzte Fälle bleiben portugiesisch,
-- fehlende Kategorie heißt 'unbekannt'.
WITH order_category AS (
    SELECT DISTINCT
        oi.order_id,
        COALESCE(t.product_category_name_english, p.product_category_name, 'unbekannt') AS kategorie
    FROM order_items AS oi
    JOIN products AS p USING (product_id)
    LEFT JOIN categories AS t USING (product_category_name)
),
basis AS (
    SELECT
        oc.kategorie,
        o.order_id,
        date_diff('day', o.order_estimated_delivery_date, o.order_delivered_customer_date) AS verzug_tage
    FROM order_category AS oc
    JOIN orders AS o USING (order_id)
    WHERE o.order_status = 'delivered'
      AND o.order_delivered_customer_date IS NOT NULL
      AND o.order_estimated_delivery_date IS NOT NULL
      AND o.order_delivered_customer_date >= o.order_purchase_timestamp
)
, verspaetet AS (
    SELECT
        kategorie,
        ROUND(quantile_cont(verzug_tage, 0.95), 1) AS p95_verzug_tage_bei_verspaetung
    FROM basis
    WHERE verzug_tage > 0
    GROUP BY kategorie
)
SELECT
    b.kategorie,
    COUNT(*)                                                            AS bestellungen,
    ROUND(100.0 * AVG(CASE WHEN b.verzug_tage > 0 THEN 1 ELSE 0 END), 2) AS pct_verspaetet,
    ROUND(AVG(CASE WHEN b.verzug_tage > 0 THEN b.verzug_tage END), 1)   AS mittlerer_verzug_tage,
    MAX(v.p95_verzug_tage_bei_verspaetung)                              AS p95_verzug_tage_bei_verspaetung
FROM basis AS b
LEFT JOIN verspaetet AS v USING (kategorie)
GROUP BY b.kategorie
HAVING COUNT(*) >= 100
ORDER BY pct_verspaetet DESC, bestellungen DESC;
