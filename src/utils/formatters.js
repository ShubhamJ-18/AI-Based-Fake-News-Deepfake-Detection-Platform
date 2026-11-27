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
    if (verdict === 'MANIPULATED') return 'Possible editing detected';
    if (verdict === 'AUTHENTIC') return 'No strong signs of editing detected';
    return 'Uncertain result';
  }
  if (verdict === 'REAL') return 'Likely reliable';
  if (verdict === 'FAKE') return 'Potentially misleading';
  return 'Not enough information to decide';
}

export function getSimpleTypeLabel(type) {
  if (type === 'Text Scan') return 'News';
  if (type === 'Media Scan') return 'Photo';
  return type || 'Check';
}

export function getChanceLevel(score) {
  const num = Number(score);
  if (Number.isNaN(num)) return 'Uncertain';
  if (num >= 65) return 'High';
  if (num <= 35) return 'Low';
  return 'Medium';
}
