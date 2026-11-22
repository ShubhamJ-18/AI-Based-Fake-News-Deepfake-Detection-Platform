# TrustShield Research Methodology

**Course:** Advanced Neural Network Architectures  
**Methodology Domain:** Multimodal Disinformation & Synthetic Media Countermeasures  

---

## 1. Problem Formulation

The TrustShield platform addresses two distinct analytical tasks:

1. **Text Credibility Scoring (NLP):**
   Given an unstructured textual article or statement $T = \{w_1, w_2, \dots, w_n\}$, determine a binary veracity indicator $\hat{y}_{text} \in \{0, 1\}$ (where $0 = \text{Real}, 1 = \text{Fake}$) along with calibrated class probability $P(\text{Fake} \mid T)$.
   
2. **Deepfake Facial Manipulation Detection (Vision):**
   Given an RGB facial photograph $I \in \mathbb{R}^{H \times W \times 3}$, determine whether $I$ is an authentic camera exposure ($0$) or a synthetic/manipulated facial image ($1$) synthesized via GANs or diffusion algorithms, yielding $P(\text{Manipulated} \mid I)$.

---

## 2. Text Modality Methodology

### 2.1 Preprocessing & Token Normalization
1. **Unicode Normalization:** NFKD decomposition to prevent homograph attacks and encoding inconsistencies.
2. **HTML Sanitization:** Unescaping entities and stripping markup tags using regex boundary rules.
3. **Lexical Filtering:** Dropping articles under 15 words or statements under 5 words to eliminate noise.

### 2.2 Feature Extraction: Sublinear N-Gram TF-IDF
Instead of bag-of-words counts, Term Frequency-Inverse Document Frequency is computed with sublinear scaling ($1 + \log(TF)$):
$$TF\text{-}IDF(t, d, D) = (1 + \log TF(t, d)) \times \log\left(\frac{1 + |D|}{1 + DF(t, D)}\right) + 1$$
We extract unigrams and bigrams ($1 \le n \le 2$) constrained to the top $10,000$ most informative vocabulary tokens with minimum document frequency $min\_df = 3$.

### 2.3 Model Families Evaluated
- **Balanced Logistic Regression:** Implements L2 regularization ($C = 1.5$) with inverse frequency class weights to balance minority class penalties.
- **Calibrated Linear Support Vector Machine:** Employs Platt scaling / 3-fold isotonic calibration (`CalibratedClassifierCV`) to convert SVM hyper-plane distance margins into calibrated probabilities.
- **Multinomial Naive Bayes:** Baseline generative model with Laplace additive smoothing ($\alpha = 0.5$).

### 2.4 Explainability & Feature Contribution
For Logistic Regression, the log-odds of a sample being fake is a linear combination of feature weights:
$$\log\left(\frac{P(\text{Fake})}{1 - P(\text{Fake})}\right) = \beta_0 + \sum_{i=1}^M \beta_i x_i$$
Tokens with highest positive coefficients $\beta_i > 0$ serve as suspicious sensational markers, while tokens with negative coefficients $\beta_i < 0$ represent standard journalistic credibility anchors.

---

## 3. Computer Vision Modality Methodology

### 3.1 Preprocessing & Facial Tensor Normalization
1. **Region of Interest (ROI) Localization:** Facial crop centered with $70\%$ bounding proportion.
2. **Spatial Rescaling:** Bicubic interpolation to $128 \times 128 \times 3$.
3. **Tensor Normalization:** Standardized using ImageNet channel distributions ($\mu = [0.485, 0.456, 0.406]$, $\sigma = [0.229, 0.224, 0.225]$).
4. **Data Augmentation (Training Only):**
   - Random Horizontal Flip ($p = 0.5$)
   - Random Affine Rotation ($\pm 10^\circ$)
   - Color Jitter (Brightness $\pm 10\%$, Contrast $\pm 10\%$)

### 3.2 Deep 2D-CNN Architecture
An 8-layer deep convolutional neural network was engineered specifically for facial boundary artifacts:
- **Block 1:** Conv2D (32 filters, $3\times3$) $\rightarrow$ BatchNorm $\rightarrow$ ReLU $\rightarrow$ MaxPool2D ($2\times2$)
- **Block 2:** Conv2D (64 filters, $3\times3$) $\rightarrow$ BatchNorm $\rightarrow$ ReLU $\rightarrow$ MaxPool2D ($2\times2$)
- **Block 3:** Conv2D (128 filters, $3\times3$) $\rightarrow$ BatchNorm $\rightarrow$ ReLU $\rightarrow$ MaxPool2D ($2\times2$)
- **Block 4:** Conv2D (256 filters, $3\times3$) $\rightarrow$ BatchNorm $\rightarrow$ ReLU $\rightarrow$ AdaptiveAvgPool2d ($4\times4$)
- **Classifier:** Dense (128 units, ReLU) $\rightarrow$ Dropout ($p=0.4$) $\rightarrow$ Dense (1 unit, Linear Logits)

### 3.3 Loss Function & Optimization
- **Loss:** Binary Cross-Entropy with Logits (`BCEWithLogitsLoss`), combining sigmoid activation with cross-entropy for numerical stability:
$$\mathcal{L}_{BCE} = - \left[ y \log \sigma(z) + (1 - y) \log (1 - \sigma(z)) \right]$$
- **Optimizer:** Adam ($\beta_1 = 0.9, \beta_2 = 0.999$, learning rate $\eta = 5 \times 10^{-4}$, weight decay $\lambda = 1 \times 10^{-4}$).
