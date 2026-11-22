#!/usr/bin/env python3
"""
TrustShield Master NLP Training & Evaluation Pipeline
Trains and evaluates three distinct NLP model families on the verified dataset:
1. TF-IDF + Balanced Logistic Regression (L2 regularization)
2. TF-IDF + Linear Support Vector Machine (with CalibratedClassifierCV)
3. TF-IDF + Multinomial Naive Bayes (Laplace smoothing)

Extracts genuine feature weights for explainable AI attribution.
Produces publication-quality confusion matrices, ROC curves, and performance tables.
"""

import os
import sys
import json
import pickle
import time
import pandas as pd
import numpy as np

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.calibration import CalibratedClassifierCV
from sklearn.naive_bayes import MultinomialNB
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, confusion_matrix, classification_report, roc_curve
)

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SPLITS_DIR = os.path.join(PROJECT_ROOT, "data", "splits")
RESULTS_DIR = os.path.join(PROJECT_ROOT, "results")
ML_MODELS_DIR = os.path.join(PROJECT_ROOT, "ml_service", "models")
LEGACY_MODELS_DIR = os.path.join(PROJECT_ROOT, "ml", "models")

sns.set_theme(style="whitegrid")

def train_and_evaluate_nlp():
    os.makedirs(RESULTS_DIR, exist_ok=True)
    os.makedirs(ML_MODELS_DIR, exist_ok=True)
    os.makedirs(LEGACY_MODELS_DIR, exist_ok=True)
    
    train_path = os.path.join(SPLITS_DIR, "text_train.csv")
    val_path = os.path.join(SPLITS_DIR, "text_val.csv")
    test_path = os.path.join(SPLITS_DIR, "text_test.csv")
    
    print("=================================================================")
    print("TrustShield NLP Modality: Master Model Training & Benchmark")
    print("=================================================================")
    
    df_train = pd.read_csv(train_path)
    df_val = pd.read_csv(val_path)
    df_test = pd.read_csv(test_path)
    
    X_train_raw = df_train["full_text"].values
    y_train = df_train["binary_label"].values
    
    X_val_raw = df_val["full_text"].values
    y_val = df_val["binary_label"].values
    
    X_test_raw = df_test["full_text"].values
    y_test = df_test["binary_label"].values
    
    print(f"[*] Train set: {len(X_train_raw):,} samples | Val set: {len(X_val_raw):,} | Test set: {len(X_test_raw):,}")
    
    # 1. Feature Extraction: N-gram TF-IDF Vectorizer
    # Unigrams and Bigrams, sublinear TF scaling, max 10,000 features
    print("[*] Fitting TF-IDF Vectorizer (1-2 N-grams, max 10,000 features)...")
    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        max_features=10000,
        sublinear_tf=True,
        stop_words="english",
        min_df=3
    )
    
    start_time = time.time()
    X_train = vectorizer.fit_transform(X_train_raw)
    vec_time = time.time() - start_time
    X_val = vectorizer.transform(X_val_raw)
    X_test = vectorizer.transform(X_test_raw)
    print(f"[+] Vectorization complete in {vec_time:.2f}s. Vocabulary size: {len(vectorizer.vocabulary_):,}")
    
    models = {
        "LogisticRegression": LogisticRegression(C=1.5, class_weight="balanced", max_iter=1000, random_state=42),
        "CalibratedLinearSVM": CalibratedClassifierCV(LinearSVC(C=1.0, class_weight="balanced", random_state=42, max_iter=2000), cv=3),
        "MultinomialNB": MultinomialNB(alpha=0.5)
    }
    
    experiments = {}
    roc_data = {}
    best_f1 = 0.0
    best_model_name = ""
    best_model_obj = None
    
    for name, model in models.items():
        print(f"\n---> Training: {name}...")
        t0 = time.time()
        model.fit(X_train, y_train)
        train_duration = time.time() - t0
        
        # Test evaluation
        y_pred = model.predict(X_test)
        
        # Predict probability for ROC-AUC
        if hasattr(model, "predict_proba"):
            y_proba = model.predict_proba(X_test)[:, 1]
        elif hasattr(model, "decision_function"):
            y_proba = model.decision_function(X_test)
        else:
            y_proba = y_pred
            
        acc = float(accuracy_score(y_test, y_pred))
        prec = float(precision_score(y_test, y_pred, zero_division=0))
        rec = float(recall_score(y_test, y_pred, zero_division=0))
        f1 = float(f1_score(y_test, y_pred, zero_division=0))
        roc_auc = float(roc_auc_score(y_test, y_proba))
        cm = confusion_matrix(y_test, y_pred).tolist()
        
        print(f"    [+] Test Accuracy:  {acc*100:.2f}%")
        print(f"    [+] Test Precision: {prec*100:.2f}%")
        print(f"    [+] Test Recall:    {rec*100:.2f}%")
        print(f"    [+] Test F1-Score:  {f1*100:.2f}%")
        print(f"    [+] Test ROC-AUC:   {roc_auc:.4f}")
        print(f"    [+] Train Duration: {train_duration:.2f}s")
        
        experiments[name] = {
            "model_name": name,
            "accuracy": acc,
            "precision": prec,
            "recall": rec,
            "f1_score": f1,
            "roc_auc": roc_auc,
            "confusion_matrix": cm,
            "training_duration_seconds": round(train_duration, 3)
        }
        
        fpr, tpr, _ = roc_curve(y_test, y_proba)
        roc_data[name] = {"fpr": fpr.tolist(), "tpr": tpr.tolist(), "auc": roc_auc}
        
        if f1 > best_f1:
            best_f1 = f1
            best_model_name = name
            best_model_obj = model
            
    print(f"\n=================================================================")
    print(f"[*] Best Performing NLP Model: {best_model_name} (F1: {best_f1*100:.2f}%)")
    print(f"=================================================================")
    
    # 2. Extract Feature Importance for Explainability
    # For Logistic Regression, coefficients directly reflect log-odds contribution
    feature_names = np.array(vectorizer.get_feature_names_out())
    lr_model = models["LogisticRegression"]
    coefs = lr_model.coef_[0]
    
    top_fake_idx = np.argsort(coefs)[-30:][::-1]
    top_real_idx = np.argsort(coefs)[:30]
    
    top_fake_keywords = {feature_names[i]: float(coefs[i]) for i in top_fake_idx}
    top_real_keywords = {feature_names[i]: float(coefs[i]) for i in top_real_idx}
    
    explainability_artifacts = {
        "top_fake_markers": top_fake_keywords,
        "top_real_markers": top_real_keywords
    }
    
    # 3. Save Production Artifacts
    # Save Vectorizer
    vec_path = os.path.join(ML_MODELS_DIR, "text_vectorizer.pkl")
    with open(vec_path, "wb") as f:
        pickle.dump(vectorizer, f)
    # Also save to legacy location for backward compatibility
    with open(os.path.join(LEGACY_MODELS_DIR, "vectorizer.pkl"), "wb") as f:
        pickle.dump(vectorizer, f)
        
    # Save Best Model
    model_path = os.path.join(ML_MODELS_DIR, "text_classifier.pkl")
    with open(model_path, "wb") as f:
        pickle.dump(best_model_obj, f)
    with open(os.path.join(LEGACY_MODELS_DIR, "nlp_classifier.pkl"), "wb") as f:
        pickle.dump(best_model_obj, f)
        
    # Save Explainability Artifacts
    explain_path = os.path.join(ML_MODELS_DIR, "text_feature_importance.json")
    with open(explain_path, "w", encoding="utf-8") as f:
        json.dump(explainability_artifacts, f, indent=2)
        
    # Save Model Metadata
    model_metadata = {
        "model_name": best_model_name,
        "modality": "Text",
        "framework": "Scikit-Learn",
        "vectorizer": "TfidfVectorizer(ngram_range=(1, 2), max_features=10000)",
        "dataset_name": "Unified McIntire & LIAR Benchmark",
        "training_samples": len(X_train_raw),
        "test_samples": len(X_test_raw),
        "evaluation": experiments[best_model_name],
        "trained_at": pd.Timestamp.now().isoformat(),
        "version": "v1.1.0-production"
    }
    meta_out = os.path.join(ML_MODELS_DIR, "text_model_metadata.json")
    with open(meta_out, "w", encoding="utf-8") as f:
        json.dump(model_metadata, f, indent=2)
        
    # 4. Save Comparative Experiments Table
    exp_summary_file = os.path.join(RESULTS_DIR, "text_model_experiments.json")
    with open(exp_summary_file, "w", encoding="utf-8") as f:
        json.dump(experiments, f, indent=2)
        
    table_rows = []
    for k, v in experiments.items():
        table_rows.append({
            "Algorithm": k,
            "Accuracy": f"{v['accuracy']*100:.2f}%",
            "Precision": f"{v['precision']*100:.2f}%",
            "Recall": f"{v['recall']*100:.2f}%",
            "F1-Score": f"{v['f1_score']*100:.2f}%",
            "ROC-AUC": f"{v['roc_auc']:.4f}",
            "Training Time (s)": v['training_duration_seconds']
        })
    df_table = pd.DataFrame(table_rows)
    df_table.to_csv(os.path.join(RESULTS_DIR, "text_comparison_table.csv"), index=False)
    print(f"\n[+] Saved comparative experiment table to {RESULTS_DIR}/text_comparison_table.csv")
    
    # 5. Visualizations
    # Figure 1: Confusion Matrix for Best Model
    fig, ax = plt.subplots(figsize=(5, 4), dpi=150)
    cm_arr = np.array(experiments[best_model_name]["confusion_matrix"])
    sns.heatmap(cm_arr, annot=True, fmt=",d", cmap="Blues", cbar=False,
                xticklabels=["REAL", "FAKE"], yticklabels=["REAL", "FAKE"], ax=ax)
    ax.set_title(f"Confusion Matrix: {best_model_name}\n(Test N = {len(y_test):,})", fontweight="bold")
    ax.set_xlabel("Predicted Label")
    ax.set_ylabel("Ground Truth Label")
    plt.tight_layout()
    plt.savefig(os.path.join(RESULTS_DIR, "text_confusion_matrix.png"))
    plt.close()
    
    # Figure 2: Comparative ROC Curves
    fig, ax = plt.subplots(figsize=(6, 5), dpi=150)
    for m_name, d in roc_data.items():
        ax.plot(d["fpr"], d["tpr"], label=f"{m_name} (AUC = {d['auc']:.3f})")
    ax.plot([0, 1], [0, 1], "k--", alpha=0.6, label="Random Guess (0.50)")
    ax.set_title("NLP Modality: Receiver Operating Characteristic (ROC)", fontweight="bold")
    ax.set_xlabel("False Positive Rate")
    ax.set_ylabel("True Positive Rate")
    ax.legend(loc="lower right")
    plt.tight_layout()
    plt.savefig(os.path.join(RESULTS_DIR, "text_roc_curve.png"))
    plt.close()
    
    print(f"[+] Rendered ROC Curve & Confusion Matrix plots in {RESULTS_DIR}")
    print("[+] Model artifacts saved successfully.")

if __name__ == "__main__":
    train_and_evaluate_nlp()
