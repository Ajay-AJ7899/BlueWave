export const formatTimeAgo = (iso: string) => {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.round(diffMs / 60000));
  if (mins < 60) {
    return `${mins}m ago`;
  }
  const hours = Math.round(mins / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }
  return `${Math.round(hours / 24)}d ago`;
};

export const formatSeverityTone = (severity: string) => {
  switch (severity) {
    case 'critical':
    case 'Critical':
      return 'Critical';
    case 'high':
    case 'High':
      return 'High';
    case 'moderate':
    case 'Medium':
      return 'Moderate';
    default:
      return 'Low';
  }
};
