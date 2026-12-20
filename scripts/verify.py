#!/usr/bin/env python3
"""Prüft die erzeugten Ergebnisse auf offensichtliche Unstimmigkeiten.

Kein Ersatz für fachliche Kontrolle, aber es fängt genau die Fehler, die ein Portfolio
unglaubwürdig machen: leere Tabellen, Quoten außerhalb 0-100, fehlende Prüfungen.

Beispiel:
    python3 scripts/verify.py --results results
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

import pandas as pd

ERWARTETE_ERGEBNISSE = [
    "01_lieferperformance_gesamt.csv",
    "02_verzug_nach_staat.csv",
    "03_verzug_nach_kategorie.csv",
    "04_umsatz_monatlich.csv",
    "05_verkaeufer_verzug.csv",
    "06_bewertung_und_verzug.csv",
    "checks/10_datenqualitaet.csv",
]

MINDESTENS_PRUEFUNGEN = 19


def pruefe(results: Path) -> list[str]:
    fehler: list[str] = []

    for name in ERWARTETE_ERGEBNISSE:
        pfad = results / name
        if not pfad.exists():
            fehler.append(f"fehlt: {name}")
            continue
        df = pd.read_csv(pfad)
        if df.empty:
            fehler.append(f"leer: {name}")

    gesamt = results / "01_lieferperformance_gesamt.csv"
    if gesamt.exists():
        df = pd.read_csv(gesamt)
        if not df.empty:
            zeile = df.iloc[0]
            for spalte in ("pct_verspaetet",):
                wert = zeile[spalte]
                if not 0 <= wert <= 100:
                    fehler.append(f"{spalte} außerhalb 0-100: {wert}")
            if zeile["bestellungen_geliefert"] <= 0:
                fehler.append("bestellungen_geliefert ist nicht positiv")
            if zeile["median_lieferzeit_tage"] > zeile["p90_lieferzeit_tage"]:
                fehler.append("Median größer als p90 bei der Lieferzeit")

    checks = results / "checks/10_datenqualitaet.csv"
    if checks.exists():
        df = pd.read_csv(checks)
        if len(df) < MINDESTENS_PRUEFUNGEN:
            fehler.append(
                f"nur {len(df)} Prüfungen, erwartet mindestens {MINDESTENS_PRUEFUNGEN}"
            )
        if df["wert"].isna().any():
            fehler.append("mindestens eine Prüfung hat keinen Wert")

    olist = results / "02_verzug_nach_staat.csv"
    if olist.exists():
        df = pd.read_csv(olist)
        if not df.empty and ((df["pct_verspaetet"] < 0) | (df["pct_verspaetet"] > 100)).any():
            fehler.append("02_verzug_nach_staat: Quote außerhalb 0-100")

    return fehler


def main() -> int:
    parser = argparse.ArgumentParser(description="Ergebnisse prüfen")
    parser.add_argument("--results", default="results", type=Path)
    args = parser.parse_args()

    if not args.results.is_dir():
        print(f"Ergebnisverzeichnis fehlt: {args.results}", file=sys.stderr)
        return 2

    fehler = pruefe(args.results)
    if fehler:
        for eintrag in fehler:
            print("FEHLER  " + eintrag, file=sys.stderr)
        return 1

    print("Alle Prüfungen bestanden.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
