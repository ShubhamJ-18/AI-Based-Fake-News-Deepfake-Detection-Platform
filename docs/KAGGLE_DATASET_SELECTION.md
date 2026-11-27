# TrustShield — Kaggle Dataset Evaluation & Selection Report

## 1. Executive Summary

This report provides a rigorous academic and empirical evaluation of candidate fake news datasets available on Kaggle to upgrade the **TrustShield** multimodal detection platform. 

The previous iteration of TrustShield utilized a combined McIntire & LIAR dataset (~6,335 McIntire articles and 12,836 short LIAR political claims), achieving approximately 76% accuracy due to cross-genre vocabulary mismatch and limited sample size. To build an industry-grade, publication-worthy NLP classifier capable of high generalization across both traditional machine learning (TF-IDF + Logistic Regression/SVM/Naive Bayes) and modern Transformer architectures (DistilBERT), a large-scale, high-veracity, peer-reviewed Kaggle dataset is required.

---

## 2. Evaluation Criteria

Candidate datasets were evaluated against the following criteria:
1. **Academic Provenance & Peer Review:** Clear publishing methodology and scientific citation.
2. **Scale & Sample Count:** Sufficient sample volume (>40,000 articles) to prevent lexical overfitting.
3. **Dual Modality (Headline + Full Article Body):** Availability of both `title` and long-form `text`.
4. **Class Balance:** Near 50/50 balance between authentic (REAL) and manipulated (FAKE) samples.
5. **Mitigation of Publisher / Source Artifact Leakage:** Elimination of repetitive agency signatures (e.g. "(Reuters) -") that artificially inflate test metrics without genuine semantic comprehension.
6. **Licensing:** Permissive open research licensing (e.g. CC BY 4.0 or CC0).
7. **Label Reliability:** Unambiguous, validated ground-truth labels.

---

## 3. Candidate Datasets Comparison Matrix

| Attribute | Candidate 1: WELFake (Selected) | Candidate 2: ISOT Fake News | Candidate 3: McIntire Cleaned | Candidate 4: UTKaggle Risdal |
| :--- | :--- | :--- | :--- | :--- |
| **Kaggle Dataset Name** | Fake News Classification | Fake and Real News Dataset | Clean Real and Fake News | Fake News / BS Detector |
| **Kaggle Owner** | Saurabh Shahane (`saurabhshahane`) | Clément Bisaillon (`clmentbisaillon`) | Jillani Software (`jillanisoftware`) | Megan Risdal (`mrisdal`) |
| **Kaggle URL** | [kaggle.com/datasets/saurabhshahane/fake-news-classification](https://www.kaggle.com/datasets/saurabhshahane/fake-news-classification) | [kaggle.com/datasets/clmentbisaillon/fake-and-real-news-dataset](https://www.kaggle.com/datasets/clmentbisaillon/fake-and-real-news-dataset) | [kaggle.com/datasets/jillanisoftware/clean-real-and-fake-news-dataset](https://www.kaggle.com/datasets/jillanisoftware/clean-real-and-fake-news-dataset) | [kaggle.com/datasets/mrisdal/fake-news](https://www.kaggle.com/datasets/mrisdal/fake-news) |
| **Primary Scientific Reference** | Verma et al., *IEEE TCSS* (2021) | Ahmed et al., *ISOT UVic* (2017) | McIntire (2016), GitHub/Kaggle | Risdal (2016), Kaggle / OpenSources |
| **Total Records** | **72,134** | 44,898 | 6,335 | 12,999 |
| **Columns** | `Unnamed: 0`, `title`, `text`, `label` | `title`, `text`, `subject`, `date` | `title`, `text`, `label` | `uuid`, `title`, `text`, `author`, `type` |
| **Class Distribution** | 35,028 Real (48.6%) / 37,106 Fake (51.4%) | 21,417 True (47.7%) / 23,481 Fake (52.3%) | 3,164 Real (49.9%) / 3,171 Fake (50.1%) | 12,999 Fake only (0% Real) |
| **Label Encoding** | Raw: `0 = FAKE`, `1 = REAL` | Separate CSV files (`True.csv`, `Fake.csv`) | Categorical strings (`REAL`, `FAKE`) | Multi-class fake types (`bias`, `bs`, `hate`) |
| **Full Article Text** | **Yes** (Long-form articles) | **Yes** (Long-form articles) | **Yes** (Long-form articles) | **Yes** (Scraped web articles) |
| **Headline Included** | **Yes** (`title`) | **Yes** (`title`) | **Yes** (`title`) | **Yes** (`title`) |
| **License** | **CC BY 4.0** | CC BY-NC-SA 4.0 | CC0 / Public Domain | CC0 / Public Domain |
| **Publisher Leakage Risk** | **Low** (Merged from 4 distinct corpora) | **Extremely High** (True articles prefixed with Reuters) | Low | High (Scraped from specific blogs) |

---

## 4. In-Depth Candidate Analysis

### Candidate 1: WELFake Dataset (SELECTED)
- **Scientific Provenance:** Published by P. K. Verma, P. Agrawal, I. Amorim, and R. Prodan, *"WELFake: Word Embedding Over Linguistic Features for Fake News Detection,"* in **IEEE Transactions on Computational Social Systems**, vol. 8, no. 4, pp. 881-893, Aug. 2021. Hosted on Zenodo (DOI: 10.5281/zenodo.4561253) and syndicated on Kaggle by Saurabh Shahane.
- **Advantages:**
  1. **Cross-Domain Fusion:** Specifically created to prevent machine learning algorithms from memorizing publisher-specific writing artifacts by synthesizing four independent collections: Kaggle, McIntire, Reuters, and BuzzFeed Political.
  2. **Substantial Statistical Power:** 72,134 articles provides a massive lexical space for n-gram feature extraction without sparse representation collapse.
  3. **Near Perfect Class Balance:** 51.4% Fake to 48.6% Real prevents naive majority-class guessing.
  4. **Commercial & Academic Permissibility:** CC BY 4.0 license allows full reuse, model checkpoint distribution, and academic benchmarking with proper attribution.
- **Identified Limitations & Mitigation:**
  - Raw data contains ~558 records with null titles and ~39 with null body texts.
  - Due to merging multiple collections, exact duplicate articles appear across original sub-sources.
  - *Mitigation:* The TrustShield data pipeline explicitly cleans nulls, deduplicates exact articles, and merges headline + text into a unified narrative vector.

### Candidate 2: ISOT Fake News Dataset
- **Published By:** Information Security and Object Technology (ISOT) Lab, University of Victoria.
- **Advantages:** Widely cited in 2017-2019 literature; clean file separation (`True.csv` and `Fake.csv`).
- **Disadvantages:**
  - **Severe Source Artifact Leakage:** Over 99% of `True.csv` entries begin with the exact wire-service string `"(Reuters) - "` or `WASHINGTON (Reuters)`. Models trained on ISOT achieve deceptive 99% accuracy simply by learning that the token `"reuters"` means `"Real"`, completely failing when tested on news from other outlets.
  - Narrow temporal and topical window (predominantly 2016-2017 US Presidential Election).

### Candidate 3: McIntire Cleaned Dataset
- **Published By:** George McIntire (2016).
- **Advantages:** Balanced, high quality, full articles.
- **Disadvantages:** Only 6,335 articles total. This was already used in TrustShield v1.0 and is insufficient for high-capacity Transformer fine-tuning without rapid overfitting. It serves far better as an external cross-dataset generalization benchmark.

### Candidate 4: UTKaggle Risdal Fake News Dataset
- **Published By:** Megan Risdal (2016).
- **Advantages:** Rich metadata (authors, sites).
- **Disadvantages:** Lacks a matched real news control dataset (all 12,999 records are unverified/fake). Cannot be used for binary classification without synthetic sampling.

---

## 5. Final Selection Decision

The **WELFake Dataset (`saurabhshahane/fake-news-classification`)** is chosen as the official primary dataset for the TrustShield NLP rebuild. It provides the optimal combination of peer-reviewed scientific validity, balanced class distribution, multi-source diversity, and scale (72,134 records).

To ensure zero leakage into production and academic compliance:
- Ground-truth label standardization: Raw WELFake encodes `0 = FAKE` and `1 = REAL`. The TrustShield pipeline standardizes all internal models to:
  $$\text{REAL} = 0, \quad \text{FAKE} = 1$$
- Stratified splitting is applied: 70% Train (~50,493), 15% Validation (~10,820), 15% Test (~10,821).
