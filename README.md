# Olist: Lieferverzug und Umsatzrisiko

SQL-Projekt (Projekt A aus dem Portfolio-Plan) auf dem Brazilian E-Commerce Public Dataset von Olist. Leitfrage: **Welche Bestellungen kommen zu spät, welche Regionen und Kategorien trifft es am härtesten, und wie viel Warenwert hängt pro Monat an verspäteten Lieferungen?**

## Kernbefunde

- **6,77 % der gelieferten Bestellungen kommen später als angekündigt** (6.534 von 96.470). Wer zu spät bekommt, wartet im Mittel 10,6 Tage länger als versprochen, im p95 der verspäteten Fälle 31 Tage. Die mittlere Lieferzeit insgesamt liegt bei 12,5 Tagen, der Median bei 10.
- **Der größte Hebel ist die Region, nicht die Produktkategorie.** Die Verspätungsquote reicht über Bundesstaaten von 2,76 % (AM, 145 Bestellungen) bis 21,41 % (AL, 397 Bestellungen). Über Kategorien mit mindestens 1.000 Bestellungen schwankt sie nur zwischen 4,32 % und 8,05 %. São Paulo als größter Markt liegt mit 4,49 % (40.494 Bestellungen) klar unter dem Schnitt, Rio de Janeiro mit 12,11 % (12.350) deutlich darüber.
- **Verspätung schlägt direkt auf die Bewertung durch.** Pünktliche Bestellungen werden im Mittel mit 4,29 bewertet, nur 9,23 % davon schlecht (Note 1-2). Bei 4 bis 7 Tagen Verspätung fällt der Schnitt auf 2,11 und 67,56 % sind schlecht, bei 8 bis 14 Tagen auf 1,67 bei 80,08 %.
- **Es gibt Ausreichermonate statt eines Trends.** Im März 2018 waren 18,96 % der gelieferten Bestellungen verspätet und 19,63 % des Warenwerts betroffen, im Juni 2018 nur 1,16 %. Der Frachtanteil am Warenwert stieg im Beobachtungszeitraum von 14,03 % auf 17,39 %.
- **Einzelne Verkäufer fallen stärker auf als jede Kategorie.** Unter Verkäufern mit mindestens 50 gelieferten Bestellungen reicht die Quote bis 30,14 % (73 Bestellungen, Bundesstaat PR).

## Empfehlung

Angekündigte Lieferzeiten zuerst für die Staaten mit zweistelliger Verspätungsquote anpassen, nicht kategorieweise. Diese Staaten machen 23,1 % der Bestellungen aus, ihre gewichtete Quote liegt bei 12,43 % und damit fast doppelt so hoch wie im Gesamtschnitt. Zweiter Schritt: die Verkäufer aus der oberen Liste gezielt prüfen, weil dort auch die Verzugsdauer auffällt. Kategorien sind als Steuerungsgröße zu schwach, der Unterschied zwischen der besten und der schlechtesten großen Kategorie beträgt nur rund 3,7 Prozentpunkte.

## Datensatz und Lizenz

Brazilian E-Commerce Public Dataset by Olist, rund 100.000 Bestellungen von 2016 bis 2018 aus brasilianischen Marktplätzen, neun CSV-Dateien ([Kaggle](https://www.kaggle.com/olistbr/brazilian-ecommerce/home), [DOI](https://doi.org/10.34740/kaggle/dsv/195341)). Lizenz **CC BY-NC-SA 4.0**: Namensnennung, nicht-kommerziell, Weitergabe unter gleicher Lizenz. Rohdaten liegen deshalb nicht im Repo, siehe `data/README.md`.

## Weitergabe

Die SQL-Abfragen und Skripte dürfen als Vorlage verwendet und verändert werden. Die Tabellen in `results/` sind abgeleitete Daten des Olist-Datensatzes und stehen deshalb ebenfalls unter CC BY-NC-SA 4.0: Namensnennung, nicht-kommerzielle Nutzung, Weitergabe unter gleicher Lizenz. Diese Einschätzung ist keine Rechtsberatung, sondern die konservative Lesart der Dataset-Lizenz.

## Definitionen

| Begriff | Definition |
|---|---|
| gelieferte Bestellung | `order_status = 'delivered'` und `order_delivered_customer_date` vorhanden |
| Lieferzeit | Tage von `order_purchase_timestamp` bis `order_delivered_customer_date` |
| Verzugstage | `order_delivered_customer_date` minus `order_estimated_delivery_date`, positiv heißt zu spät |
| verspätet | Verzugstage > 0, also auch ein Tag |
| p95 bei Verspätung | 95-Prozent-Perzentil der Verzugstage, nur unter verspäteten Bestellungen; über alle Bestellungen wäre der Wert durch pünktliche Lieferungen unbrauchbar |
| Umsatz | Summe `price` je Bestellung, Fracht separat als `freight_value`; Bestellungen ohne Position zählen mit 0 |
| Mindestmenge | 100 Bestellungen (Staaten, Kategorien), 50 (Verkäufer) |

Bestellungen, bei denen das Zustelldatum vor dem Kaufdatum liegt, werden ausgeschlossen. Die Prüfung zeigt dafür 0 Fälle, die Regel bleibt trotzdem im Code.

## Aufbau

```
sql/
  01_lieferperformance_gesamt.sql   Gesamtkennzahlen
  02_verzug_nach_staat.sql          Bundesstaaten, ab 100 Bestellungen
  03_verzug_nach_kategorie.sql      Kategorien (englisch), ab 100 Bestellungen
  04_umsatz_monatlich.sql           Warenwert, Frachtanteil, Verspätungsquote je Monat
  05_verkaeufer_verzug.sql          auffällige Verkäufer, ab 50 Bestellungen
  06_bewertung_und_verzug.sql       Bewertung nach Verzugsbucket
  checks/10_datenqualitaet.sql      20 Prüfungen zu Duplikaten, Lücken, Zeitlogik
scripts/
  fetch_data.py   Daten holen (Spiegel oder Kaggle-CLI)
  run_sql.py      Views anlegen, alle Abfragen ausführen, CSV und Markdown schreiben
  verify.py       Plausibilitätsprüfungen auf den Ergebnissen
results/          erzeugte Tabellen, eingecheckt als Beleg
dashboard/
  build_data.py   liest results/ und schreibt data.js für die Seite
  index.html      Dashboard-Seite, keine externen Skripte außer Webfonts
  styles.css      Layout und Farben
  app.js          Diagramme als SVG, Tabelle, Umschalter
  data.js         erzeugte Daten (nicht von Hand ändern)
```

Die Abfragen kennen keine Dateipfade, nur Views. Der Runner legt sie an:

| View | Datei |
|---|---|
| orders | olist_orders_dataset.csv |
| customers | olist_customers_dataset.csv |
| order_items | olist_order_items_dataset.csv |
| products | olist_products_dataset.csv |
| categories | product_category_name_translation.csv |
| payments | olist_order_payments_dataset.csv |
| reviews | olist_order_reviews_dataset.csv |
| sellers | olist_sellers_dataset.csv |

## Ausführen

```bash
pip install -r requirements.txt
python3 scripts/fetch_data.py          # nach data/raw/, ohne Anmeldung über öffentlichen Spiegel
python3 scripts/run_sql.py             # schreibt results/*.csv
python3 scripts/verify.py              # Plausibilitätsprüfungen
```

Mit `make all` laufen Ausführung und Prüfung zusammen. Für den offiziellen Bezug statt des Spiegels: `python3 scripts/fetch_data.py --source kaggle` (Kaggle-Token nötig). Der Spiegel ist eine dritte Kopie, für ein Portfolio ist der Kaggle-Download die saubere Herkunftsangabe.

## Ergebnisse

| Datei | Inhalt | Kernzahl |
|---|---|---|
| `results/01_lieferperformance_gesamt.csv` | Gesamtkennzahlen | 96.470 gelieferte Bestellungen, 6,77 % verspätet |
| `results/02_verzug_nach_staat.csv` | 24 Bundesstaaten | Spanne 2,76 % bis 21,41 % |
| `results/03_verzug_nach_kategorie.csv` | 52 Kategorien | Spitze `audio` 11,78 % bei 348 Bestellungen |
| `results/04_umsatz_monatlich.csv` | 20 Monate ab 2017-01 | März 2018: 19,63 % des Warenwerts verspätet |
| `results/05_verkaeufer_verzug.csv` | 25 auffällige Verkäufer | bis 30,14 % Verspätungsquote |
| `results/06_bewertung_und_verzug.csv` | 5 Verzugsbuckets | 4,29 gegen 1,67 Bewertung |
| `results/checks/10_datenqualitaet.csv` | 20 Prüfungen | 775 Bestellungen ohne Position, 610 Produkte ohne Kategorie |

## Dashboard

Die Seite in `dashboard/` zeigt die Ergebnisse aus `results/` als eine statische Ansicht: Kennzahlen, Verspätungsquote über 20 Monate gegen den Anteil verspäteten Warenwerts, Bundesstaaten mit Umschalter zwischen Top 8 und allen 24, Produktkategorien, Bewertung nach Verzugstagen, sortierbare Verkäuferliste und die Datenqualitätsprüfungen.

```bash
python3 dashboard/build_data.py         # liest results/, schreibt dashboard/data.js
```

Danach `dashboard/index.html` im Browser öffnen, ein Webserver ist nicht nötig. Die Seite enthält keine Abfragen und keine Rohdaten, nur die eingecheckten Aggregate. Wird `results/` neu erzeugt, muss `build_data.py` erneut laufen.

## Grenzen

- Reine Beobachtungsdaten. Die Aussage "Verspätung senkt die Bewertung" ist ein Zusammenhang, kein Beweisschluss: unzufriedene Kunden bewerten möglicherweise auch unabhängig von der Lieferung schlechter.
- 775 Bestellungen haben keine Position und tragen 0 zum Warenwert bei, dadurch ist der Umsatz je Monat leicht unterschätzt.
- 610 Produkte ohne Kategorie und 2 Kategorien ohne englische Übersetzung verzerren die Kategoriensicht am Rand.
- Die geschätzte Lieferzeit ist selbst eine Zusage des Marktplatzes. Ändert sie sich systematisch, misst die Verspätungsquote etwas anderes. Ein Vergleich der Zusage über die Zeit wäre der nächste Schritt.
- Randmonate sind unvollständig, deshalb beginnt die Monatsreihe 2017-01 und endet 2018-08.

## Nächste Schritte

1. Zusage versus tatsächliche Lieferzeit je Staat über die Zeit, um zu prüfen, ob die Zusage mitgewandert ist.
2. Verkäufer- und Versandpartner-Merkmale in ein einfaches Modell, um Verspätungsrisiko je Bestellung vorherzusagen und mit dem Kostenmodell aus Projekt C zu verbinden.
3. Dashboard um eine Staat-Zeit-Sicht und einen Verkäuferfilter erweitern, damit die Ausreißer prüfbar bleiben.
