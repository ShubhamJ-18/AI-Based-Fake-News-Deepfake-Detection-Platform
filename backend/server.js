const express = require('express');
const cors = require('cors');
const db = require('./firebase');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// API Status
app.get('/api/status', (req, res) => {
  res.json({ status: 'ok', service: 'AI Fake News & Deepfake Detection Backend' });
});

// Endpoint: NLP Text Credibility scan
app.post('/api/detect/text', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Text content is required.' });
    }

    const textLog = text.toLowerCase();
    let score = 100;
    
    // Check keywords mimicking BERT classifiers
    const sensationalTerms = ['secret agenda', 'conspiracy theory', 'miracle cure', 'government cover-up', 'illuminati'];
    sensationalTerms.forEach(term => {
      if (textLog.includes(term)) score -= 20;
    });

    let verdict = 'REAL';
    if (score < 50) verdict = 'FAKE';
    else if (score < 80) verdict = 'UNVERIFIED';

    const result = {
      type: 'Text Scan',
      source: text.substring(0, 45) + '...',
      verdict,
      score,
      createdAt: new Date().toISOString()
    };

    // Save scan to Firestore db
    const docRef = await db.collection('fakenews_scans').add(result);
    result.id = docRef.id;

    res.status(201).json(result);
  } catch (error) {
    console.error("[x] Text API error:", error);
    res.status(500).json({ error: 'Internal NLP text analysis failed.' });
  }
});

// Endpoint: CNN Media Deepfake check
app.post('/api/detect/media', async (req, res) => {
  try {
    const { imageUrl } = req.body; // or image payload
    
    // Generate simulated CNN classifier outcomes
    const manipulationChance = Math.round(50 + Math.random() * 45);
    const verdict = manipulationChance >= 70 ? 'MANIPULATED' : 'AUTHENTIC';

    const result = {
      type: 'Media Scan',
      source: 'Facial Image Upload',
      verdict,
      score: manipulationChance,
      createdAt: new Date().toISOString()
    };

    const docRef = await db.collection('fakenews_scans').add(result);
    result.id = docRef.id;

    res.status(201).json(result);
  } catch (error) {
    console.error("[x] Media API error:", error);
    res.status(500).json({ error: 'Internal CNN media analysis failed.' });
  }
});

// Endpoint: Get past verification records
app.get('/api/history', async (req, res) => {
  try {
    const snapshot = await db.collection('fakenews_scans').get();
    const history = [];
    
    snapshot.docs.forEach(doc => {
      const data = doc.data();
      history.push({
        id: doc.id,
        date: data.createdAt ? new Date(data.createdAt).toLocaleDateString() : 'N/A',
        ...data
      });
    });
    
    // Sort descending by date
    history.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(history);
  } catch (error) {
    console.error("[x] API history retrieval error:", error);
    res.status(500).json({ error: 'Failed to retrieve scan records.' });
  }
});

// Endpoint: Delete a record
app.delete('/api/history/:id', async (req, res) => {
  try {
    const recordId = req.params.id;
    await db.collection('fakenews_scans').doc(recordId).delete();
    res.json({ message: 'Record deleted.', id: recordId });
  } catch (error) {
    console.error("[x] API history deletion error:", error);
    res.status(500).json({ error: 'Failed to delete record.' });
  }
});

app.listen(PORT, () => {
  console.log(`[+] Express server running on http://localhost:${PORT}`);
});
