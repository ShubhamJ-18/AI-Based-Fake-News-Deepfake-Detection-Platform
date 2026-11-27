# TrustShield Project Limitations & Epistemic Boundaries

## 1. Foundational Limitations of Automated Misinformation Detection

TrustShield is an automated artificial intelligence classification suite designed to detect stylistic, structural, and visual anomalies. It is **not** an infallible arbiter of objective truth.

```mermaid
flowchart LR
    A["User Input Text/Image"] --> B["TrustShield ML Engine"]
    B --> C["Stylistic & Statistical Anomaly Scoring"]
    C -.->|Automated Heuristic| D["Assistance for Human Fact-Checkers"]
    C -.-x|NOT| E["Definitive Proof of Objective Truth"]
```

---

## 2. NLP Text Classification Limitations

### 2.1 The Distinction Between Style and Truth
- The model evaluates **how** a story is written, not **what** happened in reality.
- A fabricated article written in dry, formal wire-service prose (e.g. simulating Reuters) may receive an artificially high credibility score because it mimics legitimate journalism stylistically.
- Conversely, an authentic emergency report written with urgency, capital letters, or emotive adjectives may trigger high deceit scores.

### 2.2 Temporal & Emerging News Blindspots
- The training corpus reflects news reporting patterns through 2021-2026.
- Emerging breaking news events containing novel vocabulary, unfamiliar entity names, or geopolitical developments not present in the training distribution will exhibit higher epistemic uncertainty.

### 2.3 Satire, Parody, and Irony
- Satirical outlets (such as *The Onion*, *The Babylon Bee*, *Private Eye*) intentionally emulate the structure of real news to deliver comedic commentary.
- The NLP model cannot discern satirical intent or ironical subtext without pragmatic world knowledge.

### 2.4 Multilingual & Cross-Cultural Boundaries
- The current NLP model is trained strictly on English-language journalism.
- Evaluating non-English text or vernacular dialects will result in vocabulary sparsity and unreliable outputs.

---

## 3. Computer Vision Deepfake Limitations

### 3.1 Resolution & Compression Artifacts
- The vision CNN is calibrated on $128 \times 128$ aligned facial crops.
- Heavy social media recompression (e.g. WhatsApp, Twitter, TikTok lossy JPEG compression) degrades high-frequency pixel noise patterns, potentially creating false positives or obscuring GAN blending boundaries.

### 3.2 Non-Facial Media
- The image model specifically analyzes facial manipulation. It cannot evaluate satellite imagery, architectural photography, or document forgery.

---

## 4. Ethical & Deployment Guidelines

1. **Human-in-the-Loop Requirement:** TrustShield scores must always serve as decision-support signals for journalists, researchers, and moderators—never as autonomous censorship triggers.
2. **Transparent Confidence Reporting:** Prediction scores reflect statistical model confidence within the learned distribution, not the mathematical probability of real-world veracity.
