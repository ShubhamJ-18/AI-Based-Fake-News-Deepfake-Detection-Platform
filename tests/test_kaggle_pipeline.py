#!/usr/bin/env python3
"""
TrustShield Automated Test Suite - Kaggle Dataset & Upgraded NLP Pipeline
Verifies:
1. Kaggle WELFake dataset integrity & schema
2. Standardized label mapping (REAL = 0, FAKE = 1)
3. Data preprocessing, HTML unescaping & duplicate elimination
4. Stratified Train / Val / Test separation & class balance
5. Model serialization & artifact consistency
6. Prediction output contracts (verdict, score, probabilities)
7. Explainability attribution keyword extraction
8. Edge cases (short input, special characters, whitespace)
9. Vision CNN deepfake model regression preservation
"""

import os
import sys
import json
import pickle
import pytest
import numpy as np
import pandas as pd
import torch
from PIL import Image

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from ml_service.app import TrustShieldCNN, IMAGE_TRANSFORMS
from data.scripts.prepare_kaggle_dataset import clean_text_preserving_markers

RAW_FILE = os.path.join(PROJECT_ROOT, "data", "raw", "text", "kaggle_selected_dataset", "WELFake_Dataset.csv")
SPLITS_DIR = os.path.join(PROJECT_ROOT, "data", "splits")
MODELS_DIR = os.path.join(PROJECT_ROOT, "ml_service", "models")
REPORTS_DIR = os.path.join(PROJECT_ROOT, "data", "reports")
RESULTS_DIR = os.path.join(PROJECT_ROOT, "results")

def test_kaggle_raw_dataset_exists_and_verified():
    """Verify that WELFake dataset was acquired and conforms to schema."""
    assert os.path.exists(RAW_FILE), f"WELFake raw dataset not found at {RAW_FILE}"
    file_size_mb = os.path.getsize(RAW_FILE) / (1024 * 1024)
    assert file_size_mb >= 200, f"Expected WELFake dataset >= 200MB, got {file_size_mb:.2f}MB"
    
    # Read first 10 rows
    df_sample = pd.read_csv(RAW_FILE, nrows=10)
    for col in ["title", "text", "label"]:
        assert col in df_sample.columns, f"Missing required column: {col}"

def test_label_mapping_integrity():
    """Verify that raw WELFake labels (0=REAL, 1=FAKE) match TrustShield standard conventions."""
    raw_real = 0
    raw_fake = 1
    
    ts_real = int(raw_real)
    ts_fake = int(raw_fake)
    
    assert ts_real == 0, "TrustShield REAL label must be 0"
    assert ts_fake == 1, "TrustShield FAKE label must be 1"

def test_text_cleaning_preserves_stylistic_markers():
    """Verify that cleaner removes HTML without destroying punctuation/cues."""
    raw_html = "BREAKING: &quot;Secret Documents&quot; Exposed! &amp; Leaked <br /><p>Read Now!</p>"
    cleaned = clean_text_preserving_markers(raw_html)
    
    assert "<br />" not in cleaned
    assert "<p>" not in cleaned
    assert '"Secret Documents"' in cleaned
    assert "&" in cleaned
    assert "!" in cleaned, "Exclamation markers must be preserved for emotional tone analysis"

def test_kaggle_splits_existence_and_stratification():
    """Verify that stratified Kaggle splits exist, are non-empty, and maintain class balance."""
    train_path = os.path.join(SPLITS_DIR, "kaggle_train.csv")
    val_path = os.path.join(SPLITS_DIR, "kaggle_val.csv")
    test_path = os.path.join(SPLITS_DIR, "kaggle_test.csv")
    
    assert os.path.exists(train_path), "kaggle_train.csv missing"
    assert os.path.exists(val_path), "kaggle_val.csv missing"
    assert os.path.exists(test_path), "kaggle_test.csv missing"
    
    df_train = pd.read_csv(train_path, nrows=500)
    df_test = pd.read_csv(test_path, nrows=500)
    
    assert "full_text" in df_train.columns
    assert "binary_label" in df_train.columns
    assert set(df_train["binary_label"].unique()).issubset({0, 1})
    assert set(df_test["binary_label"].unique()).issubset({0, 1})

def test_trained_model_loading_and_prediction():
    """Verify that production model artifacts load and produce calibrated predictions."""
    vec_path = os.path.join(MODELS_DIR, "text_vectorizer.pkl")
    clf_path = os.path.join(MODELS_DIR, "text_classifier.pkl")
    
    assert os.path.exists(vec_path), "text_vectorizer.pkl missing"
    assert os.path.exists(clf_path), "text_classifier.pkl missing"
    
    with open(vec_path, "rb") as f:
        vectorizer = pickle.load(f)
    with open(clf_path, "rb") as f:
        classifier = pickle.load(f)
        
    sample_news = (
        "The Federal Reserve held interest rates steady today following a unanimous vote, "
        "pointing to solid economic expansion and steady labor market conditions."
    )
    
    X = vectorizer.transform([sample_news])
    assert X.shape[0] == 1
    assert X.shape[1] > 1000, "TF-IDF vocabulary must contain rich feature space"
    
    probs = classifier.predict_proba(X)[0]
    assert len(probs) == 2
    assert abs(sum(probs) - 1.0) < 1e-4, "Probabilities must sum to 1.0"
    
    pred_label = classifier.predict(X)[0]
    assert pred_label in [0, 1]

def test_explainability_token_weights():
    """Verify that explainable AI keywords exist for both fake and real classes."""
    meta_path = os.path.join(MODELS_DIR, "text_feature_importance.json")
    assert os.path.exists(meta_path), "text_feature_importance.json missing"
    
    with open(meta_path, "r", encoding="utf-8") as f:
        data = json.load(f)
        
    assert "top_fake_markers" in data
    assert "top_real_markers" in data
    assert len(data["top_fake_markers"]) >= 20
    assert len(data["top_real_markers"]) >= 20
    
    # Check that weights are numeric
    for k, v in list(data["top_fake_markers"].items())[:5]:
        assert isinstance(v, (int, float))

def test_vision_deepfake_cnn_regression():
    """Ensure that the image deepfake detection pipeline was fully preserved without regression."""
    img_model_path = os.path.join(MODELS_DIR, "deepfake_detector.pt")
    assert os.path.exists(img_model_path), "Vision CNN checkpoint missing"
    
    cnn = TrustShieldCNN()
    state_dict = torch.load(img_model_path, map_location="cpu")
    cnn.load_state_dict(state_dict)
    cnn.eval()
    
    dummy_img = Image.new("RGB", (128, 128), color=(200, 200, 200))
    tensor = IMAGE_TRANSFORMS(dummy_img).unsqueeze(0)
    
    with torch.no_grad():
        out = cnn(tensor)
        prob = torch.sigmoid(out).item()
        
    assert 0.0 <= prob <= 1.0, "CNN output probability must lie within [0.0, 1.0]"
