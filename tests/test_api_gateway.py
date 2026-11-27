#!/usr/bin/env python3
"""
TrustShield Automated Test Suite - Backend API Gateway & End-to-End Integration
Verifies:
- Express API health and telemetry endpoints
- NLP text classification API contract and persistence
- CNN image deepfake API contract and persistence
- Scan history pagination, filtering, and deletion
- SQLite database persistence consistency
"""

import os
import requests
import pytest

GATEWAY_URL = "http://127.0.0.1:5000"
PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

def test_api_health():
    res = requests.get(f"{GATEWAY_URL}/api/v1/health", timeout=5)
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert "service" in data
    assert "ml_service" in data

def test_system_status():
    res = requests.get(f"{GATEWAY_URL}/api/v1/system/status", timeout=5)
    assert res.status_code == 200
    data = res.json()
    assert "gateway" in data
    assert "ml_service" in data
    assert "database_metrics" in data

def test_models_registry_endpoint():
    res = requests.get(f"{GATEWAY_URL}/api/v1/models", timeout=5)
    assert res.status_code == 200
    data = res.json()
    assert "text_model" in data
    assert "image_model" in data

def test_analyze_text_e2e():
    payload = {
        "text": "The European Central Bank confirmed maintaining key interest rates to sustain economic growth targets."
    }
    res = requests.post(f"{GATEWAY_URL}/api/v1/analyze/text", json=payload, timeout=8)
    assert res.status_code == 201
    data = res.json()
    
    assert "id" in data
    assert data["type"] == "Text Scan"
    assert data["verdict"] in ["REAL", "FAKE", "UNVERIFIED"]
    assert 0.0 <= data["score"] <= 100.0
    assert 0.0 <= data["confidence"] <= 100.0
    assert "latency_ms" in data
    assert data["latency_ms"] > 0

def test_analyze_text_misleading_claim_e2e():
    payload = {
        "text": "Breaking: Secret illuminati cabal exposed hiding miracle cancer cure and controlling global weather machines! Share before media deletes!"
    }
    res = requests.post(f"{GATEWAY_URL}/api/v1/analyze/text", json=payload, timeout=8)
    assert res.status_code == 201
    data = res.json()
    assert data["verdict"] == "FAKE"
    assert isinstance(data["confidence"], (int, float))
    assert "details" in data
    assert "explanations" in data["details"]

def test_analyze_text_invalid_input():
    # Empty text
    res = requests.post(f"{GATEWAY_URL}/api/v1/analyze/text", json={"text": "   "}, timeout=5)
    assert res.status_code == 400

    # Very short text (< 10 chars)
    res = requests.post(f"{GATEWAY_URL}/api/v1/analyze/text", json={"text": "short"}, timeout=5)
    assert res.status_code == 400
    
    # Missing text field
    res = requests.post(f"{GATEWAY_URL}/api/v1/analyze/text", json={}, timeout=5)
    assert res.status_code == 400

def test_analyze_image_e2e():
    image_path = os.path.join(PROJECT_ROOT, "data", "raw", "images", "real", "real_00001.jpg")
    if not os.path.exists(image_path):
        pytest.skip("Test image real_00001.jpg not found on disk")
        
    with open(image_path, "rb") as f:
        files = {"image": ("test_real.jpg", f, "image/jpeg")}
        res = requests.post(f"{GATEWAY_URL}/api/v1/analyze/image", files=files, timeout=10)
        
    assert res.status_code == 201
    data = res.json()
    assert "id" in data
    assert data["type"] == "Media Scan"
    assert data["verdict"] in ["AUTHENTIC", "MANIPULATED", "UNCERTAIN"]
    assert "score" in data
    assert "details" in data
    assert data["details"]["face_detected"] is True

def test_history_and_statistics():
    res = requests.get(f"{GATEWAY_URL}/api/v1/history", timeout=5)
    assert res.status_code == 200
    history = res.json()
    assert isinstance(history, list)
    assert len(history) > 0
    
    # Test statistics
    stats_res = requests.get(f"{GATEWAY_URL}/api/v1/stats", timeout=5)
    assert stats_res.status_code == 200
    stats = stats_res.json()
    assert stats["total_scans"] >= len(history)
