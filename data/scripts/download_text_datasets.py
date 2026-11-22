#!/usr/bin/env python3
"""
TrustShield Data Acquisition Pipeline - Text Datasets
Downloads and verifies legitimate academic benchmarks for fake news detection:
1. George McIntire Real vs Fake News Dataset (~6,335 articles, balanced binary)
2. Wang (2017) LIAR Benchmark Dataset (~12,836 statements, 6-class truthfulness)
"""

import os
import sys
import json
import urllib.request
import hashlib
from datetime import datetime
import pandas as pd

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
RAW_TEXT_DIR = os.path.join(PROJECT_ROOT, "data", "raw", "text")
METADATA_DIR = os.path.join(PROJECT_ROOT, "data", "metadata")

DATASETS_CONFIG = {
    "mcintire": {
        "name": "McIntire Real and Fake News Dataset",
        "reference": "George McIntire (2016), 'Building a Fake News Detector with Scikit-Learn'",
        "license": "Public Domain / Open Academic Research",
        "url": "https://raw.githubusercontent.com/lutzhamel/fake-news/master/data/fake_or_real_news.csv",
        "target_filename": "fake_or_real_news.csv",
        "target_subfolder": "mcintire",
        "format": "csv"
    },
    "liar_train": {
        "name": "LIAR Benchmark (Training Split)",
        "reference": "Wang, W. Y. (2017). 'Liar, Liar Pants on Fire': A New Benchmark Dataset for Fake News Detection. ACL 2017.",
        "license": "Creative Commons Attribution-NonCommercial (CC-BY-NC 4.0)",
        "url": "https://raw.githubusercontent.com/thiagorainmaker77/liar_dataset/master/train.tsv",
        "target_filename": "train.tsv",
        "target_subfolder": "liar",
        "format": "tsv"
    },
    "liar_valid": {
        "name": "LIAR Benchmark (Validation Split)",
        "reference": "Wang, W. Y. (2017). ACL 2017.",
        "license": "CC-BY-NC 4.0",
        "url": "https://raw.githubusercontent.com/thiagorainmaker77/liar_dataset/master/valid.tsv",
        "target_filename": "valid.tsv",
        "target_subfolder": "liar",
        "format": "tsv"
    },
    "liar_test": {
        "name": "LIAR Benchmark (Test Split)",
        "reference": "Wang, W. Y. (2017). ACL 2017.",
        "license": "CC-BY-NC 4.0",
        "url": "https://raw.githubusercontent.com/thiagorainmaker77/liar_dataset/master/test.tsv",
        "target_filename": "test.tsv",
        "target_subfolder": "liar",
        "format": "tsv"
    }
}

def calculate_sha256(filepath):
    sha256 = hashlib.sha256()
    with open(filepath, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            sha256.update(chunk)
    return sha256.hexdigest()

def download_file(url, destination_path):
    print(f"[*] Downloading from: {url}")
    print(f"    Destination: {destination_path}")
    
    headers = {"User-Agent": "TrustShield-Academic-Research/1.0 (NLP Capstone)"}
    req = urllib.request.Request(url, headers=headers)
    
    with urllib.request.urlopen(req, timeout=30) as response, open(destination_path, "wb") as out_file:
        total_size = int(response.headers.get("content-length", 0))
        downloaded = 0
        chunk_size = 1024 * 64
        
        while True:
            chunk = response.read(chunk_size)
            if not chunk:
                break
            out_file.write(chunk)
            downloaded += len(chunk)
            if total_size > 0:
                percent = (downloaded / total_size) * 100
                sys.stdout.write(f"\r    Progress: {downloaded / (1024*1024):.2f}MB / {total_size / (1024*1024):.2f}MB ({percent:.1f}%)")
                sys.stdout.flush()
        print("\n[+] Download completed successfully.")

def download_all_text_datasets():
    os.makedirs(RAW_TEXT_DIR, exist_ok=True)
    os.makedirs(METADATA_DIR, exist_ok=True)
    
    metadata_records = []
    
    for key, cfg in DATASETS_CONFIG.items():
        dest_dir = os.path.join(RAW_TEXT_DIR, cfg["target_subfolder"])
        os.makedirs(dest_dir, exist_ok=True)
        dest_path = os.path.join(dest_dir, cfg["target_filename"])
        
        print(f"\n=======================================================")
        print(f"Dataset: {cfg['name']}")
        print(f"Reference: {cfg['reference']}")
        print(f"=======================================================")
        
        if os.path.exists(dest_path) and os.path.getsize(dest_path) > 1000:
            print(f"[i] File already exists ({os.path.getsize(dest_path):,} bytes). Verifying...")
        else:
            try:
                download_file(cfg["url"], dest_path)
            except Exception as e:
                print(f"[!] Error downloading {cfg['name']}: {e}")
                continue
                
        file_size = os.path.getsize(dest_path)
        sha256_hash = calculate_sha256(dest_path)
        
        # Verify and count records
        record_count = 0
        columns = []
        try:
            if cfg["format"] == "csv":
                df = pd.read_csv(dest_path)
                record_count = len(df)
                columns = list(df.columns)
            elif cfg["format"] == "tsv":
                df = pd.read_csv(dest_path, sep="\t", header=None)
                record_count = len(df)
                columns = [f"col_{i}" for i in range(len(df.columns))]
        except Exception as e:
            print(f"[!] Warning reading dataset records: {e}")
            
        print(f"[+] Verified: {record_count:,} records | Size: {file_size / (1024*1024):.2f} MB | SHA-256: {sha256_hash[:12]}...")
        
        metadata_records.append({
            "key": key,
            "name": cfg["name"],
            "reference": cfg["reference"],
            "license": cfg["license"],
            "source_url": cfg["url"],
            "local_path": os.path.relpath(dest_path, PROJECT_ROOT),
            "file_size_bytes": file_size,
            "sha256": sha256_hash,
            "record_count": record_count,
            "columns": columns,
            "downloaded_at": datetime.now().isoformat()
        })
        
    meta_path = os.path.join(METADATA_DIR, "text_datasets_metadata.json")
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(metadata_records, f, indent=2)
    print(f"\n[+] Saved complete text dataset acquisition metadata to {meta_path}")

if __name__ == "__main__":
    download_all_text_datasets()
