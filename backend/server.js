const express = require('express');
const cors = require('cors');
const multer = require('multer');
const crypto = require('crypto');
const db = require('./database');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const ML_SERVICE_URL = (process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');

const RETRYABLE_STATUSES = new Set([502, 503, 504]);

function sanitizeErrorBody(raw) {
  if (!raw) return 'Empty response from ML service.';
  const trimmed = raw.trim();
  if (trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html')) {
    return 'ML service is waking up or temporarily unavailable (HTTP proxy error).';
  }
  return trimmed.length > 300 ? trimmed.slice(0, 300) + '...' : trimmed;
}

async function fetchMlWithRetry(url, buildOptions, maxRetries = 4) {
  let lastError = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const opts = typeof buildOptions === 'function' ? buildOptions() : { ...buildOptions };
      const res = await fetch(url, { ...opts, signal: AbortSignal.timeout(45000) });
      if (res.ok || !RETRYABLE_STATUSES.has(res.status) || attempt === maxRetries) {
        return res;
      }
      console.warn(`[!] ML service returned HTTP ${res.status} on attempt ${attempt + 1}/${maxRetries + 1}; retrying...`);
    } catch (err) {
      lastError = err;
      if (attempt === maxRetries) throw err;
      console.warn(`[!] ML service request failed (${err.message}) on attempt ${attempt + 1}/${maxRetries + 1}; retrying...`);
    }
    const delayMs = 2000 * (attempt + 1);
    await new Promise(resolve => setTimeout(resolve, delayMs));
  }
  throw lastError || new Error('ML service unreachable after retries.');
}

// Upload configuration (Multer)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type '${file.mimetype}'. Only JPEG, PNG, and WebP are allowed.`));
    }
  }
});

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '2mb' }));

// 1. Health & Status Endpoints
app.get(['/api/status', '/api/v1/health'], async (req, res) => {
  try {
    const mlHealthRes = await fetch(`${ML_SERVICE_URL}/api/v1/health`, { signal: AbortSignal.timeout(5000) }).catch(() => null);
    const mlHealth = mlHealthRes && mlHealthRes.ok ? await mlHealthRes.json() : { status: 'offline' };

    res.json({
      status: 'ok',
      service: 'TrustShield API Gateway',
      version: 'v1.1.0-production',
      database: 'SQLite (Persistent)',
      ml_service: mlHealth
    });
  } catch (error) {
    res.status(500).json({ status: 'degraded', error: error.message });
  }
});

app.get('/api/v1/system/status', async (req, res) => {
  try {
    const mlModelsRes = await fetch(`${ML_SERVICE_URL}/api/v1/models`).catch(() => null);
    const mlModels = mlModelsRes && mlModelsRes.ok ? await mlModelsRes.json() : null;
    const stats = await db.getStatistics();

    res.json({
      gateway: {
        status: 'online',
        port: PORT,
        uptime_seconds: process.uptime(),
        node_version: process.version
      },
      ml_service: {
        url: ML_SERVICE_URL,
        status: mlModels ? 'connected' : 'unreachable',
        models: mlModels
      },
      database_metrics: stats
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/v1/models', async (req, res) => {
  try {
    const mlRes = await fetch(`${ML_SERVICE_URL}/api/v1/models`);
    if (!mlRes.ok) {
      return res.status(502).json({ error: 'Failed to retrieve models from ML service.' });
    }
    const data = await mlRes.json();
    res.json(data);
  } catch (error) {
    res.status(502).json({ error: 'ML Service unreachable: ' + error.message });
  }
});

// 2. Real NLP Text Credibility Analysis Endpoint
app.post(['/api/v1/analyze/text', '/api/detect/text'], async (req, res) => {
  const startTime = Date.now();
  try {
    const { text } = req.body;
    if (!text || typeof text !== 'string' || text.trim().length < 10) {
      return res.status(400).json({ error: 'Valid text content is required (minimum 10 characters).' });
    }

    // Call Python FastAPI ML Service with cold-start retry handling
    const mlResponse = await fetchMlWithRetry(`${ML_SERVICE_URL}/api/v1/predict/text`, () => ({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    }));

    if (!mlResponse.ok) {
      const errBody = await mlResponse.text();
      const safeDetails = sanitizeErrorBody(errBody);
      console.error(`[x] ML Text Service Error (HTTP ${mlResponse.status}):`, safeDetails);
      return res.status(mlResponse.status >= 500 ? 502 : mlResponse.status).json({
        error: `ML Text Classification Engine error (HTTP ${mlResponse.status}): ${safeDetails}`,
        details: safeDetails
      });
    }

    const prediction = await mlResponse.json();
    const scanId = 'txt_' + crypto.randomBytes(6).toString('hex');
    const totalLatency = Date.now() - startTime;

    // Persist to SQLite
    const scanRecord = {
      id: scanId,
      type: 'Text Scan',
      source: text.substring(0, 80) + (text.length > 80 ? '...' : ''),
      verdict: prediction.verdict,
      score: prediction.score,
      confidence: prediction.confidence,
      details: {
        probabilities: prediction.probabilities,
        explanations: prediction.explanations,
        model_name: prediction.model_name,
        ml_inference_time_ms: prediction.inference_time_ms
      },
      latency_ms: totalLatency,
      model_version: prediction.model_version
    };

    const saved = await db.addScan(scanRecord);
    res.status(201).json(saved);
  } catch (error) {
    console.error('[x] Analyze Text API error:', error);
    res.status(500).json({ error: 'Internal NLP text analysis pipeline failed: ' + error.message });
  }
});

// 3. Real Deepfake Computer Vision Analysis Endpoint
app.post(['/api/v1/analyze/image', '/api/detect/media'], upload.single('image'), async (req, res) => {
  const startTime = Date.now();
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'An image file upload is required.' });
    }

    // Forward image buffer to FastAPI ML Service with cold-start retry handling
    const mlResponse = await fetchMlWithRetry(`${ML_SERVICE_URL}/api/v1/predict/image`, () => {
      const formData = new FormData();
      const blob = new Blob([req.file.buffer], { type: req.file.mimetype });
      formData.append('file', blob, req.file.originalname || 'upload.jpg');
      return {
        method: 'POST',
        body: formData
      };
    });

    if (!mlResponse.ok) {
      const errBody = await mlResponse.text();
      const safeDetails = sanitizeErrorBody(errBody);
      console.error(`[x] ML Vision Service Error (HTTP ${mlResponse.status}):`, safeDetails);
      return res.status(mlResponse.status >= 500 ? 502 : mlResponse.status).json({
        error: `ML Computer Vision Engine error (HTTP ${mlResponse.status}): ${safeDetails}`,
        details: safeDetails
      });
    }

    const prediction = await mlResponse.json();
    const scanId = 'img_' + crypto.randomBytes(6).toString('hex');
    const totalLatency = Date.now() - startTime;

    // Persist to SQLite
    const scanRecord = {
      id: scanId,
      type: 'Media Scan',
      source: req.file.originalname || 'Facial Image Upload',
      verdict: prediction.verdict,
      score: prediction.manipulation_probability,
      confidence: prediction.confidence,
      details: {
        face_detected: prediction.face_detected,
        bounding_box: prediction.bounding_box,
        manipulation_probability: prediction.manipulation_probability,
        model_name: prediction.model_name,
        ml_inference_time_ms: prediction.inference_time_ms
      },
      latency_ms: totalLatency,
      model_version: prediction.model_version
    };

    const saved = await db.addScan(scanRecord);
    res.status(201).json(saved);
  } catch (error) {
    console.error('[x] Analyze Image API error:', error);
    res.status(500).json({ error: 'Internal CNN media analysis pipeline failed: ' + error.message });
  }
});

// 4. Scan Records & History Endpoints
app.get(['/api/v1/history', '/api/history'], async (req, res) => {
  try {
    const history = await db.getHistory({
      type: req.query.type,
      verdict: req.query.verdict,
      search: req.query.search,
      limit: req.query.limit,
      offset: req.query.offset
    });
    res.json(history);
  } catch (error) {
    console.error('[x] History retrieval error:', error);
    res.status(500).json({ error: 'Failed to retrieve scan records.' });
  }
});

app.get('/api/v1/history/:id', async (req, res) => {
  try {
    const record = await db.getScanById(req.params.id);
    if (!record) {
      return res.status(404).json({ error: 'Scan record not found.' });
    }
    res.json(record);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve record.' });
  }
});

app.delete(['/api/v1/history/:id', '/api/history/:id'], async (req, res) => {
  try {
    const result = await db.deleteScan(req.params.id);
    res.json({ message: 'Record deleted successfully.', ...result });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete record.' });
  }
});

app.delete('/api/v1/history', async (req, res) => {
  try {
    const result = await db.clearAllScans();
    res.json({ message: 'All scan records cleared.', ...result });
  } catch (error) {
    res.status(500).json({ error: 'Failed to clear history.' });
  }
});

// 5. System Analytics Endpoint
app.get('/api/v1/stats', async (req, res) => {
  try {
    const stats = await db.getStatistics();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: 'Failed to calculate database statistics.' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('[!] Global Express Error Handler:', err.message);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

app.listen(PORT, () => {
  console.log(`[+] TrustShield Express API Gateway running on http://localhost:${PORT}`);
  console.log(`[+] Connected to Python ML Microservice at: ${ML_SERVICE_URL}`);
});
