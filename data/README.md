# Daten

Die Rohdaten liegen nicht im Repo. Sie sind zusammen rund 118 MB und stehen unter CC BY-NC-SA 4.0; für ein öffentliches Repo wäre das eine unklare Weitergabe.

## Quelle

Brazilian E-Commerce Public Dataset by Olist, Kaggle, Datensatz-ID `olistbr/brazilian-ecommerce`, DOI [10.34740/kaggle/dsv/195341](https://doi.org/10.34740/kaggle/dsv/195341). Lizenz CC BY-NC-SA 4.0.

## Holen

```bash
python3 scripts/fetch_data.py                 # öffentlicher Spiegel, ohne Anmeldung
python3 scripts/fetch_data.py --source kaggle  # offizieller Weg, Kaggle-Token nötig
```

Der Standardweg nutzt einen öffentlichen Hugging-Face-Spiegel der Kaggle-Dateien. Der Spiegel ist praktisch, aber eine dritte Kopie ohne Zusicherung, dass sie dem Original entspricht. Wer das Portfolio zeigt, sollte den Kaggle-Weg nennen und die Dateien einmal gegen die Kaggle-Version prüfen (Zeilenzahlen in `results/checks/10_datenqualitaet.csv` als Vergleichsanker).

## Erwartete Dateien in `data/raw/`

- olist_customers_dataset.csv
- olist_geolocation_dataset.csv (wird von den Abfragen nicht genutzt)
- olist_order_items_dataset.csv
- olist_order_payments_dataset.csv
- olist_order_reviews_dataset.csv
- olist_orders_dataset.csv
- olist_products_dataset.csv
- olist_sellers_dataset.csv
- product_category_name_translation.csv

## Namensnennung

Bei Veröffentlichung von Auswertungen: "Brazilian E-Commerce Public Dataset by Olist" nennen und auf die Lizenz CC BY-NC-SA 4.0 verweisen. Kommerzielle Nutzung ist damit nicht abgedeckt.
