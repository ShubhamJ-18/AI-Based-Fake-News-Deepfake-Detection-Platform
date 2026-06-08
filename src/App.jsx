import React, { useState, useEffect } from 'react';
import { LayoutDashboard, FileText, Camera, History, Cpu, Sun, Moon } from 'lucide-react';
import NewsScanner from './components/NewsScanner';
import MediaScanner from './components/MediaScanner';

const App = () => {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [theme, setTheme] = useState('dark');
  const [history, setHistory] = useState([]);

  useEffect(() => {
    // Theme setup
    const savedTheme = localStorage.getItem('fakenewsTheme') || 'dark';
    setTheme(savedTheme);
    if (savedTheme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }

    // History setup
    const cached = localStorage.getItem('fakenewsHistory');
    if (cached) {
      try {
        setHistory(JSON.parse(cached));
      } catch (e) {
        setHistory([]);
      }
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('fakenewsTheme', nextTheme);
    if (nextTheme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
  };

  const saveScanRecord = (record) => {
    const item = {
      id: Date.now(),
      date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
      ...record
    };
    const updated = [item, ...history];
    setHistory(updated);
    localStorage.setItem('fakenewsHistory', JSON.stringify(updated));
  };

  const deleteRecord = (id) => {
    if (!confirm('Delete this scan?')) return;
    const updated = history.filter(h => h.id !== id);
    setHistory(updated);
    localStorage.setItem('fakenewsHistory', JSON.stringify(updated));
  };

  // Stats counters
  const textTotal = history.filter(h => h.type === 'Text Scan').length;
  const mediaTotal = history.filter(h => h.type === 'Media Scan').length;
  const fakeTotal = history.filter(h => h.verdict === 'FAKE' || h.verdict === 'MANIPULATED').length;
  const totalScans = textTotal + mediaTotal;
  const detectionRate = totalScans > 0 ? `${Math.round((fakeTotal / totalScans) * 100)}%` : '0%';

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <a href="#" className="brand">
          <div className="brand-icon">🛡️</div>
          <div className="brand-text">
            <h2>TrustShield</h2>
            <span>DETECTION ENGINE</span>
          </div>
        </a>

        <nav style={{ flex: 1, marginTop: '1rem' }}>
          <ul className="nav-links">
            <li className={`nav-item ${currentTab === 'dashboard' ? 'active' : ''}`}>
              <button className="nav-link" onClick={() => setCurrentTab('dashboard')}>
                <LayoutDashboard size={18} />
                <span style={{ marginLeft: '8px' }}>Dashboard</span>
              </button>
            </li>
            <li className={`nav-item ${currentTab === 'scanner-text' ? 'active' : ''}`}>
              <button className="nav-link" onClick={() => setCurrentTab('scanner-text')}>
                <FileText size={18} />
                <span style={{ marginLeft: '8px' }}>News Scanner</span>
              </button>
            </li>
            <li className={`nav-item ${currentTab === 'scanner-media' ? 'active' : ''}`}>
              <button className="nav-link" onClick={() => setCurrentTab('scanner-media')}>
                <Camera size={18} />
                <span style={{ marginLeft: '8px' }}>Deepfake Detector</span>
              </button>
            </li>
            <li className={`nav-item ${currentTab === 'history' ? 'active' : ''}`}>
              <button className="nav-link" onClick={() => setCurrentTab('history')}>
                <History size={18} />
                <span style={{ marginLeft: '8px' }}>Scan Logs</span>
              </button>
            </li>
            <li className={`nav-item ${currentTab === 'settings' ? 'active' : ''}`}>
              <button className="nav-link" onClick={() => setCurrentTab('settings')}>
                <Cpu size={18} />
                <span style={{ marginLeft: '8px' }}>Architecture</span>
              </button>
            </li>
          </ul>
        </nav>

        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textAlign: 'center', borderTop: '1px solid var(--glass-border)', paddingTop: '1rem' }}>
          React Core: v18.2
        </div>
      </aside>

      {/* Main Panel Content Routing */}
      <main className="main-content">
        <div className="header-bar">
          <div>
            <h1>Fake Content Detector</h1>
            <p>React.js dashboard managing BERT natural language classifier and CNN visual audits</p>
          </div>
          <button className="theme-toggle-btn" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </div>

        {/* ==================== DASHBOARD PANEL ==================== */}
        {currentTab === 'dashboard' && (
          <div className="dashboard-grid animate-fade-in">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', gridColumn: 'span 2' }}>
              <div className="dashboard-stats">
                <div className="stat-card">
                  <span className="stat-label">Total Verifications</span>
                  <span className="stat-value">{totalScans}</span>
                </div>
                <div className="stat-card">
                  <span className="stat-label">Manipulations Flagged</span>
                  <span className="stat-value" style={{ color: 'var(--status-fake)' }}>{fakeTotal}</span>
                </div>
                <div className="stat-card">
                  <span className="stat-label">Detection Ratio</span>
                  <span className="stat-value" style={{ color: 'var(--primary)' }}>{detectionRate}</span>
                </div>
              </div>
            </div>

            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', justifyContent: 'center' }}>
              <h3>Start Verification</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Submit texts to verify source reliability or upload images to scan for face tampering landmarks.
              </p>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button className="btn btn-primary" onClick={() => setCurrentTab('scanner-text')} style={{ flex: 1 }}>Text Scanner</button>
                <button className="btn btn-secondary" onClick={() => setCurrentTab('scanner-media')} style={{ flex: 1 }}>Media Scan</button>
              </div>
            </div>

            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h3>Scoring Parameters</h3>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                <p>✔ <strong>BERT NLP classifier</strong> checks syntactic patterns, unverified source mentions, and title caps ratios.</p>
                <p style={{ marginTop: '0.5rem' }}>✔ <strong>CNN Facial analysis</strong> identifies generative model GAN artifact thresholds (double edges, blur limits).</p>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TEXT SCANNER PANEL ==================== */}
        {currentTab === 'scanner-text' && (
          <NewsScanner onScan={saveScanRecord} />
        )}

        {/* ==================== MEDIA SCANNER PANEL ==================== */}
        {currentTab === 'scanner-media' && (
          <MediaScanner onScan={saveScanRecord} />
        )}

        {/* ==================== HISTORY LOGS PANEL ==================== */}
        {currentTab === 'history' && (
          <div className="glass-card">
            <h3 style={{ marginBottom: '1.5rem' }}>Verification Logs</h3>
            {history.length > 0 ? (
              <div style={{ overflowX: 'auto' }}>
                <table className="history-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Scan Type</th>
                      <th>Source Description</th>
                      <th>Verdict</th>
                      <th>Index Score</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map(item => (
                      <tr key={item.id}>
                        <td>{item.date}</td>
                        <td>{item.type}</td>
                        <td>{item.source}</td>
                        <td>
                          <span className={`result-badge ${item.verdict === 'FAKE' || item.verdict === 'MANIPULATED' ? 'status-fake-tag' : item.verdict === 'UNVERIFIED' ? 'status-warn-tag' : 'status-real-tag'}`}>
                            {item.verdict}
                          </span>
                        </td>
                        <td style={{ fontWeight: 700 }}>{item.score}%</td>
                        <td>
                          <button className="btn btn-secondary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} onClick={() => deleteRecord(item.id)}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
                <p>No verification scans recorded. Run scans above to generate logs.</p>
              </div>
            )}
          </div>
        )}

        {/* ==================== SETTINGS & ARCHITECTURE PANEL ==================== */}
        {currentTab === 'settings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <div className="glass-card">
              <h3 style={{ marginBottom: '1.5rem' }}>Core Architecture & Key Skills</h3>
              <div className="arch-card-list">
                <div className="arch-card">
                  <h4>🤖 Machine Learning Pipeline (/ml)</h4>
                  <p>Python script pipelines using <strong>TensorFlow</strong> CNN architectures for frame manipulation check and <strong>Transformers</strong> BERT tokenizers. Utilizes <strong>OpenCV</strong> boundaries cascades for face-cropping matrices.</p>
                </div>
                <div className="arch-card">
                  <h4>⚡ Node.js API Service (/backend)</h4>
                  <p>An Express Node.js router that accepts JSON and multi-part data, running ML inference modules and writing user scanning logs to <strong>Firebase Firestore</strong>.</p>
                </div>
                <div className="arch-card">
                  <h4>💻 Web Client (/frontend)</h4>
                  <p>A lightweight single-page framework built with <strong>React.js</strong> using state hooks and Chart.js dashboards.</p>
                </div>
                <div className="arch-card">
                  <h4>📱 Mobile Client (/mobile)</h4>
                  <p>A native stack navigation project in <strong>React Native</strong> Expo supporting camera checks and text verification views.</p>
                </div>
              </div>
            </div>

            <div className="glass-card" style={{ maxWidth: '500px' }}>
              <h3>Data Management</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.5rem', lineHeight: 1.5 }}>
                Scans are saved in localStorage cache for local verification demonstrations.
              </p>
              <button className="btn btn-secondary" onClick={() => { localStorage.removeItem('fakenewsHistory'); setHistory([]); alert('Database cleared.'); }} style={{ color: 'var(--status-fake)', borderOpacity: 0.2, marginTop: '1rem', width: '100%' }}>
                Clear Scan Logs
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
