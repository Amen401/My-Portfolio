import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5001),
  DATABASE_URL: z.string().min(1).default('postgresql://postgres:postgres@localhost:5432/portfolio_db'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters').default('dev-only-change-this-jwt-secret-key'),
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://127.0.0.1:5173'),
  TRUST_PROXY: z.string().optional().default(''),
  EMAIL_USER: z.string().optional().default(''),
  EMAIL_PASS: z.string().optional().default(''),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.preprocess(
    (v) => (v === '' || v === undefined ? undefined : v),
    z.coerce.number().int().min(1).max(65535).optional(),
  ),
  SMTP_SECURE: z.string().optional().default(''),
  SMTP_FROM: z.string().optional().default(''),
  ADMIN_EMAIL: z.string().optional().default(''),
  ADMIN_PASSWORD: z.string().optional().default(''),
  ADMIN_NAME: z.string().optional().default('Portfolio Owner'),
  CONTACT_EMAIL: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

if (parsed.data.NODE_ENV === 'production') {
  if (parsed.data.JWT_SECRET.startsWith('dev-only-') || parsed.data.JWT_SECRET.length < 32) {
    console.error('JWT_SECRET must be explicitly set to a secure random string (>= 32 chars) in production.');
    process.exit(1);
  }
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL must be explicitly set in production.');
    process.exit(1);
  }
}

const rawTrust = parsed.data.TRUST_PROXY.trim().toLowerCase();
const trustProxy: boolean | number =
  rawTrust === 'true'
    ? true
    : rawTrust === 'false' || rawTrust === ''
      ? false
      : Number.isInteger(Number(rawTrust)) && Number(rawTrust) >= 0
        ? Number(rawTrust)
        : false;

export const env = {
  ...parsed.data,
  trustProxy,
  smtpSecure: parsed.data.SMTP_SECURE.trim().toLowerCase() === 'true',
  corsOrigins: parsed.data.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
