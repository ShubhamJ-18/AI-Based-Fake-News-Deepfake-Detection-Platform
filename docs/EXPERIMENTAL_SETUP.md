# TrustShield Experimental Setup

**Course:** Advanced Neural Network Architectures  
**Status:** Reproducible Experimental Environment  

---

## 1. Hardware & Environment Specifications

- **Operating System:** Windows 11 Enterprise (64-bit)
- **CPU Architecture:** Multi-Core Intel / AMD x86_64
- **Memory (RAM):** 16 GB+
- **GPU Acceleration:** Optional (PyTorch CPU execution verified with optimized BLAS/OpenMP threading)
- **Python Runtime:** Python 3.14.5
- **Node.js Runtime:** Node.js v18+

---

## 2. Software Dependencies & Libraries

### Core ML & Deep Learning Libraries
- `torch`: 2.14.1
- `torchvision`: 0.29.1
- `scikit-learn`: 1.8.0
- `numpy`: 2.4.6
- `pandas`: 3.0.3
- `pillow`: 12.2.0
- `pyarrow`: 24.0.0
- `huggingface_hub`: 2.1.1
- `fastapi`: 0.136.3
- `uvicorn`: 0.48.0
- `pytest`: 9.0.3

### Backend & Frontend Stack
- `express`: 4.18.2
- `sqlite3`: 5.1.7
- `multer`: 1.4.5
- `react`: 18.3.1
- `vite`: 5.4.21
- `lucide-react`: 0.300.0

---

## 3. Experimental Reproducibility Protocol

All data splitting, initialization, and model fitting procedures employ fixed pseudorandom seeds:
- Python Random: `random.seed(42)`
- NumPy Random: `np.random.seed(42)`
- PyTorch: `torch.manual_seed(42)`
- Scikit-Learn: `random_state=42`

All test sets ($N = 2,139$ for text, $N = 225$ for vision) were completely isolated prior to feature extraction and model fitting to strictly prohibit test set leakage.
