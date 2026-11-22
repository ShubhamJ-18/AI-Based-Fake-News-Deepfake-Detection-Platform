# TrustShield Model Architecture Specifications

**Document Version:** 1.0.0  
**Domain:** Neural Network Topology & Layer Details  

---

## 1. NLP Text Classifier Topology

```mermaid
graph LR
    Input["Input Text Corpus<br/>(Headline / Article Body)"] --> Pre["Unicode Normalization<br/>& Regex Cleaning"]
    Pre --> Vec["TF-IDF Vectorizer<br/>(10,000 Unigrams & Bigrams)"]
    Vec --> LR["Balanced Logistic Regression<br/>(C=1.5, L2 Penalty)"]
    LR --> Calib["Calibrated Sigmoid Output"]
    Calib --> Verdict["Probabilities:<br/>P(Real), P(Fake)"]
```

### Layer Parameters
- **Vocabulary Size:** 10,000 max features
- **N-Gram Range:** $(1, 2)$ (Unigrams & Bigrams)
- **Sublinear Term Frequency:** Enabled ($1 + \log(TF)$)
- **Regularization:** L2 Ridge penalty with inverse strength $C = 1.5$
- **Class Weighting:** Balanced ($w_j = \frac{N}{2 \times N_j}$)

---

## 2. Computer Vision 2D-CNN Topology

```mermaid
graph TD
    Input["RGB Image (128x128x3)"] --> C1["Conv2D (32, 3x3) + BatchNorm + ReLU"]
    C1 --> P1["MaxPool2D (2x2) -> [64x64x32]"]
    P1 --> C2["Conv2D (64, 3x3) + BatchNorm + ReLU"]
    C2 --> P2["MaxPool2D (2x2) -> [32x32x64]"]
    P2 --> C3["Conv2D (128, 3x3) + BatchNorm + ReLU"]
    C3 --> P3["MaxPool2D (2x2) -> [16x16x128]"]
    P3 --> C4["Conv2D (256, 3x3) + BatchNorm + ReLU"]
    C4 --> AP["AdaptiveAvgPool2D (4x4) -> [4x4x256]"]
    AP --> Flat["Flatten -> [4,096 Units]"]
    Flat --> FC1["Dense (128 Units) + ReLU"]
    FC1 --> Drop["Dropout (p=0.4)"]
    Drop --> Out["Dense (1 Unit, Linear Logit)"]
    Out --> Sig["Sigmoid -> P(Manipulated)"]
```

### Layer-by-Layer Architectural Breakdown

| Stage | Layer Type | Input Shape | Output Shape | Parameters | Activation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Input** | Tensor | $(3, 128, 128)$ | $(3, 128, 128)$ | 0 | - |
| **Block 1** | Conv2d (3, 32, k=3, p=1) | $(3, 128, 128)$ | $(32, 128, 128)$ | 896 | - |
| | BatchNorm2d (32) | $(32, 128, 128)$ | $(32, 128, 128)$ | 64 | ReLU |
| | MaxPool2d (2, 2) | $(32, 128, 128)$ | $(32, 64, 64)$ | 0 | - |
| **Block 2** | Conv2d (32, 64, k=3, p=1) | $(32, 64, 64)$ | $(64, 64, 64)$ | 18,496 | - |
| | BatchNorm2d (64) | $(64, 64, 64)$ | $(64, 64, 64)$ | 128 | ReLU |
| | MaxPool2d (2, 2) | $(64, 64, 64)$ | $(64, 32, 32)$ | 0 | - |
| **Block 3** | Conv2d (64, 128, k=3, p=1)| $(64, 32, 32)$ | $(128, 32, 32)$ | 73,856 | - |
| | BatchNorm2d (128) | $(128, 32, 32)$ | $(128, 32, 32)$ | 256 | ReLU |
| | MaxPool2d (2, 2) | $(128, 32, 32)$ | $(128, 16, 16)$ | 0 | - |
| **Block 4** | Conv2d (128, 256, k=3, p=1)| $(128, 16, 16)$ | $(256, 16, 16)$| 295,168 | - |
| | BatchNorm2d (256) | $(256, 16, 16)$ | $(256, 16, 16)$| 512 | ReLU |
| | AdaptiveAvgPool2d (4, 4) | $(256, 16, 16)$ | $(256, 4, 4)$ | 0 | - |
| **Classifier**| Flatten | $(256, 4, 4)$ | $(4096)$ | 0 | - |
| | Linear (4096, 128) | $(4096)$ | $(128)$ | 524,416 | ReLU |
| | Dropout ($p=0.4$) | $(128)$ | $(128)$ | 0 | - |
| | Linear (128, 1) | $(128)$ | $(1)$ | 129 | Linear |
| **Total** | **Trainable Parameters:** | **913,921** | | | |
