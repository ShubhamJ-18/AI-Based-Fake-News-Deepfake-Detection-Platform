#!/usr/bin/env python3
"""
TrustShield Data Acquisition Pipeline - Deepfake Face Image Datasets
Acquires legitimate real vs. AI-synthesized (StyleGAN/Diffusion) face benchmarks.
Dataset Source: desireemcv/face-real-vs-fake (derived from the 140k Real and Fake Faces research benchmark).
"""

import os
import sys
import io
import json
import hashlib
from datetime import datetime
from PIL import Image
import pyarrow.parquet as pq
from huggingface_hub import hf_hub_download

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
RAW_IMAGE_DIR = os.path.join(PROJECT_ROOT, "data", "raw", "images")
METADATA_DIR = os.path.join(PROJECT_ROOT, "data", "metadata")

REPO_ID = "desireemcv/face-real-vs-fake"

def download_and_extract_images(max_images_per_class=1000):
    """
    Downloads validated parquet image data, extracts raw JPEG files into:
      data/raw/images/real/
      data/raw/images/fake/
    Extracts a balanced, representative subset for robust local training and testing.
    """
    os.makedirs(RAW_IMAGE_DIR, exist_ok=True)
    os.makedirs(METADATA_DIR, exist_ok=True)
    
    real_dir = os.path.join(RAW_IMAGE_DIR, "real")
    fake_dir = os.path.join(RAW_IMAGE_DIR, "fake")
    os.makedirs(real_dir, exist_ok=True)
    os.makedirs(fake_dir, exist_ok=True)
    
    existing_real = len(os.listdir(real_dir))
    existing_fake = len(os.listdir(fake_dir))
    
    print("=======================================================")
    print("Dataset: 140k Real and Fake Faces Benchmark (Subset)")
    print("Reference: Karras et al. (StyleGAN / FFHQ) & Flickr Creative Commons Authentic Faces")
    print("Hugging Face Source: desireemcv/face-real-vs-fake")
    print(f"Existing on disk: {existing_real} Real | {existing_fake} Fake")
    print("=======================================================")
    
    if existing_real >= max_images_per_class and existing_fake >= max_images_per_class:
        print("[i] Sufficient image dataset already extracted on disk. Skipping download.")
        return
        
    print("[*] Downloading dataset parquet splits from Hugging Face Hub...")
    # Download train and validation parquet splits
    train_parquet = hf_hub_download(repo_id=REPO_ID, filename="data/train-00000-of-00001.parquet", repo_type="dataset")
    val_parquet = hf_hub_download(repo_id=REPO_ID, filename="data/validation-00000-of-00001.parquet", repo_type="dataset")
    
    splits_to_process = [
        ("train", train_parquet),
        ("validation", val_parquet)
    ]
    
    real_saved = existing_real
    fake_saved = existing_fake
    total_processed = 0
    
    for split_name, parquet_file in splits_to_process:
        print(f"\n[*] Extracting from {split_name} split ({parquet_file})...")
        table = pq.read_table(parquet_file)
        num_rows = table.num_rows
        
        labels = table.column("label").to_pylist()
        images = table.column("image")
        
        for i in range(num_rows):
            lbl = labels[i]  # 0: FAKE, 1: REAL
            if lbl == 1 and real_saved >= max_images_per_class:
                continue
            if lbl == 0 and fake_saved >= max_images_per_class:
                continue
                
            img_struct = images[i].as_py()
            img_bytes = img_struct.get("bytes")
            if not img_bytes:
                continue
                
            # Validate with PIL
            try:
                img = Image.open(io.BytesIO(img_bytes))
                img = img.convert("RGB")
            except Exception:
                continue
                
            if lbl == 1:
                filename = f"real_{real_saved:05d}.jpg"
                out_path = os.path.join(real_dir, filename)
                img.save(out_path, "JPEG", quality=95)
                real_saved += 1
            else:
                filename = f"fake_{fake_saved:05d}.jpg"
                out_path = os.path.join(fake_dir, filename)
                img.save(out_path, "JPEG", quality=95)
                fake_saved += 1
                
            total_processed += 1
            if total_processed % 100 == 0:
                sys.stdout.write(f"\r    Extracted: {real_saved} Real | {fake_saved} Fake (Target: {max_images_per_class} each)")
                sys.stdout.flush()
                
            if real_saved >= max_images_per_class and fake_saved >= max_images_per_class:
                break
                
        if real_saved >= max_images_per_class and fake_saved >= max_images_per_class:
            break
            
    print(f"\n[+] Image dataset extraction complete!")
    print(f"    Total Real Faces: {real_saved}")
    print(f"    Total Fake Faces: {fake_saved}")
    
    metadata = {
        "dataset_name": "140k Real and Fake Faces Benchmark (Curated Subset)",
        "source": "Hugging Face / desireemcv/face-real-vs-fake",
        "ground_truth_labels": {"0": "FAKE (StyleGAN/AI-Generated)", "1": "REAL (Authentic Photography)"},
        "extracted_real": real_saved,
        "extracted_fake": fake_saved,
        "image_resolution": "224x224 RGB JPEG",
        "license": "Academic Research / CC BY-SA 4.0",
        "downloaded_at": datetime.now().isoformat()
    }
    
    meta_path = os.path.join(METADATA_DIR, "image_datasets_metadata.json")
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)
    print(f"[+] Saved image metadata to {meta_path}")

if __name__ == "__main__":
    download_and_extract_images(max_images_per_class=750)
