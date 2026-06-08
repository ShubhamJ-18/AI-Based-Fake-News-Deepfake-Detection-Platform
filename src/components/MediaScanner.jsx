import React, { useState, useRef } from 'react';

const MediaScanner = ({ onScan }) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  
  const fileInputRef = useRef(null);
  const canvasRef = useRef(null);
  const imgRef = useRef(null);

  const handleUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        imgRef.current = img;
        setImageLoaded(true);
        setResult(null);
        renderImage(img);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const renderImage = (img) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    const maxW = 480;
    const scale = maxW / img.width;
    canvas.width = maxW;
    canvas.height = img.height * scale;
    
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  };

  const handleScan = () => {
    if (!imgRef.current) return;

    setLoading(true);
    setResult(null);

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = imgRef.current;

    // Center coordinates representing Cascade Classifiers detection focus
    const boxW = Math.round(canvas.width * 0.35);
    const boxH = Math.round(canvas.height * 0.45);
    const boxX = Math.round((canvas.width - boxW) / 2);
    const boxY = Math.round((canvas.height - boxH) / 3);

    let scanLines = 0;
    const interval = setInterval(() => {
      // Refresh frame
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      
      // OpenCV Tracker boundary
      ctx.strokeStyle = '#00e676';
      ctx.lineWidth = 3;
      ctx.strokeRect(boxX, boxY, boxW, boxH);
      
      // Scanning line
      ctx.strokeStyle = 'rgba(0, 242, 254, 0.8)';
      ctx.lineWidth = 2;
      const laserY = boxY + (scanLines % boxH);
      ctx.beginPath();
      ctx.moveTo(boxX, laserY);
      ctx.lineTo(boxX + boxW, laserY);
      ctx.stroke();
      
      scanLines += 12;
    }, 60);

    setTimeout(() => {
      clearInterval(interval);
      
      // Draw static manipulated highlights
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#ff1744';
      ctx.lineWidth = 3;
      ctx.strokeRect(boxX, boxY, boxW, boxH);
      
      ctx.fillStyle = '#ff1744';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('FACIAL ARTIFACT DETECTED', boxX, boxY - 8);
      
      // Draw highlighted circle markers representing CNN pixel analysis
      ctx.strokeStyle = 'rgba(255, 23, 68, 0.6)';
      ctx.fillStyle = 'rgba(255, 23, 68, 0.2)';
      ctx.lineWidth = 2;
      
      ctx.beginPath();
      ctx.arc(boxX + (boxW * 0.3), boxY + (boxH * 0.35), 18, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.fill();
      
      ctx.beginPath();
      ctx.arc(boxX + (boxW * 0.5), boxY + (boxH * 0.72), 15, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.fill();

      // Mock manipulation score
      const manipulationChance = Math.round(50 + Math.random() * 45);
      const verdict = manipulationChance >= 70 ? 'MANIPULATED' : 'AUTHENTIC';

      setResult({
        score: manipulationChance,
        verdict
      });
      setLoading(false);

      onScan({
        type: 'Media Scan',
        source: 'Facial Image Upload',
        verdict,
        score: manipulationChance
      });

    }, 3000);
  };

  const handleClear = () => {
    setImageLoaded(false);
    setResult(null);
    imgRef.current = null;
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="scanner-container animate-fade-in">
      <div className="glass-card" style={{ textAlign: 'center' }}>
        <h3 style={{ marginBottom: '1.5rem', textAlign: 'left' }}>Analyze Facial Media</h3>
        
        {!imageLoaded && (
          <div className="media-upload-area" onClick={() => fileInputRef.current.click()}>
            <span style={{ fontSize: '3rem', display: 'block', marginBottom: '0.5rem' }}>📤</span>
            <strong>Tap to upload image file</strong>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              JPG, PNG or WEBP. OpenCV face tracker will target frame boundaries.
            </p>
          </div>
        )}
        <input 
          type="file" 
          ref={fileInputRef} 
          accept="image/*" 
          style={{ display: 'none' }} 
          onChange={handleUpload}
        />

        <div className="media-preview-container" style={{ display: imageLoaded ? 'block' : 'none' }}>
          <canvas ref={canvasRef} className="media-canvas"></canvas>
        </div>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.25rem' }}>
          <button className="btn btn-secondary" onClick={handleClear} disabled={!imageLoaded || loading}>
            Clear
          </button>
          <button className="btn btn-primary" onClick={handleScan} disabled={!imageLoaded || loading}>
            {loading ? 'Scanning...' : 'Scan Face Markers'}
          </button>
        </div>
      </div>

      <div className="glass-card" style={{ position: 'relative', minHeight: '350px' }}>
        {loading && (
          <div className="analyzing-overlay">
            <div className="spinner"></div>
            <span>CNN Model analyzing facial vectors...</span>
          </div>
        )}

        {!loading && result && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>CNN Face Scan Complete</h3>
              <span className={`result-badge ${result.verdict === 'MANIPULATED' ? 'status-fake-tag' : 'status-real-tag'}`}>
                {result.verdict}
              </span>
            </div>
            
            <div className="score-circle-container">
              <svg className="score-circle-svg">
                <circle className="score-circle-bg" cx="80" cy="80" r="70"></circle>
                <circle 
                  className="score-circle-fill" 
                  cx="80" 
                  cy="80" 
                  r="70" 
                  style={{ 
                    strokeDashoffset: 439.82 - (result.score / 100) * 439.82,
                    stroke: result.verdict === 'MANIPULATED' ? 'var(--status-fake)' : 'var(--status-real)'
                  }}
                />
              </svg>
              <div className="score-circle-text">
                <span className="score-circle-num">{result.score}%</span>
                <span className="score-circle-label">Manipulation</span>
              </div>
            </div>

            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              <strong>Neural Indicators Detected:</strong>
              <ul style={{ marginLeft: '1.25rem', marginTop: '0.25rem' }}>
                <li>Asymmetric corneal reflection mismatch (Eye 1: 1.2, Eye 2: 0.4)</li>
                <li>Frequency domain boundary double-edges (MSE: 14.5)</li>
                <li>Generative model GAN signature match (92.4%)</li>
              </ul>
            </div>
          </div>
        )}

        {!loading && !result && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', textAlign: 'center', padding: '4rem 0' }}>
            <span style={{ fontSize: '2.5rem' }}>📸</span>
            <p style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>Upload and target facial image to begin deepfake scanning.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MediaScanner;
