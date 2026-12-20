-- Frage: Welche Verkäufer fallen bei der Verspätungsquote auf, und lohnt ein Blick in deren Region?
-- Ebene: Bestellung x Verkäufer (DISTINCT über order_id, seller_id), Mindestmenge 50 gelieferte Bestellungen.
-- Achtung: kleine Fallzahlen bleiben unsicher, deshalb Mindestmenge und Bestellzahl ausweisen.
WITH order_seller AS (
    SELECT DISTINCT order_id, seller_id
    FROM order_items
),
basis AS (
    SELECT
        os.seller_id,
        s.seller_state,
        o.order_id,
        date_diff('day', o.order_estimated_delivery_date, o.order_delivered_customer_date) AS verzug_tage
    FROM order_seller AS os
    JOIN orders AS o USING (order_id)
    LEFT JOIN sellers AS s USING (seller_id)
    WHERE o.order_status = 'delivered'
      AND o.order_delivered_customer_date IS NOT NULL
      AND o.order_estimated_delivery_date IS NOT NULL
      AND o.order_delivered_customer_date >= o.order_purchase_timestamp
)
SELECT
    seller_id,
    seller_state,
    COUNT(*)                                                           AS bestellungen,
    ROUND(100.0 * AVG(CASE WHEN verzug_tage > 0 THEN 1 ELSE 0 END), 2) AS pct_verspaetet,
    ROUND(AVG(CASE WHEN verzug_tage > 0 THEN verzug_tage END), 1)      AS mittlerer_verzug_tage
FROM basis
GROUP BY seller_id, seller_state
HAVING COUNT(*) >= 50
ORDER BY pct_verspaetet DESC, bestellungen DESC
LIMIT 25;
