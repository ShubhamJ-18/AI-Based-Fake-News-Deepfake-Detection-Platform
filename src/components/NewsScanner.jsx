import React, { useState, useEffect } from 'react';
import {
  FileText,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  RefreshCw,
  RotateCcw,
  Info,
  ArrowRight
} from 'lucide-react';
import { API_BASE_URL } from '../config';

const SAMPLE_REAL = "The United States Federal Reserve announced a quarter-point benchmark interest rate adjustment following its regular monetary policy meeting in Washington, citing stabilized inflation metrics and moderate employment growth across industrial sectors.";

const SAMPLE_FAKE = "Breaking: Secret government illuminati agenda exposed in leaked emergency documents! Billionaire elite revealed to be controlling global weather modification machines and suppressing miracle cancer cure from the public. Must share immediately before media deletes!";

function getVerdictLabel(verdict) {
  if (verdict === 'REAL') return 'REAL / LIKELY CREDIBLE';
  if (verdict === 'FAKE') return 'FAKE / MISLEADING';
  return 'UNCERTAIN';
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
    if (!text.trim() || text.trim().length < 10) {
      setError('Please enter at least 10 characters of article or claim text to analyze.');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/analyze/text`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        if (errData.error) {
          throw new Error(errData.error);
        }
        if (response.status === 502 || response.status === 503) {
          throw new Error('The analysis service is starting up. Please try again shortly.');
        }
        if (response.status === 504 || response.status === 408) {
          throw new Error('The analysis is taking longer than expected. Please retry.');
        }
        if (response.status === 400 || response.status === 422) {
          throw new Error('The article could not be analyzed. Please check your input.');
        }
        throw new Error('The analysis service is temporarily unavailable. Please try again.');
      }

      const data = await response.json();
      setResult(data);
      if (onScan) onScan(data);
    } catch (err) {
      setError(err.message || 'The analysis service is temporarily unavailable. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadSample = (sampleText) => {
    setText(sampleText);
    setResult(null);
    setError(null);
  };

  const handleClear = () => {
    setText('');
    setResult(null);
    setError(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Input Form */}
      <form className="panel" onSubmit={handleAnalyze}>
        <div className="panel-header">
          <div>
            <h2 className="panel-title">News Credibility Scanner</h2>
            <p className="panel-subtitle">
              Paste a news headline or full article to evaluate credibility and misleading language patterns.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => loadSample(SAMPLE_REAL)}
              disabled={loading}
            >
              Sample Real Article
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => loadSample(SAMPLE_FAKE)}
              disabled={loading}
            >
              Sample Misleading Claim
            </button>
            {text && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleClear}
                disabled={loading}
                title="Clear input"
              >
                <RotateCcw size={12} />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="news-scanner-input" className="sr-only" style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden' }}>
            News article or claim text
          </label>
          <textarea
            id="news-scanner-input"
            className="form-control"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Paste news headline, article body, or claim text here..."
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
            <span>Minimum 10 characters required</span>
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
                  ? 'Waking up analysis service (initial startup may take up to a minute)...'
                  : 'Analysis is underway. Please wait...')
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
                <span>Analyzing Article...</span>
              </>
            ) : (
              <>
                <FileText size={14} />
                <span>Analyze News</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Results Card */}
      {result && (
        <div
          className="panel"
          style={{
            borderLeft: `3px solid ${
              result.verdict === 'REAL' ? 'var(--success)' : result.verdict === 'FAKE' ? 'var(--danger)' : 'var(--warning)'
            }`
          }}
        >
          <div className="panel-header">
            <div>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                Analysis Result
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginTop: '0.25rem', flexWrap: 'wrap' }}>
                <span className={`badge ${result.verdict === 'REAL' ? 'badge-success' : result.verdict === 'FAKE' ? 'badge-danger' : 'badge-warning'}`}>
                  {result.verdict === 'REAL' && <CheckCircle2 size={13} />}
                  {result.verdict === 'FAKE' && <XCircle size={13} />}
                  {result.verdict === 'UNVERIFIED' && <AlertTriangle size={13} />}
                  {getVerdictLabel(result.verdict)}
                </span>
                {typeof result.confidence === 'number' && (
                  <span className="tabular-nums" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    Confidence: <strong style={{ color: 'var(--text-primary)' }}>{result.confidence}%</strong>
                  </span>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                  Credibility Score
                </span>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: '1.5rem',
                    fontWeight: 700,
                    lineHeight: 1.1,
                    color: result.score >= 60 ? 'var(--success-text)' : result.score <= 35 ? 'var(--danger-text)' : 'var(--warning-text)'
                  }}
                >
                  {result.score}%
                </div>
              </div>

              <div style={{
                borderLeft: '1px solid var(--border-color)',
                paddingLeft: '1rem',
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.2rem'
              }}>
                <span className="tabular-nums" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Clock size={12} /> {result.latency_ms || result.details?.ml_inference_time_ms || 2} ms
                </span>
                {result.details?.model_name && (
                  <span>Model: {result.details.model_name}</span>
                )}
              </div>
            </div>
          </div>

          {/* Probability Distribution */}
          <div style={{ marginBottom: '1.15rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
              <span className="tabular-nums">
                Credible: <strong>{result.details?.probabilities?.REAL ?? result.score}%</strong>
              </span>
              <span className="tabular-nums">
                Misleading: <strong>{result.details?.probabilities?.FAKE ?? (100 - result.score).toFixed(2)}%</strong>
              </span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${result.details?.probabilities?.REAL ?? result.score}%`,
                  backgroundColor: 'var(--success)'
                }}
              />
              <div
                className="progress-fill"
                style={{
                  width: `${result.details?.probabilities?.FAKE ?? (100 - result.score)}%`,
                  backgroundColor: 'var(--danger)'
                }}
              />
            </div>
          </div>

          {/* Linguistic Indicators */}
          {result.details?.explanations && result.details.explanations.length > 0 && (
            <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
              <h4 style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                Key Linguistic Indicators
              </h4>
              <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: '0.6rem' }}>
                Words and phrases in the text that most influenced this classification:
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {result.details.explanations.map((exp, idx) => (
                  <span
                    key={idx}
                    className={`badge ${exp.category === 'suspicious_marker' ? 'badge-danger' : 'badge-success'}`}
                    style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}
                  >
                    <span>&quot;{exp.token}&quot;</span>
                    <span style={{ opacity: 0.75 }}>({exp.weight > 0 ? `+${exp.weight}` : exp.weight})</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Footer Notice + View in History */}
          <div style={{
            marginTop: '1rem',
            padding: '0.7rem 0.9rem',
            backgroundColor: 'var(--bg-subtle)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.76rem',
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
                This score reflects automated language pattern analysis and does not replace independent fact-checking.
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
