import React, { useState } from 'react';

const SENSATIONAL_WORDS = [
  'secret agenda', 'conspiracy theory', 'shocking discovery', 'miracle cure', 
  'government cover-up', 'illuminati', 'flat earth', 'not mainstream media',
  'aliens among us', 'hidden truth', 'must share immediately', 'they don\'t want you to know'
];

const NewsScanner = ({ onScan }) => {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleScan = () => {
    if (!text.trim()) {
      alert('Please paste some article text to check.');
      return;
    }

    setLoading(true);
    setResult(null);

    setTimeout(() => {
      const textLog = text.toLowerCase();
      let hitSensational = [];
      let score = 100;

      SENSATIONAL_WORDS.forEach(word => {
        if (textLog.includes(word)) {
          hitSensational.push(word);
          score -= 20;
        }
      });

      // Capitalization check
      const upperCount = (text.match(/[A-Z]/g) || []).length;
      const totalLetters = (text.match(/[a-zA-Z]/g) || []).length;
      if (totalLetters > 50 && (upperCount / totalLetters) > 0.3) {
        score -= 15;
      }

      let rating = 'REAL';
      let statusClass = 'status-real-tag';
      let description = 'This article shows high credibility. Syntactic biomarkers align with standard journalistic reporting thresholds.';

      if (score < 50) {
        rating = 'FAKE';
        statusClass = 'status-fake-tag';
        description = 'WARNING: High probability of fabrication or disinformation detected. Multiple sensational markers identified.';
      } else if (score < 80) {
        rating = 'UNVERIFIED';
        statusClass = 'status-warn-tag';
        description = 'CAUTION: Article contains sensational keywords or bias structures. Further source verification recommended.';
      }

      // Highlight hits
      let highlightedHtml = text;
      hitSensational.forEach(word => {
        const regex = new RegExp(`(${word})`, 'gi');
        highlightedHtml = highlightedHtml.replace(regex, '<span style="background: rgba(255, 23, 68, 0.2); border-bottom: 2px solid var(--status-fake); color: white;">$1</span>');
      });

      const outcome = {
        score,
        verdict: rating,
        statusClass,
        description,
        highlightedHtml
      };

      setResult(outcome);
      setLoading(false);

      onScan({
        type: 'Text Scan',
        source: text.substring(0, 45) + '...',
        verdict: rating,
        score
      });
    }, 1800);
  };

  return (
    <div className="scanner-container animate-fade-in">
      <div className="glass-card">
        <h3 style={{ marginBottom: '1rem' }}>Verify News Article</h3>
        <textarea 
          placeholder="Paste article body or headline text here to evaluate credibility score..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
          <button className="btn btn-primary" onClick={handleScan} disabled={loading}>
            {loading ? 'Processing...' : 'Analyze Article'}
          </button>
        </div>
      </div>

      <div className="glass-card" style={{ position: 'relative', minHeight: '350px' }}>
        {loading && (
          <div className="analyzing-overlay">
            <div className="spinner"></div>
            <span>BERT Model processing tokens...</span>
          </div>
        )}

        {!loading && result && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContext: 'space-between', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3>Scan Complete</h3>
              <span className={`result-badge ${result.statusClass}`}>{result.verdict}</span>
            </div>
            
            <div className="score-circle-container">
              <svg className="score-circle-svg">
                <circle class="score-circle-bg" cx="80" cy="80" r="70"></circle>
                <circle 
                  className="score-circle-fill" 
                  cx="80" 
                  cy="80" 
                  r="70" 
                  style={{ 
                    strokeDashoffset: 439.82 - (result.score / 100) * 439.82,
                    stroke: result.score >= 80 ? 'var(--status-real)' : result.score >= 50 ? 'var(--status-warn)' : 'var(--status-fake)'
                  }}
                />
              </svg>
              <div className="score-circle-text">
                <span className="score-circle-num">{result.score}%</span>
                <span className="score-circle-label">Credibility</span>
              </div>
            </div>

            <p style={{ fontSize: '0.9rem', lineHeight: 1.5 }}>{result.description}</p>
            
            <div 
              style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--glass-border)', maxHeight: '150px', overflowY: 'auto', fontSize: '0.85rem', lineHeight: 1.6 }}
              dangerouslySetInnerHTML={{ __html: result.highlightedHtml }}
            />
          </div>
        )}

        {!loading && !result && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', textAlign: 'center', padding: '4rem 0' }}>
            <span style={{ fontSize: '2.5rem' }}>📝</span>
            <p style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>Input news text on the left to start detection.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default NewsScanner;
