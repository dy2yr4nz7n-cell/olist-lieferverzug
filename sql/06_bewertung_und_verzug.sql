-- Frage: Wie stark hängt die Bewertung mit der Verspätung zusammen?
-- Ebene: Bestellung; Bewertung pro Bestellung gemittelt, weil einzelne Bestellungen mehrere Reviews haben.
-- Verzugsbuckets sind bewusst grob und nicht linear, damit die Tabelle auch ohne Chart lesbar ist.
WITH review_per_order AS (
    SELECT order_id, AVG(review_score) AS score
    FROM reviews
    GROUP BY order_id
),
basis AS (
    SELECT
        r.score,
        date_diff('day', o.order_estimated_delivery_date, o.order_delivered_customer_date) AS verzug_tage
    FROM orders AS o
    JOIN review_per_order AS r USING (order_id)
    WHERE o.order_status = 'delivered'
      AND o.order_delivered_customer_date IS NOT NULL
      AND o.order_estimated_delivery_date IS NOT NULL
      AND o.order_delivered_customer_date >= o.order_purchase_timestamp
),
gebucket AS (
    SELECT
        score,
        CASE
            WHEN verzug_tage <= 0 THEN '1_puenktlich_oder_frueher'
            WHEN verzug_tage <= 3 THEN '2_1_bis_3_tage'
            WHEN verzug_tage <= 7 THEN '3_4_bis_7_tage'
            WHEN verzug_tage <= 14 THEN '4_8_bis_14_tage'
            ELSE '5_mehr_als_14_tage'
        END AS verzug_bucket
    FROM basis
)
SELECT
    verzug_bucket,
    COUNT(*)                                      AS bestellungen_mit_bewertung,
    ROUND(AVG(score), 2)                          AS mittlere_bewertung,
    ROUND(100.0 * AVG(CASE WHEN score <= 2 THEN 1 ELSE 0 END), 2) AS pct_schlechte_bewertung
FROM gebucket
GROUP BY verzug_bucket
ORDER BY verzug_bucket;
