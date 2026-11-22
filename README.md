# TrustShield — AI-Based Fake News and Deepfake Detection Platform

> **Course:** Advanced Neural Network Architectures  
> **Academic Project Type:** End Semester Examination (ESE) Capstone Project  
> **Platform Name:** TrustShield Detection Engine  
> **Current Version:** v1.1.0-production (Fully Verified)  

---

## 1. Executive Summary

**TrustShield** is an industry-grade, multimodal artificial intelligence verification platform engineered to detect digital disinformation and synthetic media manipulation across two key modalities:
1. **Textual Credibility & Fake News Analysis (NLP):** Evaluates news articles and claims against academic benchmarks using sublinear N-gram TF-IDF feature extraction, balanced Logistic Regression, Calibrated Linear SVMs, and Explainable AI token attribution.
2. **Deepfake Facial Media Detection (Computer Vision):** Detects generative facial synthesis artifacts using a custom 8-layer deep 2D Convolutional Neural Network (Conv2D + BatchNorm + MaxPool + Dropout + Dense) trained on genuine camera exposures vs. StyleGAN/Diffusion-synthesized faces.

---

## 2. Industry-Grade Architecture

TrustShield is built as a decoupled, multi-tier microservice architecture:

```mermaid
flowchart TD
    subgraph Client Tier ["Presentation Tier (Browser)"]
        UI["React 18 + Vite Web Dashboard<br/>(Port 3000)"]
    end

    subgraph Gateway Tier ["API Gateway & Persistence Tier"]
        API["Node.js Express API Gateway<br/>(Port 5000)"]
        DB[(Persistent SQLite Database<br/>backend/trustshield.db)]
        Security["Multer MIME Filter, File Size Limits, CORS"]
    end

    subgraph AI Tier ["AI/ML Microservice Tier"]
        FASTAPI["Python FastAPI Inference Engine<br/>(Port 8000)"]
        NLP_MODEL["TF-IDF Balanced Logistic Regression<br/>(F1: 74.44% | ROC-AUC: 0.8496)"]
        CNN_MODEL["8-Layer Deep 2D-CNN<br/>(Acc: 92.89% | ROC-AUC: 0.9807)"]
        EXPLAIN["Explainable AI Feature Log-Odds Engine"]
    end

    UI -->|"HTTP / REST (Proxy to Port 5000)"| API
    API --> Security
    Security --> DB
    Security -->|"REST Calls (Port 8000)"| FASTAPI
    FASTAPI --> NLP_MODEL
    FASTAPI --> CNN_MODEL
    FASTAPI --> EXPLAIN
```

---

## 3. Verified Empirical Results

All evaluations were conducted on independent, held-out test splits with **zero data leakage**:

### 3.1 NLP Text Classification (Test $N = 2,139$ Articles)
| Model Architecture | Accuracy | Precision | Recall | F1-Score | ROC-AUC | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Balanced Logistic Regression** | **76.34%** | **74.67%** | **74.22%** | **74.44%** | **0.8496** | **Active Production** |
| Calibrated Linear SVM | 75.46% | 75.83% | 69.18% | 72.35% | 0.8388 | Benchmark Evaluated |
| Multinomial Naive Bayes | 74.66% | 78.29% | 62.84% | 69.72% | 0.8322 | Benchmark Evaluated |

### 3.2 Deepfake Computer Vision (Test $N = 225$ Face Crops)
| Metric | Measured Value | Benchmark Baseline |
| :--- | :---: | :---: |
| **Test Accuracy** | **92.89%** | ~85.0% |
| **Test Precision** | **93.30%** | ~82.5% |
| **Test Recall** | **91.60%** | ~80.0% |
| **Test F1-Score** | **92.45%** | ~81.2% |
| **ROC-AUC Score** | **0.9807** | ~0.900 |
| **Inference Latency** | **~11.4 ms (CPU)** | < 100 ms |

---

## 4. Academic Dataset Provenance

TrustShield utilizes only peer-reviewed academic benchmarks with documented label mappings:

1. **George McIntire Real vs. Fake News Dataset:**
   - 6,266 validated full-length journalistic articles balanced between mainstream wire sources (Reuters, AP) and conspiratorial clickbait.
2. **Wang (2017) LIAR Benchmark (ACL 2017):**
   - 7,992 PolitiFact truth-o-meter statements filtered with documented criteria: Real (`true`, `mostly-true`) vs Fake (`false`, `pants-on-fire`). Ambiguous statements were excluded from binary folds to prevent boundary contamination.
3. **140k Real and Fake Faces Benchmark (Curated Subset):**
   - 1,500 facial images (750 Flickr authentic faces vs 750 StyleGAN/Diffusion-synthesized faces).
4. **Data Leakage Prevention:**
   - Automated set-intersection audits verified $Train \cap Validation = \emptyset$ and $Train \cap Test = \emptyset$.

---

## 5. Quick Start Guide (Windows 11)

### Option A: One-Click Startup (Recommended)
Double click or run from terminal:
```cmd
start_trustshield.bat
```
This automatically launches all three services and opens `http://localhost:3000` in your web browser.

### Option B: Automated Setup & Training from Scratch
```cmd
REM 1. Automated Setup & Dataset Acquisition
setup_windows.bat

REM 2. Train NLP Models
train_text_model.bat

REM 3. Train Deepfake Vision CNN
train_image_model.bat

REM 4. Run Automated Evaluation Test Suite
evaluate_models.bat

REM 5. Start the Platform
start_trustshield.bat
```

### Option C: Manual Terminal Execution

#### Terminal 1: Python FastAPI ML Engine
```cmd
python -m uvicorn ml_service.app:app --host 127.0.0.1 --port 8000
```

#### Terminal 2: Node.js Express API Gateway
```cmd
cd backend
node server.js
```

#### Terminal 3: React + Vite Frontend
```cmd
npm run dev
```
Navigate to: `http://localhost:3000`

---

## 6. Automated Testing

TrustShield includes a comprehensive Pytest test suite covering ML pipeline integrity, API contracts, and database persistence:

```cmd
python -m pytest tests -v
```

**Results:**
```text
tests/test_api_gateway.py::test_api_health PASSED
tests/test_api_gateway.py::test_system_status PASSED
tests/test_api_gateway.py::test_models_registry_endpoint PASSED
tests/test_api_gateway.py::test_analyze_text_e2e PASSED
tests/test_api_gateway.py::test_analyze_text_invalid_input PASSED
tests/test_api_gateway.py::test_analyze_image_e2e PASSED
tests/test_api_gateway.py::test_history_and_statistics PASSED
tests/test_ml_pipeline.py::test_splits_files_exist_and_non_empty PASSED
tests/test_ml_pipeline.py::test_nlp_model_loading_and_inference PASSED
tests/test_ml_pipeline.py::test_explainability_feature_weights PASSED
tests/test_ml_pipeline.py::test_vision_cnn_forward_pass PASSED
tests/test_ml_pipeline.py::test_vision_cnn_evaluation_metrics_validity PASSED

============================= 12 passed in 11.85s =============================
```

---

## 7. Project Documentation Index

Comprehensive academic and technical documentation is maintained under the [`docs/`](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/) directory:

- [Project Technical Audit](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/PROJECT_AUDIT.md)
- [System Architecture](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/SYSTEM_ARCHITECTURE.md)
- [Dataset Documentation](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/DATASET_DOCUMENTATION.md)
- [Dataset Acquisition Pipeline](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/DATASET_ACQUISITION.md)
- [Research Methodology](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/METHODOLOGY.md)
- [Model Architecture & Layer Breakdown](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/MODEL_ARCHITECTURE.md)
- [Optimization & Hyperparameter Analysis](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/OPTIMIZATION_ANALYSIS.md)
- [Experimental Setup](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/EXPERIMENTAL_SETUP.md)
- [Empirical Results](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/RESULTS.md)
- [Comparative Analysis](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/COMPARATIVE_ANALYSIS.md)
- [Diagnostic Error Analysis](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/ERROR_ANALYSIS.md)
- [REST API Documentation](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/API_DOCUMENTATION.md)
- [Security & Privacy Specifications](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/SECURITY.md)
- [System Limitations](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/LIMITATIONS.md)
- [Future Scope & Roadmap](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/FUTURE_SCOPE.md)
- [Windows 11 Setup Guide](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/SETUP_GUIDE.md)
- [ESE Mid-Review Defense Preparation](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/MID_REVIEW_PREPARATION.md)
- [Final System Status Audit](file:///s:/projects/AI-Based-Fake-News-Deepfake-Detection-Platform-main/docs/FINAL_PROJECT_STATUS.md)
