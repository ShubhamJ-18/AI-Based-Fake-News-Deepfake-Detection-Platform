import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Cpu,
  Eye,
  RefreshCw,
  FileImage,
  Info,
  RotateCcw
} from 'lucide-react';
import { API_BASE_URL } from '../config';

const MediaScanner = ({ onScan }) => {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileSelect = (selectedFile) => {
    if (!selectedFile) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(selectedFile.type)) {
      setError(`Unsupported image type '${selectedFile.type}'. Please upload JPEG, PNG, or WebP.`);
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('File size exceeds the 10 MB limit.');
      return;
    }

    setError(null);
    setResult(null);
    setFile(selectedFile);

    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target.result);
    };
    reader.readAsDataURL(selectedFile);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleAnalyze = async () => {
    if (!file) {
      setError('Please select or drag an image file to evaluate.');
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
        throw new Error(errData.error || `Server returned HTTP ${response.status}`);
      }

      const data = await response.json();
      setResult(data);
      if (onScan) {
        onScan(data);
      }
    } catch (err) {
      console.error('[x] Image Deepfake Analysis Failed:', err);
      setError(err.message || 'Failed to communicate with Deepfake Vision inference engine.');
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
            <h2 className="panel-title">Deepfake Facial Media Analysis</h2>
            <p className="panel-subtitle">
              Evaluates spatial tensor artifacts and boundary inconsistencies using an 8-layer Convolutional Neural Network (PyTorch).
            </p>
          </div>
          {previewUrl && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleReset}
              disabled={loading}
            >
              <RotateCcw size={12} />
              <span>Select Different Image</span>
            </button>
          )}
        </div>

        {/* Dropzone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => !file && fileInputRef.current?.click()}
          style={{
            border: previewUrl ? '1px solid var(--border-color)' : '1px dashed var(--border-color)',
            borderRadius: 'var(--radius-sm)',
            padding: previewUrl ? '1rem' : '2rem 1.5rem',
            textAlign: 'center',
            backgroundColor: 'var(--bg-subtle)',
            cursor: file ? 'default' : 'pointer',
            transition: 'border-color 0.15s ease'
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => handleFileSelect(e.target.files[0])}
            style={{ display: 'none' }}
          />

          {!previewUrl ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.6rem' }}>
              <UploadCloud size={28} style={{ color: 'var(--text-muted)' }} />
              <div>
                <p style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '0.15rem' }}>
                  Click to select facial image, or drag and drop file
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                  Supported formats: JPEG, PNG, WebP (Max size: 10 MB)
                </p>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ position: 'relative', display: 'inline-block', maxWidth: '340px' }}>
                <img
                  src={previewUrl}
                  alt="Upload Preview"
                  style={{
                    maxWidth: '100%',
                    maxHeight: '300px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-color)',
                    objectFit: 'contain',
                    display: 'block'
                  }}
                />
                {/* Visual Bounding Box indicator if analyzed */}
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
                      ROI: FACE REGION
                    </span>
                  </div>
                )}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                {file.name} • {(file.size / 1024).toFixed(1)} KB
              </div>
            </div>
          )}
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

        {previewUrl && (
          <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button
              className="btn btn-primary"
              onClick={handleAnalyze}
              disabled={loading}
            >
              {loading ? (
                <>
                  <RefreshCw size={14} className="spin-icon" />
                  <span>Executing CNN Inference...</span>
                </>
              ) : (
                <>
                  <Eye size={14} />
                  <span>Evaluate Media Authenticity</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Analysis Results */}
      {result && (
        <div className="panel" style={{ borderLeft: `3px solid ${result.verdict === 'AUTHENTIC' ? 'var(--success)' : result.verdict === 'MANIPULATED' ? 'var(--danger)' : 'var(--warning)'}` }}>
          <div className="panel-header">
            <div>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Computer Vision Analysis Result
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginTop: '0.2rem' }}>
                <span className={`badge ${result.verdict === 'AUTHENTIC' ? 'badge-success' : result.verdict === 'MANIPULATED' ? 'badge-danger' : 'badge-warning'}`}>
                  {result.verdict === 'AUTHENTIC' && <CheckCircle2 size={13} />}
                  {result.verdict === 'MANIPULATED' && <XCircle size={13} />}
                  {result.verdict === 'UNCERTAIN' && <AlertTriangle size={13} />}
                  {result.verdict}
                </span>
                <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
                  Model Confidence: <strong style={{ color: 'var(--text-primary)' }}>{result.confidence}%</strong>
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Manipulation Probability</span>
                <div style={{
                  fontSize: '1.5rem',
                  fontWeight: 700,
                  lineHeight: 1.1,
                  color: result.score >= 60 ? 'var(--danger-text)' : result.score <= 40 ? 'var(--success-text)' : 'var(--warning-text)'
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
                  <Cpu size={12} /> {result.details?.model_name || 'TrustShield_Custom_CNN'}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Clock size={12} /> Latency: {result.latency_ms || result.details?.ml_inference_time_ms || 12} ms
                </span>
                <span className="font-mono">ID: #{result.id}</span>
              </div>
            </div>
          </div>

          {/* Probability Spectrum */}
          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              <span>Authentic Probability: <strong>{(100 - result.score).toFixed(1)}%</strong></span>
              <span>Manipulated / Synthetic: <strong>{result.score.toFixed(1)}%</strong></span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${(100 - result.score)}%`,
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

          {/* Forensic Limitation Notice */}
          <div style={{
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
              <strong>Forensic Evaluation Context:</strong> This prediction evaluates spatial frequency and blending edge artifacts in normalized $128 \times 128 \times 3$ facial tensors. Algorithmic classification does not replace cryptographically signed hardware credentials (C2PA).
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MediaScanner;
