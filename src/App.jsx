import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  FileText,
  Camera,
  History,
  Database,
  Shield,
  Sun,
  Moon,
  Trash2,
  Search,
  Menu,
  X,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Cpu,
  Server,
  ArrowRight
} from 'lucide-react';
import NewsScanner from './components/NewsScanner';
import MediaScanner from './components/MediaScanner';

const App = () => {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [theme, setTheme] = useState('dark');
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [systemStatus, setSystemStatus] = useState(null);
  const [selectedScan, setSelectedScan] = useState(null);
  const [historyFilter, setHistoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem('trustshield_theme') || 'dark';
    setTheme(savedTheme);
    if (savedTheme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }

    fetchTelemetry();
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('trustshield_theme', nextTheme);
    if (nextTheme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
  };

  const fetchTelemetry = async () => {
    try {
      // 1. Fetch live database statistics
      const statsRes = await fetch('/api/v1/stats').catch(() => null);
      if (statsRes && statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }

      // 2. Fetch history records
      const histRes = await fetch('/api/v1/history?limit=100').catch(() => null);
      if (histRes && histRes.ok) {
        const histData = await histRes.json();
        setHistory(histData);
      }

      // 3. Fetch system status
      const sysRes = await fetch('/api/v1/system/status').catch(() => null);
      if (sysRes && sysRes.ok) {
        const sysData = await sysRes.json();
        setSystemStatus(sysData);
      }
    } catch (err) {
      console.error('[x] Failed to refresh telemetry:', err);
    }
  };

  const handleScanComplete = (newRecord) => {
    fetchTelemetry();
  };

  const handleDeleteRecord = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm(`Delete scan record #${id}?`)) return;
    try {
      await fetch(`/api/v1/history/${id}`, { method: 'DELETE' });
      setHistory(prev => prev.filter(item => item.id !== id));
      if (selectedScan && selectedScan.id === id) {
        setSelectedScan(null);
      }
      fetchTelemetry();
    } catch (err) {
      alert('Failed to delete scan: ' + err.message);
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm('Are you sure you want to delete ALL historical scan records? This action cannot be undone.')) return;
    try {
      await fetch('/api/v1/history', { method: 'DELETE' });
      setHistory([]);
      setSelectedScan(null);
      fetchTelemetry();
    } catch (err) {
      alert('Failed to clear scan history: ' + err.message);
    }
  };

  // Filter history
  const filteredHistory = history.filter(item => {
    const matchesSearch = searchQuery === '' ||
      item.source.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.verdict.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (historyFilter === 'ALL') return true;
    if (historyFilter === 'TEXT') return item.type === 'Text Scan';
    if (historyFilter === 'MEDIA') return item.type === 'Media Scan';
    if (historyFilter === 'DECEPTIVE') return item.verdict === 'FAKE' || item.verdict === 'MANIPULATED';
    if (historyFilter === 'AUTHENTIC') return item.verdict === 'REAL' || item.verdict === 'AUTHENTIC';
    return true;
  });

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'scanner-text', label: 'News Scanner', icon: FileText },
    { id: 'scanner-media', label: 'Deepfake Detector', icon: Camera },
    { id: 'history', label: `Scan Logs (${history.length})`, icon: History },
    { id: 'datasets', label: 'Datasets & Research', icon: Database },
    { id: 'about', label: 'About TrustShield', icon: Shield }
  ];

  const getBreadcrumbTitle = () => {
    switch (currentTab) {
      case 'dashboard': return 'Dashboard';
      case 'scanner-text': return 'News Scanner';
      case 'scanner-media': return 'Deepfake Detector';
      case 'history': return 'Scan Logs';
      case 'datasets': return 'Datasets & Research';
      case 'about': return 'About TrustShield';
      default: return 'Overview';
    }
  };

  return (
    <div className="app-layout">
      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Enterprise Compact Sidebar */}
      <aside className={`app-sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand-icon">
            <Shield size={16} />
          </div>
          <div className="sidebar-brand-text">
            <h1>TrustShield</h1>
            <span>AI DETECTION SUITE</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-title">Navigation</div>
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                className={`sidebar-link ${isActive ? 'active' : ''}`}
                onClick={() => {
                  setCurrentTab(item.id);
                  setMobileMenuOpen(false);
                }}
              >
                <Icon size={16} style={{ flexShrink: 0 }} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Compact Subsystem Status */}
        <div className="sidebar-footer">
          <div className="status-indicator-strip">
            <span className="status-dot" />
            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
              AI Engine Online
            </span>
          </div>
          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            FastAPI • PyTorch • SQLite
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="app-main">
        {/* Top Navbar */}
        <header className="top-navbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              className="mobile-nav-toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              title="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div className="breadcrumb-trail">
              <span>TrustShield</span>
              <span>/</span>
              <span className="breadcrumb-current">{getBreadcrumbTitle()}</span>
            </div>
          </div>

          <div className="top-navbar-actions">
            <button
              onClick={fetchTelemetry}
              className="btn btn-outline btn-sm"
              title="Sync telemetry from database"
            >
              <RefreshCw size={13} />
              <span>Sync</span>
            </button>
            <button
              onClick={toggleTheme}
              className="btn btn-outline btn-sm"
              title="Toggle Dark/Light Mode"
            >
              {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </header>

        {/* Page Content Body */}
        <main className="content-body">
          {/* TAB 1: DASHBOARD */}
          {currentTab === 'dashboard' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Stat Metric Tiles */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
                <div className="panel" style={{ padding: '1rem 1.25rem' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Total Scans Logged
                  </div>
                  <div style={{ fontSize: '1.85rem', fontWeight: 700, margin: '0.2rem 0', color: 'var(--text-primary)' }}>
                    {stats?.total_scans ?? history.length}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    Recorded in SQLite database
                  </div>
                </div>

                <div className="panel" style={{ padding: '1rem 1.25rem' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    News Text Analyses
                  </div>
                  <div style={{ fontSize: '1.85rem', fontWeight: 700, margin: '0.2rem 0', color: 'var(--primary-text)' }}>
                    {stats?.text_scans ?? history.filter(h => h.type === 'Text Scan').length}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    TF-IDF + Logistic Regression
                  </div>
                </div>

                <div className="panel" style={{ padding: '1rem 1.25rem' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Deepfake Media Scans
                  </div>
                  <div style={{ fontSize: '1.85rem', fontWeight: 700, margin: '0.2rem 0', color: '#a855f7' }}>
                    {stats?.media_scans ?? history.filter(h => h.type === 'Media Scan').length}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    PyTorch Deep 2D-CNN
                  </div>
                </div>

                <div className="panel" style={{ padding: '1rem 1.25rem' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Disinformation Rate
                  </div>
                  <div style={{ fontSize: '1.85rem', fontWeight: 700, margin: '0.2rem 0', color: 'var(--danger-text)' }}>
                    {stats?.detection_rate ?? '0%'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    Flagged as FAKE or MANIPULATED
                  </div>
                </div>
              </div>

              {/* Subsystem Telemetry Strip */}
              <div className="panel" style={{ padding: '0.85rem 1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', fontWeight: 600 }}>
                    <Server size={15} style={{ color: 'var(--primary-text)' }} />
                    <span>Subsystem Telemetry</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.75rem' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <span className="status-dot" /> Gateway: <strong>Port 5000</strong>
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <span className="status-dot" /> ML Microservice: <strong>Port 8000</strong>
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <span className="status-dot" /> Database: <strong>SQLite (Persistent)</strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Launch Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '0.85rem' }}>
                <div className="panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.4rem' }}>
                      <FileText size={16} style={{ color: 'var(--primary-text)' }} />
                      <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Verify News Claim or Article</h3>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', lineHeight: 1.45, marginBottom: '1rem' }}>
                      Analyze text content against trained lexical and semantic features across 14,258 academic benchmark records.
                    </p>
                  </div>
                  <div>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => setCurrentTab('scanner-text')}
                    >
                      <span>Open News Scanner</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>

                <div className="panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.4rem' }}>
                      <Camera size={16} style={{ color: '#a855f7' }} />
                      <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Inspect Facial Media for Deepfakes</h3>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', lineHeight: 1.45, marginBottom: '1rem' }}>
                      Detect spatial generative artifacts and face boundary blending using the 8-layer deep CNN model.
                    </p>
                  </div>
                  <div>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => setCurrentTab('scanner-media')}
                    >
                      <span>Open Deepfake Detector</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Recent Scan Activity Table */}
              <div className="panel">
                <div className="panel-header">
                  <div>
                    <h3 className="panel-title">Recent Intelligence Activity</h3>
                    <p className="panel-subtitle">Latest verified records stored in SQLite database</p>
                  </div>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => setCurrentTab('history')}
                  >
                    View All Logs
                  </button>
                </div>

                {history.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    No scan activity logged yet. Use the scanners above to perform your first verification.
                  </div>
                ) : (
                  <div className="data-table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Scan ID</th>
                          <th>Modality</th>
                          <th>Input Snippet</th>
                          <th>Verdict</th>
                          <th>Score</th>
                          <th>Latency</th>
                          <th>Timestamp</th>
                        </tr>
                      </thead>
                      <tbody>
                        {history.slice(0, 5).map(item => (
                          <tr
                            key={item.id}
                            onClick={() => { setSelectedScan(item); setCurrentTab('history'); }}
                            style={{ cursor: 'pointer' }}
                          >
                            <td className="font-mono" style={{ color: 'var(--primary-text)' }}>
                              #{item.id}
                            </td>
                            <td>
                              <span className="badge badge-neutral">
                                {item.type}
                              </span>
                            </td>
                            <td style={{ maxWidth: '280px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {item.source}
                            </td>
                            <td>
                              <span className={`badge ${
                                item.verdict === 'REAL' || item.verdict === 'AUTHENTIC' ? 'badge-success' :
                                item.verdict === 'FAKE' || item.verdict === 'MANIPULATED' ? 'badge-danger' : 'badge-warning'
                              }`}>
                                {item.verdict}
                              </span>
                            </td>
                            <td style={{ fontWeight: 600 }}>
                              {item.score}%
                            </td>
                            <td style={{ color: 'var(--text-muted)' }}>
                              {item.latency_ms} ms
                            </td>
                            <td style={{ color: 'var(--text-muted)' }}>
                              {item.created_at || 'Just now'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: NEWS SCANNER */}
          {currentTab === 'scanner-text' && (
            <NewsScanner onScan={handleScanComplete} />
          )}

          {/* TAB 3: MEDIA SCANNER */}
          {currentTab === 'scanner-media' && (
            <MediaScanner onScan={handleScanComplete} />
          )}

          {/* TAB 4: SCAN LOGS */}
          {currentTab === 'history' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Filter and Search Bar */}
              <div className="panel" style={{ padding: '0.85rem 1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, minWidth: '240px' }}>
                    <div style={{ position: 'relative', width: '100%' }}>
                      <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Search logs by ID, headline, source, or verdict..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{ paddingLeft: '2rem', height: '34px' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                    {['ALL', 'TEXT', 'MEDIA', 'DECEPTIVE', 'AUTHENTIC'].map(filterOption => (
                      <button
                        key={filterOption}
                        onClick={() => setHistoryFilter(filterOption)}
                        className={`btn btn-sm ${historyFilter === filterOption ? 'btn-primary' : 'btn-outline'}`}
                      >
                        {filterOption}
                      </button>
                    ))}
                    {history.length > 0 && (
                      <button
                        onClick={handleClearHistory}
                        className="btn btn-danger btn-sm"
                        title="Delete all records"
                        style={{ marginLeft: '0.35rem' }}
                      >
                        <Trash2 size={12} />
                        <span>Clear All</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Table */}
              <div className="panel">
                <div className="panel-header">
                  <div>
                    <h2 className="panel-title">Audit Scan Log Explorer</h2>
                    <p className="panel-subtitle">
                      Showing {filteredHistory.length} of {history.length} persistent scan records
                    </p>
                  </div>
                </div>

                {filteredHistory.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    No scan records matching the current filter criteria.
                  </div>
                ) : (
                  <div className="data-table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Scan ID</th>
                          <th>Type</th>
                          <th>Source / Target</th>
                          <th>Verdict</th>
                          <th>Confidence</th>
                          <th>Model</th>
                          <th>Latency</th>
                          <th>Date & Time</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredHistory.map(item => (
                          <tr
                            key={item.id}
                            onClick={() => setSelectedScan(item)}
                            style={{
                              cursor: 'pointer',
                              backgroundColor: selectedScan?.id === item.id ? 'var(--primary-subtle)' : 'transparent'
                            }}
                          >
                            <td className="font-mono" style={{ color: 'var(--primary-text)' }}>
                              #{item.id}
                            </td>
                            <td>
                              <span className="badge badge-neutral">
                                {item.type}
                              </span>
                            </td>
                            <td style={{ maxWidth: '240px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {item.source}
                            </td>
                            <td>
                              <span className={`badge ${
                                item.verdict === 'REAL' || item.verdict === 'AUTHENTIC' ? 'badge-success' :
                                item.verdict === 'FAKE' || item.verdict === 'MANIPULATED' ? 'badge-danger' : 'badge-warning'
                              }`}>
                                {item.verdict}
                              </span>
                            </td>
                            <td style={{ fontWeight: 600 }}>
                              {item.confidence || item.score}%
                            </td>
                            <td style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                              {item.details?.model_name || item.model_version}
                            </td>
                            <td style={{ color: 'var(--text-muted)' }}>
                              {item.latency_ms} ms
                            </td>
                            <td style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                              {item.created_at}
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <button
                                onClick={(e) => handleDeleteRecord(item.id, e)}
                                title="Delete record"
                                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Scan Details Drawer */}
              {selectedScan && (
                <div className="panel" style={{ borderLeft: '3px solid var(--primary)' }}>
                  <div className="panel-header">
                    <div>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Scan Inspection</span>
                      <h3 className="panel-title" style={{ marginTop: '0.15rem' }}>
                        Record Details #{selectedScan.id}
                      </h3>
                    </div>
                    <button
                      onClick={() => setSelectedScan(null)}
                      className="btn btn-outline btn-sm"
                    >
                      <X size={14} />
                      <span>Close</span>
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', marginBottom: '1rem', fontSize: '0.8rem' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Verdict</span>
                      <p style={{ fontWeight: 600, color: selectedScan.verdict === 'REAL' || selectedScan.verdict === 'AUTHENTIC' ? 'var(--success-text)' : 'var(--danger-text)' }}>
                        {selectedScan.verdict}
                      </p>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Score</span>
                      <p style={{ fontWeight: 600 }}>{selectedScan.score}%</p>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Inference Latency</span>
                      <p style={{ fontWeight: 600 }}>{selectedScan.latency_ms} ms</p>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Model Name</span>
                      <p style={{ fontWeight: 600 }}>{selectedScan.details?.model_name || 'TrustShield Engine'}</p>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.8rem' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Source Payload</span>
                    <p style={{
                      padding: '0.65rem 0.85rem',
                      backgroundColor: 'var(--bg-subtle)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-sm)',
                      marginTop: '0.25rem',
                      lineHeight: 1.5
                    }}>
                      {selectedScan.source}
                    </p>
                  </div>

                  {selectedScan.details?.explanations && selectedScan.details.explanations.length > 0 && (
                    <div style={{ marginTop: '0.75rem' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Attributed Model N-Grams</span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.3rem' }}>
                        {selectedScan.details.explanations.map((exp, idx) => (
                          <span
                            key={idx}
                            className={`badge ${exp.category === 'suspicious_marker' ? 'badge-danger' : 'badge-success'}`}
                            style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}
                          >
                            "{exp.token}" ({exp.weight})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: DATASETS & RESEARCH */}
          {currentTab === 'datasets' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="panel">
                <div className="panel-header">
                  <div>
                    <h2 className="panel-title">Academic Dataset Provenance & Empirical Metrics</h2>
                    <p className="panel-subtitle">
                      Documentation of peer-reviewed benchmarks, stratified split distributions, and evaluation results
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <div style={{ padding: '0.85rem 1rem', backgroundColor: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                    <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                      1. George McIntire Real vs. Fake News Dataset (6,266 Records)
                    </h4>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      Full-length investigative reporting balanced between mainstream news wires (Reuters, AP) and conspiratorial clickbait. Used for lexical, syntactic, and n-gram feature extraction.
                    </p>
                  </div>

                  <div style={{ padding: '0.85rem 1rem', backgroundColor: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                    <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                      2. Wang (2017) LIAR Benchmark Dataset (7,992 Filtered Statements)
                    </h4>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      Derived from PolitiFact investigations. Binary mapped: Real ('true', 'mostly-true') vs. Fake ('false', 'pants-on-fire'). Ambiguous cases were excluded from binary folds to avoid boundary label noise.
                    </p>
                  </div>

                  <div style={{ padding: '0.85rem 1rem', backgroundColor: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                    <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                      3. 140k Real & Fake Faces Benchmark (1,500 Curated Face Crops)
                    </h4>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      Authentic Flickr photography paired with StyleGAN/Diffusion-synthesized facial portraits. Standardized to 224x224 RGB crops and normalized to 128x128x3 input tensors.
                    </p>
                  </div>
                </div>

                {/* Experimental Comparison Table */}
                <div style={{ marginTop: '1.25rem' }}>
                  <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                    Model Evaluation Benchmark Results (Held-Out Test Splits)
                  </h3>
                  <div className="data-table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Modality</th>
                          <th>Algorithm / Architecture</th>
                          <th>Test Accuracy</th>
                          <th>Precision</th>
                          <th>Recall</th>
                          <th>F1-Score</th>
                          <th>ROC-AUC</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td><strong>NLP Text</strong></td>
                          <td>TF-IDF Balanced Logistic Regression (Active)</td>
                          <td style={{ color: 'var(--success-text)', fontWeight: 600 }}>76.34%</td>
                          <td>74.67%</td>
                          <td>74.22%</td>
                          <td>74.44%</td>
                          <td>0.8496</td>
                        </tr>
                        <tr>
                          <td>NLP Text</td>
                          <td>Calibrated Linear Support Vector Machine</td>
                          <td>75.46%</td>
                          <td>75.83%</td>
                          <td>69.18%</td>
                          <td>72.35%</td>
                          <td>0.8388</td>
                        </tr>
                        <tr>
                          <td>NLP Text</td>
                          <td>Multinomial Naive Bayes (Laplace α=0.5)</td>
                          <td>74.66%</td>
                          <td>78.29%</td>
                          <td>62.84%</td>
                          <td>69.72%</td>
                          <td>0.8322</td>
                        </tr>
                        <tr>
                          <td><strong>Vision CNN</strong></td>
                          <td>TrustShield 8-Layer Deep 2D-CNN (Active)</td>
                          <td style={{ color: 'var(--success-text)', fontWeight: 600 }}>92.89%</td>
                          <td>93.30%</td>
                          <td>91.60%</td>
                          <td>92.45%</td>
                          <td>0.9807</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div style={{
                  marginTop: '1rem',
                  padding: '0.75rem 1rem',
                  backgroundColor: 'var(--success-subtle)',
                  border: '1px solid var(--success-border)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.775rem',
                  color: 'var(--text-primary)'
                }}>
                  <strong>Data Leakage Prevention:</strong> Automated disjointness audits confirmed $Train \cap Validation = \emptyset$ and $Train \cap Test = \emptyset$. Zero identical samples cross fold boundaries.
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: ABOUT */}
          {currentTab === 'about' && (
            <div className="panel">
              <div className="panel-header">
                <div>
                  <h2 className="panel-title">About TrustShield Detection Platform</h2>
                  <p className="panel-subtitle">
                    Course: Advanced Neural Network Architectures — End Semester Capstone
                  </p>
                </div>
              </div>

              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6, display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <p>
                  <strong style={{ color: 'var(--text-primary)' }}>TrustShield</strong> is an academic artificial intelligence platform developed to address the growing challenge of digital misinformation and synthetic facial media. The system combines Natural Language Processing (NLP) techniques with deep Convolutional Neural Networks (CNNs) to assist analysts and users in credibility verification.
                </p>

                <h3 style={{ fontSize: '0.925rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '0.5rem' }}>
                  Ethical Framework & Operational Boundaries
                </h3>
                <ul style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <li>Model predictions provide probabilistic indicators, not definitive factual judgments or censorship rulings.</li>
                  <li>Deepfake scoring evaluates spatial blending anomalies and does not substitute for cryptographically signed hardware credentials (C2PA).</li>
                  <li>No user-submitted articles or uploaded photographs are retained for external retraining or commercial tracking.</li>
                </ul>

                <h3 style={{ fontSize: '0.925rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '0.5rem' }}>
                  Architecture & Technologies
                </h3>
                <p>
                  Built with React 18, Vite, Express.js, SQLite, and Python FastAPI with PyTorch and Scikit-Learn.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
