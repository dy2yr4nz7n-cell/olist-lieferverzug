#!/usr/bin/env python3
"""Führt alle SQL-Dateien gegen die Olist-CSV aus und schreibt die Ergebnisse nach results/.

Die SQL-Dateien arbeiten nur mit Views, nie mit Dateipfaden. Dadurch bleiben sie lesbar und
lassen sich unverändert in ein anderes Werkzeug übernehmen, solange die Views gleich heißen.

Beispiel:
    python3 scripts/run_sql.py --data-dir data/raw --out results
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

import duckdb
import pandas as pd

# View-Name -> CSV-Datei. Nur hier stehen Dateinamen, in den Abfragen nie.
VIEWS: dict[str, str] = {
    "orders": "olist_orders_dataset.csv",
    "customers": "olist_customers_dataset.csv",
    "order_items": "olist_order_items_dataset.csv",
    "products": "olist_products_dataset.csv",
    "categories": "product_category_name_translation.csv",
    "payments": "olist_order_payments_dataset.csv",
    "reviews": "olist_order_reviews_dataset.csv",
    "sellers": "olist_sellers_dataset.csv",
}


def csv_literal(path: Path) -> str:
    """Pfad als SQL-String-Literal, damit Sonderzeichen im Pfad nichts kaputt machen."""
    return "'" + path.as_posix().replace("'", "''") + "'"


def verbinde(data_dir: Path) -> duckdb.DuckDBPyConnection:
    fehlend = [datei for datei in VIEWS.values() if not (data_dir / datei).exists()]
    if fehlend:
        print("Fehlende Dateien in %s:" % data_dir, file=sys.stderr)
        for datei in fehlend:
            print("  - " + datei, file=sys.stderr)
        print("\nErst Daten holen: python3 scripts/fetch_data.py", file=sys.stderr)
        raise SystemExit(2)

    con = duckdb.connect()
    for view, datei in VIEWS.items():
        pfad = csv_literal(data_dir / datei)
        con.execute(
            f"CREATE OR REPLACE VIEW {view} AS "
            f"SELECT * FROM read_csv_auto({pfad}, header = true)"
        )
    return con


def als_markdown(df: pd.DataFrame) -> str:
    """Kleine Tabelle als Markdown, damit Prüfungen auch im Browser lesbar sind."""
    kopf = "| " + " | ".join(df.columns) + " |"
    trenner = "|" + "---|" * len(df.columns)
    zeilen = [
        "| " + " | ".join(str(wert) for wert in zeile) + " |"
        for zeile in df.itertuples(index=False)
    ]
    return "\n".join([kopf, trenner, *zeilen]) + "\n"


def fuehre_aus(con: duckdb.DuckDBPyConnection, datei: Path, ziel: Path) -> int:
    sql = datei.read_text(encoding="utf-8")
    df = con.sql(sql).df()
    ziel.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(ziel, index=False)
    if datei.parent.name == "checks":
        (ziel.with_suffix(".md")).write_text(als_markdown(df), encoding="utf-8")
    return len(df)


def main() -> int:
    parser = argparse.ArgumentParser(description="Olist-Abfragen ausführen")
    parser.add_argument("--data-dir", default="data/raw", type=Path)
    parser.add_argument("--sql-dir", default="sql", type=Path)
    parser.add_argument("--out", default="results", type=Path)
    args = parser.parse_args()

    if not args.sql_dir.is_dir():
        print(f"SQL-Verzeichnis fehlt: {args.sql_dir}", file=sys.stderr)
        return 2

    con = verbinde(args.data_dir)

    dateien = sorted(args.sql_dir.glob("*.sql")) + sorted(args.sql_dir.glob("checks/*.sql"))
    if not dateien:
        print("Keine SQL-Dateien gefunden.", file=sys.stderr)
        return 2

    fehler = 0
    for datei in dateien:
        relativ = datei.relative_to(args.sql_dir)
        ziel = args.out / relativ.with_suffix(".csv")
        try:
            anzahl = fuehre_aus(con, datei, ziel)
        except Exception as fehler_obj:  # noqa: BLE001 - Fehler je Datei melden, Lauf fortsetzen
            fehler += 1
            print(f"FEHLER  {relativ}: {fehler_obj}", file=sys.stderr)
            continue
        print(f"ok      {relativ!s:<45} {anzahl:>5} Zeilen -> {ziel}")

    if fehler:
        print(f"\n{fehler} Abfrage(n) fehlgeschlagen.", file=sys.stderr)
        return 1

    print(f"\nErgebnisse in {args.out}/")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
