# Befunde

Alle Zahlen aus `results/`, erzeugt mit `python3 scripts/run_sql.py` auf dem vollständigen Datensatz (99.441 Bestellungen, davon 96.470 gelieferte mit vollständigen Zeitstempeln).

## 1. Verspätung ist selten, aber nicht harmlos

6.534 von 96.470 gelieferten Bestellungen kommen später als angekündigt, das sind 6,77 %. Die mittlere Lieferzeit liegt bei 12,5 Tagen, der Median bei 10, das p90 bei 23 Tagen. Unter den verspäteten Bestellungen beträgt der mittlere Verzug 10,6 Tage, das p95 liegt bei 31 Tagen. Es gibt also einen harten Kern von Bestellungen, die deutlich aus dem Rahmen fallen, und keinen gleichmäßigen Versatz.

## 2. Region erklärt mehr als Produktkategorie

Spannweite der Verspätungsquote über 24 Bundesstaaten mit mindestens 100 Bestellungen: 2,76 % (AM) bis 21,41 % (AL). Über 52 Kategorien reicht sie von 2,52 % (`construction_tools_safety`, 159 Bestellungen) bis 11,78 % (`audio`, 348 Bestellungen); bezogen auf Kategorien mit mindestens 1.000 Bestellungen nur 4,32 % bis 8,05 %.

Für die Steuerung heißt das: eine kategorieweise Anpassung der Lieferzusage bringt wenig, eine regionale bringt viel. Staaten mit zweistelliger Quote stellen 23,1 % aller Bestellungen, ihre gewichtete Quote liegt bei 12,43 %.

Auffällig: São Paulo als größter Markt liegt mit 4,49 % unter dem Durchschnitt (40.494 Bestellungen, mittlere Lieferzeit 8,7 Tage), während Rio de Janeiro mit 12,11 % fast dreimal so hoch liegt (12.350 Bestellungen). Die Lieferzeit allein erklärt das nicht, RJ ist mit 15,2 Tagen nur mäßig langsamer.

## 3. Verzug zeigt sich sofort in der Bewertung

| Verzug | Bestellungen mit Bewertung | Mittlere Bewertung | Anteil Note 1-2 |
|---|---|---|---|
| pünktlich oder früher | 89.443 | 4,29 | 9,23 % |
| 1 bis 3 Tage | 1.852 | 3,29 | 32,18 % |
| 4 bis 7 Tage | 1.748 | 2,11 | 67,56 % |
| 8 bis 14 Tage | 1.446 | 1,67 | 80,08 % |
| mehr als 14 Tage | 1.335 | 1,73 | 78,20 % |

Der Sprung zwischen pünktlich und 1 bis 3 Tagen Verzug ist der größte Einzelschritt: die Quote schlechter Bewertungen verdreifacht sich fast. Dass der letzte Bucket minimal besser liegt als der vorletzte, ist ein Hinweis darauf, dass bei sehr langer Verzögerung andere Effekte überlagern, und kein Grund für Entwarnung.

## 4. Ausreißer sind monatlich, nicht strukturell

Zwischen 2017-01 und 2018-08 schwankt der Anteil verspäteten Warenwerts stark: März 2018 mit 19,63 % und Februar 2018 mit 15,37 % gegen Juni 2018 mit 1,50 %. Ein Monatsdurchschnitt über den ganzen Zeitraum verdeckt diese Spitzen, für Betriebsfragen ist die Monatsreihe die richtige Auflösung.

Der Frachtanteil am Warenwert steigt im selben Zeitraum von 14,03 % auf 17,39 %. Das ist keine Lieferperformance-Kennzahl, erklärt aber, warum Verspätungen teurer werden: teurere Fracht bei gleichzeitigem Verzug bedeutet höhere Kosten pro enttäuschtem Kunden.

## 5. Einzelne Verkäufer sind ein eigener Hebel

Unter Verkäufern mit mindestens 50 gelieferten Bestellungen reicht die Verspätungsquote in den Top 25 von 14,00 % bis 30,14 %. Spitzenreiter ist ein Verkäufer aus Paraná mit 30,14 % bei 73 Bestellungen und 27,9 Tagen mittlerem Verzug. Die Fallzahlen sind klein, deshalb ist die Liste ein Prüfauftrag und keine Verurteilung — für ein Gespräch mit dem Versandpartner aber konkret genug.

## Datenqualität, die die Aussagen begrenzt

- 775 Bestellungen ohne Position in `order_items`: Umsatz je Monat leicht unterschätzt, Lieferkennzahlen nicht betroffen.
- 610 Produkte ohne Kategorie, 2 Kategorien ohne englische Übersetzung: Kategoriensicht am Rand unschärfer.
- 8 gelieferte Bestellungen ohne Zustelldatum: aus allen Lieferkennzahlen ausgeschlossen, in `04` als offene Bestellung im Nennerkorrektur berücksichtigt.
- Keine doppelten `order_id`, keine doppelten Positionszeilen, keine Zustellung vor Kauf, keine Bewertung außerhalb 1 bis 5.

## Empfehlung in einem Satz

Lieferzusagen regional nachziehen statt kategorieweise, die Verkäuferliste als Prüfauftrag nehmen und die Monatsreihe als Frühwarnung nutzen, weil sich Verspätung binnen eines Monats verdoppeln kann.

## Offene Fragen

1. Ist die Lieferzusage über die Zeit mitgewandert, und misst die Quote deshalb teilweise etwas anderes?
2. Wie viel des Verzugs entsteht beim Verkäufer, wie viel beim Versandpartner? Dafür fehlen Zustelldaten bis zum Carrier in der Auswertung, sie liegen im Datensatz aber vor (`order_delivered_carrier_date`).
3. Lohnt sich eine Priorisierung nach Warenwert statt nach Anzahl? Dafür fehlt eine Kostenannahme pro verspäteter Bestellung.
