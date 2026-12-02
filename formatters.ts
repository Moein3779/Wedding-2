export function formatPersianDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('fa-IR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function buildAbsoluteUrl(relativePath: string, baseUrl?: string): string {
  const clean = relativePath.startsWith('/') ? relativePath : `/${relativePath}`;
  const trimmedBase = (baseUrl || '').trim().replace(/\/+$/, '');
  if (trimmedBase && /^https?:\/\//i.test(trimmedBase)) {
    return `${trimmedBase}${clean}`;
  }
  if (typeof window === 'undefined') return clean;
  return `${window.location.origin}${clean}`;
}
