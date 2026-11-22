#!/usr/bin/env python3
"""
TrustShield Data Preprocessing Pipeline - Image Deepfake Modality
Validates facial images, verifies integrity, dimensions, and produces
reproducible stratified train/val/test splits for computer vision training.
"""

import os
import glob
import json
import pandas as pd
from PIL import Image
from sklearn.model_selection import train_test_split

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
RAW_IMAGE_DIR = os.path.join(PROJECT_ROOT, "data", "raw", "images")
SPLITS_DIR = os.path.join(PROJECT_ROOT, "data", "splits")
METADATA_DIR = os.path.join(PROJECT_ROOT, "data", "metadata")

def validate_and_prepare_image_splits():
    os.makedirs(SPLITS_DIR, exist_ok=True)
    os.makedirs(METADATA_DIR, exist_ok=True)
    
    real_images = glob.glob(os.path.join(RAW_IMAGE_DIR, "real", "*.jpg"))
    fake_images = glob.glob(os.path.join(RAW_IMAGE_DIR, "fake", "*.jpg"))
    
    print("=======================================================")
    print("Deepfake Image Dataset Preparation & Validation")
    print(f"Found on disk: {len(real_images)} Real | {len(fake_images)} Fake")
    print("=======================================================")
    
    if len(real_images) == 0 or len(fake_images) == 0:
        raise RuntimeError("Image dataset missing or incomplete. Run download_image_datasets.py first!")
        
    records = []
    
    # Process Real Images (Label: 0 = Authentic, 1 = Fake/Manipulated)
    # Binary labeling convention: 0: Authentic / Real, 1: Manipulated / Fake
    for img_path in real_images:
        try:
            with Image.open(img_path) as img:
                w, h = img.size
                if w < 64 or h < 64:
                    continue
                records.append({
                    "image_path": os.path.relpath(img_path, PROJECT_ROOT).replace("\\", "/"),
                    "label": 0,
                    "label_name": "AUTHENTIC",
                    "width": w,
                    "height": h,
                    "aspect_ratio": round(w / h, 2)
                })
        except Exception:
            continue
            
    # Process Fake Images
    for img_path in fake_images:
        try:
            with Image.open(img_path) as img:
                w, h = img.size
                if w < 64 or h < 64:
                    continue
                records.append({
                    "image_path": os.path.relpath(img_path, PROJECT_ROOT).replace("\\", "/"),
                    "label": 1,
                    "label_name": "MANIPULATED",
                    "width": w,
                    "height": h,
                    "aspect_ratio": round(w / h, 2)
                })
        except Exception:
            continue
            
    df = pd.DataFrame(records)
    print(f"[+] Total Validated Images: {len(df):,}")
    print(f"    Authentic:   {len(df[df['label'] == 0]):,}")
    print(f"    Manipulated: {len(df[df['label'] == 1]):,}")
    
    # 70/15/15 Stratified Split
    RANDOM_SEED = 42
    train_df, temp_df = train_test_split(
        df, test_size=0.30, random_state=RANDOM_SEED, stratify=df["label"]
    )
    val_df, test_df = train_test_split(
        temp_df, test_size=0.50, random_state=RANDOM_SEED, stratify=temp_df["label"]
    )
    
    train_path = os.path.join(SPLITS_DIR, "image_train.csv")
    val_path = os.path.join(SPLITS_DIR, "image_val.csv")
    test_path = os.path.join(SPLITS_DIR, "image_test.csv")
    
    train_df.to_csv(train_path, index=False)
    val_df.to_csv(val_path, index=False)
    test_df.to_csv(test_path, index=False)
    
    print("\n[+] Reproducible Image Splits Generated:")
    print(f"    Train:      {len(train_df):,} images ({len(train_df)/len(df)*100:.1f}%) -> {train_path}")
    print(f"    Validation: {len(val_df):,} images ({len(val_df)/len(df)*100:.1f}%) -> {val_path}")
    print(f"    Test:       {len(test_df):,} images ({len(test_df)/len(df)*100:.1f}%) -> {test_path}")
    
    split_meta = {
        "random_seed": int(RANDOM_SEED),
        "split_ratio": {"train": 0.70, "val": 0.15, "test": 0.15},
        "stratified_by": "label",
        "total_images": int(len(df)),
        "train_images": int(len(train_df)),
        "val_images": int(len(val_df)),
        "test_images": int(len(test_df)),
        "train_distribution": {str(k): int(v) for k, v in train_df["label_name"].value_counts().items()},
        "val_distribution": {str(k): int(v) for k, v in val_df["label_name"].value_counts().items()},
        "test_distribution": {str(k): int(v) for k, v in test_df["label_name"].value_counts().items()}
    }
    
    meta_path = os.path.join(METADATA_DIR, "image_splits_metadata.json")
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(split_meta, f, indent=2)
    print(f"[+] Image splits metadata saved to {meta_path}")

if __name__ == "__main__":
    validate_and_prepare_image_splits()
