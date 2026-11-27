# TrustShield Master Dataset Documentation

**Project:** TrustShield AI-Powered Misinformation & Deepfake Detection Platform  
**Academic Modality:** Advanced Neural Network Architectures  
**Status:** Industry-Grade Benchmark Suite  
**Last Updated:** November 2026  

---

## 1. Executive Summary

TrustShield integrates multi-source, peer-reviewed, authentic academic corpora to power its dual modalities:
1. **NLP Text Credibility Modality:** Primary training on the 72,134-article **WELFake Kaggle Benchmark** (IEEE TCSS 2021), with cross-dataset zero-shot generalization benchmarking on the **George McIntire Dataset** (6,335 articles) and the **Wang (2017) LIAR Benchmark** (12,836 political claims).
2. **Computer Vision Deepfake Modality:** 1,500 balanced 128x128 facial images comprising authentic photography (Flickr CC) and synthetic neural generative outputs (StyleGAN / Diffusion).

```mermaid
flowchart TD
    subgraph Primary NLP Training ["Primary Training Corpus: WELFake Benchmark (72,134 Raw Records)"]
        W["Kaggle / Zenodo WELFake<br/>(Verma et al., IEEE TCSS 2021)"]
        W_clean["Cleaned & Deduplicated (63,632 Articles)"]
        W --> W_clean
        W_train["Train 70% (44,542)"]
        W_val["Val 15% (9,545)"]
        W_test["Test 15% (9,545)"]
        W_clean --> W_train
        W_clean --> W_val
        W_clean --> W_test
    end

    subgraph Cross Dataset Eval ["Zero-Shot Generalization Benchmarks"]
        M["George McIntire (6,335 Articles)"]
        L["Wang (2017) LIAR (1,267 Test Claims)"]
    end

    subgraph Vision Corpus ["Vision Modality (1,500 Facial Crops)"]
        Flickr["Authentic Photographs (750)"]
        StyleGAN["Synthetic GAN Faces (750)"]
    end
```

---

## 2. Primary NLP Dataset: WELFake Benchmark

- **Kaggle Dataset Slug:** `saurabhshahane/fake-news-classification`
- **Kaggle URL:** [https://www.kaggle.com/datasets/saurabhshahane/fake-news-classification](https://www.kaggle.com/datasets/saurabhshahane/fake-news-classification)
- **Authoritative DOI:** [10.5281/zenodo.4561253](https://doi.org/10.5281/zenodo.4561253)
- **Scientific Citation:** P. K. Verma, P. Agrawal, I. Amorim, and R. Prodan, *"WELFake: Word Embedding Over Linguistic Features for Fake News Detection,"* in **IEEE Transactions on Computational Social Systems**, vol. 8, no. 4, pp. 881-893, Aug. 2021.
- **License:** Creative Commons Attribution 4.0 International (**CC BY 4.0**)
- **Raw Volume:** 72,134 news records (233.73 MB CSV)
- **Schema:**
  - `Unnamed: 0`: Serial index integer
  - `title`: Article headline (558 nulls, handled via body fallback)
  - `text`: Full body investigative reporting (39 nulls, handled via headline fallback)
  - `label`: Binary classification target (`0 = REAL`, `1 = FAKE`)
- **Cleaned Corpus Statistics:**
  - **Removed Exact Duplicate Articles:** 8,458 records
  - **Clean Unique Articles:** 63,632 records
  - **Class Balance:** 34,788 REAL (54.67%) vs. 28,844 FAKE (45.33%)
  - **Median Article Length:** 399 words (Mean: 540.8 words, 99th percentile: 2,767 words)

---

## 3. Cross-Dataset Generalization Benchmarks

### 3.1 George McIntire Real vs. Fake News Dataset
- **Citation:** McIntire, G. (2016). *Building a Fake News Detector with Scikit-Learn*.
- **Volume:** 6,335 articles (3,164 REAL, 3,171 FAKE).
- **Purpose in TrustShield:** Independent held-out out-of-distribution evaluation. Demonstrates whether models overfit to WELFake or capture genuine linguistic signatures of deceptive journalism.
- **Zero-Shot Test Performance:** **94.65% Accuracy, 94.64% Macro F1, 97.76% Fake Recall, 0.9893 ROC-AUC**.

### 3.2 Wang (2017) LIAR Benchmark Dataset
- **Citation:** Wang, W. Y. (2017). *"Liar, Liar Pants on Fire": A New Benchmark Dataset for Fake News Detection*. ACL 2017.
- **Source:** PolitiFact truth-o-meter political speeches and televised debates.
- **Volume:** 12,836 statements across train, valid, and test TSVs (1,267 in held-out test split).
- **Labels:** 6-class truth scale mapped to binary:
  - FAKE: `pants-fire`, `false`, `barely-true`
  - REAL: `half-true`, `mostly-true`, `true`
- **Purpose in TrustShield:** Domain shift quantification between long-form investigative journalism and short spoken political rhetoric.

---

## 4. Vision Modality Dataset

- **Corpus Size:** 1,500 facial portrait crops (750 Authentic, 750 Manipulated).
- **Resolution:** Uniformly resized and normalized to $128 \times 128 \times 3$.
- **Authentic Class:** High-resolution Flickr Creative Commons portraits verified for organic sensor noise and physical lighting consistency.
- **Manipulated Class:** StyleGAN and Diffusion-generated facial portraits displaying high-frequency spatial interpolation artifacts, boundary blending anomalies, and asymmetric pupil reflections.
- **Splits:** 70% Train (1,050 images), 15% Validation (225 images), 15% Test (225 images).
