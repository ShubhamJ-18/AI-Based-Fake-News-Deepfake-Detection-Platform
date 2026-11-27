const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DB_FILE = process.env.DATABASE_PATH
  ? path.resolve(__dirname, process.env.DATABASE_PATH)
  : path.join(__dirname, 'trustshield.db');

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });

const db = new sqlite3.Database(DB_FILE, (err) => {
  if (err) {
    console.error('[x] SQLite connection error:', err.message);
  } else {
    console.log(`[+] SQLite persistent database connected: ${DB_FILE}`);
    initSchema();
  }
});

function initSchema() {
  const schema = `
    CREATE TABLE IF NOT EXISTS scan_records (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      source TEXT NOT NULL,
      verdict TEXT NOT NULL,
      score REAL NOT NULL,
      confidence REAL NOT NULL,
      details TEXT,
      latency_ms REAL NOT NULL,
      model_version TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_scan_type ON scan_records(type);
    CREATE INDEX IF NOT EXISTS idx_scan_created ON scan_records(created_at);
  `;
  db.exec(schema, (err) => {
    if (err) {
      console.error('[x] Error creating SQLite schema:', err.message);
    } else {
      console.log('[+] SQLite schema initialized successfully.');
    }
  });
}

function addScan(record) {
  return new Promise((resolve, reject) => {
    const query = `
      INSERT INTO scan_records (id, type, source, verdict, score, confidence, details, latency_ms, model_version, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `;
    const detailsStr = typeof record.details === 'object' ? JSON.stringify(record.details) : record.details || '{}';
    const params = [
      record.id,
      record.type,
      record.source,
      record.verdict,
      record.score,
      record.confidence || 0,
      detailsStr,
      record.latency_ms || 0,
      record.model_version || 'v1.1.0'
    ];

    db.run(query, params, function (err) {
      if (err) return reject(err);
      getScanById(record.id).then(resolve).catch(reject);
    });
  });
}

function getScanById(id) {
  return new Promise((resolve, reject) => {
    const query = `SELECT * FROM scan_records WHERE id = ?`;
    db.get(query, [id], (err, row) => {
      if (err) return reject(err);
      if (!row) return resolve(null);
      resolve({
        ...row,
        details: parseDetails(row.details)
      });
    });
  });
}

function getHistory(filters = {}) {
  return new Promise((resolve, reject) => {
    let query = `SELECT * FROM scan_records WHERE 1=1`;
    const params = [];

    if (filters.type) {
      query += ` AND type = ?`;
      params.push(filters.type);
    }
    if (filters.verdict) {
      query += ` AND verdict = ?`;
      params.push(filters.verdict);
    }
    if (filters.search) {
      query += ` AND (source LIKE ? OR verdict LIKE ?)`;
      params.push(`%${filters.search}%`, `%${filters.search}%`);
    }

    query += ` ORDER BY created_at DESC`;

    const limit = parseInt(filters.limit) || 50;
    const offset = parseInt(filters.offset) || 0;
    query += ` LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    db.all(query, params, (err, rows) => {
      if (err) return reject(err);
      const parsed = rows.map(r => ({
        ...r,
        details: parseDetails(r.details)
      }));
      resolve(parsed);
    });
  });
}

function deleteScan(id) {
  return new Promise((resolve, reject) => {
    db.run(`DELETE FROM scan_records WHERE id = ?`, [id], function (err) {
      if (err) return reject(err);
      resolve({ deleted: this.changes > 0, id });
    });
  });
}

function clearAllScans() {
  return new Promise((resolve, reject) => {
    db.run(`DELETE FROM scan_records`, [], function (err) {
      if (err) return reject(err);
      resolve({ deleted_count: this.changes });
    });
  });
}

function getStatistics() {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT 
        COUNT(*) as total_scans,
        SUM(CASE WHEN type = 'Text Scan' THEN 1 ELSE 0 END) as text_scans,
        SUM(CASE WHEN type = 'Media Scan' THEN 1 ELSE 0 END) as media_scans,
        SUM(CASE WHEN verdict IN ('FAKE', 'MANIPULATED') THEN 1 ELSE 0 END) as fake_detected,
        SUM(CASE WHEN verdict IN ('REAL', 'AUTHENTIC') THEN 1 ELSE 0 END) as real_detected,
        SUM(CASE WHEN verdict IN ('UNVERIFIED', 'UNCERTAIN') THEN 1 ELSE 0 END) as unverified_count,
        AVG(score) as avg_score,
        AVG(latency_ms) as avg_latency
      FROM scan_records
    `;
    db.get(query, [], (err, row) => {
      if (err) return reject(err);
      resolve({
        total_scans: row.total_scans || 0,
        text_scans: row.text_scans || 0,
        media_scans: row.media_scans || 0,
        fake_detected: row.fake_detected || 0,
        real_detected: row.real_detected || 0,
        unverified_count: row.unverified_count || 0,
        avg_score: row.avg_score ? parseFloat(row.avg_score.toFixed(1)) : 0,
        avg_latency_ms: row.avg_latency ? parseFloat(row.avg_latency.toFixed(1)) : 0,
        detection_rate: row.total_scans > 0 ? `${Math.round((row.fake_detected / row.total_scans) * 100)}%` : '0%'
      });
    });
  });
}

function parseDetails(raw) {
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch (e) {
    return { raw };
  }
}

module.exports = {
  db,
  addScan,
  getScanById,
  getHistory,
  deleteScan,
  clearAllScans,
  getStatistics
};
