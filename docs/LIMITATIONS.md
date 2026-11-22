# TrustShield System Limitations

**Course:** Advanced Neural Network Architectures  
**Status:** Transparent Engineering Audit  

---

## 1. NLP Text Classification Limitations

1. **Absence of Real-Time World Knowledge:**
   The NLP model classifies veracity based on lexical markers, linguistic sensationalism, and n-gram associations learned from training benchmarks. It does not perform live web search or cross-reference real-time wire feeds.
2. **Subtle & Sophisticated Disinformation:**
   State-sponsored or highly professional disinformation written in dry, academic, or formal journalistic tone can bypass lexical classifiers because it lacks overt sensational vocabulary.
3. **Multilingual Constraints:**
   The current production vectorizer is optimized for the English language. Articles in other languages require dedicated cross-lingual embeddings (e.g. mBERT or XLM-RoBERTa).

---

## 2. Computer Vision Deepfake Limitations

1. **Resolution Degradation & Severe Compression:**
   When synthetic face images undergo repeated social media compression (e.g. WhatsApp, Facebook re-encoding), spatial high-frequency artifacts can be attenuated, slightly degrading detection accuracy.
2. **Post-Processing Filtering Bias:**
   Heavy beauty filters, digital airbrushing, or heavy makeup can sometimes register false-positive manipulation scores due to smoothed skin texture resembling GAN synthesis.
3. **Facial Isolation Constraint:**
   The model analyzes single facial regions. Full-body deepfakes or scene context manipulations (e.g. background insertion) are not evaluated by the facial CNN alone.
