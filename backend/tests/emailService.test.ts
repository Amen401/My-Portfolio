import { describe, expect, it, vi, beforeEach } from 'vitest';

const { mockSendMail, mockVerify, mockCreateTransport, mockEnv } = vi.hoisted(() => {
  const sendMail = vi.fn();
  const verify = vi.fn();
  const createTransport = vi.fn((_opts: unknown) => ({
    sendMail,
    verify,
  }));
  const envState = {
    EMAIL_USER: '',
    EMAIL_PASS: '',
    SMTP_HOST: '',
    SMTP_PORT: undefined as number | undefined,
    SMTP_FROM: '',
    smtpSecure: false,
  };
  return {
    mockSendMail: sendMail,
    mockVerify: verify,
    mockCreateTransport: createTransport,
    mockEnv: envState,
  };
});

vi.mock('nodemailer', () => ({
  createTransport: (opts: unknown) => mockCreateTransport(opts),
  default: { createTransport: (opts: unknown) => mockCreateTransport(opts) },
}));

vi.mock('../src/config/env.js', () => ({ env: mockEnv }));

import {
  isEmailConfigured,
  sendContactNotification,
  sendReplyEmail,
  verifyEmailConnection,
} from '../src/services/emailService.js';

describe('emailService', () => {
  beforeEach(() => {
    mockEnv.EMAIL_USER = '';
    mockEnv.EMAIL_PASS = '';
    mockEnv.SMTP_HOST = '';
    mockEnv.SMTP_PORT = undefined;
    mockEnv.SMTP_FROM = '';
    mockEnv.smtpSecure = false;
    mockSendMail.mockReset();
    mockVerify.mockReset();
    mockCreateTransport.mockClear();
  });

  it('reports unconfigured cleanly when credentials are empty', async () => {
    expect(isEmailConfigured()).toBe(false);
    expect(await verifyEmailConnection()).toMatchObject({ configured: false, ok: false });
    expect(await sendContactNotification({ name: 'A', email: 'a@test.com', message: 'Hi' })).toBe(false);
    await expect(
      sendReplyEmail({ to: 'a@test.com', recipientName: 'A', replyText: 'Hello' }),
    ).rejects.toThrow(/not configured/i);
  });

  it('sends sanitized notification and never throws on transport failure', async () => {
    mockEnv.EMAIL_USER = 'owner@example.com';
    mockEnv.EMAIL_PASS = 'app-password-1234';
    mockSendMail.mockResolvedValueOnce({ messageId: '1' });

    const ok = await sendContactNotification({
      name: 'Alice\r\nBcc: evil@test.com',
      email: 'alice@test.com\r\nCc: bad@test.com',
      message: 'Hello!',
    });
    expect(ok).toBe(true);
    expect(mockSendMail).toHaveBeenCalledTimes(1);
    const mailArgs = mockSendMail.mock.calls[0]?.[0] as { subject: string; replyTo: string };
    expect(mailArgs.subject).not.toMatch(/[\r\n]/);
    expect(mailArgs.replyTo).not.toMatch(/[\r\n]/);

    mockSendMail.mockRejectedValueOnce(new Error('SMTP timeout'));
    expect(await sendContactNotification({ name: 'Bob', email: 'bob@test.com', message: 'Hi' })).toBe(false);
  });

  it('verifies SMTP handshake when configured', async () => {
    mockEnv.EMAIL_USER = 'owner@example.com';
    mockEnv.EMAIL_PASS = 'app-password-1234';
    mockEnv.SMTP_HOST = 'smtp.example.com';
    mockEnv.SMTP_PORT = 587;
    mockVerify.mockResolvedValueOnce(true);

    const res = await verifyEmailConnection();
    expect(res).toEqual({ configured: true, ok: true, provider: 'smtp.example.com:587' });
    expect(mockCreateTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        host: 'smtp.example.com',
        port: 587,
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
      }),
    );
  });
});
