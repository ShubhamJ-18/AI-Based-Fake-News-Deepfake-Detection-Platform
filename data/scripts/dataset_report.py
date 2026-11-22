#!/usr/bin/env python3
"""
TrustShield Dataset Report Generator
Produces comprehensive academic analysis reports, descriptive statistics,
machine-readable metrics (JSON, CSV), and publication-quality visualization charts.
"""

import os
import json
import pandas as pd
import numpy as np
import matplotlib
matplotlib.use("Agg")  # Non-interactive backend
import matplotlib.pyplot as plt
import seaborn as sns

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PROCESSED_DIR = os.path.join(PROJECT_ROOT, "data", "processed")
SPLITS_DIR = os.path.join(PROJECT_ROOT, "data", "splits")
REPORTS_DIR = os.path.join(PROJECT_ROOT, "data", "reports")

sns.set_theme(style="whitegrid", palette="muted")

def generate_reports():
    os.makedirs(REPORTS_DIR, exist_ok=True)
    
    print("=======================================================")
    print("Generating Academic Dataset Intelligence Reports")
    print("=======================================================")
    
    text_processed_path = os.path.join(PROCESSED_DIR, "clean_news_dataset.csv")
    if not os.path.exists(text_processed_path):
        print(f"[!] Processed dataset not found at {text_processed_path}")
        return
        
    df_text = pd.read_csv(text_processed_path)
    
    # 1. Text Corpus Descriptive Statistics
    word_counts = df_text["word_count"]
    text_stats = {
        "modality": "Text (News NLP)",
        "total_records": int(len(df_text)),
        "class_counts": {str(k): int(v) for k, v in df_text["label_name"].value_counts().items()},
        "source_counts": {str(k): int(v) for k, v in df_text["source_dataset"].value_counts().items()},
        "word_count_metrics": {
            "mean": float(word_counts.mean()),
            "std": float(word_counts.std()),
            "median": float(word_counts.median()),
            "min": int(word_counts.min()),
            "max": int(word_counts.max()),
            "quantile_25": float(word_counts.quantile(0.25)),
            "quantile_75": float(word_counts.quantile(0.75)),
            "quantile_95": float(word_counts.quantile(0.95))
        }
    }
    
    # 2. Image Corpus Descriptive Statistics
    image_stats = {}
    image_train_path = os.path.join(SPLITS_DIR, "image_train.csv")
    if os.path.exists(image_train_path):
        df_img_train = pd.read_csv(image_train_path)
        df_img_val = pd.read_csv(os.path.join(SPLITS_DIR, "image_val.csv"))
        df_img_test = pd.read_csv(os.path.join(SPLITS_DIR, "image_test.csv"))
        df_img_all = pd.concat([df_img_train, df_img_val, df_img_test], ignore_index=True)
        
        image_stats = {
            "modality": "Image (Deepfake Vision)",
            "total_images": int(len(df_img_all)),
            "train_images": int(len(df_img_train)),
            "val_images": int(len(df_img_val)),
            "test_images": int(len(df_img_test)),
            "class_counts": {str(k): int(v) for k, v in df_img_all["label_name"].value_counts().items()},
            "resolution": "224x224 RGB"
        }
        
    # Combine full report
    full_report = {
        "report_title": "TrustShield Academic Dataset Audit & Quality Analysis",
        "generated_at": pd.Timestamp.now().isoformat(),
        "text_modality": text_stats,
        "image_modality": image_stats
    }
    
    json_path = os.path.join(REPORTS_DIR, "dataset_summary_report.json")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(full_report, f, indent=2)
    print(f"[+] Saved JSON dataset report: {json_path}")
    
    # Save CSV metrics table
    metrics_rows = [
        {"Modality": "Text", "Metric": "Total Samples", "Value": text_stats["total_records"]},
        {"Modality": "Text", "Metric": "Fake Samples", "Value": text_stats["class_counts"].get("FAKE", 0)},
        {"Modality": "Text", "Metric": "Real Samples", "Value": text_stats["class_counts"].get("REAL", 0)},
        {"Modality": "Text", "Metric": "Mean Word Count", "Value": round(text_stats["word_count_metrics"]["mean"], 1)},
        {"Modality": "Text", "Metric": "Median Word Count", "Value": round(text_stats["word_count_metrics"]["median"], 1)},
    ]
    if image_stats:
        metrics_rows.extend([
            {"Modality": "Vision", "Metric": "Total Images", "Value": image_stats["total_images"]},
            {"Modality": "Vision", "Metric": "Authentic Images", "Value": image_stats["class_counts"].get("AUTHENTIC", 0)},
            {"Modality": "Vision", "Metric": "Manipulated Images", "Value": image_stats["class_counts"].get("MANIPULATED", 0)},
        ])
    df_metrics = pd.DataFrame(metrics_rows)
    csv_path = os.path.join(REPORTS_DIR, "dataset_metrics_table.csv")
    df_metrics.to_csv(csv_path, index=False)
    print(f"[+] Saved CSV metrics table: {csv_path}")
    
    # 3. Visualizations
    # Chart 1: Text Class Distribution
    fig, ax = plt.subplots(figsize=(6, 4), dpi=150)
    sns.countplot(data=df_text, x="label_name", palette=["#2563eb", "#dc2626"], ax=ax)
    ax.set_title("NLP Modality: Verified Label Distribution", fontsize=12, fontweight="bold")
    ax.set_xlabel("Label")
    ax.set_ylabel("Number of Articles")
    for p in ax.patches:
        ax.annotate(f"{int(p.get_height()):,}", (p.get_x() + p.get_width() / 2., p.get_height() / 2),
                    ha="center", va="center", color="white", fontweight="bold")
    plt.tight_layout()
    chart1_path = os.path.join(REPORTS_DIR, "text_class_distribution.png")
    plt.savefig(chart1_path)
    plt.close()
    
    # Chart 2: Word Count Distribution (clipped at 95th percentile for clarity)
    fig, ax = plt.subplots(figsize=(7, 4), dpi=150)
    p95 = word_counts.quantile(0.95)
    sns.histplot(word_counts[word_counts <= p95], bins=40, kde=True, color="#4f46e5", ax=ax)
    ax.set_title("Article Word Length Distribution (≤ 95th Percentile)", fontsize=12, fontweight="bold")
    ax.set_xlabel("Word Count")
    ax.set_ylabel("Frequency")
    plt.tight_layout()
    chart2_path = os.path.join(REPORTS_DIR, "text_length_distribution.png")
    plt.savefig(chart2_path)
    plt.close()
    
    # Chart 3: Image Class Distribution
    if image_stats:
        fig, ax = plt.subplots(figsize=(6, 4), dpi=150)
        sns.countplot(data=df_img_all, x="label_name", palette=["#16a34a", "#dc2626"], ax=ax)
        ax.set_title("Vision Modality: Authentic vs. Manipulated Faces", fontsize=12, fontweight="bold")
        ax.set_xlabel("Ground Truth Category")
        ax.set_ylabel("Number of Faces")
        for p in ax.patches:
            ax.annotate(f"{int(p.get_height()):,}", (p.get_x() + p.get_width() / 2., p.get_height() / 2),
                        ha="center", va="center", color="white", fontweight="bold")
        plt.tight_layout()
        chart3_path = os.path.join(REPORTS_DIR, "image_class_distribution.png")
        plt.savefig(chart3_path)
        plt.close()
        
    print(f"[+] Rendered visualization charts to {REPORTS_DIR}")

if __name__ == "__main__":
    generate_reports()
