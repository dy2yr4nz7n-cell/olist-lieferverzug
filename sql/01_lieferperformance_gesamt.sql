-- Frage: Wie gut ist die Lieferperformance insgesamt, und wie viele Bestellungen kommen zu spät?
-- Ebene: Bestellung (nur Status "delivered" mit vorhandenem Zustelldatum)
-- Verzugstage = Zustelldatum minus geschätztes Zustelldatum; positiv bedeutet zu spät.
WITH basis AS (
    SELECT
        o.order_id,
        date_diff('day', o.order_purchase_timestamp, o.order_delivered_customer_date) AS tage_lieferzeit,
        date_diff('day', o.order_estimated_delivery_date, o.order_delivered_customer_date) AS verzug_tage
    FROM orders AS o
    WHERE o.order_status = 'delivered'
      AND o.order_delivered_customer_date IS NOT NULL
      AND o.order_estimated_delivery_date IS NOT NULL
      AND o.order_delivered_customer_date >= o.order_purchase_timestamp
)
SELECT
    COUNT(*)                                                              AS bestellungen_geliefert,
    ROUND(AVG(tage_lieferzeit), 2)                                        AS mittlere_lieferzeit_tage,
    ROUND(quantile_cont(tage_lieferzeit, 0.5), 1)                          AS median_lieferzeit_tage,
    ROUND(quantile_cont(tage_lieferzeit, 0.9), 1)                          AS p90_lieferzeit_tage,
    SUM(CASE WHEN verzug_tage > 0 THEN 1 ELSE 0 END)                       AS bestellungen_verspaetet,
    ROUND(100.0 * AVG(CASE WHEN verzug_tage > 0 THEN 1 ELSE 0 END), 2)     AS pct_verspaetet,
    ROUND(AVG(CASE WHEN verzug_tage > 0 THEN verzug_tage END), 2)          AS mittlerer_verzug_tage,
    -- p95 nur unter den verspäteten Bestellungen; über alle Bestellungen wäre der Wert
    -- durch die vielen pünktlichen Lieferungen nahe null und damit nicht interpretierbar.
    (SELECT ROUND(quantile_cont(verzug_tage, 0.95), 1) FROM basis WHERE verzug_tage > 0)
                                                                          AS p95_verzug_tage_bei_verspaetung
FROM basis;
