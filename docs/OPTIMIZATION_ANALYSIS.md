# TrustShield Optimization & Hyperparameter Analysis

**Course:** Advanced Neural Network Architectures  
**Domain:** Computational Optimization, Convergence, and Regularization  

---

## 1. Optimization Strategy for Computer Vision Modality

### 1.1 Optimizer Selection: Adam vs. SGD with Momentum
During preliminary convergence analysis, the 8-layer CNN was evaluated under two optimization algorithms:

1. **Stochastic Gradient Descent with Nesterov Momentum:**
   - $\eta = 0.01, \mu = 0.9$
   - Required 18+ epochs to achieve $84\%$ training accuracy due to flat loss plateaus in spatial convolutional layers.
2. **Adam (Adaptive Moment Estimation):**
   - $\eta = 5 \times 10^{-4}, \beta_1 = 0.9, \beta_2 = 0.999, \epsilon = 1 \times 10^{-8}$
   - Rapid convergence: reached $86.5\%$ in Epoch 1, stabilizing at $92.9\%$ by Epoch 6.
   - Dynamic per-parameter learning rate scaling prevented oscillating updates on large convolutional weight gradients.

### 1.2 Regularization Strategies
- **Batch Normalization (2D):** Placed after every Conv2D layer before ReLU activations. Stabilizes internal covariate shift, allowing a higher initial learning rate without divergence.
- **Dropout ($p = 0.4$):** Randomly zeroes out activations prior to the final dense projection, breaking co-adaptation of hidden features.
- **Weight Decay ($\lambda = 1 \times 10^{-4}$):** L2 penalty on network weights prevents over-fitting to specific background artifacts in the StyleGAN training images.

### 1.3 Learning Progression (Empirical History)

| Epoch | Training Loss | Training Accuracy | Validation Loss | Validation Accuracy | Status |
| :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | 0.3146 | 86.5% | 0.1905 | 93.3% | Initialized |
| 2 | 0.2357 | 90.8% | 0.1896 | 92.0% | Converging |
| 3 | 0.2086 | 92.4% | 0.2129 | 88.9% | Slight fluctuation |
| 4 | 0.2002 | 92.5% | 0.2014 | 92.0% | Recovering |
| 5 | 0.2059 | 92.1% | 0.1783 | 92.4% | Refining |
| **6** | **0.1902** | **92.9%** | **0.1642** | **94.7%** | **Best Checkpoint** |

---

## 2. Optimization Strategy for NLP Modality

### 2.1 Hyperparameter Grid
- **Inverse Regularization ($C$):** Evaluated $C \in \{0.1, 0.5, 1.0, 1.5, 2.0, 5.0\}$.
  - $C = 1.5$ provided the optimal balance between high training fidelity ($87.2\%$) and test generalization ($76.34\%$), preventing severe over-fitting observed at $C=5.0$.
- **Sublinear TF Scaling:** Replacing raw token frequency with $1 + \log(TF)$ reduced the undue influence of repetitive words in lengthy articles.
- **Class Balancing:** Balanced class weighting dynamically adjusted penalties for False vs Real articles based on corpus ratios.
