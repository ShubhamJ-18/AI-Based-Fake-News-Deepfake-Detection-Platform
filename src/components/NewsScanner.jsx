import React, { useState } from 'react';
import {
  FileText,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Cpu,
  Sparkles,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Info
} from 'lucide-react';
import { API_BASE_URL } from '../config';

const SAMPLE_REAL = "The United States Federal Reserve announced a quarter-point benchmark interest rate adjustment following its regular monetary policy meeting in Washington, citing stabilized inflation metrics and moderate employment growth across industrial sectors.";

const SAMPLE_FAKE = "Breaking: Secret government illuminati agenda exposed in leaked emergency documents! Billionaire elite revealed to be controlling global weather modification machines and suppressing miracle cancer cure from the public. Must share immediately before media deletes!";

const NewsScanner = ({ onScan }) => {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const charCount = text.length;

  const handleAnalyze = async () => {
    if (!text.trim() || text.trim().length < 10) {
      setError('Please provide at least 10 characters of text to evaluate.');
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
        throw new Error(errData.error || `Server returned HTTP ${response.status}`);
      }

      const data = await response.json();
      setResult(data);
      if (onScan) {
        onScan(data);
      }
    } catch (err) {
      console.error('[x] Text Analysis Failed:', err);
      setError(err.message || 'Failed to reach AI inference microservice.');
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
      {/* Input Section */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Article & Headline Credibility Scanner</h2>
            <p className="panel-subtitle">
              Paste a news article or headline below to evaluate credibility indicators and linguistic markers.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => loadSample(SAMPLE_REAL)}
            >
              Load Wire Report
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => loadSample(SAMPLE_FAKE)}
            >
              Load Fabricated Claim
            </button>
            {text && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleClear}
                title="Clear input"
              >
                <RotateCcw size={12} />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        <div>
          <textarea
            className="form-control"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Paste news headline, article body, or claim text here to analyze..."
            rows={6}
            style={{ fontSize: '0.875rem' }}
          />

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '0.5rem',
            fontSize: '0.75rem',
            color: 'var(--text-muted)'
          }}>
            <span>
              {charCount.toLocaleString()} characters • {wordCount.toLocaleString()} words
            </span>
            <span>Minimum 10 characters required</span>
          </div>
        </div>

        {error && (
          <div style={{
            marginTop: '0.75rem',
            padding: '0.6rem 0.85rem',
            backgroundColor: 'var(--danger-subtle)',
            border: '1px solid var(--danger-border)',
            borderRadius: 'var(--radius-sm)',
            color: 'var(--danger-text)',
            fontSize: '0.8rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <AlertTriangle size={15} flexShrink={0} />
            <span>{error}</span>
          </div>
        )}

        <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
          <button
            className="btn btn-primary"
            onClick={handleAnalyze}
            disabled={loading || !text.trim()}
          >
            {loading ? (
              <>
                <RefreshCw size={14} className="spin-icon" />
                <span>Running NLP Classification...</span>
              </>
            ) : (
              <>
                <FileText size={14} />
                <span>Run Credibility Analysis</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Structured Analysis Results */}
      {result && (
        <div className="panel" style={{ borderLeft: `3px solid ${result.verdict === 'REAL' ? 'var(--success)' : result.verdict === 'FAKE' ? 'var(--danger)' : 'var(--warning)'}` }}>
          <div className="panel-header">
            <div>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Classification Output
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginTop: '0.2rem' }}>
                <span className={`badge ${result.verdict === 'REAL' ? 'badge-success' : result.verdict === 'FAKE' ? 'badge-danger' : 'badge-warning'}`}>
                  {result.verdict === 'REAL' && <CheckCircle2 size={13} />}
                  {result.verdict === 'FAKE' && <XCircle size={13} />}
                  {result.verdict === 'UNVERIFIED' && <AlertTriangle size={13} />}
                  {result.verdict}
                </span>
                <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
                  Model Confidence: <strong style={{ color: 'var(--text-primary)' }}>{result.confidence}%</strong>
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Credibility Score</span>
                <div style={{
                  fontSize: '1.5rem',
                  fontWeight: 700,
                  lineHeight: 1.1,
                  color: result.score >= 60 ? 'var(--success-text)' : result.score <= 35 ? 'var(--danger-text)' : 'var(--warning-text)'
                }}>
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
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Cpu size={12} /> {result.details?.model_name || 'LogisticRegression'}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Clock size={12} /> Latency: {result.latency_ms || result.details?.ml_inference_time_ms || 2} ms
                </span>
                <span className="font-mono">ID: #{result.id}</span>
              </div>
            </div>
          </div>

          {/* Probability Distribution */}
          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              <span>Class Probability Distribution</span>
              <span>
                Real: <strong>{result.details?.probabilities?.REAL ?? result.score}%</strong> • Fake: <strong>{result.details?.probabilities?.FAKE ?? (100 - result.score)}%</strong>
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

          {/* Influential Token Attribution (Explainable AI) */}
          {result.details?.explanations && result.details.explanations.length > 0 && (
            <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
                <Sparkles size={14} style={{ color: 'var(--primary-text)' }} />
                <h4 style={{ fontSize: '0.825rem', fontWeight: 600 }}>
                  Model-Derived Linguistic Attributions
                </h4>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.6rem' }}>
                Tokens contributing most significantly to the log-odds determination based on trained TF-IDF weights:
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {result.details.explanations.map((exp, idx) => (
                  <span
                    key={idx}
                    className={`badge ${exp.category === 'suspicious_marker' ? 'badge-danger' : 'badge-success'}`}
                    style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}
                  >
                    <span>"{exp.token}"</span>
                    <span style={{ opacity: 0.75 }}>({exp.weight > 0 ? `+${exp.weight}` : exp.weight})</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Forensic Context & System Limitations */}
          <div style={{
            marginTop: '1rem',
            padding: '0.65rem 0.85rem',
            backgroundColor: 'var(--bg-subtle)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.75rem',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.5rem'
          }}>
            <Info size={14} style={{ flexShrink: 0, marginTop: '2px', color: 'var(--text-muted)' }} />
            <div>
              <strong>Model Boundary Notice:</strong> This score reflects lexical and stylistic similarity to peer-reviewed academic training benchmarks. Sophisticated disinformation written in neutral journalistic prose or breaking unindexed news may require external fact-checking verification.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NewsScanner;
