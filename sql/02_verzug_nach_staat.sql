-- Frage: In welchen Bundesstaaten der Kunden kommen Bestellungen überproportional oft zu spät?
-- Ebene: Bestellung (nur "delivered"), Gruppierung nach customer_state
-- Mindestmenge 100 Bestellungen, damit kleine Staaten die Rangliste nicht verzerren.
WITH basis AS (
    SELECT
        c.customer_state,
        o.order_id,
        date_diff('day', o.order_purchase_timestamp, o.order_delivered_customer_date) AS tage_lieferzeit,
        date_diff('day', o.order_estimated_delivery_date, o.order_delivered_customer_date) AS verzug_tage
    FROM orders AS o
    JOIN customers AS c USING (customer_id)
    WHERE o.order_status = 'delivered'
      AND o.order_delivered_customer_date IS NOT NULL
      AND o.order_estimated_delivery_date IS NOT NULL
      AND o.order_delivered_customer_date >= o.order_purchase_timestamp
)
, verspaetet AS (
    -- Perzentil nur unter verspäteten Bestellungen, sonst dominieren pünktliche Lieferungen
    SELECT
        customer_state,
        ROUND(quantile_cont(verzug_tage, 0.95), 1) AS p95_verzug_tage_bei_verspaetung
    FROM basis
    WHERE verzug_tage > 0
    GROUP BY customer_state
)
SELECT
    b.customer_state,
    COUNT(*)                                                            AS bestellungen,
    ROUND(100.0 * AVG(CASE WHEN b.verzug_tage > 0 THEN 1 ELSE 0 END), 2) AS pct_verspaetet,
    ROUND(AVG(b.tage_lieferzeit), 1)                                    AS mittlere_lieferzeit_tage,
    ROUND(AVG(CASE WHEN b.verzug_tage > 0 THEN b.verzug_tage END), 1)   AS mittlerer_verzug_tage,
    MAX(v.p95_verzug_tage_bei_verspaetung)                              AS p95_verzug_tage_bei_verspaetung
FROM basis AS b
LEFT JOIN verspaetet AS v USING (customer_state)
GROUP BY b.customer_state
HAVING COUNT(*) >= 100
ORDER BY pct_verspaetet DESC, bestellungen DESC;
