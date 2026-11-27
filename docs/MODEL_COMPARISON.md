# TrustShield Model Comparison & Empirical Benchmark Report

## 1. Experimental Setup

All models were evaluated on the exact same held-out test split of **9,545 unseen articles** from the WELFake Kaggle corpus (5,219 REAL, 4,326 FAKE) under identical preprocessing and feature representation.

- **Feature Extractor:** Sublinear N-gram TF-IDF ($n \in \{1, 2\}$, vocabulary size = 15,000, $\text{min\_df} = 3$, stop words = 'english').
- **Random Seed:** $42$ across all splits and initializations.
- **Hardware:** Intel Core i7 / AMD64 Architecture, CPU execution.

---

## 2. Master Empirical Comparison Table

| Model Architecture | Accuracy | Macro F1 | Fake Recall | Fake Precision | Real F1 | ROC-AUC | Training Time | Latency (ms/sample) | Model Size |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Calibrated Linear SVM (Selected)** | **96.66%** | **96.63%** | 96.16% | **96.45%** | **97.06%** | **0.9940** | 3.12 s | 0.0014 ms | 0.34 MB |
| **Logistic Regression (L2)** | 96.34% | 96.31% | **96.39%** | 95.58% | 96.80% | 0.9933 | 0.39 s | **0.0004 ms** | **0.12 MB** |
| **Random Forest (100 Trees)** | 93.95% | 93.91% | 93.78% | 92.94% | 94.75% | 0.9873 | 12.64 s | 0.0124 ms | 37.08 MB |
| **Multinomial Naive Bayes** | 87.77% | 87.71% | 88.97% | 84.80% | 89.87% | 0.9491 | **0.04 s** | 0.0009 ms | 0.46 MB |

---

## 3. Analysis by Model Family

### 3.1 Calibrated Linear Support Vector Machine (SELECTED AS PRODUCTION MODEL)
- **Hyperparameters:** $C = 1.0$, `class_weight='balanced'`, Platt sigmoid calibration with 3-fold cross-validation.
- **Key Strengths:**
  - Highest test accuracy (**96.66%**) and highest macro F1 (**96.63%**).
  - Outstanding ROC-AUC of **0.9940**, demonstrating near-flawless rank separation between credible journalism and deceptive narratives.
  - Probability calibration ensures confidence scores accurately reflect epistemic uncertainty.
  - Serialization footprint is exceptionally compact (0.34 MB), suitable for high-density containerized deployment.

### 3.2 L2-Regularized Logistic Regression
- **Hyperparameters:** $C = 2.0$, penalty = L2, `class_weight='balanced'`, solver = L-BFGS.
- **Key Strengths:**
  - Microsecond inference latency (0.0004 ms per sample).
  - Direct feature weight interpretability: regression coefficients directly map to log-odds contributions, powering TrustShield's explainability visualizer.
  - Strong fake news recall of **96.39%**.

### 3.3 Random Forest Classifier
- **Hyperparameters:** 100 decision trees, max depth = 40, `min_samples_split=5`.
- **Observations:** Solid accuracy (93.95%), but larger memory footprint (37.08 MB) and higher latency (0.0124 ms/sample) without matching linear margin performance on high-dimensional sparse TF-IDF vectors.

### 3.4 Multinomial Naive Bayes
- **Hyperparameters:** $\alpha = 0.25$ (Laplace smoothing).
- **Observations:** Fastest training (0.04s), but strong feature independence assumption degrades performance on nuanced stylistic phrase collocations (87.77% accuracy).
