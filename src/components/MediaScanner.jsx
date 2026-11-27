import React, { useState, useRef, useEffect } from 'react';
import {
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Eye,
  RefreshCw,
  Info,
  RotateCcw,
  Trash2,
  ArrowRight
} from 'lucide-react';
import { API_BASE_URL } from '../config';

const MediaScanner = ({ onScan, onViewHistory }) => {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [slowLoading, setSlowLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!loading) {
      setSlowLoading(false);
      return;
    }
    const timer = setTimeout(() => setSlowLoading(true), 5000);
    return () => clearTimeout(timer);
  }, [loading]);

  const handleFileSelect = (selectedFile) => {
    if (!selectedFile) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(selectedFile.type)) {
      setError(`Unsupported file format (${selectedFile.type || 'unknown'}). Please upload a JPEG, PNG, or WebP image.`);
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('File size exceeds the 10 MB maximum limit.');
      return;
    }

    setError(null);
    setResult(null);
    setFile(selectedFile);

    const reader = new FileReader();
    reader.onload = (e) => setPreviewUrl(e.target.result);
    reader.readAsDataURL(selectedFile);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleAnalyze = async () => {
    if (loading) return;
    if (!file) {
      setError('Please select or drop an image file to analyze.');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('image', file);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/analyze/image`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Unable to complete image analysis (HTTP ${response.status}).`);
      }

      const data = await response.json();
      setResult(data);
      if (onScan) onScan(data);
    } catch (err) {
      setError(err.message || 'Unable to reach the image analysis service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Upload Panel */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Deepfake Image Detector</h2>
            <p className="panel-subtitle">
              Upload a facial image to inspect for signs of AI generation or digital manipulation.
            </p>
          </div>
          {previewUrl && (
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={loading}
              >
                <RotateCcw size={12} />
                <span>Replace Image</span>
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleReset}
                disabled={loading}
              >
                <Trash2 size={12} />
                <span>Remove</span>
              </button>
            </div>
          )}
        </div>

        {/* Dropzone */}
        <div
          className={`upload-dropzone ${isDragging ? 'dragging' : ''} ${previewUrl ? 'has-file' : ''}`}
          onDragOver={(e) => { e.preventDefault(); if (!loading) setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => !file && !loading && fileInputRef.current?.click()}
          style={{ cursor: file ? 'default' : 'pointer' }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => handleFileSelect(e.target.files[0])}
            style={{ display: 'none' }}
          />

          {!previewUrl ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.65rem' }}>
              <div style={{
                width: '44px',
                height: '44px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--primary-text)'
              }}>
                <UploadCloud size={22} />
              </div>
              <div>
                <p style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                  Drag and drop an image here, or click to browse
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>
                  Accepted formats: JPEG, PNG, WebP • Maximum file size: 10 MB
                </p>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ position: 'relative', display: 'inline-block', maxWidth: '340px' }}>
                <img
                  src={previewUrl}
                  alt={`Preview of ${file?.name || 'uploaded image'}`}
                  style={{
                    maxWidth: '100%',
                    maxHeight: '290px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-color)',
                    objectFit: 'contain',
                    display: 'block'
                  }}
                />
                {result && result.details?.bounding_box && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '15%',
                      left: '15%',
                      width: '70%',
                      height: '70%',
                      border: `2px solid ${result.verdict === 'AUTHENTIC' ? 'var(--success)' : 'var(--danger)'}`,
                      borderRadius: '4px',
                      pointerEvents: 'none'
                    }}
                  >
                    <span style={{
                      position: 'absolute',
                      top: '-9px',
                      left: '6px',
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      padding: '1px 5px',
                      backgroundColor: result.verdict === 'AUTHENTIC' ? 'var(--success)' : 'var(--danger)',
                      color: '#ffffff',
                      borderRadius: '2px',
                      letterSpacing: '0.04em'
                    }}>
                      ANALYZED REGION
                    </span>
                  </div>
                )}
              </div>
              <div className="tabular-nums" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                {file.name} • {(file.size / 1024).toFixed(1)} KB
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="alert-banner alert-danger" style={{ marginTop: '0.85rem' }} role="alert">
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertTriangle size={15} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </span>
            {file && (
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={loading}
                className="btn btn-outline btn-sm"
                style={{ borderColor: 'var(--danger-border)', color: 'var(--danger-text)' }}
              >
                Retry
              </button>
            )}
          </div>
        )}

        {previewUrl && (
          <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {loading
                ? (slowLoading
                    ? 'Waking up analysis service (initial startup may take up to a minute)...'
                    : 'Analyzing image authenticity. Please wait...')
                : ''}
            </span>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleAnalyze}
              disabled={loading}
            >
              {loading ? (
                <>
                  <RefreshCw size={14} className="spin-icon" />
                  <span>Analyzing Image...</span>
                </>
              ) : (
                <>
                  <Eye size={14} />
                  <span>Analyze Image</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Results Card */}
      {result && (
        <div
          className="panel"
          style={{
            borderLeft: `3px solid ${
              result.verdict === 'AUTHENTIC' ? 'var(--success)' : result.verdict === 'MANIPULATED' ? 'var(--danger)' : 'var(--warning)'
            }`
          }}
        >
          <div className="panel-header">
            <div>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                Detection Result
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginTop: '0.25rem', flexWrap: 'wrap' }}>
                <span className={`badge ${result.verdict === 'AUTHENTIC' ? 'badge-success' : result.verdict === 'MANIPULATED' ? 'badge-danger' : 'badge-warning'}`}>
                  {result.verdict === 'AUTHENTIC' && <CheckCircle2 size={13} />}
                  {result.verdict === 'MANIPULATED' && <XCircle size={13} />}
                  {result.verdict === 'UNCERTAIN' && <AlertTriangle size={13} />}
                  {result.verdict}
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
                  Manipulation Risk
                </span>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: '1.5rem',
                    fontWeight: 700,
                    lineHeight: 1.1,
                    color: result.score >= 60 ? 'var(--danger-text)' : result.score <= 40 ? 'var(--success-text)' : 'var(--warning-text)'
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
                  <Clock size={12} /> {result.latency_ms || result.details?.ml_inference_time_ms || 12} ms
                </span>
                {result.details?.model_name && (
                  <span>Model: {result.details.model_name}</span>
                )}
              </div>
            </div>
          </div>

          {/* Probability Spectrum */}
          <div style={{ marginBottom: '1.15rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
              <span className="tabular-nums">Authentic: <strong>{(100 - result.score).toFixed(1)}%</strong></span>
              <span className="tabular-nums">Manipulated / Synthetic: <strong>{result.score.toFixed(1)}%</strong></span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${100 - result.score}%`,
                  backgroundColor: 'var(--success)'
                }}
              />
              <div
                className="progress-fill"
                style={{
                  width: `${result.score}%`,
                  backgroundColor: 'var(--danger)'
                }}
              />
            </div>
          </div>

          {/* Explanation & History Link */}
          <div style={{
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
                This analysis checks facial images for visual artifacts and blending inconsistencies. Automated results are probabilistic indicators and do not replace human or cryptographic verification.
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

export default MediaScanner;
