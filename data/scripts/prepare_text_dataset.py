#!/usr/bin/env python3
"""
TrustShield Data Preprocessing Pipeline - Text Modality
Transforms raw news datasets into cleaned, validated, leakage-free splits.
Implements:
- Unicode normalization
- HTML stripping & whitespace standardization
- Missing value filtration
- Duplicate removal
- Formal label mapping (REAL vs FAKE)
- Reproducible stratified train/val/test splitting (70% / 15% / 15%)
"""

import os
import re
import html
import unicodedata
import json
import pandas as pd
from sklearn.model_selection import train_test_split

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
RAW_TEXT_DIR = os.path.join(PROJECT_ROOT, "data", "raw", "text")
PROCESSED_DIR = os.path.join(PROJECT_ROOT, "data", "processed")
SPLITS_DIR = os.path.join(PROJECT_ROOT, "data", "splits")
METADATA_DIR = os.path.join(PROJECT_ROOT, "data", "metadata")

def clean_text_content(text):
    if not isinstance(text, str):
        return ""
    # Unescape HTML entities
    text = html.unescape(text)
    # Remove HTML tags
    text = re.sub(r"<[^>]+>", " ", text)
    # Normalize Unicode characters
    text = unicodedata.normalize("NFKD", text)
    # Remove control characters
    text = re.sub(r"[\r\n\t]+", " ", text)
    # Normalize multiple spaces
    text = re.sub(r"\s+", " ", text).strip()
    return text

def process_mcintire_dataset():
    filepath = os.path.join(RAW_TEXT_DIR, "mcintire", "fake_or_real_news.csv")
    if not os.path.exists(filepath):
        print(f"[!] McIntire dataset not found at {filepath}")
        return None
        
    print(f"[*] Processing McIntire dataset: {filepath}")
    df = pd.read_csv(filepath)
    
    # Required columns: title, text, label
    df = df[["title", "text", "label"]].dropna()
    df["title"] = df["title"].apply(clean_text_content)
    df["text"] = df["text"].apply(clean_text_content)
    
    # Combined headline + body
    df["full_text"] = df["title"] + ". " + df["text"]
    
    # Label mapping: REAL -> 0, FAKE -> 1
    df["label"] = df["label"].str.strip().str.upper()
    df = df[df["label"].isin(["REAL", "FAKE"])]
    df["binary_label"] = df["label"].map({"REAL": 0, "FAKE": 1})
    df["label_name"] = df["label"]
    df["source_dataset"] = "McIntire"
    
    # Filter too-short texts (< 50 chars)
    df["char_len"] = df["full_text"].str.len()
    df["word_count"] = df["full_text"].str.split().str.len()
    df = df[df["word_count"] >= 15]
    
    # Remove duplicate texts
    initial_count = len(df)
    df = df.drop_duplicates(subset=["full_text"])
    print(f"[+] McIntire processed: {len(df):,} records (Dropped {initial_count - len(df)} duplicates/invalid).")
    return df[["full_text", "binary_label", "label_name", "word_count", "source_dataset"]]

def process_liar_dataset():
    """
    Processes LIAR benchmark splits with documented criteria:
    Real: 'true', 'mostly-true' -> 0
    Fake: 'false', 'pants-fire' -> 1
    Excluded from binary split to prevent label noise: 'half-true', 'barely-true'
    """
    liar_files = [
        ("train.tsv", "LIAR_train"),
        ("valid.tsv", "LIAR_valid"),
        ("test.tsv", "LIAR_test")
    ]
    
    liar_dfs = []
    for filename, split_name in liar_files:
        path = os.path.join(RAW_TEXT_DIR, "liar", filename)
        if not os.path.exists(path):
            continue
        df = pd.read_csv(path, sep="\t", header=None, on_bad_lines="skip")
        # Column 1 is label, Column 2 is statement
        df = df[[1, 2]].dropna()
        df.columns = ["raw_label", "statement"]
        df["statement"] = df["statement"].apply(clean_text_content)
        df["source_dataset"] = split_name
        liar_dfs.append(df)
        
    if not liar_dfs:
        print("[!] No LIAR files found.")
        return None
        
    df_liar = pd.concat(liar_dfs, ignore_index=True)
    df_liar["raw_label"] = df_liar["raw_label"].str.strip().str.lower()
    
    # Filter unambiguous labels for binary training
    binary_mapping = {
        "true": 0,
        "mostly-true": 0,
        "false": 1,
        "pants-fire": 1
    }
    
    df_binary = df_liar[df_liar["raw_label"].isin(binary_mapping.keys())].copy()
    df_binary["binary_label"] = df_binary["raw_label"].map(binary_mapping)
    df_binary["label_name"] = df_binary["binary_label"].map({0: "REAL", 1: "FAKE"})
    df_binary["full_text"] = df_binary["statement"]
    df_binary["word_count"] = df_binary["full_text"].str.split().str.len()
    df_binary = df_binary[df_binary["word_count"] >= 5]
    df_binary = df_binary.drop_duplicates(subset=["full_text"])
    
    print(f"[+] LIAR processed: {len(df_binary):,} verified binary records.")
    return df_binary[["full_text", "binary_label", "label_name", "word_count", "source_dataset"]]

def build_processed_dataset_and_splits():
    os.makedirs(PROCESSED_DIR, exist_ok=True)
    os.makedirs(SPLITS_DIR, exist_ok=True)
    os.makedirs(METADATA_DIR, exist_ok=True)
    
    dfs = []
    mcintire_df = process_mcintire_dataset()
    if mcintire_df is not None:
        dfs.append(mcintire_df)
        
    liar_df = process_liar_dataset()
    if liar_df is not None:
        dfs.append(liar_df)
        
    if not dfs:
        raise RuntimeError("No text datasets could be processed! Ensure data is downloaded first.")
        
    full_df = pd.concat(dfs, ignore_index=True)
    full_df = full_df.drop_duplicates(subset=["full_text"]).reset_index(drop=True)
    
    processed_path = os.path.join(PROCESSED_DIR, "clean_news_dataset.csv")
    full_df.to_csv(processed_path, index=False)
    print(f"\n[+] Total Unified Corpus: {len(full_df):,} records")
    print(f"    Class Distribution: {dict(full_df['label_name'].value_counts())}")
    print(f"    Source Distribution: {dict(full_df['source_dataset'].value_counts())}")
    print(f"    Saved processed dataset to: {processed_path}")
    
    # 70% Train, 15% Validation, 15% Test (Stratified, Fixed Seed 42)
    RANDOM_SEED = 42
    train_df, temp_df = train_test_split(
        full_df, test_size=0.30, random_state=RANDOM_SEED, stratify=full_df["binary_label"]
    )
    val_df, test_df = train_test_split(
        temp_df, test_size=0.50, random_state=RANDOM_SEED, stratify=temp_df["binary_label"]
    )
    
    train_path = os.path.join(SPLITS_DIR, "text_train.csv")
    val_path = os.path.join(SPLITS_DIR, "text_val.csv")
    test_path = os.path.join(SPLITS_DIR, "text_test.csv")
    
    train_df.to_csv(train_path, index=False)
    val_df.to_csv(val_path, index=False)
    test_df.to_csv(test_path, index=False)
    
    print("\n[+] Reproducible Splits Generated:")
    print(f"    Train:      {len(train_df):,} samples ({len(train_df)/len(full_df)*100:.1f}%) -> {train_path}")
    print(f"    Validation: {len(val_df):,} samples ({len(val_df)/len(full_df)*100:.1f}%) -> {val_path}")
    print(f"    Test:       {len(test_df):,} samples ({len(test_df)/len(full_df)*100:.1f}%) -> {test_path}")
    
    # Save split metadata
    split_meta = {
        "random_seed": int(RANDOM_SEED),
        "split_ratio": {"train": 0.70, "val": 0.15, "test": 0.15},
        "stratified_by": "binary_label",
        "total_samples": int(len(full_df)),
        "train_samples": int(len(train_df)),
        "val_samples": int(len(val_df)),
        "test_samples": int(len(test_df)),
        "train_distribution": {str(k): int(v) for k, v in train_df["label_name"].value_counts().items()},
        "val_distribution": {str(k): int(v) for k, v in val_df["label_name"].value_counts().items()},
        "test_distribution": {str(k): int(v) for k, v in test_df["label_name"].value_counts().items()}
    }
    
    meta_path = os.path.join(METADATA_DIR, "text_splits_metadata.json")
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(split_meta, f, indent=2)
    print(f"[+] Splits metadata saved to {meta_path}")

if __name__ == "__main__":
    build_processed_dataset_and_splits()
