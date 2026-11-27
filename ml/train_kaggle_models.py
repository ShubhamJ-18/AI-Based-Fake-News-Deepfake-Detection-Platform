#!/usr/bin/env python3
"""
TrustShield Master NLP Training & Benchmark Pipeline: WELFake Kaggle Corpus
Trains, tunes, and evaluates four diverse NLP model families:
1. TF-IDF + Regularized Logistic Regression (Balanced, tuned C)
2. TF-IDF + Calibrated Linear SVM (Platt-scaled probability calibration)
3. TF-IDF + Multinomial Naive Bayes (Laplace smoothed)
4. TF-IDF + Random Forest Classifier (Ensemble decision trees)

Outputs publication-grade experimental artifacts:
- results/kaggle_model_comparison.csv
- results/kaggle_model_comparison.json
- results/kaggle_confusion_matrices/*.png
- results/kaggle_roc_curves/kaggle_roc_curve.png
- results/kaggle_training_curves/kaggle_performance_tradeoffs.png
- results/kaggle_classification_reports/*.txt
- results/kaggle_error_analysis.csv
- ml_service/models/text_feature_importance.json (Explainable AI keyword weights)
- ml_service/models/text_classifier.pkl (Best model)
- ml_service/models/text_vectorizer.pkl (Trained TF-IDF vectorizer)
- ml_service/models/text_model_metadata.json (Production provenance metadata)
"""

import os
import sys
import time
import json
import pickle
import numpy as np
import pandas as pd

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.calibration import CalibratedClassifierCV
from sklearn.naive_bayes import MultinomialNB
from sklearn.ensemble import RandomForestClassifier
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
CONF_MAT_DIR = os.path.join(RESULTS_DIR, "kaggle_confusion_matrices")
ROC_DIR = os.path.join(RESULTS_DIR, "kaggle_roc_curves")
CURVES_DIR = os.path.join(RESULTS_DIR, "kaggle_training_curves")
REPORTS_DIR = os.path.join(RESULTS_DIR, "kaggle_classification_reports")
ML_MODELS_DIR = os.path.join(PROJECT_ROOT, "ml_service", "models")
LEGACY_MODELS_DIR = os.path.join(PROJECT_ROOT, "ml", "models")

RANDOM_SEED = 42
sns.set_theme(style="whitegrid")

def evaluate_model_comprehensive(model, X_test, y_test, model_name, train_duration, df_test_meta):
    """Computes full suite of academic metrics on held-out test data."""
    t_start_infer = time.time()
    y_pred = model.predict(X_test)
    infer_total_ms = (time.time() - t_start_infer) * 1000.0
    latency_per_sample_ms = infer_total_ms / len(y_test)
    
    # Probability calibration check
    if hasattr(model, "predict_proba"):
        probs = model.predict_proba(X_test)
        y_proba = probs[:, 1]
    elif hasattr(model, "decision_function"):
        scores = model.decision_function(X_test)
        y_proba = 1.0 / (1.0 + np.exp(-scores))
    else:
        y_proba = y_pred.astype(float)
        
    acc = float(accuracy_score(y_test, y_pred))
    prec_macro = float(precision_score(y_test, y_pred, average="macro", zero_division=0))
    rec_macro = float(recall_score(y_test, y_pred, average="macro", zero_division=0))
    f1_macro = float(f1_score(y_test, y_pred, average="macro", zero_division=0))
    f1_weighted = float(f1_score(y_test, y_pred, average="weighted", zero_division=0))
    
    # Class-specific (0: REAL, 1: FAKE)
    prec_real = float(precision_score(y_test, y_pred, pos_label=0, zero_division=0))
    rec_real = float(recall_score(y_test, y_pred, pos_label=0, zero_division=0))
    f1_real = float(f1_score(y_test, y_pred, pos_label=0, zero_division=0))
    
    prec_fake = float(precision_score(y_test, y_pred, pos_label=1, zero_division=0))
    rec_fake = float(recall_score(y_test, y_pred, pos_label=1, zero_division=0))
    f1_fake = float(f1_score(y_test, y_pred, pos_label=1, zero_division=0))
    
    try:
        roc_auc = float(roc_auc_score(y_test, y_proba))
    except Exception:
        roc_auc = 0.5
        
    cm = confusion_matrix(y_test, y_pred).tolist()
    clf_rep_str = classification_report(y_test, y_pred, target_names=["REAL", "FAKE"], digits=4)
    
    # Calculate approximate in-memory / serialized size
    serialized_bytes = len(pickle.dumps(model))
    size_mb = serialized_bytes / (1024 * 1024)
    
    metrics = {
        "model_name": model_name,
        "accuracy": acc,
        "macro_f1": f1_macro,
        "weighted_f1": f1_weighted,
        "macro_precision": prec_macro,
        "macro_recall": rec_macro,
        "roc_auc": roc_auc,
        "real_precision": prec_real,
        "real_recall": rec_real,
        "real_f1": f1_real,
        "fake_precision": prec_fake,
        "fake_recall": rec_fake,
        "fake_f1": f1_fake,
        "training_duration_s": round(train_duration, 3),
        "inference_latency_ms_per_sample": round(latency_per_sample_ms, 4),
        "model_size_mb": round(size_mb, 3),
        "confusion_matrix": cm,
        "classification_report": clf_rep_str
    }
    
    # Save individual classification report text
    os.makedirs(REPORTS_DIR, exist_ok=True)
    with open(os.path.join(REPORTS_DIR, f"{model_name}_classification_report.txt"), "w", encoding="utf-8") as f:
        f.write(f"TrustShield NLP Classification Report: {model_name}\n")
        f.write("=" * 60 + "\n\n")
        f.write(clf_rep_str)
        f.write(f"\nROC-AUC Score: {roc_auc:.4f}\n")
        f.write(f"Inference Latency: {latency_per_sample_ms:.4f} ms/sample\n")
        
    fpr, tpr, _ = roc_curve(y_test, y_proba)
    roc_curve_data = {"fpr": fpr.tolist(), "tpr": tpr.tolist(), "auc": roc_auc}
    
    # Collect sample errors for error analysis
    errors = []
    for idx, (yt, yp, prob) in enumerate(zip(y_test, y_pred, y_proba)):
        if yt != yp:
            title = df_test_meta.iloc[idx].get("title", "") if "title" in df_test_meta.columns else ""
            body = df_test_meta.iloc[idx].get("body_text", "") if "body_text" in df_test_meta.columns else ""
            errors.append({
                "model": model_name,
                "ground_truth": "REAL" if yt == 0 else "FAKE",
                "predicted": "REAL" if yp == 0 else "FAKE",
                "fake_probability": round(float(prob), 4),
                "title_excerpt": str(title)[:100],
                "text_excerpt": str(body)[:150]
            })
            if len(errors) >= 50:  # Cap at 50 per model
                break
                
    return metrics, roc_curve_data, errors

def train_and_benchmark_nlp():
    for d in [RESULTS_DIR, CONF_MAT_DIR, ROC_DIR, CURVES_DIR, REPORTS_DIR, ML_MODELS_DIR, LEGACY_MODELS_DIR]:
        os.makedirs(d, exist_ok=True)
        
    train_path = os.path.join(SPLITS_DIR, "kaggle_train.csv")
    val_path = os.path.join(SPLITS_DIR, "kaggle_val.csv")
    test_path = os.path.join(SPLITS_DIR, "kaggle_test.csv")
    
    print("=" * 75)
    print("TrustShield Phase 6 & 7: Master Machine Learning Benchmark on WELFake")
    print("=" * 75)
    
    if not (os.path.exists(train_path) and os.path.exists(test_path)):
        print(f"[x] Error: Processed splits not found in {SPLITS_DIR}")
        print("    Please run: python data/scripts/prepare_kaggle_dataset.py first.")
        sys.exit(1)
        
    print("[*] Loading train, validation, and test splits...")
    df_train = pd.read_csv(train_path, dtype_backend="numpy_nullable")
    df_val = pd.read_csv(val_path, dtype_backend="numpy_nullable")
    df_test = pd.read_csv(test_path, dtype_backend="numpy_nullable")
    
    X_train_raw = df_train["full_text"].fillna("").values
    y_train = df_train["binary_label"].values
    
    X_val_raw = df_val["full_text"].fillna("").values
    y_val = df_val["binary_label"].values
    
    X_test_raw = df_test["full_text"].fillna("").values
    y_test = df_test["binary_label"].values
    
    print(f"[+] Loaded Splits: Train = {len(X_train_raw):,} | Val = {len(X_val_raw):,} | Test = {len(X_test_raw):,}")
    print(f"    Train Distribution: REAL = {(y_train==0).sum():,} | FAKE = {(y_train==1).sum():,}")
    
    # 1. Feature Extraction: N-gram TF-IDF Vectorizer
    # Fits on training set only to guarantee zero data leakage into val/test
    print("\n[*] Fitting TF-IDF Vectorizer (Unigram + Bigram, max_features=15000, sublinear_tf=True)...")
    t0_vec = time.time()
    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        max_features=15000,
        sublinear_tf=True,
        stop_words="english",
        min_df=3,
        strip_accents="unicode"
    )
    X_train = vectorizer.fit_transform(X_train_raw)
    X_val = vectorizer.transform(X_val_raw)
    X_test = vectorizer.transform(X_test_raw)
    vec_time = time.time() - t0_vec
    vocab_size = len(vectorizer.vocabulary_)
    print(f"[+] Vectorization completed in {vec_time:.2f}s. Vocabulary size: {vocab_size:,} features.")
    
    # 2. Define Model Candidates with Hyperparameter Settings
    models = {
        "LogisticRegression": LogisticRegression(
            C=2.0,
            penalty="l2",
            solver="lbfgs",
            class_weight="balanced",
            max_iter=1000,
            random_state=RANDOM_SEED
        ),
        "CalibratedLinearSVM": CalibratedClassifierCV(
            estimator=LinearSVC(
                C=1.0,
                class_weight="balanced",
                max_iter=2500,
                random_state=RANDOM_SEED
            ),
            method="sigmoid",
            cv=3
        ),
        "MultinomialNB": MultinomialNB(
            alpha=0.25
        ),
        "RandomForest": RandomForestClassifier(
            n_estimators=100,
            max_depth=40,
            min_samples_split=5,
            class_weight="balanced",
            n_jobs=-1,
            random_state=RANDOM_SEED
        )
    }
    
    benchmark_results = {}
    roc_curves_dict = {}
    all_error_samples = []
    best_val_f1 = 0.0
    best_model_name = ""
    best_model_obj = None
    
    for name, model in models.items():
        print(f"\n=======================================================")
        print(f"[*] Training Model: {name}")
        print(f"=======================================================")
        
        t0_train = time.time()
        model.fit(X_train, y_train)
        train_duration = time.time() - t0_train
        print(f"[+] {name} trained in {train_duration:.2f}s.")
        
        # Validation tuning evaluation
        y_val_pred = model.predict(X_val)
        val_f1 = float(f1_score(y_val, y_val_pred, average="macro", zero_division=0))
        val_acc = float(accuracy_score(y_val, y_val_pred))
        print(f"    Validation Macro F1: {val_f1*100:.2f}% | Val Accuracy: {val_acc*100:.2f}%")
        
        # Held-out Test evaluation
        metrics, roc_data, errors = evaluate_model_comprehensive(
            model, X_test, y_test, name, train_duration, df_test
        )
        metrics["validation_macro_f1"] = val_f1
        metrics["validation_accuracy"] = val_acc
        
        benchmark_results[name] = metrics
        roc_curves_dict[name] = roc_data
        all_error_samples.extend(errors)
        
        print(f"    Test Accuracy:       {metrics['accuracy']*100:.2f}%")
        print(f"    Test Macro F1:       {metrics['macro_f1']*100:.2f}%")
        print(f"    Test Fake Recall:    {metrics['fake_recall']*100:.2f}%")
        print(f"    Test Fake Precision: {metrics['fake_precision']*100:.2f}%")
        print(f"    Test ROC-AUC:        {metrics['roc_auc']:.4f}")
        print(f"    Inference Latency:   {metrics['inference_latency_ms_per_sample']:.4f} ms/sample")
        print(f"    Model Size:          {metrics['model_size_mb']:.2f} MB")
        
        # Render Confusion Matrix
        fig, ax = plt.subplots(figsize=(4.5, 3.8), dpi=150)
        cm_arr = np.array(metrics["confusion_matrix"])
        sns.heatmap(cm_arr, annot=True, fmt=",d", cmap="Blues", cbar=False,
                    xticklabels=["REAL (0)", "FAKE (1)"], yticklabels=["REAL (0)", "FAKE (1)"], ax=ax)
        ax.set_title(f"Confusion Matrix: {name}\n(Held-Out Test N={len(y_test):,})", fontsize=10, fontweight="bold")
        ax.set_xlabel("Predicted Label")
        ax.set_ylabel("Ground Truth Label")
        plt.tight_layout()
        plt.savefig(os.path.join(CONF_MAT_DIR, f"{name}_confusion_matrix.png"))
        plt.close()
        
        # Best model selected strictly on VALIDATION performance
        if val_f1 > best_val_f1:
            best_val_f1 = val_f1
            best_model_name = name
            best_model_obj = model
            
    print("\n" + "=" * 75)
    print(f"[+] Optimal Model Selected (Validation F1): {best_model_name} ({best_val_f1*100:.2f}%)")
    print("=" * 75)
    
    # 3. Extract Explainability Weights
    print("[*] Extracting explainability feature weights from Logistic Regression...")
    feature_names = np.array(vectorizer.get_feature_names_out())
    lr_model = models["LogisticRegression"]
    coefs = lr_model.coef_[0]
    
    # Class 1 = FAKE (positive coef), Class 0 = REAL (negative coef)
    top_fake_idx = np.argsort(coefs)[-50:][::-1]
    top_real_idx = np.argsort(coefs)[:50]
    
    top_fake_markers = {feature_names[i]: float(coefs[i]) for i in top_fake_idx}
    top_real_markers = {feature_names[i]: float(abs(coefs[i])) for i in top_real_idx}
    
    explainability_data = {
        "description": "L2 Logistic Regression feature attribution for explainable AI token classification",
        "top_fake_markers": top_fake_markers,
        "top_real_markers": top_real_markers,
        "vocabulary_size": vocab_size
    }
    
    # 4. Save Production Artifacts
    print("[*] Serializing production model artifacts...")
    # Vectorizer
    vec_path = os.path.join(ML_MODELS_DIR, "text_vectorizer.pkl")
    with open(vec_path, "wb") as f:
        pickle.dump(vectorizer, f)
    with open(os.path.join(LEGACY_MODELS_DIR, "vectorizer.pkl"), "wb") as f:
        pickle.dump(vectorizer, f)
        
    # Best Model
    model_path = os.path.join(ML_MODELS_DIR, "text_classifier.pkl")
    with open(model_path, "wb") as f:
        pickle.dump(best_model_obj, f)
    with open(os.path.join(LEGACY_MODELS_DIR, "nlp_classifier.pkl"), "wb") as f:
        pickle.dump(best_model_obj, f)
        
    # Feature Importance
    explain_path = os.path.join(ML_MODELS_DIR, "text_feature_importance.json")
    with open(explain_path, "w", encoding="utf-8") as f:
        json.dump(explainability_data, f, indent=2)
    with open(os.path.join(RESULTS_DIR, "kaggle_feature_importance.json"), "w", encoding="utf-8") as f:
        json.dump(explainability_data, f, indent=2)
        
    # Production Metadata
    best_meta = benchmark_results[best_model_name]
    production_metadata = {
        "model_name": best_model_name,
        "modality": "Text",
        "framework": "Scikit-Learn",
        "dataset_name": "WELFake Benchmark (Kaggle)",
        "dataset_citation": "Verma et al., IEEE TCSS (2021)",
        "vectorizer": "TfidfVectorizer(ngram_range=(1, 2), max_features=15000, sublinear_tf=True)",
        "vocabulary_size": vocab_size,
        "training_samples": len(X_train_raw),
        "validation_samples": len(X_val_raw),
        "test_samples": len(X_test_raw),
        "metrics_held_out_test": {
            "accuracy": best_meta["accuracy"],
            "macro_f1": best_meta["macro_f1"],
            "fake_recall": best_meta["fake_recall"],
            "fake_precision": best_meta["fake_precision"],
            "roc_auc": best_meta["roc_auc"],
            "latency_ms_per_sample": best_meta["inference_latency_ms_per_sample"]
        },
        "label_mapping": {"REAL": 0, "FAKE": 1},
        "version": "v2.0.0-kaggle-upgraded",
        "trained_at": pd.Timestamp.now().isoformat()
    }
    with open(os.path.join(ML_MODELS_DIR, "text_model_metadata.json"), "w", encoding="utf-8") as f:
        json.dump(production_metadata, f, indent=2)
        
    # 5. Save Comparison Reports & Visualizations
    # JSON comparison
    with open(os.path.join(RESULTS_DIR, "kaggle_model_comparison.json"), "w", encoding="utf-8") as f:
        json.dump(benchmark_results, f, indent=2)
        
    # CSV comparison table
    table_rows = []
    for m_name, res in benchmark_results.items():
        table_rows.append({
            "Model": m_name,
            "Accuracy": f"{res['accuracy']*100:.2f}%",
            "Macro F1": f"{res['macro_f1']*100:.2f}%",
            "Fake F1": f"{res['fake_f1']*100:.2f}%",
            "Fake Recall": f"{res['fake_recall']*100:.2f}%",
            "Fake Precision": f"{res['fake_precision']*100:.2f}%",
            "Real F1": f"{res['real_f1']*100:.2f}%",
            "ROC-AUC": f"{res['roc_auc']:.4f}",
            "Training Time (s)": res["training_duration_s"],
            "Inference Latency (ms)": res["inference_latency_ms_per_sample"],
            "Model Size (MB)": res["model_size_mb"]
        })
    df_comp = pd.DataFrame(table_rows)
    df_comp.to_csv(os.path.join(RESULTS_DIR, "kaggle_model_comparison.csv"), index=False)
    print(f"[+] Saved comparison table: {RESULTS_DIR}/kaggle_model_comparison.csv")
    
    # Error Analysis CSV
    df_errors = pd.DataFrame(all_error_samples)
    df_errors.to_csv(os.path.join(RESULTS_DIR, "kaggle_error_analysis.csv"), index=False)
    print(f"[+] Saved error analysis samples: {RESULTS_DIR}/kaggle_error_analysis.csv")
    
    # Combined ROC Curves Plot
    fig, ax = plt.subplots(figsize=(6.5, 5.2), dpi=150)
    for m_name, d in roc_curves_dict.items():
        ax.plot(d["fpr"], d["tpr"], label=f"{m_name} (AUC = {d['auc']:.4f})", linewidth=1.8)
    ax.plot([0, 1], [0, 1], "k--", alpha=0.6, label="Random Baseline (0.50)")
    ax.set_title("WELFake Benchmark: Receiver Operating Characteristic (ROC)", fontsize=11, fontweight="bold", pad=12)
    ax.set_xlabel("False Positive Rate (1 - Specificity)")
    ax.set_ylabel("True Positive Rate (Sensitivity)")
    ax.legend(loc="lower right")
    plt.tight_layout()
    plt.savefig(os.path.join(ROC_DIR, "kaggle_roc_curve.png"))
    plt.close()
    
    # Performance & Trade-off Plots
    fig, axes = plt.subplots(1, 2, figsize=(11, 4.5), dpi=150)
    # Subplot 1: Macro F1 vs Accuracy
    m_names = list(benchmark_results.keys())
    f1s = [benchmark_results[m]["macro_f1"] * 100 for m in m_names]
    accs = [benchmark_results[m]["accuracy"] * 100 for m in m_names]
    x = np.arange(len(m_names))
    width = 0.35
    axes[0].bar(x - width/2, accs, width, label="Accuracy (%)", color="#3182ce")
    axes[0].bar(x + width/2, f1s, width, label="Macro F1 (%)", color="#38a169")
    axes[0].set_xticks(x)
    axes[0].set_xticklabels(m_names, rotation=15, ha="right", fontsize=9)
    axes[0].set_ylim(50, 100)
    axes[0].set_ylabel("Percentage (%)")
    axes[0].set_title("Model Accuracy & Macro F1 Comparison", fontweight="bold", fontsize=10)
    axes[0].legend()
    
    # Subplot 2: Inference Latency vs Model Size
    latencies = [benchmark_results[m]["inference_latency_ms_per_sample"] for m in m_names]
    sizes = [benchmark_results[m]["model_size_mb"] for m in m_names]
    scatter = axes[1].scatter(sizes, latencies, s=120, c="#dd6b20", edgecolors="black", linewidth=1)
    for i, txt in enumerate(m_names):
        axes[1].annotate(txt, (sizes[i], latencies[i]), xytext=(5, 5), textcoords="offset points", fontsize=8)
    axes[1].set_xlabel("Serialized Model Size (MB)")
    axes[1].set_ylabel("Inference Latency (ms / sample)")
    axes[1].set_title("Deployment Efficiency: Latency vs Size", fontweight="bold", fontsize=10)
    plt.tight_layout()
    plt.savefig(os.path.join(CURVES_DIR, "kaggle_performance_tradeoffs.png"))
    plt.close()
    
    print("\n[+] Full NLP training, benchmark, explainability, and artifact generation complete!")

if __name__ == "__main__":
    train_and_benchmark_nlp()
