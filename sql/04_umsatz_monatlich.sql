-- Frage: Wie entwickeln sich Warenwert und Verspätungsquote pro Monat, und wie viel Warenwert
-- hängt in einem Monat an verspäteten Lieferungen?
-- Ebene: Bestellung; Warenwert und Fracht aus den Positionen aggregiert (Join auf Bestellebene,
-- damit Mehrfachzahlungen die Summen nicht aufblähen).
-- Zeitraum 2017-01 bis 2018-08, weil Randmonate im Datensatz unvollständig sind.
WITH order_value AS (
    SELECT
        order_id,
        SUM(price)         AS warenwert,
        SUM(freight_value) AS fracht
    FROM order_items
    GROUP BY order_id
),
basis AS (
    SELECT
        date_trunc('month', o.order_purchase_timestamp) AS monat,
        o.order_id,
        COALESCE(v.warenwert, 0) AS warenwert,
        COALESCE(v.fracht, 0)    AS fracht,
        date_diff('day', o.order_estimated_delivery_date, o.order_delivered_customer_date) AS verzug_tage
    FROM orders AS o
    LEFT JOIN order_value AS v USING (order_id)
    WHERE o.order_purchase_timestamp >= DATE '2017-01-01'
      AND o.order_purchase_timestamp <  DATE '2018-09-01'
)
SELECT
    monat,
    COUNT(*)                                                        AS bestellungen,
    ROUND(SUM(warenwert), 2)                                        AS warenwert_gesamt,
    ROUND(SUM(fracht), 2)                                           AS fracht_gesamt,
    -- Anteil am Umsatz, nicht Verhältnis zweier Mittelwerte
    ROUND(100.0 * SUM(fracht) / NULLIF(SUM(warenwert), 0), 2)        AS frachtanteil_pct,
    -- Nenner sind nur Bestellungen mit Zustelldatum, sonst drücken offene Bestellungen die Quote
    ROUND(100.0 * SUM(CASE WHEN verzug_tage > 0 THEN 1 ELSE 0 END)
          / NULLIF(COUNT(verzug_tage), 0), 2)                        AS pct_verspaetet_geliefert,
    ROUND(100.0 * SUM(CASE WHEN verzug_tage > 0 THEN warenwert ELSE 0 END)
          / NULLIF(SUM(CASE WHEN verzug_tage IS NOT NULL THEN warenwert END), 0), 2)
                                                                    AS pct_warenwert_verspaetet
FROM basis
GROUP BY monat
ORDER BY monat;
