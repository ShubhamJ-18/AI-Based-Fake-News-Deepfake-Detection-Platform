import React, { useState, useEffect } from 'react';
import {
  FileText,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  RotateCcw,
  ArrowRight
} from 'lucide-react';
import { API_BASE_URL } from '../config';
import { getSimpleVerdictLabel, getVerdictBadgeClass } from '../utils/formatters';

const SAMPLE_REAL = "The United States Federal Reserve announced a quarter-point benchmark interest rate adjustment following its regular monetary policy meeting in Washington, citing stabilized inflation metrics and moderate employment growth across industrial sectors.";

const SAMPLE_FAKE = "Breaking: Secret government illuminati agenda exposed in leaked emergency documents! Billionaire elite revealed to be controlling global weather modification machines and suppressing miracle cancer cure from the public. Must share immediately before media deletes!";

function getNewsSummary(verdict) {
  if (verdict === 'REAL') {
    return {
      meaning: 'Your article appears reasonably credible based on the language patterns analyzed.',
      action: 'This tool checks text patterns and does not independently verify every factual claim.'
    };
  }
  if (verdict === 'FAKE') {
    return {
      meaning: 'This article contains some language patterns commonly found in misleading content. Verify the claims before sharing.',
      action: 'This tool checks text patterns and does not independently verify every factual claim. Check trusted news sources for confirmation.'
    };
  }
  return {
    meaning: 'We could not confidently assess this article. Check the claims against reliable news sources.',
    action: 'This tool checks text patterns and does not independently verify every factual claim.'
  };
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

  const summary = result ? getNewsSummary(result.verdict) : null;
  const borderAccent = result?.verdict === 'REAL'
    ? 'var(--success)'
    : result?.verdict === 'FAKE'
      ? 'var(--danger)'
      : 'var(--warning)';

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

      {/* Simplified Result Card */}
      {result && summary && (
        <div className="panel" style={{ borderLeft: `3px solid ${borderAccent}` }}>
          <div className="panel-header" style={{ alignItems: 'center' }}>
            <div>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                Result
              </span>
              <div style={{ marginTop: '0.3rem' }}>
                <span className={`badge ${getVerdictBadgeClass(result.verdict)}`}>
                  {result.verdict === 'REAL' && <CheckCircle2 size={13} />}
                  {result.verdict === 'FAKE' && <XCircle size={13} />}
                  {result.verdict === 'UNVERIFIED' && <AlertTriangle size={13} />}
                  {getSimpleVerdictLabel(result.verdict, 'Text Scan')}
                </span>
              </div>
            </div>

            {result.verdict !== 'UNVERIFIED' && typeof result.confidence === 'number' && (
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Confidence
                </span>
                <div className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {Math.round(result.confidence)}%
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.2rem' }}>
                What this means
              </div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: 1.5, margin: 0 }}>
                {summary.meaning}
              </p>
            </div>

            {result.details?.explanations && result.details.explanations.length > 0 && (
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                  Why this result was given
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {result.details.explanations.map((exp, idx) => (
                    <span
                      key={idx}
                      className={`badge ${exp.category === 'suspicious_marker' ? 'badge-danger' : 'badge-success'}`}
                      style={{ fontSize: '0.75rem' }}
                    >
                      &quot;{exp.token}&quot;
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div style={{
              padding: '0.75rem 0.9rem',
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.75rem'
            }}>
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.15rem' }}>
                  What you can do
                </div>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.45 }}>
                  {summary.action}
                </p>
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
        </div>
      )}
    </div>
  );
};

export default NewsScanner;
