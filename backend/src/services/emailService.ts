import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';
import { sanitizeEmailHeader } from '../utils/urlValidation.js';

const SMTP_TIMEOUTS = {
  connectionTimeout: 10_000,
  greetingTimeout: 10_000,
  socketTimeout: 15_000,
};

export function isEmailConfigured(): boolean {
  return Boolean(env.EMAIL_USER && env.EMAIL_PASS);
}

function getFromAddress(): string {
  return sanitizeEmailHeader(env.SMTP_FROM || env.EMAIL_USER);
}

export function createTransporter(): Transporter | null {
  if (!isEmailConfigured()) {
    return null;
  }

  if (env.SMTP_HOST) {
    const port = env.SMTP_PORT ?? (env.smtpSecure ? 465 : 587);
    return nodemailer.createTransport({
      host: env.SMTP_HOST,
      port,
      secure: env.smtpSecure,
      auth: {
        user: env.EMAIL_USER,
        pass: env.EMAIL_PASS,
      },
      ...SMTP_TIMEOUTS,
    });
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: env.EMAIL_USER,
      pass: env.EMAIL_PASS,
    },
    ...SMTP_TIMEOUTS,
  });
}

/**
 * Verifies SMTP connectivity and credentials without sending an email or exposing secrets.
 */
export async function verifyEmailConnection(): Promise<{
  configured: boolean;
  ok: boolean;
  provider: string;
  error?: string;
}> {
  const provider = env.SMTP_HOST ? `${env.SMTP_HOST}:${env.SMTP_PORT ?? (env.smtpSecure ? 465 : 587)}` : 'gmail';
  const transporter = createTransporter();
  if (!transporter) {
    return { configured: false, ok: false, provider, error: 'EMAIL_USER or EMAIL_PASS is not set.' };
  }

  try {
    await transporter.verify();
    return { configured: true, ok: true, provider };
  } catch (err) {
    return {
      configured: true,
      ok: false,
      provider,
      error: err instanceof Error ? err.message : 'SMTP verification failed.',
    };
  }
}

/**
 * Best-effort notification sent to the portfolio owner on new contact messages.
 * Never throws so contact persistence always succeeds.
 */
export async function sendContactNotification(payload: {
  name: string;
  email: string;
  message: string;
}): Promise<boolean> {
  const transporter = createTransporter();
  if (!transporter) return false;

  const safeName = sanitizeEmailHeader(payload.name);
  const safeReplyTo = sanitizeEmailHeader(payload.email);

  try {
    await transporter.sendMail({
      from: sanitizeEmailHeader(`Portfolio Contact <${getFromAddress()}>`),
      to: sanitizeEmailHeader(env.EMAIL_USER),
      replyTo: safeReplyTo,
      subject: sanitizeEmailHeader(`New portfolio inquiry from ${safeName}`),
      text: `Name: ${payload.name}\nEmail: ${payload.email}\n\n${payload.message}`,
    });
    return true;
  } catch (err) {
    console.error('Contact notification email failed:', err instanceof Error ? err.message : err);
    return false;
  }
}

/**
 * Sends an email reply to a visitor from the admin inbox.
 * Throws if SMTP is not configured or delivery fails.
 */
export async function sendReplyEmail(payload: {
  to: string;
  recipientName: string;
  replyText: string;
}): Promise<void> {
  const transporter = createTransporter();
  if (!transporter) {
    throw new Error('SMTP email service is not configured (set EMAIL_USER and EMAIL_PASS).');
  }

  const safeTo = sanitizeEmailHeader(payload.to);
  const safeName = sanitizeEmailHeader(payload.recipientName);

  await transporter.sendMail({
    from: getFromAddress(),
    to: safeTo,
    subject: sanitizeEmailHeader(`Re: Your inquiry — ${safeName}`),
    text: payload.replyText,
  });
}
