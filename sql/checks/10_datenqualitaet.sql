-- Datenqualitätsprüfungen: eine Zeile pro Prüfung, damit die Ausgabe als Tabelle lesbar bleibt.
-- wert ist bewusst TEXT, weil hier Zahlen, Zeitstempel und Anteile gemischt vorkommen.
WITH pruefungen AS (
    SELECT 'zeilen_orders'                AS pruefung, 'Anzahl Zeilen' AS kennzahl, CAST(COUNT(*) AS VARCHAR) AS wert FROM orders
    UNION ALL SELECT 'zeilen_customers',        'Anzahl Zeilen', CAST(COUNT(*) AS VARCHAR) FROM customers
    UNION ALL SELECT 'zeilen_order_items',      'Anzahl Zeilen', CAST(COUNT(*) AS VARCHAR) FROM order_items
    UNION ALL SELECT 'zeilen_reviews',          'Anzahl Zeilen', CAST(COUNT(*) AS VARCHAR) FROM reviews
    UNION ALL SELECT 'zeilen_payments',         'Anzahl Zeilen', CAST(COUNT(*) AS VARCHAR) FROM payments

    UNION ALL
    SELECT 'orders_doppelte_order_id', 'order_id mehr als einmal',
           CAST(COUNT(*) AS VARCHAR) FROM (
               SELECT order_id FROM orders GROUP BY order_id HAVING COUNT(*) > 1
           )

    UNION ALL
    SELECT 'items_doppelte_zeilen', 'order_id + order_item_id mehr als einmal',
           CAST(COUNT(*) AS VARCHAR) FROM (
               SELECT order_id, order_item_id FROM order_items GROUP BY order_id, order_item_id HAVING COUNT(*) > 1
           )

    UNION ALL
    SELECT 'status_ohne_zustelldatum', 'delivered ohne order_delivered_customer_date',
           CAST(COUNT(*) AS VARCHAR) FROM orders
           WHERE order_status = 'delivered' AND order_delivered_customer_date IS NULL

    UNION ALL
    SELECT 'status_ohne_schaetzung', 'delivered ohne order_estimated_delivery_date',
           CAST(COUNT(*) AS VARCHAR) FROM orders
           WHERE order_status = 'delivered' AND order_estimated_delivery_date IS NULL

    UNION ALL
    SELECT 'zustellung_vor_kauf', 'Zustelldatum vor Kaufdatum',
           CAST(COUNT(*) AS VARCHAR) FROM orders
           WHERE order_delivered_customer_date < order_purchase_timestamp

    UNION ALL
    SELECT 'freigabe_vor_kauf', 'Freigabedatum vor Kaufdatum',
           CAST(COUNT(*) AS VARCHAR) FROM orders
           WHERE order_approved_at < order_purchase_timestamp

    UNION ALL
    SELECT 'schaetzung_vor_kauf', 'geschätztes Zustelldatum vor Kaufdatum',
           CAST(COUNT(*) AS VARCHAR) FROM orders
           WHERE order_estimated_delivery_date < order_purchase_timestamp

    UNION ALL
    SELECT 'bestellungen_ohne_position', 'orders ohne Zeile in order_items',
           CAST(COUNT(*) AS VARCHAR) FROM orders o
           WHERE NOT EXISTS (SELECT 1 FROM order_items i WHERE i.order_id = o.order_id)

    UNION ALL
    SELECT 'bestellungen_ohne_kunde', 'orders ohne Treffer in customers',
           CAST(COUNT(*) AS VARCHAR) FROM orders o
           WHERE NOT EXISTS (SELECT 1 FROM customers c WHERE c.customer_id = o.customer_id)

    UNION ALL
    SELECT 'kunden_ohne_state', 'customers ohne customer_state',
           CAST(COUNT(*) AS VARCHAR) FROM customers WHERE customer_state IS NULL

    UNION ALL
    SELECT 'produkte_ohne_kategorie', 'products ohne product_category_name',
           CAST(COUNT(*) AS VARCHAR) FROM products WHERE product_category_name IS NULL

    UNION ALL
    SELECT 'kategorien_ohne_uebersetzung', 'Kategorien ohne englische Übersetzung',
           CAST(COUNT(DISTINCT p.product_category_name) AS VARCHAR)
           FROM products p
           WHERE p.product_category_name IS NOT NULL
             AND NOT EXISTS (SELECT 1 FROM categories t WHERE t.product_category_name = p.product_category_name)

    UNION ALL
    SELECT 'bewertung_ausserhalb_1_bis_5', 'review_score nicht zwischen 1 und 5',
           CAST(COUNT(*) AS VARCHAR) FROM reviews WHERE review_score < 1 OR review_score > 5

    UNION ALL
    SELECT 'zeitraum_kauf', 'MIN bis MAX order_purchase_timestamp',
           CAST(MIN(order_purchase_timestamp) AS VARCHAR) || ' bis ' || CAST(MAX(order_purchase_timestamp) AS VARCHAR)
           FROM orders

    UNION ALL
    SELECT 'zeitraum_zustellung', 'MIN bis MAX order_delivered_customer_date',
           CAST(MIN(order_delivered_customer_date) AS VARCHAR) || ' bis ' || CAST(MAX(order_delivered_customer_date) AS VARCHAR)
           FROM orders
)
SELECT pruefung, kennzahl, wert
FROM pruefungen
ORDER BY pruefung;
