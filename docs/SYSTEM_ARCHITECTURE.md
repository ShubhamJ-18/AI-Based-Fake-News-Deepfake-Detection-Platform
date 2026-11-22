# TrustShield System Architecture

**Document Version:** 1.0.0  
**Status:** Approved Architecture  
**Author:** TrustShield Technical Architecture Team  

---

## 1. High-Level Architectural Overview

TrustShield is structured as a decoupled, multi-tier microservice architecture designed for real-time multimodal credibility verification. The system separates user presentation, API orchestration and data persistence, and specialized AI/ML inference into distinct operational domains.

```mermaid
flowchart TD
    subgraph Client Tier ["Client Tier (Browser)"]
        UI["React 18 + Vite Dashboard<br/>(Tailwind/CSS Modules, Lucide Icons)"]
    end

    subgraph Gateway Tier ["API Gateway & Persistence Tier (Node.js/Express)"]
        API["Express REST API Gateway<br/>(Port 5000)"]
        Security["Security Middleware<br/>(Rate Limiting, Multer, MIME Filter, Helmet)"]
        DB[(Persistent Storage<br/>SQLite / PostgreSQL)]
    end

    subgraph AI Tier ["AI/ML Microservice Tier (Python / FastAPI)"]
        FASTAPI["FastAPI Inference Engine<br/>(Port 8000)"]
        
        subgraph NLP Engine ["NLP Modality Pipeline"]
            TFIDF["TF-IDF Vectorizer (10,000 N-Grams)"]
            NLP_MODEL["Balanced Logistic Regression / Linear SVM"]
            EXPLAIN["Feature Contribution & Token Explainability Engine"]
        end
        
        subgraph Vision Engine ["Computer Vision Modality Pipeline"]
            FACE["Face Localization & Alignment Engine"]
            CNN["Deep 2D-CNN / MobileNet Feature Extractor"]
            VISION_EXPLAIN["Spatial Artifact Analysis & Confidence Calibration"]
        end

        REGISTRY["Model Metadata & Artifact Registry"]
    end

    UI -->|"HTTP / REST API (Port 3000 / Proxy)"| API
    API --> Security
    Security --> DB
    Security -->|"Internal REST Calls (Port 8000)"| FASTAPI
    FASTAPI --> NLP Engine
    FASTAPI --> Vision Engine
    FASTAPI --> REGISTRY
```

---

## 2. Component Specifications

### 2.1 Presentation Tier (`src/`)
- **Technology:** React 18, Vite 5, Lucide Icons, Chart.js.
- **Responsibilities:**
  - Responsive single-page application with dark and light themes.
  - Interactive multi-tab interface:
    - **Dashboard:** Aggregated live scan statistics, verification distributions, model operational metrics.
    - **News Scanner:** Full-text credibility analysis, token-level attribution highlights, confidence gauge.
    - **Deepfake Detector:** Drag-and-drop facial media upload, face bounding box preview, manipulation probability breakdown.
    - **Scan Logs:** Real-time search, category/verdict filtering, pagination, and inspection of past scans.
    - **Model Registry & Research:** Transparency interface detailing model versions, dataset provenance, training dates, and formal validation metrics.
  - Client-side validation: character limits, allowed image formats (JPEG, PNG, WebP), file size enforcement (< 10 MB).

### 2.2 Backend Gateway & Persistence Tier (`backend/`)
- **Technology:** Node.js (v18+), Express.js (v4.18+), SQLite (`better-sqlite3` / `sqlite3`) with PostgreSQL abstraction.
- **Responsibilities:**
  - Secure reverse proxy and API request routing.
  - Input validation, multipart form parsing, file type verification (magic bytes and MIME check).
  - Rate limiting (e.g. 100 requests per 15 minutes per IP) to prevent denial of service.
  - Persistent storage of scan logs, audit events, and performance telemetry.
  - Standardized JSON responses following JSend / REST specifications.

### 2.3 Machine Learning Microservice Tier (`ml_service/`)
- **Technology:** Python 3.10+, FastAPI, Uvicorn, Scikit-learn, PyTorch / Torchvision.
- **Responsibilities:**
  - Lifespan model caching: models loaded once during server initialization.
  - Asynchronous non-blocking inference endpoints:
    - `POST /api/v1/predict/text`: Text sanitization, tokenization, TF-IDF vectorization, calibrated probability inference, n-gram contribution attribution.
    - `POST /api/v1/predict/image`: Image validation, face localization, spatial tensor normalization, deep CNN inference.
    - `GET /api/v1/models`: Real-time inspection of active model weights, training parameters, and benchmark accuracy.
    - `GET /api/v1/health`: Liveness probe and compute resource monitoring (CPU/GPU utilization).

---

## 3. Data Flow Diagrams

### 3.1 Text Verification Sequence
```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Frontend as React Dashboard
    participant Backend as Express Gateway
    participant DB as SQLite Database
    participant ML as FastAPI ML Service

    User->>Frontend: Submits text article / headline
    Frontend->>Backend: POST /api/v1/analyze/text { text }
    Backend->>Backend: Validate input schema & character count
    Backend->>ML: POST /api/v1/predict/text { text }
    ML->>ML: Preprocess, vectorizer transform, model predict_proba
    ML->>ML: Compute feature importance & keywords
    ML-->>Backend: 200 OK { verdict, score, confidence, explanations, latency }
    Backend->>DB: INSERT scan record into database
    Backend-->>Frontend: 200 OK { id, verdict, score, explanations, timestamp }
    Frontend-->>User: Displays credibility score, verdict badge, highlighted keywords
```

### 3.2 Image Deepfake Verification Sequence
```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Frontend as React Dashboard
    participant Backend as Express Gateway
    participant DB as SQLite Database
    participant ML as FastAPI ML Service

    User->>Frontend: Uploads face image
    Frontend->>Backend: POST /api/v1/analyze/image (multipart/form-data)
    Backend->>Backend: Validate MIME type & file size (<10MB)
    Backend->>ML: POST /api/v1/predict/image (multipart file)
    ML->>ML: PIL image decode, face detection & cropping
    ML->>ML: Normalize tensor (128x128x3), CNN forward pass
    ML-->>Backend: 200 OK { verdict, manipulationProbability, faceDetected, latency }
    Backend->>DB: INSERT image scan record
    Backend-->>Frontend: 200 OK { id, verdict, probability, metadata }
    Frontend-->>User: Displays manipulation probability meter, facial analysis verdict
```

---

## 4. Database Schema Design (SQLite / PostgreSQL)

```sql
CREATE TABLE IF NOT EXISTS scan_records (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL CHECK(type IN ('Text Scan', 'Media Scan')),
    source TEXT NOT NULL,
    verdict TEXT NOT NULL CHECK(verdict IN ('REAL', 'FAKE', 'UNVERIFIED', 'AUTHENTIC', 'MANIPULATED', 'UNCERTAIN')),
    score REAL NOT NULL,
    confidence REAL NOT NULL,
    details TEXT, -- JSON-serialized explanation tokens or face metadata
    latency_ms REAL NOT NULL,
    model_version TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS model_registry (
    model_id TEXT PRIMARY KEY,
    modality TEXT NOT NULL,
    algorithm TEXT NOT NULL,
    dataset_name TEXT NOT NULL,
    accuracy REAL NOT NULL,
    f1_score REAL NOT NULL,
    artifact_path TEXT NOT NULL,
    trained_at DATETIME NOT NULL
);
```
