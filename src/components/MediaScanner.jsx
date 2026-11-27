import React, { useState, useRef, useEffect } from 'react';
import {
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Eye,
  RefreshCw,
  Info,
  RotateCcw,
  Trash2,
  ArrowRight
} from 'lucide-react';
import { API_BASE_URL } from '../config';
import { getSimpleVerdictLabel, getChanceLevel } from '../utils/formatters';

function getImageExplanation(verdict) {
  if (verdict === 'MANIPULATED') {
    return 'Some parts of this image may have been edited or generated. This result is not proof that the image is fake.';
  }
  if (verdict === 'AUTHENTIC') {
    return 'We did not find strong signs of editing in this image. However, this does not guarantee that the image is genuine.';
  }
  return 'We could not reliably determine whether this image has been edited. Try uploading a clearer, original image.';
}

const FALSE_POSITIVE_REASONS = [
  'Camera processing',
  'Image compression (for example, from messaging apps or social media)',
  'Filters or light editing',
  'Lighting conditions',
  'Resizing or cropping',
  'Unfamiliar image patterns',
  'Limitations of the training dataset'
];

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
      setError('Please upload a JPEG, PNG, or WebP photo.');
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('This file is too large. Please choose a photo under 10 MB.');
      return;
    }

    setFile(selectedFile);
    setError(null);
    setResult(null);

    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result);
    };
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
      setError('Please choose or drop a photo to check.');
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
        throw new Error(errData.error || 'We could not check this photo right now. Please try again.');
      }

      const data = await response.json();
      setResult(data);
      if (onScan) onScan(data);
    } catch (err) {
      setError(err.message || 'Unable to reach the photo checking service. Please try again.');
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

  const detectionScore = typeof result?.score === 'number' ? Number(result.score.toFixed(1)) : 0;
  const chanceLevel = getChanceLevel(detectionScore);
  const isHighRisk = result?.verdict === 'MANIPULATED' && detectionScore >= 75;
  const badgeClass = result?.verdict === 'AUTHENTIC'
    ? 'badge-success'
    : isHighRisk
      ? 'badge-danger'
      : 'badge-warning';
  const borderAccent = result?.verdict === 'AUTHENTIC'
    ? 'var(--success)'
    : isHighRisk
      ? 'var(--danger)'
      : 'var(--warning)';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Upload Panel */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Photo Checker</h2>
            <p className="panel-subtitle">
              Upload a photo to check for possible signs of editing or AI generation.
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
                <span>Test Another Photo</span>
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
                  Drag and drop a photo here, or click to choose a file
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>
                  Supports JPEG, PNG, and WebP • Maximum size: 10 MB
                </p>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ position: 'relative', display: 'inline-block', maxWidth: '340px' }}>
                <img
                  src={previewUrl}
                  alt={`Preview of ${file?.name || 'uploaded photo'}`}
                  style={{
                    maxWidth: '100%',
                    maxHeight: '290px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-color)',
                    objectFit: 'contain',
                    display: 'block'
                  }}
                />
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
                    ? 'Analysis service is starting up. This may take up to a minute the first time. Please wait.'
                    : 'Checking photo for signs of editing. Please wait...')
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
                  <span>Checking Photo...</span>
                </>
              ) : (
                <>
                  <Eye size={14} />
                  <span>Check Photo</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Results Card */}
      {result && (
        <div className="panel" style={{ borderLeft: `3px solid ${borderAccent}` }}>
          <div className="panel-header" style={{ alignItems: 'flex-start' }}>
            <div>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                Check Result
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginTop: '0.3rem', flexWrap: 'wrap' }}>
                <span className={`badge ${badgeClass}`}>
                  {result.verdict === 'AUTHENTIC' && <CheckCircle2 size={13} />}
                  {result.verdict === 'MANIPULATED' && <XCircle size={13} />}
                  {result.verdict === 'UNCERTAIN' && <AlertTriangle size={13} />}
                  {getSimpleVerdictLabel(result.verdict, 'Media Scan')}
                </span>
              </div>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '0.55rem', lineHeight: 1.5, maxWidth: '640px' }}>
                {getImageExplanation(result.verdict)}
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
                  color: result.verdict === 'AUTHENTIC' ? 'var(--success-text)' : isHighRisk ? 'var(--danger-text)' : 'var(--warning-text)'
                }}
              >
                {detectionScore}%
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                Chance of image editing detected: <strong>{chanceLevel}</strong>
              </span>
            </div>
          </div>

          {/* Visual Score Bar & Explanation */}
          <div style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              <span>Low editing signal</span>
              <span>High editing signal</span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${detectionScore}%`,
                  backgroundColor: result.verdict === 'AUTHENTIC' ? 'var(--success)' : isHighRisk ? 'var(--danger)' : 'var(--warning)'
                }}
              />
            </div>
            <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.45rem', lineHeight: 1.45 }}>
              {detectionScore >= 65
                ? `The system produced a high detection score (${detectionScore}%). This means it noticed unusual visual patterns—not that there is a ${detectionScore}% certainty the image is fake.`
                : `This score (${detectionScore}%) reflects how strongly the image matched patterns seen in edited examples during testing.`}
            </p>
          </div>

          {/* Honest False-Positive Warning & Common Causes */}
          <div style={{
            padding: '0.8rem 0.95rem',
            backgroundColor: 'var(--warning-subtle)',
            border: '1px solid var(--warning-border)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.79rem',
            color: 'var(--text-primary)',
            marginBottom: '0.9rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', fontWeight: 600 }}>
              <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: '2px', color: 'var(--warning-text)' }} />
              <span>
                AI detection can make mistakes. Genuine photos may sometimes be flagged as edited, and edited images may sometimes go undetected.
              </span>
            </div>
            <div style={{ marginTop: '0.55rem', paddingLeft: '1.35rem', color: 'var(--text-secondary)' }}>
              <div style={{ fontWeight: 600, marginBottom: '0.25rem', color: 'var(--text-primary)' }}>
                Common reasons a genuine photo can be flagged include:
              </div>
              <ul style={{ margin: 0, paddingLeft: '1.1rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.15rem 1rem' }}>
                {FALSE_POSITIVE_REASONS.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Footer Action */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              <Info size={14} style={{ flexShrink: 0 }} />
              <span>Your original photo stays unchanged so you can test another image anytime.</span>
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
