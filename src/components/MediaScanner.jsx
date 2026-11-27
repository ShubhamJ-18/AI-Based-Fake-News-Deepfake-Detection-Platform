import React, { useState, useRef, useEffect } from 'react';
import {
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Eye,
  RefreshCw,
  RotateCcw,
  Trash2,
  ArrowRight
} from 'lucide-react';
import { API_BASE_URL } from '../config';
import { getSimpleVerdictLabel, getVerdictBadgeClass } from '../utils/formatters';

function getImageSummary(verdict) {
  if (verdict === 'AUTHENTIC') {
    return {
      meaning: 'This image looks more like a genuine photograph. However, this tool cannot guarantee that it has not been edited.',
      action: 'No extra steps are needed, though you can check the original source if this photo is important.'
    };
  }
  if (verdict === 'MANIPULATED') {
    return {
      meaning: 'This image contains signs that may be associated with AI-generated or edited images. This result is not proof.',
      action: 'Check where this image came from, compare it with original sources, or test an unedited copy.'
    };
  }
  return {
    meaning: 'We could not reliably tell whether this image is real or AI-generated. Try another clearer image or check its original source.',
    action: 'Upload a clearer, uncropped photo or verify the image using its original source.'
  };
}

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

  const summary = result ? getImageSummary(result.verdict) : null;
  const borderAccent = result?.verdict === 'AUTHENTIC'
    ? 'var(--success)'
    : result?.verdict === 'MANIPULATED'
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
              Upload a photo to check for possible signs of AI editing.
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
                    : 'Checking photo. Please wait...')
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
                  {result.verdict === 'AUTHENTIC' && <CheckCircle2 size={13} />}
                  {result.verdict === 'MANIPULATED' && <XCircle size={13} />}
                  {result.verdict === 'UNCERTAIN' && <AlertTriangle size={13} />}
                  {getSimpleVerdictLabel(result.verdict, 'Media Scan')}
                </span>
              </div>
            </div>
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

            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.2rem' }}>
                Limitations
              </div>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.45, margin: 0 }}>
                This is an automated estimate, not proof. Genuine smartphone photos, low-light shots, and heavily compressed images can sometimes be misread.
              </p>
            </div>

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
                  What you can do next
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

export default MediaScanner;
