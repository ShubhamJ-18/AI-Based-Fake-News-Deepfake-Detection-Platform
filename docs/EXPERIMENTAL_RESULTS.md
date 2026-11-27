# TrustShield Experimental Results & Evaluation

## 1. Held-Out Test Evaluation (WELFake Corpus)

The primary benchmark evaluated all models against the held-out test split of **9,545 unseen articles** (5,219 REAL news articles, 4,326 FAKE news articles).

### Confusion Matrix: Production Calibrated Linear SVM
```
                    Predicted REAL (0)    Predicted FAKE (1)
Actual REAL (0)           5,066                   153
Actual FAKE (1)             166                 4,160
```
- **True Positives (Correctly Identified Fake News):** 4,160 articles
- **True Negatives (Correctly Identified Real News):** 5,066 articles
- **False Positives (Real News Mistakenly Flagged as Fake):** 153 articles (FP Rate: 2.93%)
- **False Negatives (Fake News Missed as Real):** 166 articles (FN Rate: 3.84%)

### Detailed Classification Report (Calibrated Linear SVM)
```
              precision    recall  f1-score   support

    REAL (0)     0.9683    0.9707    0.9695      5219
    FAKE (1)     0.9645    0.9616    0.9631      4326

    accuracy                         0.9666      9545
   macro avg     0.9664    0.9662    0.9663      9545
weighted avg     0.9666    0.9666    0.9666      9545
```

---

## 2. Receiver Operating Characteristic (ROC)

- **Calibrated Linear SVM:** $\text{ROC-AUC} = \mathbf{0.9940}$
- **Logistic Regression:** $\text{ROC-AUC} = 0.9933$
- **Random Forest:** $\text{ROC-AUC} = 0.9873$
- **Multinomial Naive Bayes:** $\text{ROC-AUC} = 0.9491$

*Visual artifacts generated and stored in:*
- `results/kaggle_roc_curves/kaggle_roc_curve.png`
- `results/kaggle_confusion_matrices/CalibratedLinearSVM_confusion_matrix.png`
- `results/kaggle_training_curves/kaggle_performance_tradeoffs.png`

---

## 3. Explainability Feature Weights

Extracted logistic regression coefficients reveal the strongest statistical markers of credibility vs. deception:

### Top Deceptive Markers (High Positive Coefficients $\rightarrow$ FAKE)
`image`, `featured image`, `source`, `via`, `breitbart`, `hillary clinton`, `obama`, `video`, `twitter`, `share`, `fbi`, `wire`, `donald`, `media`, `trump`

*Analysis:* Misinformation corpora heavily over-index on meta-textual sharing instructions (*"video"*, *"share"*, *"via"*), hyperpartisan political figureheads (*"obama"*, *"clinton"*), and attribution avoidance tactics (*"source"*, *"featured image"*).

### Top Credible Markers (High Negative Absolute Coefficients $\rightarrow$ REAL)
`reuters`, `said`, `spokesman`, `statement`, `tuesday`, `wednesday`, `thursday`, `friday`, `monday`, `officials`, `minister`, `reported`, `department`, `court`, `state`

*Analysis:* Credible news reporting is characterized by neutral attributive reporting verbs (*"said"*, *"reported"*), official sourcing designations (*"spokesman"*, *"officials"*, *"minister"*), and chronological temporal precision (*"tuesday"*, *"wednesday"*).
