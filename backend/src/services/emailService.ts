import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { sanitizeEmailHeader } from '../utils/urlValidation.js';

function createTransporter() {
  if (!env.EMAIL_USER || !env.EMAIL_PASS) {
    return null;
  }
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: env.EMAIL_USER,
      pass: env.EMAIL_PASS,
    },
  });
}

export function isEmailConfigured(): boolean {
  return Boolean(env.EMAIL_USER && env.EMAIL_PASS);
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
      from: sanitizeEmailHeader(`Portfolio Contact <${env.EMAIL_USER}>`),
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
    from: sanitizeEmailHeader(env.EMAIL_USER),
    to: safeTo,
    subject: sanitizeEmailHeader(`Re: Your inquiry — ${safeName}`),
    text: payload.replyText,
  });
}
