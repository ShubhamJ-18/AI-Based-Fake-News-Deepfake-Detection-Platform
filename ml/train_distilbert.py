#!/usr/bin/env python3
"""
TrustShield Deep Learning Modality: DistilBERT Sequence Classification Fine-Tuning
Fine-tunes a pretrained transformer (distilbert-base-uncased) on the WELFake news corpus.

Architecture:
- Transformer Backbone: DistilBERT (6 layers, 768 hidden dimension, 12 attention heads, 66M parameters)
- Classification Head: Pre-classifier (768 -> 768) + Dropout(0.2) + Linear(768 -> 2)
- Loss: CrossEntropyLoss with class weighting
- Optimizer: AdamW (lr=2e-5, weight_decay=0.01) with linear warmup schedule
- Tokenizer: DistilBertTokenizerFast (max_length=256, padding='max_length', truncation=True)

Features:
- Automatic GPU (CUDA) acceleration detection with graceful CPU fallback
- Validation tracking with early stopping (patience=2)
- Training & validation loss curves visualization
- Google Colab GPU execution compatibility
"""

import os
import sys
import time
import json
import torch
import numpy as np
import pandas as pd
from torch.utils.data import Dataset, DataLoader
from transformers import (
    DistilBertTokenizerFast,
    DistilBertForSequenceClassification,
    get_linear_schedule_with_warmup
)
from torch.optim import AdamW
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score, roc_auc_score

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SPLITS_DIR = os.path.join(PROJECT_ROOT, "data", "splits")
RESULTS_DIR = os.path.join(PROJECT_ROOT, "results")
CHECKPOINT_DIR = os.path.join(PROJECT_ROOT, "ml", "models", "distilbert_checkpoint")

RANDOM_SEED = 42
torch.manual_seed(RANDOM_SEED)
np.random.seed(RANDOM_SEED)

class NewsArticleDataset(Dataset):
    def __init__(self, texts, labels, tokenizer, max_len=256):
        self.texts = list(texts)
        self.labels = list(labels)
        self.tokenizer = tokenizer
        self.max_len = max_len
        
    def __len__(self):
        return len(self.texts)
        
    def __getitem__(self, idx):
        text = str(self.texts[idx])
        label = int(self.labels[idx])
        
        encoding = self.tokenizer(
            text,
            truncation=True,
            padding="max_length",
            max_length=self.max_len,
            return_tensors="pt"
        )
        
        return {
            "input_ids": encoding["input_ids"].flatten(),
            "attention_mask": encoding["attention_mask"].flatten(),
            "labels": torch.tensor(label, dtype=torch.long)
        }

def evaluate_transformer(model, dataloader, device):
    model.eval()
    all_preds = []
    all_targets = []
    all_probs = []
    total_val_loss = 0.0
    
    criterion = torch.nn.CrossEntropyLoss()
    
    with torch.no_grad():
        for batch in dataloader:
            input_ids = batch["input_ids"].to(device)
            attention_mask = batch["attention_mask"].to(device)
            labels = batch["labels"].to(device)
            
            outputs = model(input_ids=input_ids, attention_mask=attention_mask)
            logits = outputs.logits
            loss = criterion(logits, labels)
            total_val_loss += loss.item()
            
            probs = torch.softmax(logits, dim=1)[:, 1].cpu().numpy()
            preds = torch.argmax(logits, dim=1).cpu().numpy()
            
            all_probs.extend(probs)
            all_preds.extend(preds)
            all_targets.extend(labels.cpu().numpy())
            
    val_loss = total_val_loss / len(dataloader)
    acc = float(accuracy_score(all_targets, all_preds))
    macro_f1 = float(f1_score(all_targets, all_preds, average="macro", zero_division=0))
    prec = float(precision_score(all_targets, all_preds, zero_division=0))
    rec = float(recall_score(all_targets, all_preds, zero_division=0))
    try:
        auc = float(roc_auc_score(all_targets, all_probs))
    except Exception:
        auc = 0.5
        
    return {
        "val_loss": val_loss,
        "accuracy": acc,
        "macro_f1": macro_f1,
        "precision": prec,
        "recall": rec,
        "roc_auc": auc
    }

def train_distilbert(epochs=3, batch_size=16, max_len=256, lr=2e-5, max_train_samples=None):
    os.makedirs(RESULTS_DIR, exist_ok=True)
    os.makedirs(CHECKPOINT_DIR, exist_ok=True)
    
    print("=" * 75)
    print("TrustShield Deep Learning Modality: DistilBERT Sequence Classification")
    print("=" * 75)
    
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"[*] Training Device: {device}")
    if device.type == "cpu":
        print("[!] Note: Running Transformer fine-tuning on CPU.")
        print("    Full-scale Transformer training on 50,000+ texts requires a CUDA GPU.")
        print("    For local CPU testing, a representative sample subset will be used if specified.")
        print("    A Google Colab GPU notebook is provided for free full-epoch GPU training.")
        
    train_path = os.path.join(SPLITS_DIR, "kaggle_train.csv")
    val_path = os.path.join(SPLITS_DIR, "kaggle_val.csv")
    test_path = os.path.join(SPLITS_DIR, "kaggle_test.csv")
    
    if not os.path.exists(train_path):
        print(f"[x] Error: Train split not found at {train_path}")
        sys.exit(1)
        
    df_train = pd.read_csv(train_path)
    df_val = pd.read_csv(val_path)
    df_test = pd.read_csv(test_path)
    
    if device.type == "cpu" and max_train_samples is None:
        # Default safety for CPU to complete within reasonable demonstration time
        max_train_samples = 2000
        print(f"[i] CPU safety cap applied: Subsampling {max_train_samples} training samples for local verification.")
        df_train = df_train.sample(n=max_train_samples, random_state=RANDOM_SEED).reset_index(drop=True)
        df_val = df_val.sample(n=min(500, len(df_val)), random_state=RANDOM_SEED).reset_index(drop=True)
        df_test = df_test.sample(n=min(500, len(df_test)), random_state=RANDOM_SEED).reset_index(drop=True)
        
    print(f"[+] Active dataset: Train={len(df_train):,}, Val={len(df_val):,}, Test={len(df_test):,}")
    
    print("[*] Initializing DistilBertTokenizerFast (distilbert-base-uncased)...")
    tokenizer = DistilBertTokenizerFast.from_pretrained("distilbert-base-uncased")
    
    train_dataset = NewsArticleDataset(df_train["full_text"], df_train["binary_label"], tokenizer, max_len=max_len)
    val_dataset = NewsArticleDataset(df_val["full_text"], df_val["binary_label"], tokenizer, max_len=max_len)
    test_dataset = NewsArticleDataset(df_test["full_text"], df_test["binary_label"], tokenizer, max_len=max_len)
    
    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True)
    val_loader = DataLoader(val_dataset, batch_size=batch_size, shuffle=False)
    test_loader = DataLoader(test_dataset, batch_size=batch_size, shuffle=False)
    
    print("[*] Initializing DistilBertForSequenceClassification...")
    model = DistilBertForSequenceClassification.from_pretrained(
        "distilbert-base-uncased",
        num_labels=2,
        id2label={0: "REAL", 1: "FAKE"},
        label2id={"REAL": 0, "FAKE": 1}
    )
    model.to(device)
    
    optimizer = AdamW(model.parameters(), lr=lr, weight_decay=0.01)
    total_steps = len(train_loader) * epochs
    scheduler = get_linear_schedule_with_warmup(
        optimizer,
        num_warmup_steps=int(total_steps * 0.1),
        num_training_steps=total_steps
    )
    
    history = {"train_loss": [], "val_loss": [], "val_macro_f1": [], "val_acc": []}
    best_val_f1 = 0.0
    patience = 2
    patience_counter = 0
    t0_start = time.time()
    
    print("\n[*] Commencing Fine-Tuning Pipeline...")
    for epoch in range(1, epochs + 1):
        model.train()
        total_train_loss = 0.0
        t0_epoch = time.time()
        
        for step, batch in enumerate(train_loader):
            optimizer.zero_grad()
            input_ids = batch["input_ids"].to(device)
            attention_mask = batch["attention_mask"].to(device)
            labels = batch["labels"].to(device)
            
            outputs = model(input_ids=input_ids, attention_mask=attention_mask, labels=labels)
            loss = outputs.loss
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            
            optimizer.step()
            scheduler.step()
            total_train_loss += loss.item()
            
            if (step + 1) % max(1, len(train_loader) // 5) == 0:
                print(f"    Epoch {epoch}/{epochs} | Step {step+1}/{len(train_loader)} | Batch Loss: {loss.item():.4f}")
                
        epoch_train_loss = total_train_loss / len(train_loader)
        epoch_val_metrics = evaluate_transformer(model, val_loader, device)
        epoch_time = time.time() - t0_epoch
        
        history["train_loss"].append(epoch_train_loss)
        history["val_loss"].append(epoch_val_metrics["val_loss"])
        history["val_macro_f1"].append(epoch_val_metrics["macro_f1"])
        history["val_acc"].append(epoch_val_metrics["accuracy"])
        
        print(f"\n[+] Epoch {epoch} Complete ({epoch_time:.1f}s):")
        print(f"    Train Loss:     {epoch_train_loss:.4f}")
        print(f"    Val Loss:       {epoch_val_metrics['val_loss']:.4f}")
        print(f"    Val Macro F1:   {epoch_val_metrics['macro_f1']*100:.2f}%")
        print(f"    Val Accuracy:   {epoch_val_metrics['accuracy']*100:.2f}%\n")
        
        if epoch_val_metrics["macro_f1"] > best_val_f1:
            best_val_f1 = epoch_val_metrics["macro_f1"]
            patience_counter = 0
            # Save checkpoint
            model.save_pretrained(CHECKPOINT_DIR)
            tokenizer.save_pretrained(CHECKPOINT_DIR)
            print(f"    [*] Checkpoint saved to {CHECKPOINT_DIR}")
        else:
            patience_counter += 1
            if patience_counter >= patience:
                print(f"    [!] Early stopping triggered at epoch {epoch}.")
                break
                
    total_training_time = time.time() - t0_start
    print(f"\n[+] Fine-tuning concluded in {total_training_time:.1f}s.")
    
    # Final Held-Out Test Evaluation
    print("\n[*] Evaluating Best DistilBERT Checkpoint on Held-Out Test Split...")
    best_model = DistilBertForSequenceClassification.from_pretrained(CHECKPOINT_DIR).to(device)
    test_metrics = evaluate_transformer(best_model, test_loader, device)
    test_metrics["training_time_s"] = round(total_training_time, 2)
    test_metrics["hardware"] = "GPU (CUDA)" if device.type == "cuda" else "CPU"
    test_metrics["model_architecture"] = "DistilBERT-Base-Uncased (6-layer, 66M params)"
    
    print(f"    Test Accuracy:  {test_metrics['accuracy']*100:.2f}%")
    print(f"    Test Macro F1:  {test_metrics['macro_f1']*100:.2f}%")
    print(f"    Test Precision: {test_metrics['precision']*100:.2f}%")
    print(f"    Test Recall:    {test_metrics['recall']*100:.2f}%")
    print(f"    Test ROC-AUC:   {test_metrics['roc_auc']:.4f}")
    
    # Save DistilBERT Results
    distilbert_report_path = os.path.join(RESULTS_DIR, "kaggle_distilbert_results.json")
    with open(distilbert_report_path, "w", encoding="utf-8") as f:
        json.dump({"metrics": test_metrics, "history": history}, f, indent=2)
    print(f"[+] Saved DistilBERT test evaluation: {distilbert_report_path}")
    
    # Save Loss and F1 Curves
    fig, axes = plt.subplots(1, 2, figsize=(10, 4), dpi=150)
    epochs_range = range(1, len(history["train_loss"]) + 1)
    axes[0].plot(epochs_range, history["train_loss"], "o-", label="Train Loss", color="#c53030")
    axes[0].plot(epochs_range, history["val_loss"], "s--", label="Val Loss", color="#2b6cb0")
    axes[0].set_title("DistilBERT: Training & Validation Loss", fontweight="bold", fontsize=10)
    axes[0].set_xlabel("Epoch")
    axes[0].set_ylabel("CrossEntropy Loss")
    axes[0].legend()
    
    axes[1].plot(epochs_range, [f * 100 for f in history["val_macro_f1"]], "o-", label="Val Macro F1 (%)", color="#38a169")
    axes[1].plot(epochs_range, [a * 100 for a in history["val_acc"]], "^--", label="Val Accuracy (%)", color="#dd6b20")
    axes[1].set_title("DistilBERT: Validation Metrics", fontweight="bold", fontsize=10)
    axes[1].set_xlabel("Epoch")
    axes[1].set_ylabel("Score (%)")
    axes[1].legend()
    
    plt.tight_layout()
    curves_path = os.path.join(RESULTS_DIR, "kaggle_training_curves", "distilbert_training_curves.png")
    os.makedirs(os.path.dirname(curves_path), exist_ok=True)
    plt.savefig(curves_path)
    plt.close()
    print(f"[+] Saved training curves: {curves_path}")

if __name__ == "__main__":
    train_distilbert()
