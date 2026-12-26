/**
 * Strict URL allow-list utilities preventing javascript: or malformed links.
 */
export function getSafeHttpUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

const SAFE_RELATIVE_ASSET_REGEX = /^\/(?!\/)[a-zA-Z0-9._\-/]+$/;

/**
 * Allows either http/https URLs or safe root-relative asset paths (/media/...).
 */
export function getSafeAssetUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (SAFE_RELATIVE_ASSET_REGEX.test(trimmed) && !trimmed.includes('..')) {
    return trimmed;
  }
  return getSafeHttpUrl(trimmed);
}

export function getSafeMailto(email?: string | null): string | null {
  if (!email) return null;
  const trimmed = email.trim();
  if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return null;
  return `mailto:${trimmed}`;
}

export function getSafeTel(phone?: string | null): string | null {
  if (!phone) return null;
  const cleaned = phone.trim().replace(/[^\d+()\-\s]/g, '');
  if (!cleaned || cleaned.replace(/\D/g, '').length < 5) return null;
  return `tel:${cleaned.replace(/\s+/g, '')}`;
}

export function shortId(id: string): string {
  return `#${id.replace(/-/g, '').slice(0, 6)}`;
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function getHostnameLabel(raw?: string | null): string {
  if (!raw) return '';
  try {
    return new URL(raw).hostname.replace(/^www\./, '');
  } catch {
    return raw;
  }
}
