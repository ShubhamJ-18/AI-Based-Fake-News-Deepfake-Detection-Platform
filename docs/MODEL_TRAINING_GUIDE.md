# TrustShield Model Training & Benchmark Guide

## 1. Architecture Overview

TrustShield provides a dual-tiered NLP model hierarchy:
1. **Production-Optimized Traditional ML Baselines:** High-throughput, microsecond-latency classifiers trained on 15,000 sublinear TF-IDF n-grams (Logistic Regression, Calibrated Linear SVM, Naive Bayes, Random Forest).
2. **Deep Learning Sequence Classification:** Fine-tuned DistilBERT transformer with attention masking and linear learning rate scheduling.

---

## 2. Step-by-Step Training Workflow

### Step 1: Acquire Kaggle WELFake Dataset
```bash
# Windows Batch Script:
download_kaggle_dataset.bat

# Or direct Python command:
python data/scripts/download_kaggle_dataset.py
```
*Acquires the 233.73 MB WELFake dataset to `data/raw/text/kaggle_selected_dataset/WELFake_Dataset.csv` via Kaggle CLI or authoritative Zenodo mirror.*

### Step 2: Audit & Inspect Dataset
```bash
# Windows Batch Script:
audit_kaggle_dataset.bat

# Or direct Python command:
python data/scripts/audit_kaggle_dataset.py
```
*Generates audit reports, class balance charts, and length histograms in `data/reports/`.*

### Step 3: Preprocess & Generate Stratified Splits
```bash
# Windows Batch Script:
prepare_kaggle_dataset.bat

# Or direct Python command:
python data/scripts/prepare_kaggle_dataset.py
```
*Deduplicates 8,458 records, cleans HTML entities, maps labels (`REAL = 0, FAKE = 1`), and partitions into 70% train (44,542), 15% validation (9,545), and 15% test (9,545).*

### Step 4: Train Machine Learning Benchmarks
```bash
# Windows Batch Script:
train_nlp_baselines.bat

# Or direct Python command:
python ml/train_kaggle_models.py
```
*Fits vectorizer and trains 4 models. Selects best model using validation macro F1 (Calibrated Linear SVM: 96.33% val F1 / 96.66% test accuracy). Automatically serializes production model to `ml_service/models/` and extracts explainability feature weights.*

### Step 5: Fine-Tune DistilBERT Transformer (Deep Learning)
```bash
# Windows Batch Script:
train_distilbert.bat

# Or direct Python command:
python ml/train_distilbert.py
```
*Fine-tunes `distilbert-base-uncased` with early stopping and learning rate warmup. On CPU, a safety sample subset (2,000 train / 500 val / 500 test) is trained for rapid local demonstration. For full GPU training, see the Colab guide below.*

### Step 6: Zero-Shot Cross-Dataset Evaluation
```bash
# Windows Batch Script:
evaluate_nlp_models.bat

# Or direct Python command:
python ml/evaluate_cross_dataset.py
```
*Evaluates the newly trained production model on George McIntire (6,335 articles) and Wang (2017) LIAR (1,267 political claims) without retraining.*

---

## 3. Google Colab GPU Fine-Tuning Guide (DistilBERT)

To train DistilBERT on all 44,542 training articles with a free cloud GPU:
1. Open [Google Colab](https://colab.research.google.com).
2. Set Runtime $\rightarrow$ Change runtime type $\rightarrow$ **T4 GPU**.
3. Clone repository and run:
```bash
!pip install -q transformers torch pandas scikit-learn
!python data/scripts/download_kaggle_dataset.py
!python data/scripts/prepare_kaggle_dataset.py
!python ml/train_distilbert.py --epochs 3 --batch_size 32 --max_len 256
```
4. Download the resulting checkpoint directory from `ml/models/distilbert_checkpoint/`.
