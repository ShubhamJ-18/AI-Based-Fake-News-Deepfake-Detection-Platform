import React, { useState, useEffect } from 'react';
import {
  FileText,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  RotateCcw,
  Info,
  ArrowRight
} from 'lucide-react';
import { API_BASE_URL } from '../config';
import { getSimpleVerdictLabel, getVerdictBadgeClass } from '../utils/formatters';

const SAMPLE_REAL = "The United States Federal Reserve announced a quarter-point benchmark interest rate adjustment following its regular monetary policy meeting in Washington, citing stabilized inflation metrics and moderate employment growth across industrial sectors.";

const SAMPLE_FAKE = "Breaking: Secret government illuminati agenda exposed in leaked emergency documents! Billionaire elite revealed to be controlling global weather modification machines and suppressing miracle cancer cure from the public. Must share immediately before media deletes!";

function getNewsExplanation(verdict) {
  if (verdict === 'REAL') {
    return 'This text uses writing patterns more commonly seen in reliable reporting. However, this does not prove every claim is true.';
  }
  if (verdict === 'FAKE') {
    return 'This text contains writing patterns often found in misleading or sensational stories. This result is not proof that the story is false.';
  }
  return 'There is not enough clear evidence in the writing style to decide. Try checking with trusted news sources.';
}

const NewsScanner = ({ onScan, onViewHistory }) => {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [slowLoading, setSlowLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!loading) {
      setSlowLoading(false);
      return;
    }
    const timer = setTimeout(() => setSlowLoading(true), 5000);
    return () => clearTimeout(timer);
  }, [loading]);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const charCount = text.length;

  const handleAnalyze = async (e) => {
    if (e) e.preventDefault();
    if (loading) return;

    const trimmed = text.trim();
    if (trimmed.length < 10) {
      setError('Please enter at least 10 characters of text to check.');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/analyze/text`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'We could not check this text right now. Please try again.');
      }

      const data = await response.json();
      setResult(data);
      if (onScan) onScan(data);
    } catch (err) {
      setError(err.message || 'Unable to reach the checking service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setText('');
    setResult(null);
    setError(null);
  };

  const reliabilityScore = typeof result?.score === 'number' ? Math.round(result.score) : 0;
  const borderAccent = result?.verdict === 'REAL'
    ? 'var(--success)'
    : result?.verdict === 'FAKE'
      ? 'var(--warning)'
      : 'var(--border-color)';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Input Panel */}
      <form onSubmit={handleAnalyze} className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">News Checker</h2>
            <p className="panel-subtitle">
              Paste a news headline or article below to check for writing patterns often seen in misleading stories.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => { setText(SAMPLE_REAL); setError(null); setResult(null); }}
              disabled={loading}
            >
              Try reliable example
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => { setText(SAMPLE_FAKE); setError(null); setResult(null); }}
              disabled={loading}
            >
              Try misleading example
            </button>
            {text && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleReset}
                disabled={loading}
                title="Clear text"
              >
                <RotateCcw size={12} />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="news-scanner-input">
            Article or claim text
          </label>
          <textarea
            id="news-scanner-input"
            className="form-control"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Paste a news headline, article, or claim here..."
            rows={7}
            disabled={loading}
          />

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '0.5rem',
            fontSize: '0.75rem',
            color: 'var(--text-muted)'
          }}>
            <span className="tabular-nums">
              {charCount.toLocaleString()} characters • {wordCount.toLocaleString()} words
            </span>
            <span>At least 10 characters needed</span>
          </div>
        </div>

        {error && (
          <div className="alert-banner alert-danger" style={{ marginTop: '0.85rem' }} role="alert">
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertTriangle size={15} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </span>
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={loading || !text.trim()}
              className="btn btn-outline btn-sm"
              style={{ borderColor: 'var(--danger-border)', color: 'var(--danger-text)' }}
            >
              Retry
            </button>
          </div>
        )}

        <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            {loading
              ? (slowLoading
                  ? 'Analysis service is starting up. This may take up to a minute the first time. Please wait.'
                  : 'Checking writing patterns. Please wait...')
              : ''}
          </span>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading || !text.trim()}
          >
            {loading ? (
              <>
                <RefreshCw size={14} className="spin-icon" />
                <span>Checking...</span>
              </>
            ) : (
              <>
                <FileText size={14} />
                <span>Check News</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Results Card */}
      {result && (
        <div className="panel" style={{ borderLeft: `3px solid ${borderAccent}` }}>
          <div className="panel-header" style={{ alignItems: 'flex-start' }}>
            <div>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                Check Result
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginTop: '0.3rem', flexWrap: 'wrap' }}>
                <span className={`badge ${getVerdictBadgeClass(result.verdict)}`}>
                  {result.verdict === 'REAL' && <CheckCircle2 size={13} />}
                  {result.verdict === 'FAKE' && <XCircle size={13} />}
                  {result.verdict === 'UNVERIFIED' && <AlertTriangle size={13} />}
                  {getSimpleVerdictLabel(result.verdict, 'Text Scan')}
                </span>
              </div>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '0.55rem', lineHeight: 1.5, maxWidth: '640px' }}>
                {getNewsExplanation(result.verdict)}
              </p>
            </div>

            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                Detection score
              </span>
              <div
                className="tabular-nums"
                style={{
                  fontSize: '1.5rem',
                  fontWeight: 700,
                  lineHeight: 1.15,
                  marginTop: '0.15rem',
                  color: result.verdict === 'REAL' ? 'var(--success-text)' : result.verdict === 'FAKE' ? 'var(--warning-text)' : 'var(--text-primary)'
                }}
              >
                {reliabilityScore}%
              </div>
            </div>
          </div>

          {/* Visual Score Bar */}
          <div style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              <span>Reliable writing pattern</span>
              <span>Misleading writing pattern</span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${reliabilityScore}%`,
                  backgroundColor: 'var(--success)'
                }}
              />
              <div
                className="progress-fill"
                style={{
                  width: `${Math.max(0, 100 - reliabilityScore)}%`,
                  backgroundColor: 'var(--warning)'
                }}
              />
            </div>
            <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.45rem', lineHeight: 1.45 }}>
              This score shows how strongly the writing style matches patterns seen in reliable versus misleading articles. It is not a fact-check.
            </p>
          </div>

          {/* Why this result was given */}
          {result.details?.explanations && result.details.explanations.length > 0 && (
            <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
              <h4 style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                Why this result was given
              </h4>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.6rem' }}>
                Words and phrases in the text that stood out during the check:
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {result.details.explanations.map((exp, idx) => (
                  <span
                    key={idx}
                    className={`badge ${exp.category === 'suspicious_marker' ? 'badge-warning' : 'badge-success'}`}
                    style={{ fontSize: '0.75rem' }}
                  >
                    &quot;{exp.token}&quot;
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Disclaimer + View in Scan History */}
          <div style={{
            marginTop: '1rem',
            padding: '0.75rem 0.9rem',
            backgroundColor: 'var(--bg-subtle)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.78rem',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', flex: '1 1 300px' }}>
              <Info size={14} style={{ flexShrink: 0, marginTop: '2px', color: 'var(--text-muted)' }} />
              <span>
                This tool checks for patterns that may indicate misleading content. It cannot independently confirm whether every statement is true.
              </span>
            </div>
            {onViewHistory && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => onViewHistory(result)}
              >
                <span>View in Scan History</span>
                <ArrowRight size={12} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NewsScanner;
