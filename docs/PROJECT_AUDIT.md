# TrustShield Comprehensive Project Audit

**Document Version:** 1.0.0  
**Audit Date:** November 2026  
**Auditor:** Senior AI & Software Engineering Audit Team  
**Course Context:** Advanced Neural Network Architectures — ESE Capstone Project  
**System Evaluated:** TrustShield Detection Engine (v1.0.0-prototype)

---

## 1. Executive Summary

A comprehensive, line-by-line architectural and operational audit of the TrustShield codebase was conducted across all subsystems: frontend (`src/`), backend REST API (`backend/`), machine learning scripts and model artifacts (`ml/`), and mobile client (`mobile/`).

The audit revealed a severe disparity between the documentation claims in `README.md` and the actual codebase implementation. While the user interface presented attractive styling, the underlying analytical engine was entirely non-functional, relying on hardcoded heuristics, synthetic random number generators (`Math.random()`), and uninitialized neural networks saved to disk without training.

This document identifies all operational, architectural, algorithmic, and security deficiencies, followed by an immediate, prioritized remediation and transformation plan to elevate TrustShield to an industry-grade, genuinely functional AI platform.

---

## 2. Component-by-Component Audit Findings

### 2.1 Machine Learning Subsystem (`ml/`)

| File | Claimed Functionality | Actual Code Analysis | Severity |
| :--- | :--- | :--- | :--- |
| `ml/dataset.csv` | Comprehensive training corpus for NLP credibility analysis | Contains only **20 synthetic sample rows** (10 fake, 10 real). No real-world news articles, journalistic sources, or authentic data distribution. | **CRITICAL** |
| `ml/text_classification.py` | Advanced NLP model with BERT tokenization and balanced logistic regression | Trains TF-IDF (max 500 features) on the 20 rows. 75/25 split yields a test set of only 5 samples. BERT is merely a non-executing mockup with comments (`# In a real environment...`). | **CRITICAL** |
| `ml/deepfake_cnn.py` | 8-layer Convolutional Neural Network with OpenCV Haar-Cascade face detection | Instantiates an untrained Keras `Sequential` CNN and immediately saves uninitialized weights as `deepfake_cnn.h5`. Face detection falls back to `np.random.rand(1, 128, 128, 3)`. Never trained on any real image data. | **CRITICAL** |
| `ml/train.py` | Master training orchestration script | Contains invalid imports (`from fakenews.fakenews.ml.text_classification import ...`) which immediately throw an `ImportError`. | **CRITICAL** |
| `ml/models/deepfake_cnn.h5` | Trained deep learning weights for facial manipulation detection | Uninitialized weights compiled directly after instantiation with zero training epochs on any real or fake face dataset. | **CRITICAL** |
| `ml/models/nlp_classifier.pkl` | Trained NLP classifier | Overfitted to 15 synthetic sentences, completely incapable of generalizing to real news. | **CRITICAL** |

### 2.2 Backend Microservice (`backend/`)

| File | Claimed Functionality | Actual Code Analysis | Severity |
| :--- | :--- | :--- | :--- |
| `backend/server.js` (`/api/detect/text`) | REST API for NLP text credibility classification | Performs string matching on 5 hardcoded keywords (`secret agenda`, `conspiracy theory`, etc.) and subtracts 20 points per match from 100. Does not call any ML model or vectorizer. | **CRITICAL** |
| `backend/server.js` (`/api/detect/media`) | Deepfake image classification via CNN model | Generates manipulation score via `Math.round(50 + Math.random() * 45)`. Completely fabricated predictions with zero computer vision execution. | **CRITICAL** |
| `backend/firebase.js` | Firebase Admin SDK persistent datastore | Falls back to an ephemeral in-memory JavaScript `Map()`. All scan records are lost when the server restarts or restarts in background. | **HIGH** |
| Security & Input Validation | Secure enterprise API | Missing file upload handlers (Multer), MIME validation, magic-byte checks, rate limiting, and structured request schemas. | **HIGH** |

### 2.3 Frontend Application (`src/`)

| Component | Claimed Functionality | Actual Code Analysis | Severity |
| :--- | :--- | :--- | :--- |
| `src/components/NewsScanner.jsx` | Real-time AI news verification UI | Uses client-side `setTimeout` with a hardcoded list of 12 sensational strings to simulate processing. Completely bypasses the backend API. | **CRITICAL** |
| `src/components/MediaScanner.jsx` | Real-time face detection and CNN deepfake scanner | Canvas animation drawing green scanning lines with `setInterval`. Generates a static score with zero backend or model interaction. | **CRITICAL** |
| `src/App.jsx` | Analytics Dashboard | Computes statistics strictly from browser `localStorage` containing synthetic scan logs. No connection to central database records. | **HIGH** |
| Navigation & Pages | Multi-page enterprise intelligence dashboard | Missing dedicated pages for Model Registry, Dataset Provenance, Experimental Results, and Scan Details. | **MEDIUM** |

---

## 3. Vulnerability and Risk Matrix

```mermaid
quadrantChart
    title Audit Risk & Impact Matrix
    x-axis Low Technical Debt --> High Technical Debt
    y-axis Low Academic/Operational Risk --> High Academic/Operational Risk
    quadrant-1 Immediate Refactor Required
    quadrant-2 High Priority Remediation
    quadrant-3 Low Priority Enhancements
    quadrant-4 Architectural Debt
    "Backend Math.random() & Keywords": [0.95, 0.98]
    "Untrained CNN weights (.h5)": [0.92, 0.95]
    "20-sample Fake Dataset": [0.90, 0.92]
    "Frontend Disconnected Mockups": [0.88, 0.90]
    "Broken Imports in ml/train.py": [0.85, 0.85]
    "In-memory Ephemeral DB": [0.65, 0.75]
    "Missing OpenCV Dependency": [0.55, 0.60]
    "Missing Security & MIME Checks": [0.70, 0.80]
```

---

## 4. Prioritized Engineering Remediation Plan

### Phase 1: Real Dataset Acquisition & Pipeline
1. **Text Dataset Acquisition:**
   - Integrate legitimate academic datasets: ISOT Fake News Dataset, LIAR Benchmark, and McIntire Real/Fake News.
   - Implement `data/scripts/download_text_datasets.py` and `prepare_text_dataset.py`.
   - Apply clean label normalization: binary mapped (`REAL` vs `FAKE`) with documented exclusion criteria for ambiguous categories.
   - Ensure reproducible 70/15/15 stratified train/val/test splits with zero identity/publisher leakage.
2. **Deepfake Image Dataset Acquisition:**
   - Acquire verified real and synthetic facial image sets from legitimate research benchmarks (e.g., 140k Real and Fake Faces, Celeb-DF sample benchmarks).
   - Implement automated image validation, face detection/cropping, and tensor normalization.

### Phase 2: Genuine Model Training & Evaluation
1. **NLP Text Classification Models:**
   - Implement and compare: TF-IDF + Logistic Regression (balanced), Linear Support Vector Machines (Calibrated), and Multinomial Naive Bayes.
   - Train on the verified corpus, record training curves, and output genuine evaluation metrics (Accuracy, Precision, Recall, F1, ROC-AUC).
   - Implement feature importance extraction (top positive/negative n-grams) for real explainability.
2. **Deepfake Computer Vision Models:**
   - Build a clean Convolutional Neural Network with Batch Normalization, Dropout, and Dense layers.
   - Implement data augmentation (random flips, rotations) for training only.
   - Train on authentic vs manipulated facial crops with validation loss monitoring and checkpointing.
   - Export genuine trained weights and evaluation artifacts (confusion matrices, ROC curves).

### Phase 3: Python FastAPI Machine Learning Microservice
1. Establish a high-performance Python FastAPI service (`ml_service/`):
   - Pre-loads trained models at application startup to eliminate per-request cold-start latency.
   - `/api/v1/predict/text`: Returns prediction, confidence, probability breakdown, top contributory keywords, and latency.
   - `/api/v1/predict/image`: Accepts multipart image upload, validates MIME/format, extracts face bounding boxes, runs CNN inference, and returns manipulation confidence.
   - `/api/v1/models`: Exposes model registry and training metadata.

### Phase 4: Express Backend & Persistent Storage
1. Replace mock handlers with real ML service forwarding.
2. Implement local SQLite persistence with SQL schema migrations for persistent scan logs, statistics, and audit trails.
3. Add security middleware: Multer file upload validation, MIME sniffing, size limiters, rate limiting, and CORS restrictions.

### Phase 5: Production React Frontend & Verification
1. Connect `NewsScanner` and `MediaScanner` to live backend API endpoints.
2. Build genuine explainability and probability visualization components.
3. Implement real-time dashboard analytics populated from the persistent database.
4. Add Model Information, Research & Datasets, and Scan Details views.
5. Create comprehensive automated test suites (Pytest for ML, Vitest/Supertest for API).
6. Provide Windows 11 execution batch scripts and complete academic documentation.
