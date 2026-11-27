import React, { useState } from 'react';
import { Search, Trash2, X, History } from 'lucide-react';
import { formatDate, getVerdictBadgeClass } from '../utils/formatters';

const ScanHistory = ({
  history,
  loadingData,
  selectedScan,
  onSelectScan,
  onDeleteScan,
  onClearAll,
  onStartScan
}) => {
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [resultFilter, setResultFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredHistory = history.filter(item => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      query === '' ||
      (item.source && item.source.toLowerCase().includes(query)) ||
      (item.verdict && item.verdict.toLowerCase().includes(query)) ||
      (item.type && item.type.toLowerCase().includes(query));

    if (!matchesSearch) return false;
    if (typeFilter === 'TEXT' && item.type !== 'Text Scan') return false;
    if (typeFilter === 'MEDIA' && item.type !== 'Media Scan') return false;
    if (resultFilter === 'FLAGGED' && item.verdict !== 'FAKE' && item.verdict !== 'MANIPULATED') return false;
    if (resultFilter === 'AUTHENTIC' && item.verdict !== 'REAL' && item.verdict !== 'AUTHENTIC') return false;
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Filter & Search Bar */}
      <div className="panel" style={{ padding: '0.9rem 1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ position: 'relative', flex: '1 1 240px', minWidth: '200px' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-control"
              aria-label="Search scan history"
              placeholder="Search by text preview, filename, or result..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '2.1rem', height: '35px' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <select
              aria-label="Filter by scan type"
              className="form-control"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              style={{ width: 'auto', height: '35px', padding: '0 0.65rem', fontSize: '0.8rem' }}
            >
              <option value="ALL">All Types</option>
              <option value="TEXT">News Scans</option>
              <option value="MEDIA">Deepfake Scans</option>
            </select>

            <select
              aria-label="Filter by result"
              className="form-control"
              value={resultFilter}
              onChange={(e) => setResultFilter(e.target.value)}
              style={{ width: 'auto', height: '35px', padding: '0 0.65rem', fontSize: '0.8rem' }}
            >
              <option value="ALL">All Results</option>
              <option value="FLAGGED">Flagged (Fake / Manipulated)</option>
              <option value="AUTHENTIC">Authentic (Real)</option>
            </select>

            {history.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="btn btn-danger btn-sm"
                title="Clear all scan history"
              >
                <Trash2 size={13} />
                <span>Clear History</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Records Panel */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Scan History</h2>
            <p className="panel-subtitle">
              Showing {filteredHistory.length} of {history.length} saved analyses
            </p>
          </div>
        </div>

        {loadingData && history.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            Loading scan history...
          </div>
        ) : filteredHistory.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
            <History size={28} style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }} />
            <h3 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
              {history.length === 0 ? 'No scan history yet' : 'No matching records'}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.825rem', marginBottom: history.length === 0 ? '1rem' : 0 }}>
              {history.length === 0
                ? 'Run a news or image analysis to record your first scan.'
                : 'Try adjusting your search query or filter criteria.'}
            </p>
            {history.length === 0 && (
              <button type="button" className="btn btn-primary btn-sm" onClick={onStartScan}>
                Start First Analysis
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="data-table-container history-desktop-table">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Analysis Type</th>
                    <th>Input Preview</th>
                    <th>Result</th>
                    <th>Confidence</th>
                    <th>Date</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHistory.map(item => (
                    <tr
                      key={item.id}
                      onClick={() => onSelectScan(item)}
                      style={{
                        cursor: 'pointer',
                        backgroundColor: selectedScan?.id === item.id ? 'var(--primary-subtle)' : 'transparent'
                      }}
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
                      <td className="tabular-nums" style={{ fontWeight: 600 }}>
                        {item.confidence ?? item.score}%
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                        {formatDate(item.created_at)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={(e) => onDeleteScan(item.id, e)}
                          title="Delete scan"
                          aria-label="Delete scan"
                          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0.3rem' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="history-mobile-list">
              {filteredHistory.map(item => (
                <div
                  key={item.id}
                  className="history-mobile-card"
                  onClick={() => onSelectScan(item)}
                  style={{
                    borderColor: selectedScan?.id === item.id ? 'var(--primary)' : 'var(--border-color)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                    <span className="badge badge-neutral">{item.type}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className={`badge ${getVerdictBadgeClass(item.verdict)}`}>{item.verdict}</span>
                      <button
                        type="button"
                        onClick={(e) => onDeleteScan(item.id, e)}
                        aria-label="Delete scan"
                        style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0.2rem' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <p style={{ fontSize: '0.825rem', color: 'var(--text-primary)', marginBottom: '0.45rem', lineHeight: 1.4 }}>
                    {item.source}
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    <span className="tabular-nums">Confidence: <strong>{item.confidence ?? item.score}%</strong></span>
                    <span>{formatDate(item.created_at)}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Scan Detail Panel */}
      {selectedScan && (
        <div className="panel" style={{ borderLeft: '3px solid var(--primary)' }}>
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Scan Details</h3>
              <p className="panel-subtitle">{formatDate(selectedScan.created_at)}</p>
            </div>
            <button
              type="button"
              onClick={() => onSelectScan(null)}
              className="btn btn-outline btn-sm"
            >
              <X size={14} />
              <span>Close</span>
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.85rem', marginBottom: '1rem', fontSize: '0.82rem' }}>
            <div>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Result</span>
              <div style={{ marginTop: '0.2rem' }}>
                <span className={`badge ${getVerdictBadgeClass(selectedScan.verdict)}`}>{selectedScan.verdict}</span>
              </div>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Confidence</span>
              <p className="tabular-nums" style={{ fontWeight: 600, marginTop: '0.2rem' }}>{selectedScan.confidence ?? selectedScan.score}%</p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Response Time</span>
              <p className="tabular-nums" style={{ fontWeight: 600, marginTop: '0.2rem' }}>{selectedScan.latency_ms} ms</p>
            </div>
            {selectedScan.details?.model_name && (
              <div>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Model</span>
                <p style={{ fontWeight: 600, marginTop: '0.2rem' }}>{selectedScan.details.model_name}</p>
              </div>
            )}
          </div>

          <div style={{ fontSize: '0.82rem' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Input Preview</span>
            <p style={{
              padding: '0.7rem 0.9rem',
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-sm)',
              marginTop: '0.3rem',
              lineHeight: 1.55
            }}>
              {selectedScan.source}
            </p>
          </div>

          {selectedScan.details?.explanations && selectedScan.details.explanations.length > 0 && (
            <div style={{ marginTop: '0.85rem' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Key Linguistic Indicators</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.35rem' }}>
                {selectedScan.details.explanations.map((exp, idx) => (
                  <span
                    key={idx}
                    className={`badge ${exp.category === 'suspicious_marker' ? 'badge-danger' : 'badge-success'}`}
                    style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}
                  >
                    &quot;{exp.token}&quot; ({exp.weight})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ScanHistory;
