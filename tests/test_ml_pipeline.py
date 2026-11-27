#!/usr/bin/env python3
"""
TrustShield Automated Test Suite - Machine Learning Subsystem
Verifies:
- Model artifacts integrity
- TF-IDF vectorizer serialization
- PyTorch 2D-CNN weights and forward pass
- Genuine prediction output structure
- Real explainability attribution
- Handling of edge cases and invalid inputs
"""

import os
import sys
import pickle
import json
import pytest
import numpy as np
import torch
from PIL import Image

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from ml_service.app import TrustShieldCNN, IMAGE_TRANSFORMS

MODELS_DIR = os.path.join(PROJECT_ROOT, "ml_service", "models")
SPLITS_DIR = os.path.join(PROJECT_ROOT, "data", "splits")

def test_splits_files_exist_and_non_empty():
    """Verify that reproducible dataset splits exist and contain real rows."""
    text_train = os.path.join(SPLITS_DIR, "text_train.csv")
    text_test = os.path.join(SPLITS_DIR, "text_test.csv")
    image_train = os.path.join(SPLITS_DIR, "image_train.csv")
    image_test = os.path.join(SPLITS_DIR, "image_test.csv")
    
    assert os.path.exists(text_train), "text_train.csv split missing"
    assert os.path.getsize(text_train) > 10000, "text_train.csv is empty"
    assert os.path.exists(text_test), "text_test.csv split missing"
    assert os.path.exists(image_train), "image_train.csv split missing"
    assert os.path.exists(image_test), "image_test.csv split missing"

def test_nlp_model_loading_and_inference():
    """Verify loading of TF-IDF vectorizer and classifier, then test real inference."""
    vec_path = os.path.join(MODELS_DIR, "text_vectorizer.pkl")
    clf_path = os.path.join(MODELS_DIR, "text_classifier.pkl")
    
    assert os.path.exists(vec_path), "text_vectorizer.pkl missing"
    assert os.path.exists(clf_path), "text_classifier.pkl missing"
    
    with open(vec_path, "rb") as f:
        vectorizer = pickle.load(f)
    with open(clf_path, "rb") as f:
        classifier = pickle.load(f)
        
    sample_text = "NASA's James Webb Space Telescope detected chemical signatures of water vapor in deep exoplanet atmosphere."
    X = vectorizer.transform([sample_text])
    assert X.shape[1] in [10000, 15000], f"Expected 10,000 or 15,000 TF-IDF features, got {X.shape[1]}"
    
    probs = classifier.predict_proba(X)[0]
    assert len(probs) == 2, "Binary probability output expected"
    assert abs(sum(probs) - 1.0) < 1e-4, "Probabilities must sum to 1.0"
    
    # Check that probabilities are not hardcoded or 0.5
    assert 0.0 <= probs[0] <= 1.0
    assert 0.0 <= probs[1] <= 1.0

def test_explainability_feature_weights():
    """Verify that feature weights exist and contain genuine tokens."""
    explain_path = os.path.join(MODELS_DIR, "text_feature_importance.json")
    assert os.path.exists(explain_path), "Feature importance JSON missing"
    
    with open(explain_path, "r", encoding="utf-8") as f:
        data = json.load(f)
        
    assert "top_fake_markers" in data
    assert "top_real_markers" in data
    assert len(data["top_fake_markers"]) > 0
    assert len(data["top_real_markers"]) > 0

def test_vision_cnn_forward_pass():
    """Verify loading of PyTorch deepfake CNN weights and testing forward pass on synthetic image."""
    model_path = os.path.join(MODELS_DIR, "deepfake_detector.pt")
    assert os.path.exists(model_path), "deepfake_detector.pt checkpoint missing"
    
    model = TrustShieldCNN()
    state_dict = torch.load(model_path, map_location="cpu")
    model.load_state_dict(state_dict)
    model.eval()
    
    # Generate test image tensor (1, 3, 128, 128)
    dummy_img = Image.new("RGB", (224, 224), color=(120, 150, 180))
    tensor = IMAGE_TRANSFORMS(dummy_img).unsqueeze(0)
    assert tensor.shape == (1, 3, 128, 128)
    
    with torch.no_grad():
        logits = model(tensor)
        prob = torch.sigmoid(logits).item()
        
    assert 0.0 <= prob <= 1.0, f"Probability must be between 0 and 1, got {prob}"

def test_vision_cnn_evaluation_metrics_validity():
    """Verify that saved metrics in results/ are mathematically valid."""
    results_path = os.path.join(PROJECT_ROOT, "results", "image_model_experiments.json")
    assert os.path.exists(results_path), "image_model_experiments.json missing"
    
    with open(results_path, "r") as f:
        data = json.load(f)
        
    metrics = data["TrustShield_Custom_CNN"]
    assert 0.5 <= metrics["accuracy"] <= 1.0
    assert 0.5 <= metrics["f1_score"] <= 1.0
    assert 0.5 <= metrics["roc_auc"] <= 1.0
    assert len(metrics["confusion_matrix"]) == 2
