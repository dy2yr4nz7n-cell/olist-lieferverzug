#!/usr/bin/env python3
"""Holt den Olist-Datensatz nach data/raw/.

Zwei Wege:
  --source mirror  öffentlicher Hugging-Face-Spiegel der Kaggle-Dateien, ohne Anmeldung
  --source kaggle  offizieller Weg über die Kaggle-CLI, braucht ein Kaggle-Token
                   (kaggle datasets download -d olistbr/brazilian-ecommerce)

Der Spiegel ist eine dritte Kopie, nicht die Primärquelle. Für ein Portfolio zeigt der
offizielle Kaggle-Download die saubere Herkunft; der Spiegel ist der bequeme Start.

Lizenz des Datensatzes: CC BY-NC-SA 4.0 (Namensnennung, nicht-kommerziell, Weitergabe unter
gleicher Lizenz). Rohdaten gehören deshalb nicht ins Repo.
"""

from __future__ import annotations

import argparse
import sys
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

DATEIEN = [
    "olist_customers_dataset.csv",
    "olist_geolocation_dataset.csv",
    "olist_order_items_dataset.csv",
    "olist_order_payments_dataset.csv",
    "olist_order_reviews_dataset.csv",
    "olist_orders_dataset.csv",
    "olist_products_dataset.csv",
    "olist_sellers_dataset.csv",
    "product_category_name_translation.csv",
]

SPIEGEL_BASIS = "https://huggingface.co/datasets/bulutttt/olist-raw-data/resolve/main/"
KAGGLE_DATASET = "olistbr/brazilian-ecommerce"


def lade_datei(url: str, ziel: Path) -> None:
    if ziel.exists() and ziel.stat().st_size > 0:
        print(f"vorhanden  {ziel.name}")
        return
    try:
        with urllib.request.urlopen(url, timeout=120) as antwort, ziel.open("wb") as datei:
            datei.write(antwort.read())
    except urllib.error.URLError as fehler:
        ziel.unlink(missing_ok=True)
        raise SystemExit(f"Download fehlgeschlagen: {url} ({fehler})") from fehler
    groesse = ziel.stat().st_size
    if groesse < 1024:
        raise SystemExit(f"Datei zu klein, vermutlich Fehlerseite: {ziel} ({groesse} Bytes)")
    print(f"geladen    {ziel.name} ({groesse / 1_048_576:.1f} MB)")


def von_spiegel(ziel_dir: Path) -> None:
    for name in DATEIEN:
        lade_datei(SPIEGEL_BASIS + name, ziel_dir / name)


def von_kaggle(ziel_dir: Path) -> None:
    try:
        from kaggle import api  # type: ignore
    except ImportError:
        raise SystemExit(
            "Kaggle-Paket fehlt. Installation: pip install kaggle\n"
            "Danach Token unter ~/.kaggle/kaggle.json ablegen."
        ) from None
    ziel_dir.mkdir(parents=True, exist_ok=True)
    api.dataset_download_files(KAGGLE_DATASET, path=str(ziel_dir), unzip=False)
    archiv = ziel_dir / f"{KAGGLE_DATASET.split('/')[-1]}.zip"
    with zipfile.ZipFile(archiv) as paket:
        paket.extractall(ziel_dir)
    print(f"entpackt    {archiv.name} -> {ziel_dir}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Olist-Daten nach data/raw/ holen")
    parser.add_argument("--source", choices=["mirror", "kaggle"], default="mirror")
    parser.add_argument("--out", default="data/raw", type=Path)
    args = parser.parse_args()

    args.out.mkdir(parents=True, exist_ok=True)
    if args.source == "kaggle":
        von_kaggle(args.out)
    else:
        von_spiegel(args.out)

    print("\nQuelle: Kaggle, Brazilian E-Commerce Public Dataset by Olist, CC BY-NC-SA 4.0")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
