import * as jwtNs from 'jsonwebtoken';
import type { JwtPayload, SignOptions, VerifyOptions } from 'jsonwebtoken';

interface JwtApi {
  sign: (payload: string | object | Buffer, secret: string, options?: SignOptions) => string;
  verify: (token: string, secret: string, options?: VerifyOptions) => string | JwtPayload;
}

/**
 * Resolves jsonwebtoken's sign/verify functions cleanly across Node ESM
 * (where functions live on `.default`), CommonJS, and Vercel's @vercel/node compiler.
 */
function resolveJwt(): JwtApi {
  const ns = jwtNs as unknown as {
    sign?: JwtApi['sign'];
    verify?: JwtApi['verify'];
    default?: { sign?: JwtApi['sign']; verify?: JwtApi['verify'] };
  };
  if (typeof ns.sign === 'function' && typeof ns.verify === 'function') {
    return { sign: ns.sign, verify: ns.verify };
  }
  if (ns.default && typeof ns.default.sign === 'function' && typeof ns.default.verify === 'function') {
    return { sign: ns.default.sign, verify: ns.default.verify };
  }
  throw new TypeError('Unable to resolve jsonwebtoken sign/verify exports.');
}

const jwt = resolveJwt();

export function signToken(payload: object, secret: string, options?: SignOptions): string {
  return jwt.sign(payload, secret, options);
}

export function verifyToken(token: string, secret: string, options?: VerifyOptions): string | JwtPayload {
  return jwt.verify(token, secret, options);
}
