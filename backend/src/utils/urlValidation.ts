/**
 * Validates that a URL uses an allowed scheme (http/https).
 */
export function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Validates image/avatar URLs allowing either http/https URLs OR safe
 * single-slash root-relative asset paths (e.g. /media/project-commerce.png).
 */
const SAFE_RELATIVE_ASSET_REGEX = /^\/(?!\/)[a-zA-Z0-9._\-/]+$/;

export function isSafeAssetUrl(value: string): boolean {
  if (SAFE_RELATIVE_ASSET_REGEX.test(value) && !value.includes('..')) {
    return true;
  }
  return isSafeHttpUrl(value);
}

/**
 * Strips CR/LF characters to prevent SMTP email header injection.
 */
export function sanitizeEmailHeader(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}
