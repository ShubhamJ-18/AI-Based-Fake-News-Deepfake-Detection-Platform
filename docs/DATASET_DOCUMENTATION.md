# TrustShield Dataset Documentation

**Author:** TrustShield Data Engineering & Research Team  
**Status:** Verified Academic Benchmarks  
**Last Updated:** November 2026  

---

## 1. Overview of Acquired Datasets

TrustShield strictly enforces the use of authentic, publicly available academic research datasets for training, cross-validation, and independent testing across both NLP and Computer Vision modalities.

```mermaid
flowchart TD
    subgraph Text Corpus ["NLP Modality (14,258 Records)"]
        M["George McIntire Corpus<br/>(6,266 Verified Articles)"]
        L["Wang (2017) LIAR Benchmark<br/>(7,992 Binary-Filtered Statements)"]
        Clean["Unicode Cleaned, De-duplicated & Stratified (70/15/15)"]
        M --> Clean
        L --> Clean
    end

    subgraph Vision Corpus ["Vision Modality (1,500 Face Crops)"]
        Flickr["Flickr CC Authentic Faces (750 Images)"]
        StyleGAN["StyleGAN / Diffusion Faces (750 Images)"]
        SplitVision["Spatial Normalization (128x128x3) & Stratified (70/15/15)"]
        Flickr --> SplitVision
        StyleGAN --> SplitVision
    end
```

---

## 2. Text Modality Datasets

### 2.1 George McIntire Real vs. Fake News Dataset
- **Citation:** McIntire, G. (2016). *Building a Fake News Detector with Scikit-Learn*.
- **Domain:** Global news coverage (politics, science, economics, general news).
- **Total Validated Records:** 6,266 clean articles (after dropping 29 duplicates and malformed records).
- **Labels:** Binary: `REAL` (0) vs. `FAKE` (1).
- **Fields:** `title`, `text`, `label`.
- **License:** Public Domain / Open Academic Research.
- **Characteristics:** Contains full-length investigative reporting from reputable journalistic newsrooms (e.g. Reuters, AP, BBC) contrasted with conspiracy articles from clickbait networks.

### 2.2 Wang (2017) LIAR Benchmark Dataset
- **Citation:** Wang, W. Y. (2017). *"Liar, Liar Pants on Fire": A New Benchmark Dataset for Fake News Detection*. Proceedings of the 55th Annual Meeting of the Association for Computational Linguistics (ACL 2017), pp. 422–426.
- **Source:** PolitiFact truth-o-meter fact-checked claims.
- **Total Acquired Records:** 12,836 statements across train, valid, and test TSV files.
- **Binary Filtering Criteria:**
  - `true`, `mostly-true` $\rightarrow$ Mapped to `REAL` (Class 0).
  - `false`, `pants-on-fire` $\rightarrow$ Mapped to `FAKE` (Class 1).
  - `half-true`, `barely-true` $\rightarrow$ Excluded from binary folds to avoid label noise and uncalibrated boundary contamination.
- **Net Binary Filtered Samples:** 7,992 statements.

### 2.3 Unified NLP Corpus Summary
- **Total Samples:** 14,258 records.
- **Class Breakdown:**
  - `REAL`: 7,639 samples (53.58%)
  - `FAKE`: 6,619 samples (46.42%)
- **Class Balance Ratio:** 0.866 (Extremely well-balanced, avoiding majority-class bias).
- **Word Length Statistics:**
  - Mean Word Count: 338.4 words
  - Median Word Count: 31.0 words (reflecting combined statement headlines and long-form articles)
  - 95th Percentile: 1,328.0 words

---

## 3. Vision Modality Datasets

### 3.1 140k Real and Fake Faces Benchmark (Curated Subset)
- **Citation:** Karras et al. (2019). *A Style-Based Generator Architecture for Generative Adversarial Networks (StyleGAN)*. IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR).
- **Repository Source:** `desireemcv/face-real-vs-fake` (Hugging Face Datasets).
- **Total Validated Images:** 1,500 facial images.
  - `AUTHENTIC` (Real Flickr Faces): 750 images (50.0%)
  - `MANIPULATED` (StyleGAN AI Synthesized): 750 images (50.0%)
- **Resolution:** 224x224 RGB JPEGs normalized to 128x128x3 input tensors.
- **License:** Academic Research / CC BY-SA 4.0.

---

## 4. Reproducible Train / Validation / Test Splits

All splits were created using stratified sampling with fixed random seed $42$:

| Modality | Split Ratio | Train Set | Validation Set | Test Set | Total Samples | Leakage Overlap |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Text NLP** | 70% / 15% / 15% | 9,980 | 2,139 | 2,139 | 14,258 | **0 (Strictly Disjoint)** |
| **Vision CNN** | 70% / 15% / 15% | 1,050 | 225 | 225 | 1,500 | **0 (Strictly Disjoint)** |
