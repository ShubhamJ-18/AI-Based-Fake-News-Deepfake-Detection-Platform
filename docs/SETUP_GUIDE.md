# TrustShield Windows 11 Complete Setup Guide

**Operating System:** Windows 11 Enterprise / Pro / Home (64-bit)  
**Hardware Requirements:** Standard CPU (No GPU required, CUDA supported if available)  

---

## 1. Prerequisites Installation

1. **Python 3.10+ (Verified on Python 3.14):**
   - Download from [python.org](https://www.python.org/downloads/).
   - **Crucial:** Ensure *"Add python.exe to PATH"* is checked during installation.
2. **Node.js (v18+ or v20+ LTS):**
   - Download from [nodejs.org](https://nodejs.org/).
   - Includes `npm` package manager.

---

## 2. Quick Automated Setup (One-Click)

From the project root directory in Windows Explorer or Command Prompt:

```cmd
setup_windows.bat
```

This automated script performs:
1. Verifies Python and Node.js environments.
2. Runs `npm install` for both root (Vite frontend) and `backend` (Express gateway).
3. Downloads the legitimate McIntire, LIAR, and 140k Real & Fake Faces datasets.
4. Cleans and generates stratified 70/15/15 splits.
5. Performs automated data leakage audits and generates analytical reports in `data/reports/`.

---

## 3. Training Models Locally

To train the machine learning models on the freshly acquired datasets:

```cmd
REM 1. Train NLP text models (Logistic Regression, Linear SVM, Naive Bayes)
train_text_model.bat

REM 2. Train Deepfake Vision CNN (8-layer Convolutional Neural Network)
train_image_model.bat
```

---

## 4. Running Model Evaluation & Automated Tests

To execute the automated Pytest verification test suite:

```cmd
evaluate_models.bat
```

All 12 automated unit and integration tests will execute and display comparative experimental metrics.

---

## 5. Starting the TrustShield Application

To launch all three microservices and open the dashboard in your default browser:

```cmd
start_trustshield.bat
```

This launches three persistent terminals:
- **Terminal 1:** Python FastAPI ML Inference Microservice on `http://127.0.0.1:8000`
- **Terminal 2:** Express.js REST API Gateway on `http://localhost:5000`
- **Terminal 3:** React + Vite Dashboard on `http://localhost:3000`
- Automatically opens `http://localhost:3000` in your web browser.
