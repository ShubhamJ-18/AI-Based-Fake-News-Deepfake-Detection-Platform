# TrustShield REST API Documentation

**Version:** v1.1.0-production  
**Base URL:** `http://localhost:5000` (Gateway) | `http://127.0.0.1:8000` (ML Service)  

---

## 1. System Endpoints

### 1.1 Health Probe
`GET /api/v1/health`
- **Response:**
```json
{
  "status": "ok",
  "service": "TrustShield API Gateway",
  "version": "v1.1.0-production",
  "database": "SQLite (Persistent)",
  "ml_service": {
    "status": "healthy",
    "device": "cpu",
    "models_loaded": {
      "text_classifier": true,
      "vision_cnn": true
    }
  }
}
```

### 1.2 System Telemetry
`GET /api/v1/system/status`
- Returns gateway uptime, memory status, and database metrics.

### 1.3 Active Model Registry
`GET /api/v1/models`
- Returns active model architectures, training parameters, sample counts, and benchmark accuracy.

---

## 2. Analytical Endpoints

### 2.1 Analyze Text Credibility
`POST /api/v1/analyze/text`
- **Headers:** `Content-Type: application/json`
- **Request Body:**
```json
{
  "text": "Breaking: Scientists publish verifiable astronomical findings..."
}
```
- **Response (201 Created):**
```json
{
  "id": "txt_31223a93ae05",
  "type": "Text Scan",
  "source": "Breaking: Scientists publish verifiable...",
  "verdict": "REAL",
  "score": 85.5,
  "confidence": 85.5,
  "details": {
    "probabilities": { "REAL": 85.5, "FAKE": 14.5 },
    "explanations": [
      { "token": "scientists", "weight": 0.82, "category": "credibility_marker" }
    ],
    "model_name": "LogisticRegression",
    "ml_inference_time_ms": 1.3
  },
  "latency_ms": 15,
  "model_version": "v1.1.0-production",
  "created_at": "2026-11-20 14:25:00"
}
```

### 2.2 Analyze Face Media Deepfake
`POST /api/v1/analyze/image`
- **Headers:** `Content-Type: multipart/form-data`
- **Form Field:** `image` (Binary JPEG, PNG, or WebP file)
- **Response (201 Created):**
```json
{
  "id": "img_ccaa9e862aa9",
  "type": "Media Scan",
  "source": "portrait.jpg",
  "verdict": "MANIPULATED",
  "score": 62.98,
  "confidence": 62.98,
  "details": {
    "face_detected": true,
    "bounding_box": { "x": 34, "y": 22, "width": 156, "height": 156 },
    "manipulation_probability": 62.98,
    "model_name": "TrustShield_Custom_CNN",
    "ml_inference_time_ms": 10.64
  },
  "latency_ms": 23,
  "model_version": "v1.1.0-production",
  "created_at": "2026-11-20 14:26:22"
}
```

---

## 3. History & Persistence Endpoints

### 3.1 Get Scan History
`GET /api/v1/history`
- **Query Parameters:** `type` (optional), `verdict` (optional), `search` (optional), `limit` (default 50), `offset` (default 0).

### 3.2 Get Scan by ID
`GET /api/v1/history/:id`

### 3.3 Delete Scan Record
`DELETE /api/v1/history/:id`

### 3.4 Clear All Records
`DELETE /api/v1/history`

### 3.5 Aggregated Database Analytics
`GET /api/v1/stats`
