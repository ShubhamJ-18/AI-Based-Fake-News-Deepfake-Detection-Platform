#!/usr/bin/env python3
"""
Regression tests for genuine-photo false-positive prevention and edge-case handling.
"""

import io
import os
import sys
import pytest
from PIL import Image, ImageEnhance, ImageFilter
from fastapi.testclient import TestClient

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from ml_service.app import app


@pytest.fixture(scope="module")
def ml_client():
    with TestClient(app) as client:
        yield client


def _img_bytes(pil_img, fmt="JPEG", **kwargs):
    buf = io.BytesIO()
    pil_img.save(buf, fmt, **kwargs)
    return buf.getvalue()


def test_genuine_portrait_variations_not_flagged_manipulated(ml_client):
    sample_path = os.path.join(PROJECT_ROOT, "data", "raw", "images", "real", "real_00001.jpg")
    if not os.path.exists(sample_path):
        pytest.skip("Sample real image not available")

    real_img = Image.open(sample_path).convert("RGB")

    # 1. Standard RGB JPEG
    r = ml_client.post("/api/v1/predict/image", files={"file": ("real.jpg", _img_bytes(real_img, "JPEG", quality=95), "image/jpeg")})
    assert r.status_code == 200
    assert r.json()["verdict"] in ("AUTHENTIC", "UNCERTAIN")

    # 2. EXIF-rotated smartphone portrait (orientation tag 6)
    exif = real_img.getexif()
    exif[274] = 6
    r_exif = ml_client.post("/api/v1/predict/image", files={"file": ("exif.jpg", _img_bytes(real_img.rotate(90, expand=True), "JPEG", exif=exif), "image/jpeg")})
    assert r_exif.status_code == 200
    assert r_exif.json()["verdict"] in ("AUTHENTIC", "UNCERTAIN")

    # 3. Low-light, blurry, and heavy JPEG compression
    for variant, data, mime in [
        ("lowlight.jpg", _img_bytes(ImageEnhance.Brightness(real_img).enhance(0.45), "JPEG", quality=90), "image/jpeg"),
        ("blurry.jpg", _img_bytes(real_img.filter(ImageFilter.GaussianBlur(radius=2.0)), "JPEG", quality=90), "image/jpeg"),
        ("q35.jpg", _img_bytes(real_img, "JPEG", quality=35), "image/jpeg"),
        ("rgba.png", _img_bytes(real_img.convert("RGBA"), "PNG"), "image/png"),
        ("gray.png", _img_bytes(real_img.convert("L"), "PNG"), "image/png"),
    ]:
        resp = ml_client.post("/api/v1/predict/image", files={"file": (variant, data, mime)})
        assert resp.status_code == 200
        assert resp.json()["verdict"] != "MANIPULATED", f"Genuine variant {variant} falsely flagged MANIPULATED: {resp.json()}"


def test_unsuitable_images_return_uncertain(ml_client):
    # Tiny image (< 64px)
    tiny = Image.new("RGB", (32, 32), (120, 130, 140))
    r_tiny = ml_client.post("/api/v1/predict/image", files={"file": ("tiny.png", _img_bytes(tiny, "PNG"), "image/png")})
    assert r_tiny.status_code == 200
    assert r_tiny.json()["verdict"] == "UNCERTAIN"
    assert r_tiny.json()["face_detected"] is False

    # Uniform blank image
    blank = Image.new("RGB", (400, 400), (128, 128, 128))
    r_blank = ml_client.post("/api/v1/predict/image", files={"file": ("blank.png", _img_bytes(blank, "PNG"), "image/png")})
    assert r_blank.status_code == 200
    assert r_blank.json()["verdict"] == "UNCERTAIN"
    assert r_blank.json()["face_detected"] is False


def test_corrupted_and_invalid_mime_rejected(ml_client):
    r_bad_mime = ml_client.post("/api/v1/predict/image", files={"file": ("doc.txt", b"hello", "text/plain")})
    assert r_bad_mime.status_code == 400

    r_corrupt = ml_client.post("/api/v1/predict/image", files={"file": ("bad.jpg", b"\xff\xd8\xff\x00invalid", "image/jpeg")})
    assert r_corrupt.status_code == 400

