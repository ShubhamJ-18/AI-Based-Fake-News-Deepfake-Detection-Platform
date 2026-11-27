import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  FileText,
  Camera,
  History,
  Shield,
  Sun,
  Moon,
  Trash2,
  Search,
  Menu,
  X,
  RefreshCw,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import NewsScanner from './components/NewsScanner';
import MediaScanner from './components/MediaScanner';
import { API_BASE_URL } from './config';

function formatDate(dateStr) {
  if (!dateStr) return 'Just now';
  const normalized = dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T') + 'Z';
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function getVerdictBadgeClass(verdict) {
  if (verdict === 'REAL' || verdict === 'AUTHENTIC') return 'badge-success';
  if (verdict === 'FAKE' || verdict === 'MANIPULATED') return 'badge-danger';
  return 'badge-warning';
}

const App = () => {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [theme, setTheme] = useState('light');
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState(null);
  const [selectedScan, setSelectedScan] = useState(null);
  const [historyFilter, setHistoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem('trustshield_theme') || 'light';
    setTheme(savedTheme);
    if (savedTheme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }

    fetchData();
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

  const fetchData = async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [statsRes, histRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/v1/stats`),
        fetch(`${API_BASE_URL}/api/v1/history?limit=100`)
      ]);

      if (!statsRes.ok || !histRes.ok) {
        throw new Error('Unable to load latest scan data from the server.');
      }

      const [statsData, histData] = await Promise.all([
        statsRes.json(),
        histRes.json()
      ]);

      setStats(statsData);
      setHistory(Array.isArray(histData) ? histData : []);
    } catch (err) {
      setDataError(err.message || 'Unable to connect to TrustShield service.');
    } finally {
      setLoadingData(false);
    }
  };

  const handleScanComplete = () => {
    fetchData();
  };

  const handleDeleteRecord = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this scan record?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/history/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete scan record.');
      setHistory(prev => prev.filter(item => item.id !== id));
      if (selectedScan && selectedScan.id === id) {
        setSelectedScan(null);
      }
      fetchData();
    } catch (err) {
      setDataError(err.message || 'Failed to delete scan.');
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm('Delete all scan history records? This action cannot be undone.')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/history`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to clear scan history.');
      setHistory([]);
      setSelectedScan(null);
      fetchData();
    } catch (err) {
      setDataError(err.message || 'Failed to clear scan history.');
    }
  };

  const filteredHistory = history.filter(item => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      query === '' ||
      (item.source && item.source.toLowerCase().includes(query)) ||
      (item.verdict && item.verdict.toLowerCase().includes(query)) ||
      (item.type && item.type.toLowerCase().includes(query));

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
    {
      id: 'history',
      label: history.length > 0 ? `Scan Logs (${history.length})` : 'Scan Logs',
      icon: History
    }
  ];

  const getPageTitle = () => {
    switch (currentTab) {
      case 'dashboard': return 'Dashboard';
      case 'scanner-text': return 'News Scanner';
      case 'scanner-media': return 'Deepfake Detector';
      case 'history': return 'Scan Logs';
      default: return 'Dashboard';
    }
  };

  const totalScans = stats?.total_scans ?? history.length;
  const textScans = stats?.text_scans ?? history.filter(h => h.type === 'Text Scan').length;
  const mediaScans = stats?.media_scans ?? history.filter(h => h.type === 'Media Scan').length;
  const detectionRate = totalScans > 0 ? (stats?.detection_rate ?? '0%') : '0%';

  return (
    <div className="app-layout">
      {mobileMenuOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`app-sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand-icon">
            <Shield size={16} />
          </div>
          <div className="sidebar-brand-text">
            <h1>TrustShield</h1>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Primary Navigation">
          <div className="nav-section-title">Workspace</div>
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
      </aside>

      {/* Main Content */}
      <div className="app-main">
        <header className="top-navbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              className="mobile-nav-toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div className="breadcrumb-trail">
              <span>TrustShield</span>
              <span>/</span>
              <span className="breadcrumb-current">{getPageTitle()}</span>
            </div>
          </div>

          <div className="top-navbar-actions">
            <button
              onClick={fetchData}
              className="btn btn-outline btn-sm"
              disabled={loadingData}
              title="Refresh data"
            >
              <RefreshCw size={13} className={loadingData ? 'spin-icon' : ''} />
              <span>{loadingData ? 'Refreshing...' : 'Refresh'}</span>
            </button>
            <button
              onClick={toggleTheme}
              className="btn btn-outline btn-sm"
              title="Toggle Light/Dark Mode"
            >
              {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </header>

        <main className="content-body">
          {dataError && (
            <div
              style={{
                marginBottom: '1rem',
                padding: '0.65rem 0.9rem',
                backgroundColor: 'var(--danger-subtle)',
                border: '1px solid var(--danger-border)',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--danger-text)',
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem'
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                <span>{dataError}</span>
              </span>
              <button
                onClick={fetchData}
                className="btn btn-outline btn-sm"
                style={{ borderColor: 'var(--danger-border)', color: 'var(--danger-text)' }}
              >
                Retry
              </button>
            </div>
          )}

          {/* TAB 1: DASHBOARD */}
          {currentTab === 'dashboard' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Summary Cards */}
              <div className="stats-grid">
                <div className="panel stat-card">
                  <div className="stat-label">Total Scans</div>
                  <div className="stat-value">{totalScans}</div>
                  <div className="stat-hint">All completed analyses</div>
                </div>

                <div className="panel stat-card">
                  <div className="stat-label">News Analyses</div>
                  <div className="stat-value" style={{ color: 'var(--primary-text)' }}>{textScans}</div>
                  <div className="stat-hint">Articles &amp; claims checked</div>
                </div>

                <div className="panel stat-card">
                  <div className="stat-label">Deepfake Analyses</div>
                  <div className="stat-value">{mediaScans}</div>
                  <div className="stat-hint">Facial images inspected</div>
                </div>

                <div className="panel stat-card">
                  <div className="stat-label">Threat Detection Rate</div>
                  <div className="stat-value" style={{ color: totalScans > 0 ? 'var(--danger-text)' : 'var(--text-primary)' }}>
                    {detectionRate}
                  </div>
                  <div className="stat-hint">
                    {totalScans > 0 ? 'Flagged as fake or manipulated' : 'No scans recorded yet'}
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="quick-actions-grid">
                <div className="panel quick-action-card">
                  <div>
                    <div className="quick-action-title">
                      <FileText size={16} style={{ color: 'var(--primary-text)' }} />
                      <h3>Analyze News</h3>
                    </div>
                    <p className="quick-action-desc">
                      Check news articles and headlines for misleading language and credibility indicators.
                    </p>
                  </div>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => setCurrentTab('scanner-text')}
                  >
                    <span>Open News Scanner</span>
                    <ArrowRight size={13} />
                  </button>
                </div>

                <div className="panel quick-action-card">
                  <div>
                    <div className="quick-action-title">
                      <Camera size={16} style={{ color: 'var(--primary-text)' }} />
                      <h3>Detect Deepfake</h3>
                    </div>
                    <p className="quick-action-desc">
                      Inspect facial photographs for synthetic generation or digital manipulation artifacts.
                    </p>
                  </div>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => setCurrentTab('scanner-media')}
                  >
                    <span>Open Deepfake Detector</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="panel">
                <div className="panel-header">
                  <div>
                    <h2 className="panel-title">Recent Activity</h2>
                    <p className="panel-subtitle">Latest news and media verification results</p>
                  </div>
                  {history.length > 0 && (
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => setCurrentTab('history')}
                    >
                      View All Logs
                    </button>
                  )}
                </div>

                {loadingData && history.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    Loading recent activity...
                  </div>
                ) : history.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2.25rem 1rem' }}>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.3rem' }}>
                      No analyses yet
                    </h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.825rem', marginBottom: '1rem' }}>
                      Start by analyzing a news article or uploading an image to see your activity here.
                    </p>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => setCurrentTab('scanner-text')}
                    >
                      <span>Start First Analysis</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                ) : (
                  <div className="data-table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Scan Type</th>
                          <th>Input / Filename</th>
                          <th>Result</th>
                          <th>Confidence</th>
                          <th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {history.slice(0, 5).map(item => (
                          <tr
                            key={item.id}
                            onClick={() => { setSelectedScan(item); setCurrentTab('history'); }}
                            style={{ cursor: 'pointer' }}
                          >
                            <td>
                              <span className="badge badge-neutral">{item.type}</span>
                            </td>
                            <td style={{ maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {item.source}
                            </td>
                            <td>
                              <span className={`badge ${getVerdictBadgeClass(item.verdict)}`}>
                                {item.verdict}
                              </span>
                            </td>
                            <td style={{ fontWeight: 600 }}>
                              {item.confidence ?? item.score}%
                            </td>
                            <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                              {formatDate(item.created_at)}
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

          {/* TAB 3: DEEPFAKE DETECTOR */}
          {currentTab === 'scanner-media' && (
            <MediaScanner onScan={handleScanComplete} />
          )}

          {/* TAB 4: SCAN LOGS */}
          {currentTab === 'history' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="panel" style={{ padding: '0.85rem 1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, minWidth: '220px' }}>
                    <div style={{ position: 'relative', width: '100%' }}>
                      <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Search by text, filename, or result..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{ paddingLeft: '2rem', height: '34px' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                    {[
                      { key: 'ALL', label: 'All' },
                      { key: 'TEXT', label: 'News' },
                      { key: 'MEDIA', label: 'Deepfake' },
                      { key: 'DECEPTIVE', label: 'Flagged' },
                      { key: 'AUTHENTIC', label: 'Authentic' }
                    ].map(opt => (
                      <button
                        key={opt.key}
                        onClick={() => setHistoryFilter(opt.key)}
                        className={`btn btn-sm ${historyFilter === opt.key ? 'btn-primary' : 'btn-outline'}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                    {history.length > 0 && (
                      <button
                        onClick={handleClearHistory}
                        className="btn btn-danger btn-sm"
                        title="Delete all scan records"
                        style={{ marginLeft: '0.25rem' }}
                      >
                        <Trash2 size={12} />
                        <span>Clear All</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <div>
                    <h2 className="panel-title">Scan Logs</h2>
                    <p className="panel-subtitle">
                      Showing {filteredHistory.length} of {history.length} saved analyses
                    </p>
                  </div>
                </div>

                {loadingData && history.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    Loading scan logs...
                  </div>
                ) : filteredHistory.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    {history.length === 0
                      ? 'No scan history recorded yet.'
                      : 'No scan records match your current search or filter.'}
                  </div>
                ) : (
                  <div className="data-table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Scan Type</th>
                          <th>Input / Filename</th>
                          <th>Result</th>
                          <th>Confidence</th>
                          <th>Date</th>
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
                            <td>
                              <span className="badge badge-neutral">{item.type}</span>
                            </td>
                            <td style={{ maxWidth: '280px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {item.source}
                            </td>
                            <td>
                              <span className={`badge ${getVerdictBadgeClass(item.verdict)}`}>
                                {item.verdict}
                              </span>
                            </td>
                            <td style={{ fontWeight: 600 }}>
                              {item.confidence ?? item.score}%
                            </td>
                            <td style={{ color: 'var(--text-muted)', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                              {formatDate(item.created_at)}
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <button
                                onClick={(e) => handleDeleteRecord(item.id, e)}
                                title="Delete record"
                                aria-label="Delete record"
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

              {selectedScan && (
                <div className="panel" style={{ borderLeft: '3px solid var(--primary)' }}>
                  <div className="panel-header">
                    <div>
                      <h3 className="panel-title">Scan Details</h3>
                      <p className="panel-subtitle">{formatDate(selectedScan.created_at)}</p>
                    </div>
                    <button
                      onClick={() => setSelectedScan(null)}
                      className="btn btn-outline btn-sm"
                    >
                      <X size={14} />
                      <span>Close</span>
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem', marginBottom: '1rem', fontSize: '0.8rem' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Result</span>
                      <p style={{ fontWeight: 600, marginTop: '0.15rem' }}>{selectedScan.verdict}</p>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Confidence</span>
                      <p style={{ fontWeight: 600, marginTop: '0.15rem' }}>{selectedScan.confidence ?? selectedScan.score}%</p>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Response Time</span>
                      <p style={{ fontWeight: 600, marginTop: '0.15rem' }}>{selectedScan.latency_ms} ms</p>
                    </div>
                    {selectedScan.details?.model_name && (
                      <div>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Model</span>
                        <p style={{ fontWeight: 600, marginTop: '0.15rem' }}>{selectedScan.details.model_name}</p>
                      </div>
                    )}
                  </div>

                  <div style={{ fontSize: '0.8rem' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Analyzed Input</span>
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
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Key Indicators</span>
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
        </main>
      </div>
    </div>
  );
};

export default App;
