import { describe, expect, it } from 'vitest';
import { getHostnameLabel, getSafeAssetUrl, getSafeHttpUrl, getSafeMailto, getSafeTel, shortId } from '../lib/url';
import { isTokenExpired } from '../lib/auth';

function encodeJwt(payload: object): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.sig`;
}

describe('URL & formatting utilities', () => {
  it('allows only valid http/https URLs', () => {
    expect(getSafeHttpUrl('https://github.com/test')).toBe('https://github.com/test');
    expect(getSafeHttpUrl('javascript:alert(1)')).toBeNull();
    expect(getSafeHttpUrl('ftp://example.com')).toBeNull();
    expect(getSafeHttpUrl('')).toBeNull();
  });

  it('allows safe root-relative asset paths while blocking traversal and scheme bypasses', () => {
    expect(getSafeAssetUrl('/media/project-commerce.png')).toBe('/media/project-commerce.png');
    expect(getSafeAssetUrl('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png');
    expect(getSafeAssetUrl('//evil.com/x.png')).toBeNull();
    expect(getSafeAssetUrl('/../secret')).toBeNull();
    expect(getSafeAssetUrl('javascript:alert(1)')).toBeNull();
  });

  it('builds safe mailto and tel URIs', () => {
    expect(getSafeMailto('hello@example.com')).toBe('mailto:hello@example.com');
    expect(getSafeMailto('not-an-email')).toBeNull();
    expect(getSafeTel('+251 911 123 456')).toBe('tel:+251911123456');
    expect(getSafeTel('abc')).toBeNull();
  });

  it('extracts concise hostnames from URLs', () => {
    expect(getHostnameLabel('https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg')).toBe('cdn.jsdelivr.net');
    expect(getHostnameLabel('https://www.example.com/a')).toBe('example.com');
  });

  it('formats short project reference IDs', () => {
    expect(shortId('a1b2c3d4-e5f6-4789-8012-34567890abcd')).toBe('#a1b2c3');
  });
});

describe('Auth token expiry check', () => {
  it('treats expired or malformed JWTs as expired', () => {
    const expired = encodeJwt({ exp: Math.floor(Date.now() / 1000) - 60 });
    const valid = encodeJwt({ exp: Math.floor(Date.now() / 1000) + 3600 });
    expect(isTokenExpired(expired)).toBe(true);
    expect(isTokenExpired('not-a-jwt')).toBe(true);
    expect(isTokenExpired(valid)).toBe(false);
  });
});
