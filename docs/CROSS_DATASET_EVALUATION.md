# TrustShield Cross-Dataset Generalization & Out-of-Distribution Report

## 1. Motivation & Experimental Protocol

A common defect in academic machine learning is intra-dataset overfitting: models learn spurious lexical correlations unique to one dataset's scraping methodology or publishing window, achieving 98% accuracy on its own test split while collapsing to random guessing on news from other sources.

To prove genuine learning, the production model trained on the **WELFake Kaggle Corpus** was evaluated **zero-shot** (without retraining or parameter adaptation) on two external benchmark corpora:
1. **George McIntire Real vs. Fake News Benchmark (6,335 articles)**
2. **Wang (2017) LIAR Benchmark (1,267 political claims)**

---

## 2. Empirical Cross-Dataset Results

| Evaluation Target | News Genre / Modality | Sample Size | Accuracy | Macro F1 | Fake Recall | Fake Precision | ROC-AUC |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **WELFake Held-Out Split (In-Distribution)** | Long-form News Articles | 9,545 | 96.66% | 96.63% | 96.16% | 96.45% | 0.9940 |
| **George McIntire Benchmark (Zero-Shot)** | Long-form News Articles | 6,335 | **94.65%** | **94.64%** | **97.76%** | **92.03%** | **0.9893** |
| **Wang (2017) LIAR Benchmark (Zero-Shot)** | Short Political Claims (1-2 sentences) | 1,267 | 46.41% | 40.00% | 90.60% | 44.41% | 0.5428 |

---

## 3. Deep Architectural Analysis

### 3.1 George McIntire Benchmark: Near-Perfect Transfer (94.65% Accuracy, 0.9893 ROC-AUC)
- **High Genre Congruence:** McIntire contains long-form investigative articles with standard journalistic structure (headline + multi-paragraph body), matching the WELFake training corpus.
- **Exceptional Fake News Recall (97.76%):** Of the 3,171 deceptive articles in McIntire, the WELFake-trained model successfully caught **3,100 fake articles**.
- **Conclusion:** Demonstrates that the model has learned robust, invariant stylistic and lexical signatures of deceptive journalism rather than memorizing WELFake scraping artifacts.

### 3.2 Wang (2017) LIAR Benchmark: Domain Shift Analysis
- **Severe Genre & Structural Divergence:**  
  LIAR consists of brief, spoken political soundbites (average length: 17.9 words) extracted from televised debates, radio ads, and interviews, evaluated by PolitiFact fact-checkers.
- **Why Article-Trained Models Cannot Be Evaluated naively on LIAR:**
  1. **Absence of Narrative Context:** An article model expects sourcing verbs (*"spokesman said"*, *"reported on Friday"*), introductory attribution, and paragraph flow. Isolated 15-word quotes lack these structural indicators entirely.
  2. **Fact-Checking vs. Stylistic Credibility:** A political claim can be stated with complete grammatical sobriety and polite neutrality while being factual falsehood (e.g. *"Wisconsin created 50,000 jobs last quarter"*). Pure NLP style analysis cannot verify numerical statistics without real-time database querying.
  3. **High Fake Recall (90.60%):** Because political rhetoric frequently employs persuasive and polarized vocabulary, the model conservatively flags most claims as unverified/deceptive, yielding high recall (90.60%) with lower precision (44.41%).

**Key Finding for Thesis & Viva:**  
Stylistic NLP models are valid and effective for **article-level document verification** (as proven by 94.65% cross-dataset accuracy on McIntire), but sentence-level fact verification requires external knowledge-graph retrieval rather than stylistic analysis alone.
