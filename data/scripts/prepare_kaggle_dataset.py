#!/usr/bin/env python3
"""
TrustShield Phase 5: WELFake Kaggle Dataset Cleaning & Stratified Splitting Pipeline
Preprocesses raw WELFake news articles with reproducible rigor:
1. Reconciles missing titles and bodies (synthesizes headline + article text)
2. Removes corrupt, unparseable, or empty text records
3. Normalizes whitespace and unescapes HTML entities while preserving linguistic markers
4. Eliminates exact duplicate articles and conflicting-label redundancies
5. Applies standardized TrustShield label convention:
     REAL = 0, FAKE = 1  (derived from raw WELFake: label == 0 -> 1, label == 1 -> 0)
6. Performs stratified train (70%) / validation (15%) / test (15%) splitting (seed = 42)
7. Generates comprehensive split metadata:
     data/metadata/kaggle_splits_metadata.json
8. Saves clean dataset and verified splits:
     data/processed/kaggle_clean_dataset.csv
     data/splits/kaggle_train.csv
     data/splits/kaggle_val.csv
     data/splits/kaggle_test.csv
"""

import os
import sys
import re
import html
import json
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from datetime import datetime

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
RAW_FILE = os.path.join(PROJECT_ROOT, "data", "raw", "text", "kaggle_selected_dataset", "WELFake_Dataset.csv")
PROCESSED_DIR = os.path.join(PROJECT_ROOT, "data", "processed")
SPLITS_DIR = os.path.join(PROJECT_ROOT, "data", "splits")
METADATA_DIR = os.path.join(PROJECT_ROOT, "data", "metadata")

CLEAN_CSV_PATH = os.path.join(PROCESSED_DIR, "kaggle_clean_dataset.csv")
TRAIN_CSV_PATH = os.path.join(SPLITS_DIR, "kaggle_train.csv")
VAL_CSV_PATH = os.path.join(SPLITS_DIR, "kaggle_val.csv")
TEST_CSV_PATH = os.path.join(SPLITS_DIR, "kaggle_test.csv")
SPLITS_META_PATH = os.path.join(METADATA_DIR, "kaggle_splits_metadata.json")

RANDOM_SEED = 42

def clean_text_preserving_markers(text: str) -> str:
    """
    Normalizes text while preserving stylistic punctuation and emotional cues
    that serve as genuine linguistic features for deception detection.
    """
    if not isinstance(text, str):
        return ""
    
    # 1. Unescape HTML entities (&amp; -> &, &quot; -> ", etc.)
    text = html.unescape(text)
    
    # 2. Strip HTML tags if present (<br />, <p>, etc.)
    text = re.sub(r"<[^>]+>", " ", text)
    
    # 3. Normalize non-standard unicode spaces and quotes
    text = re.sub(r"[\u2018\u2019\u201a\u201b]", "'", text)
    text = re.sub(r"[\u201c\u201d\u201e\u201f]", '"', text)
    text = re.sub(r"[\u2013\u2014]", "-", text)
    
    # 4. Collapse excessive whitespace, tabs, and linebreaks
    text = re.sub(r"\s+", " ", text).strip()
    
    return text

def prepare_kaggle_dataset():
    os.makedirs(PROCESSED_DIR, exist_ok=True)
    os.makedirs(SPLITS_DIR, exist_ok=True)
    os.makedirs(METADATA_DIR, exist_ok=True)
    
    print("=" * 75)
    print("TrustShield Phase 5: WELFake Kaggle Dataset Cleaning & Splitting")
    print(f"Random Seed: {RANDOM_SEED} | Split Ratio: 70% Train / 15% Val / 15% Test")
    print("=" * 75)
    
    if not os.path.exists(RAW_FILE):
        print(f"[x] Error: Raw dataset missing at {RAW_FILE}")
        sys.exit(1)
        
    print(f"[*] Reading raw file: {RAW_FILE}")
    df_raw = pd.read_csv(RAW_FILE, dtype_backend="numpy_nullable")
    initial_rows = len(df_raw)
    print(f"[+] Loaded {initial_rows:,} raw records.")
    
    # 1. Ensure label is valid binary
    df = df_raw.dropna(subset=["label"]).copy()
    df["label"] = df["label"].astype(int)
    df = df[df["label"].isin([0, 1])]
    after_label_filter = len(df)
    
    # 2. Harmonize title and text
    print("[*] Harmonizing headlines and article texts...")
    df["title"] = df["title"].fillna("").astype(str)
    df["text"] = df["text"].fillna("").astype(str)
    
    # Filter out records where both title and text are blank
    df["clean_title"] = df["title"].apply(clean_text_preserving_markers)
    df["clean_text"] = df["text"].apply(clean_text_preserving_markers)
    
    # Combined full text representation
    df["full_text"] = df.apply(
        lambda r: f"{r['clean_title']}. {r['clean_text']}".strip() if r["clean_title"] and r["clean_text"]
        else (r["clean_title"] if r["clean_title"] else r["clean_text"]),
        axis=1
    )
    
    # Remove records where combined text is too short (< 20 characters)
    df = df[df["full_text"].str.len() >= 20].copy()
    after_length_filter = len(df)
    print(f"[+] Retained {after_length_filter:,} records with valid content length (>= 20 chars).")
    
    # 3. Deduplication
    print("[*] Executing deduplication...")
    # Check for identical full_text with conflicting labels
    label_conflict_mask = df.groupby("full_text")["label"].transform("nunique") > 1
    conflict_count = int(label_conflict_mask.sum())
    if conflict_count > 0:
        print(f"  [!] Dropping {conflict_count:,} records with ambiguous/conflicting labels for identical texts.")
        df = df[~label_conflict_mask].copy()
        
    # Drop exact duplicates, keeping first occurrence
    before_dedup = len(df)
    df = df.drop_duplicates(subset=["full_text"], keep="first").copy()
    duplicates_removed = before_dedup - len(df)
    print(f"[+] Removed {duplicates_removed:,} exact duplicate articles.")
    print(f"[+] Clean corpus size: {len(df):,} unique articles.")
    
    # 4. Standardize Label Mapping:
    # Raw WELFake (Verma et al. 2021): 0 = REAL, 1 = FAKE
    # TrustShield Standard: REAL = 0, FAKE = 1
    # Direct mapping: binary_label = raw_label
    print("[*] Applying standardized label mapping (REAL = 0, FAKE = 1)...")
    df["binary_label"] = df["label"].astype(int)
    df["verdict_str"] = df["binary_label"].map({0: "REAL", 1: "FAKE"})
    
    class_counts = df["binary_label"].value_counts().to_dict()
    real_count = int(class_counts.get(0, 0))
    fake_count = int(class_counts.get(1, 0))
    total_clean = len(df)
    print(f"  Final Class Distribution: {real_count:,} REAL ({real_count/total_clean*100:.2f}%) | {fake_count:,} FAKE ({fake_count/total_clean*100:.2f}%)")
    
    # Select columns for clean storage
    df_clean = df[["clean_title", "clean_text", "full_text", "binary_label", "verdict_str"]].copy()
    df_clean.rename(columns={"clean_title": "title", "clean_text": "body_text"}, inplace=True)
    
    # Save clean dataset
    print(f"[*] Saving master processed dataset to: {CLEAN_CSV_PATH}")
    df_clean.to_csv(CLEAN_CSV_PATH, index=False)
    
    # 5. Stratified Splitting: 70% Train, 15% Val, 15% Test
    print("[*] Performing stratified 70 / 15 / 15 splitting...")
    train_df, temp_df = train_test_split(
        df_clean,
        test_size=0.30,
        random_state=RANDOM_SEED,
        stratify=df_clean["binary_label"]
    )
    
    val_df, test_df = train_test_split(
        temp_df,
        test_size=0.50,
        random_state=RANDOM_SEED,
        stratify=temp_df["binary_label"]
    )
    
    # Verify split sizes
    print(f"  Training Split:   {len(train_df):,} samples ({len(train_df)/total_clean*100:.1f}%) | REAL: {(train_df['binary_label']==0).sum():,} | FAKE: {(train_df['binary_label']==1).sum():,}")
    print(f"  Validation Split: {len(val_df):,} samples ({len(val_df)/total_clean*100:.1f}%) | REAL: {(val_df['binary_label']==0).sum():,} | FAKE: {(val_df['binary_label']==1).sum():,}")
    print(f"  Testing Split:    {len(test_df):,} samples ({len(test_df)/total_clean*100:.1f}%) | REAL: {(test_df['binary_label']==0).sum():,} | FAKE: {(test_df['binary_label']==1).sum():,}")
    
    # Save splits
    train_df.to_csv(TRAIN_CSV_PATH, index=False)
    val_df.to_csv(VAL_CSV_PATH, index=False)
    test_df.to_csv(TEST_CSV_PATH, index=False)
    print(f"[+] Saved splits to {SPLITS_DIR}")
    
    # 6. Save Split Metadata
    splits_meta = {
        "dataset_name": "WELFake Benchmark (Cleaned & Stratified)",
        "source": "Kaggle saurabhshahane/fake-news-classification",
        "citation": "Verma et al. (IEEE TCSS, 2021)",
        "created_at": datetime.now().isoformat(),
        "random_seed": RANDOM_SEED,
        "initial_raw_rows": initial_rows,
        "clean_corpus_rows": total_clean,
        "rows_removed": initial_rows - total_clean,
        "deduplicated_count": duplicates_removed,
        "conflicting_labels_removed": conflict_count,
        "class_balance_overall": {
            "REAL_0": real_count,
            "FAKE_1": fake_count,
            "real_percentage": round(real_count / total_clean * 100, 2),
            "fake_percentage": round(fake_count / total_clean * 100, 2)
        },
        "splits": {
            "train": {
                "count": len(train_df),
                "real": int((train_df["binary_label"] == 0).sum()),
                "fake": int((train_df["binary_label"] == 1).sum()),
                "file": os.path.relpath(TRAIN_CSV_PATH, PROJECT_ROOT)
            },
            "validation": {
                "count": len(val_df),
                "real": int((val_df["binary_label"] == 0).sum()),
                "fake": int((val_df["binary_label"] == 1).sum()),
                "file": os.path.relpath(VAL_CSV_PATH, PROJECT_ROOT)
            },
            "test": {
                "count": len(test_df),
                "real": int((test_df["binary_label"] == 0).sum()),
                "fake": int((test_df["binary_label"] == 1).sum()),
                "file": os.path.relpath(TEST_CSV_PATH, PROJECT_ROOT)
            }
        },
        "label_mapping": {
            "REAL": 0,
            "FAKE": 1
        }
    }
    
    with open(SPLITS_META_PATH, "w", encoding="utf-8") as f:
        json.dump(splits_meta, f, indent=2)
    print(f"[+] Splits metadata saved: {SPLITS_META_PATH}")

if __name__ == "__main__":
    prepare_kaggle_dataset()
