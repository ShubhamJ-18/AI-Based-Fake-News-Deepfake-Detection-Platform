export function formatDate(dateStr) {
  if (!dateStr) return 'Just now';
  const normalized = dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T') + 'Z';
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function getVerdictBadgeClass(verdict) {
  if (verdict === 'REAL' || verdict === 'AUTHENTIC') return 'badge-success';
  if (verdict === 'FAKE' || verdict === 'MANIPULATED') return 'badge-danger';
  return 'badge-warning';
}

export function getSimpleVerdictLabel(verdict, type) {
  if (type === 'Media Scan' || verdict === 'AUTHENTIC' || verdict === 'MANIPULATED' || verdict === 'UNCERTAIN') {
    if (verdict === 'MANIPULATED') return 'Possibly AI-Generated or Edited';
    if (verdict === 'AUTHENTIC') return 'Likely Real';
    return 'Cannot Determine';
  }
  if (verdict === 'REAL') return 'LIKELY CREDIBLE';
  if (verdict === 'FAKE') return 'POSSIBLY MISLEADING';
  return 'UNCERTAIN';
}

export function getSimpleTypeLabel(type) {
  if (type === 'Text Scan') return 'News';
  if (type === 'Media Scan') return 'Photo';
  return type || 'Check';
}
