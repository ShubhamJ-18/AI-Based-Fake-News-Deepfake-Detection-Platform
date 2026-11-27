import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  FileText,
  Camera,
  History,
  Shield,
  Sun,
  Moon,
  Menu,
  X,
  RefreshCw,
  AlertTriangle,
  ArrowRight,
  Activity,
  ShieldAlert,
  PanelLeftClose,
  PanelLeftOpen,
  CheckCircle2
} from 'lucide-react';
import NewsScanner from './components/NewsScanner';
import MediaScanner from './components/MediaScanner';
import ScanHistory from './components/ScanHistory';
import ConfirmModal from './components/ConfirmModal';
import { formatDate, getVerdictBadgeClass, getSimpleVerdictLabel, getSimpleTypeLabel } from './utils/formatters';
import { API_BASE_URL } from './config';

const App = () => {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [theme, setTheme] = useState('light');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState(null);
  const [selectedScan, setSelectedScan] = useState(null);

  const [confirmState, setConfirmState] = useState({ open: false, type: null, targetId: null });
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, variant = 'success') => {
    setToast({ message, variant, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchData = useCallback(async () => {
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
  }, []);

  useEffect(() => {
    const savedTheme = localStorage.getItem('trustshield_theme') || 'light';
    setTheme(savedTheme);
    if (savedTheme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }

    fetchData();
    // Non-blocking warm-up ping so free-tier ML service begins waking on page load
    fetch(`${API_BASE_URL}/api/v1/health`).catch(() => null);
  }, [fetchData]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [mobileMenuOpen]);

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

  const handleScanComplete = () => {
    fetchData();
    showToast('Check completed and saved to Scan History.');
  };

  const handleViewInHistory = (record) => {
    if (record) setSelectedScan(record);
    setCurrentTab('history');
  };

  const requestDeleteScan = (id, e) => {
    e.stopPropagation();
    setConfirmState({ open: true, type: 'single', targetId: id });
  };

  const requestClearAll = () => {
    setConfirmState({ open: true, type: 'all', targetId: null });
  };

  const handleConfirmAction = async () => {
    const { type, targetId } = confirmState;
    setConfirmState({ open: false, type: null, targetId: null });

    try {
      if (type === 'single' && targetId) {
        const res = await fetch(`${API_BASE_URL}/api/v1/history/${targetId}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Failed to delete scan record.');
        setHistory(prev => prev.filter(item => item.id !== targetId));
        if (selectedScan && selectedScan.id === targetId) {
          setSelectedScan(null);
        }
        showToast('Scan record deleted.');
        fetchData();
      } else if (type === 'all') {
        const res = await fetch(`${API_BASE_URL}/api/v1/history`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Failed to clear scan history.');
        setHistory([]);
        setSelectedScan(null);
        showToast('All scan history cleared.');
        fetchData();
      }
    } catch (err) {
      setDataError(err.message || 'Action failed.');
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'scanner-text', label: 'News Checker', icon: FileText },
    { id: 'scanner-media', label: 'Photo Checker', icon: Camera },
    { id: 'history', label: 'Scan History', icon: History, count: history.length }
  ];

  const getPageTitle = () => {
    switch (currentTab) {
      case 'dashboard': return 'Dashboard';
      case 'scanner-text': return 'News Checker';
      case 'scanner-media': return 'Photo Checker';
      case 'history': return 'Scan History';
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
      <aside className={`app-sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="sidebar-brand-icon">
              <Shield size={16} />
            </div>
            {!sidebarCollapsed && (
              <div className="sidebar-brand-text">
                <h1>TrustShield</h1>
              </div>
            )}
          </div>
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={() => setSidebarCollapsed(prev => !prev)}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary Navigation">
          {!sidebarCollapsed && <div className="nav-section-title">Workspace</div>}
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={sidebarCollapsed ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`sidebar-link ${isActive ? 'active' : ''}`}
                onClick={() => {
                  setCurrentTab(item.id);
                  setMobileMenuOpen(false);
                }}
              >
                <Icon size={17} style={{ flexShrink: 0 }} />
                {!sidebarCollapsed && (
                  <>
                    <span>{item.label}</span>
                    {typeof item.count === 'number' && item.count > 0 && (
                      <span className="nav-count-pill tabular-nums">{item.count}</span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="app-main">
        <header className="top-navbar">
          <div className="header-title-group">
            <button
              type="button"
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
            {(currentTab === 'dashboard' || currentTab === 'history') && (
              <button
                type="button"
                onClick={fetchData}
                className="btn btn-outline btn-sm"
                disabled={loadingData}
                title="Refresh dashboard and scan history"
              >
                <RefreshCw size={13} className={loadingData ? 'spin-icon' : ''} />
                <span>{loadingData ? 'Refreshing...' : 'Refresh'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              className="btn btn-outline btn-sm"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </header>

        <main className="content-body">
          {dataError && (
            <div className="alert-banner alert-danger" style={{ marginBottom: '1rem' }} role="alert">
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                <span>{dataError}</span>
              </span>
              <button
                type="button"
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
              {/* Summary Statistics */}
              <section aria-label="Check Summary" className="stats-grid">
                <div className="panel stat-card">
                  <div className="stat-card-top">
                    <span className="stat-label">Total Checks</span>
                    <div className="stat-icon-box">
                      <Activity size={15} />
                    </div>
                  </div>
                  <div className="stat-value tabular-nums">{totalScans}</div>
                  <div className="stat-hint">All completed checks</div>
                </div>

                <div className="panel stat-card">
                  <div className="stat-card-top">
                    <span className="stat-label">News Checks</span>
                    <div className="stat-icon-box" style={{ backgroundColor: 'var(--primary-subtle)', color: 'var(--primary-text)' }}>
                      <FileText size={15} />
                    </div>
                  </div>
                  <div className="stat-value tabular-nums" style={{ color: 'var(--primary-text)' }}>{textScans}</div>
                  <div className="stat-hint">Articles &amp; claims checked</div>
                </div>

                <div className="panel stat-card">
                  <div className="stat-card-top">
                    <span className="stat-label">Photo Checks</span>
                    <div className="stat-icon-box">
                      <Camera size={15} />
                    </div>
                  </div>
                  <div className="stat-value tabular-nums">{mediaScans}</div>
                  <div className="stat-hint">Images checked</div>
                </div>

                <div className="panel stat-card">
                  <div className="stat-card-top">
                    <span className="stat-label">Flagged Rate</span>
                    <div className="stat-icon-box" style={{
                      backgroundColor: totalScans > 0 ? 'var(--warning-subtle)' : 'var(--bg-subtle)',
                      color: totalScans > 0 ? 'var(--warning-text)' : 'var(--text-muted)'
                    }}>
                      <ShieldAlert size={15} />
                    </div>
                  </div>
                  <div className="stat-value tabular-nums" style={{ color: totalScans > 0 ? 'var(--warning-text)' : 'var(--text-primary)' }}>
                    {detectionRate}
                  </div>
                  <div className="stat-hint">
                    {totalScans > 0 ? 'May be misleading or edited' : 'No checks yet'}
                  </div>
                </div>
              </section>

              {/* Quick Actions */}
              <section aria-label="Quick Actions" className="quick-actions-grid">
                <div className="panel panel-interactive quick-action-card">
                  <div>
                    <div className="quick-action-header">
                      <div className="quick-action-icon">
                        <FileText size={17} />
                      </div>
                      <h3>Check News</h3>
                    </div>
                    <p className="quick-action-desc">
                      Paste a headline or news article to check for writing patterns often seen in misleading stories.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setCurrentTab('scanner-text')}
                  >
                    <span>Open News Checker</span>
                    <ArrowRight size={13} />
                  </button>
                </div>

                <div className="panel panel-interactive quick-action-card">
                  <div>
                    <div className="quick-action-header">
                      <div className="quick-action-icon">
                        <Camera size={17} />
                      </div>
                      <h3>Check a Photo</h3>
                    </div>
                    <p className="quick-action-desc">
                      Upload a photo to check for possible signs of editing or AI generation.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setCurrentTab('scanner-media')}
                  >
                    <span>Open Photo Checker</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </section>

              {/* Recent Activity */}
              <section aria-label="Recent Activity" className="panel">
                <div className="panel-header">
                  <div>
                    <h2 className="panel-title">Recent Checks</h2>
                    <p className="panel-subtitle">Your latest news and photo check results</p>
                  </div>
                  {history.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setCurrentTab('history')}
                    >
                      View Scan History
                    </button>
                  )}
                </div>

                {loadingData && history.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    Loading recent activity...
                  </div>
                ) : history.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
                    <div style={{
                      width: '44px',
                      height: '44px',
                      margin: '0 auto 0.75rem auto',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--bg-subtle)',
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--text-muted)'
                    }}>
                      <History size={20} />
                    </div>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.3rem' }}>
                      No checks yet
                    </h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.825rem', marginBottom: '1rem' }}>
                      Start by checking a news article or uploading a photo to see your results here.
                    </p>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setCurrentTab('scanner-text')}
                    >
                      <span>Start First Check</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                ) : (
                  <div className="data-table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Type</th>
                          <th>Preview</th>
                          <th>Result</th>
                          <th>Detection score</th>
                          <th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {history.slice(0, 5).map(item => (
                          <tr
                            key={item.id}
                            onClick={() => handleViewInHistory(item)}
                            style={{ cursor: 'pointer' }}
                          >
                            <td>
                              <span className="badge badge-neutral">{getSimpleTypeLabel(item.type)}</span>
                            </td>
                            <td style={{ maxWidth: '320px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {item.source}
                            </td>
                            <td>
                              <span className={`badge ${getVerdictBadgeClass(item.verdict)}`}>
                                {getSimpleVerdictLabel(item.verdict, item.type)}
                              </span>
                            </td>
                            <td className="tabular-nums" style={{ fontWeight: 600 }}>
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
              </section>
            </div>
          )}

          {/* TAB 2: NEWS SCANNER */}
          {currentTab === 'scanner-text' && (
            <NewsScanner
              onScan={handleScanComplete}
              onViewHistory={handleViewInHistory}
            />
          )}

          {/* TAB 3: DEEPFAKE DETECTOR */}
          {currentTab === 'scanner-media' && (
            <MediaScanner
              onScan={handleScanComplete}
              onViewHistory={handleViewInHistory}
            />
          )}

          {/* TAB 4: SCAN HISTORY */}
          {currentTab === 'history' && (
            <ScanHistory
              history={history}
              loadingData={loadingData}
              selectedScan={selectedScan}
              onSelectScan={setSelectedScan}
              onDeleteScan={requestDeleteScan}
              onClearAll={requestClearAll}
              onStartScan={() => setCurrentTab('scanner-text')}
            />
          )}
        </main>
      </div>

      {/* Confirmation Modal */}
      <ConfirmModal
        open={confirmState.open}
        title={confirmState.type === 'all' ? 'Clear All Scan History' : 'Delete Scan Record'}
        message={
          confirmState.type === 'all'
            ? 'Are you sure you want to delete all saved scan history? This action cannot be undone.'
            : 'Are you sure you want to permanently delete this scan record?'
        }
        confirmLabel={confirmState.type === 'all' ? 'Clear History' : 'Delete'}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState({ open: false, type: null, targetId: null })}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="toast-container" role="status" aria-live="polite">
          <div className="toast">
            <CheckCircle2 size={16} style={{ color: 'var(--success-text)', flexShrink: 0 }} />
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
