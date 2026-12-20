#!/usr/bin/env python3
"""Erzeugt dashboard/data.js aus den CSV in results/.

Die Seite liest keine CSV zur Laufzeit, sondern ein eingebettetes JSON. Dadurch funktioniert
sie auch als einzelne Datei ohne Server und ohne CORS-Probleme im Vorschau-iframe.

Aufruf aus dem Repo-Wurzelverzeichnis:
    python3 dashboard/build_data.py
"""

from __future__ import annotations

import json
from pathlib import Path

import pandas as pd

WURZEL = Path(__file__).resolve().parent.parent
RESULTS = WURZEL / "results"
ZIEL = WURZEL / "dashboard" / "data.js"

REPO = "https://github.com/dy2yr4nz7n-cell/olist-lieferverzug"


def zahl(wert):
    return None if pd.isna(wert) else float(wert)


def baue() -> dict:
    gesamt = pd.read_csv(RESULTS / "01_lieferperformance_gesamt.csv").iloc[0]
    staaten = pd.read_csv(RESULTS / "02_verzug_nach_staat.csv")
    kategorien = pd.read_csv(RESULTS / "03_verzug_nach_kategorie.csv")
    monate = pd.read_csv(RESULTS / "04_umsatz_monatlich.csv")
    verkaeufer = pd.read_csv(RESULTS / "05_verkaeufer_verzug.csv")
    bewertung = pd.read_csv(RESULTS / "06_bewertung_und_verzug.csv")
    checks = pd.read_csv(RESULTS / "checks" / "10_datenqualitaet.csv")

    return {
        "meta": {
            "titel": "Olist Lieferperformance",
            "quelle": "Brazilian E-Commerce Public Dataset by Olist",
            "lizenz": "CC BY-NC-SA 4.0",
            "zeitraum": "Bestellungen 2016-09 bis 2018-10",
            "stand": "20.12.2026",
            "repo": REPO,
            "hinweis": "Alle Werte stammen unverändert aus results/ der SQL-Auswertung.",
        },
        "kpi": {
            "bestellungen": int(gesamt.bestellungen_geliefert),
            "pct_verspaetet": zahl(gesamt.pct_verspaetet),
            "bestellungen_verspaetet": int(gesamt.bestellungen_verspaetet),
            "lieferzeit_median": zahl(gesamt.median_lieferzeit_tage),
            "lieferzeit_mittel": zahl(gesamt.mittlere_lieferzeit_tage),
            "verzug_mittel": zahl(gesamt.mittlerer_verzug_tage),
            "verzug_p95": zahl(gesamt.p95_verzug_tage_bei_verspaetung),
        },
        "monate": [
            {
                "monat": str(m)[:7],
                "bestellungen": int(n),
                "warenwert": zahl(w),
                "frachtanteil": zahl(f),
                "pct_verspaetet": zahl(p),
                "pct_warenwert": zahl(pw),
            }
            for m, n, w, f, p, pw in zip(
                monate.monat,
                monate.bestellungen,
                monate.warenwert_gesamt,
                monate.frachtanteil_pct,
                monate.pct_verspaetet_geliefert,
                monate.pct_warenwert_verspaetet,
            )
        ],
        "staaten": [
            {
                "state": s,
                "n": int(n),
                "pct": zahl(p),
                "lieferzeit": zahl(l),
                "verzug": zahl(v),
                "p95": zahl(q),
            }
            for s, n, p, l, v, q in zip(
                staaten.customer_state,
                staaten.bestellungen,
                staaten.pct_verspaetet,
                staaten.mittlere_lieferzeit_tage,
                staaten.mittlerer_verzug_tage,
                staaten.p95_verzug_tage_bei_verspaetung,
            )
        ],
        "kategorien": [
            {
                "name": k,
                "n": int(n),
                "pct": zahl(p),
                "verzug": zahl(v),
                "p95": zahl(q),
            }
            for k, n, p, v, q in zip(
                kategorien.kategorie,
                kategorien.bestellungen,
                kategorien.pct_verspaetet,
                kategorien.mittlerer_verzug_tage,
                kategorien.p95_verzug_tage_bei_verspaetung,
            )
        ],
        "verkaeufer": [
            {
                "id": i,
                "state": s,
                "n": int(n),
                "pct": zahl(p),
                "verzug": zahl(v),
            }
            for i, s, n, p, v in zip(
                verkaeufer.seller_id,
                verkaeufer.seller_state,
                verkaeufer.bestellungen,
                verkaeufer.pct_verspaetet,
                verkaeufer.mittlerer_verzug_tage,
            )
        ],
        "bewertung": [
            {
                "bucket": b,
                "n": int(n),
                "score": zahl(s),
                "pct_schlecht": zahl(p),
            }
            for b, n, s, p in zip(
                bewertung.verzug_bucket,
                bewertung.bestellungen_mit_bewertung,
                bewertung.mittlere_bewertung,
                bewertung.pct_schlechte_bewertung,
            )
        ],
        "checks": [
            {"pruefung": a, "kennzahl": b, "wert": str(c)}
            for a, b, c in zip(checks.pruefung, checks.kennzahl, checks.wert)
        ],
    }


def main() -> int:
    daten = baue()
    ZIEL.write_text(
        "window.DATA = " + json.dumps(daten, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    print(f"{ZIEL.relative_to(WURZEL)} geschrieben ({ZIEL.stat().st_size} Bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
