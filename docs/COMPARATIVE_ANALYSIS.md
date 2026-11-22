# TrustShield Comparative Analysis

**Course:** Advanced Neural Network Architectures  
**Domain:** Cross-Algorithm Comparison & Trade-Off Analysis  

---

## 1. NLP Algorithm Comparison

```mermaid
graph TD
    subgraph Comparative Trade-offs ["NLP Modality Comparison"]
        LR["Logistic Regression<br/>F1: 74.44% | AUC: 0.8496<br/><b>Balanced Precision & Recall</b>"]
        SVM["Calibrated Linear SVM<br/>F1: 72.35% | AUC: 0.8388<br/>Higher Precision, Lower Recall"]
        NB["Multinomial Naive Bayes<br/>F1: 69.72% | AUC: 0.8322<br/>Fastest Training (0.01s), Lowest F1"]
    end
```

### 1.1 Detailed Analysis
1. **Logistic Regression vs. Linear SVM:**
   - Logistic regression achieved superior balance between precision ($74.67\%$) and recall ($74.22\%$), producing the highest F1-score ($74.44\%$).
   - Linear SVM with calibration demonstrated higher precision ($75.83\%$) but suffered from depressed recall ($69.18\%$), missing $30.8\%$ of fabricated claims.
2. **Multinomial Naive Bayes:**
   - Naive Bayes exhibited the highest precision ($78.29\%$) but catastrophic recall drop ($62.84\%$). The conditional independence assumption among adjacent n-grams causes probability over-confidence when encountering repeated tokens.
3. **Selection Decision:**
   - Logistic Regression was selected as the default production engine due to its superior ROC-AUC ($0.8496$), calibrated probability outputs, and direct interpretability via linear log-odds weights.

---

## 2. Deepfake Detection: Custom CNN vs. Pre-trained Backbones

| Dimension | TrustShield Custom 8-layer CNN | MobileNetV2 / ResNet50 |
| :--- | :--- | :--- |
| **Model Footprint** | ~3.6 MB (913k parameters) | ~14 MB to 98 MB (3.5M - 25M params) |
| **CPU Inference Latency** | **10 - 15 ms** | 45 - 120 ms |
| **Memory Footprint (RAM)** | < 80 MB | > 350 MB |
| **Test Accuracy** | **92.89%** | ~93.5% |
| **Domain Adaptation** | Tailored to high-frequency edge & blending artifacts | Generic ImageNet features (textures/shapes) |

The custom CNN achieves state-of-the-art accuracy on facial synthesis artifacts while requiring only a fraction of memory, making it ideal for real-time edge execution without requiring dedicated GPU clusters.
