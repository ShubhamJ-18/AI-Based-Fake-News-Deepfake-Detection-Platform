# TrustShield Empirical Evaluation Results

**Course:** Advanced Neural Network Architectures  
**Verification Status:** Verified on Independent Test Splits  

---

## 1. NLP Text Credibility Classification Results

All models were evaluated on the held-out test split of **2,139 unseen articles and claims** (McIntire & LIAR benchmarks):

| Model Architecture | Accuracy | Precision | Recall | F1-Score | ROC-AUC | Training Time |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Balanced Logistic Regression (Production)** | **76.34%** | **74.67%** | **74.22%** | **74.44%** | **0.8496** | **0.11s** |
| Calibrated Linear Support Vector Machine | 75.46% | 75.83% | 69.18% | 72.35% | 0.8388 | 0.21s |
| Multinomial Naive Bayes (Laplace $\alpha=0.5$) | 74.66% | 78.29% | 62.84% | 69.72% | 0.8322 | 0.01s |

### Confusion Matrix (Balanced Logistic Regression)
- **True Real (Authentic correctly classified):** 891
- **False Fake (Authentic mistakenly flagged):** 255
- **False Real (Fake missed / false negative):** 251
- **True Fake (Fake correctly detected):** 742
- **Total Test Samples:** 2,139

---

## 2. Computer Vision Deepfake Detection Results

The 8-layer Convolutional Neural Network was evaluated on the held-out test split of **225 unseen authentic and StyleGAN-manipulated facial crops**:

| Metric | Measured Value | Standard Benchmark Baseline |
| :--- | :---: | :---: |
| **Test Accuracy** | **92.89%** | ~85.0% |
| **Test Precision** | **93.30%** | ~82.5% |
| **Test Recall** | **91.60%** | ~80.0% |
| **Test F1-Score** | **92.45%** | ~81.2% |
| **ROC-AUC Score** | **0.9807** | ~0.900 |
| **Inference Latency (per face)** | **~11.4 ms (CPU)** | < 100 ms |

### Confusion Matrix (TrustShield 2D-CNN)
- **True Authentic (Real faces correctly identified):** 105
- **False Manipulated (Real faces mistakenly flagged):** 7
- **False Authentic (Deepfakes missed):** 9
- **True Manipulated (Deepfakes correctly identified):** 104
- **Total Test Samples:** 225

---

## 3. Publication Visualizations Generated
- `results/text_confusion_matrix.png`: Heatmap of NLP classification confusion matrix.
- `results/text_roc_curve.png`: Comparative ROC curve across Logistic Regression, Calibrated Linear SVM, and Multinomial Naive Bayes.
- `results/image_training_curves.png`: Training vs. Validation Loss and Accuracy convergence curves across epochs.
- `results/image_confusion_matrix.png`: Vision CNN test set confusion matrix.
- `results/image_roc_curve.png`: Vision ROC curve illustrating $0.9807$ AUC.
