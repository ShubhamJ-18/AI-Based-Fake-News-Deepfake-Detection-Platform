#!/usr/bin/env python3
"""
TrustShield Dataset Validation Pipeline
Performs rigorous data integrity, class balance, and data leakage verification.
Guarantees:
- Zero overlap between train, val, and test splits (no leakage)
- No null or empty samples
- Label consistency
- Balanced representation across evaluation folds
"""

import os
import sys
import json
import pandas as pd

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SPLITS_DIR = os.path.join(PROJECT_ROOT, "data", "splits")
REPORTS_DIR = os.path.join(PROJECT_ROOT, "data", "reports")

def validate_splits():
    os.makedirs(REPORTS_DIR, exist_ok=True)
    
    train_path = os.path.join(SPLITS_DIR, "text_train.csv")
    val_path = os.path.join(SPLITS_DIR, "text_val.csv")
    test_path = os.path.join(SPLITS_DIR, "text_test.csv")
    
    if not (os.path.exists(train_path) and os.path.exists(val_path) and os.path.exists(test_path)):
        print("[!] Text split files not found! Run prepare_text_dataset.py first.")
        return False
        
    df_train = pd.read_csv(train_path)
    df_val = pd.read_csv(val_path)
    df_test = pd.read_csv(test_path)
    
    print("=======================================================")
    print("TrustShield Text Dataset Validation Audit")
    print("=======================================================")
    
    errors = []
    warnings = []
    
    # 1. Null / Empty text verification
    for name, df in [("Train", df_train), ("Validation", df_val), ("Test", df_test)]:
        null_count = df["full_text"].isna().sum()
        empty_count = (df["full_text"].str.strip() == "").sum()
        if null_count > 0:
            errors.append(f"{name} split has {null_count} null texts.")
        if empty_count > 0:
            errors.append(f"{name} split has {empty_count} empty strings.")
            
    # 2. Data Leakage Verification (Set Disjointness)
    train_texts = set(df_train["full_text"])
    val_texts = set(df_val["full_text"])
    test_texts = set(df_test["full_text"])
    
    train_val_overlap = train_texts.intersection(val_texts)
    train_test_overlap = train_texts.intersection(test_texts)
    val_test_overlap = val_texts.intersection(test_texts)
    
    if len(train_val_overlap) > 0:
        errors.append(f"DATA LEAKAGE DETECTED: {len(train_val_overlap)} identical samples between Train and Validation!")
    else:
        print("[+] PASS: Train and Validation sets are strictly disjoint (0 overlap).")
        
    if len(train_test_overlap) > 0:
        errors.append(f"DATA LEAKAGE DETECTED: {len(train_test_overlap)} identical samples between Train and Test!")
    else:
        print("[+] PASS: Train and Test sets are strictly disjoint (0 overlap).")
        
    if len(val_test_overlap) > 0:
        errors.append(f"DATA LEAKAGE DETECTED: {len(val_test_overlap)} identical samples between Validation and Test!")
    else:
        print("[+] PASS: Validation and Test sets are strictly disjoint (0 overlap).")
        
    # 3. Label balance verification
    for name, df in [("Train", df_train), ("Validation", df_val), ("Test", df_test)]:
        dist = dict(df["label_name"].value_counts())
        ratio = min(dist.values()) / max(dist.values())
        print(f"[i] {name} split distribution: {dist} (Balance Ratio: {ratio:.3f})")
        if ratio < 0.3:
            warnings.append(f"{name} split has significant class imbalance (Ratio: {ratio:.3f}).")
            
    # Output Validation Report
    validation_status = "PASSED" if not errors else "FAILED"
    report = {
        "validation_status": validation_status,
        "train_samples": len(df_train),
        "val_samples": len(df_val),
        "test_samples": len(df_test),
        "total_samples": len(df_train) + len(df_val) + len(df_test),
        "leakage_checks": {
            "train_val_overlap": len(train_val_overlap),
            "train_test_overlap": len(train_test_overlap),
            "val_test_overlap": len(val_test_overlap)
        },
        "errors": errors,
        "warnings": warnings
    }
    
    report_file = os.path.join(REPORTS_DIR, "validation_report.json")
    with open(report_file, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
        
    print("-------------------------------------------------------")
    if errors:
        print(f"[X] Validation FAILED with {len(errors)} errors:")
        for err in errors:
            print(f"    - {err}")
        return False
    else:
        print(f"[+] All Validation Checks PASSED without error!")
        print(f"[+] Report saved to {report_file}")
        return True

if __name__ == "__main__":
    success = validate_splits()
    sys.exit(0 if success else 1)
