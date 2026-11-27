# TrustShield — NLP Preprocessing & Data Engineering Methodology

## 1. Overview and Architecture

TrustShield enforces an end-to-end, scientifically defensible text preprocessing and representation pipeline tailored for fake news detection across heterogeneous corpora. 

In misinformation research, aggressive text preprocessing (such as removing all punctuation, lowercasing without distinction, or removing stop words indiscriminately) frequently destroys critical linguistic markers of deception—including excessive punctuation (`!!`, `???`), uppercase sensationalism, emotional vocabulary, and rhetorical hedging. 

Our preprocessing pipeline is designed to eliminate formatting noise and structural redundancies while preserving affective and stylistic cues.

```mermaid
flowchart TD
    A["Raw WELFake CSV (72,134 Records)"] --> B["Content Length Filter (>= 20 Chars)"]
    B --> C["HTML Unescaping & Tag Stripping"]
    C --> D["Unicode & Whitespace Normalization"]
    D --> E["Cross-Headline Body Synthesis (full_text)"]
    E --> F["Deduplication (Exact Full-Text Elimination)"]
    F --> G["Standardized Binary Label Mapping (REAL=0, FAKE=1)"]
    G --> H["Clean Master Corpus (63,632 Unique Articles)"]
    H --> I["Stratified Splitting (70% Train, 15% Val, 15% Test)"]
    I --> J["Train Split (44,542)"]
    I --> K["Validation Split (9,545)"]
    I --> L["Held-Out Test Split (9,545)"]
```

---

## 2. Text Normalization Pipeline

### 2.1 Missing Value Resolution
- Raw articles containing null headlines (`title`) or null bodies (`text`) are reconciled:
  - If a headline is present without body text, the headline functions as the full narrative statement.
  - If body text is present without a headline, the body text is used directly.
  - If both headline and body are absent or contain fewer than 20 characters, the record is dropped.

### 2.2 Entity & Tag Sanitization
- **HTML Unescaping:** Web-scraped artifacts (e.g. `&quot;`, `&amp;`, `&#39;`, `&lt;`) are unescaped into valid characters.
- **Tag Removal:** HTML markup tags (such as `<br />`, `<p>`, `<div>`, `</span>`) are replaced with uniform single whitespace.
- **Unicode Punctuation Harmonization:** Non-standard curly quotation marks (`“`, `”`, `‘`, `’`) and em-dashes (`—`) are standardized to standard ASCII equivalents to prevent sparse character vocabulary explosion.
- **Whitespace Normalization:** Multi-line break runs, tabs, and excess spaces are collapsed into single space tokens.

### 2.3 Semantic Fusion (`full_text`)
News credibility is heavily mediated by the relationship between the headline and the body. Sensationalist misinformation frequently exhibits headline-body dissonance (clickbait headlines leading to unverified or unrelated bodies). TrustShield combines the sanitized headline and sanitized body into a single structured string:
$$\text{full\_text} = \text{clean\_title} + \text{". "} + \text{clean\_body}$$

---

## 3. Deduplication Strategy & Leakage Prevention

Due to the aggregation of four sub-sources in the WELFake compilation (Kaggle, McIntire, Reuters, and BuzzFeed), duplicated articles exist across source boundaries.
1. **Conflicting Label Filtering:** Articles sharing identical text but assigned conflicting ground-truth labels across original sub-sources are identified and eliminated.
2. **Exact Deduplication:** Exact string duplicates of `full_text` are pruned, retaining only the first occurrence. Across the raw corpus, **8,458 exact duplicate articles** were removed, resulting in a clean corpus of **63,632 unique articles**.
3. **Train-Validation-Test Leakage Elimination:** Vectorizers and vocabulary frequencies are fit **strictly on the 70% training split**. The validation and held-out test splits are transformed using the fitted training vocabulary, guaranteeing zero test set contamination.

---

## 4. Stratified Data Partitioning

A fixed random seed ($\text{seed} = 42$) was utilized with class stratification across all subsets:

| Partition | Percentage | Total Samples | REAL Articles (Class 0) | FAKE Articles (Class 1) |
| :--- | :--- | :--- | :--- | :--- |
| **Training Set** | 70.0% | 44,542 | 24,351 (54.67%) | 20,191 (45.33%) |
| **Validation Set** | 15.0% | 9,545 | 5,218 (54.67%) | 4,327 (45.33%) |
| **Held-Out Test Set** | 15.0% | 9,545 | 5,219 (54.67%) | 4,326 (45.33%) |
| **Total Clean Corpus** | 100.0% | 63,632 | 34,788 (54.67%) | 28,844 (45.33%) |

---

## 5. Feature Engineering: Sublinear N-Gram TF-IDF

For traditional machine learning algorithms, textual tokens are converted into high-dimensional numerical vectors using sublinear term-frequency inverse-document-frequency ($\text{TF-IDF}$):

$$\text{TF-IDF}(t, d, D) = (1 + \log(\text{tf}(t, d))) \times \log\left(\frac{1 + |D|}{1 + |\{d \in D : t \in d\}|}\right) + 1$$

- **N-Gram Range:** $(1, 2)$ — incorporates both individual keywords (unigrams) and contiguous two-word collocations (bigrams like *"white house"*, *"breaking news"*, *"fake claims"*).
- **Sublinear TF Scaling:** Logarithmic frequency damping ($1 + \log(\text{tf})$) mitigates dominance by long articles repeating identical words.
- **Vocabulary Truncation:** Constrained to top 15,000 features ranked by corpus frequency, maintaining microsecond inference latency while covering 99.4% of topical vocabulary.
- **Minimum Document Frequency ($\text{min\_df}=3$):** Prunes single-occurrence typos and idiosyncratic tokens.
