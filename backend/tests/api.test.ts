import { describe, expect, it, vi, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Mock the PostgreSQL layer so API contract & security tests run without mutating any DB
const mockQuery = vi.fn();
const mockCheckDb = vi.fn();

vi.mock('../src/config/db.js', () => ({
  query: (...args: unknown[]) => mockQuery(...args),
  checkDatabaseHealth: () => mockCheckDb(),
  closePool: vi.fn(),
  pool: { on: vi.fn(), query: (...args: unknown[]) => mockQuery(...args), connect: vi.fn(), end: vi.fn() },
}));

import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { escapeLike } from '../src/utils/escapeLike.js';
import { isSafeAssetUrl, isSafeHttpUrl, sanitizeEmailHeader } from '../src/utils/urlValidation.js';
import { assertUuid } from '../src/utils/errors.js';

const VALID_UUID = '11111111-1111-4111-8111-111111111111';
const NOW = new Date('2026-12-26T00:00:00.000Z');

function makeAdminToken() {
  return jwt.sign({ sub: VALID_UUID, username: 'owner@example.com', role: 'admin' }, env.JWT_SECRET, {
    expiresIn: '2h',
  });
}

describe('Backend utilities', () => {
  it('escapes PostgreSQL LIKE wildcards', () => {
    expect(escapeLike('100%_test\\path')).toBe('100\\%\\_test\\\\path');
  });

  it('allows only http/https URLs', () => {
    expect(isSafeHttpUrl('https://example.com/app')).toBe(true);
    expect(isSafeHttpUrl('http://localhost:5173')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,hi')).toBe(false);
    expect(isSafeHttpUrl('not-a-url')).toBe(false);
  });

  it('allows safe root-relative asset paths for images', () => {
    expect(isSafeAssetUrl('/media/project-commerce.png')).toBe(true);
    expect(isSafeAssetUrl('https://cdn.example.com/a.png')).toBe(true);
    expect(isSafeAssetUrl('//evil.com/x.png')).toBe(false);
    expect(isSafeAssetUrl('/../etc/passwd')).toBe(false);
    expect(isSafeAssetUrl('javascript:alert(1)')).toBe(false);
  });

  it('strips CR/LF from email header values', () => {
    expect(sanitizeEmailHeader('Alice\r\nBcc: evil@x.com')).toBe('Alice Bcc: evil@x.com');
  });

  it('validates UUID format strictly', () => {
    expect(assertUuid(VALID_UUID)).toBe(VALID_UUID);
    expect(() => assertUuid('not-a-uuid')).toThrow(/Invalid ID format/);
  });
});

describe('REST API contracts & security', () => {
  const app = createApp();

  beforeEach(() => {
    mockQuery.mockReset();
    mockCheckDb.mockReset();
  });

  it('GET /api/health returns 200 when DB is reachable and 503 otherwise', async () => {
    mockCheckDb.mockResolvedValueOnce(true);
    const okRes = await request(app).get('/api/health');
    expect(okRes.status).toBe(200);
    expect(okRes.body).toEqual({ status: 'ok', database: 'connected' });

    mockCheckDb.mockRejectedValueOnce(new Error('down'));
    const failRes = await request(app).get('/api/health');
    expect(failRes.status).toBe(503);
  });

  it('GET /api/profile excludes username and password_hash', async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          id: VALID_UUID,
          full_name: 'Jane Dev',
          profession: 'Software Engineer',
          description: 'Headline',
          bio: 'Bio text',
          profile_pic: null,
          cv_url: null,
          contact_email: 'jane@public.test',
          linkedin: null,
          telegram: null,
          github: 'https://github.com/jane',
          website: null,
          address: 'Addis Ababa',
          phone: null,
          years_of_experience: '4+',
          created_at: NOW,
          updated_at: NOW,
        },
      ],
    });

    const res = await request(app).get('/api/profile');
    expect(res.status).toBe(200);
    expect(res.body.fullName).toBe('Jane Dev');
    expect(res.body.contactEmail).toBe('jane@public.test');
    expect(res.body).not.toHaveProperty('username');
    expect(res.body).not.toHaveProperty('password');
    expect(res.body).not.toHaveProperty('passwordHash');
  });

  it('POST /api/auth/login returns JWT on valid credentials and 401 on wrong password', async () => {
    const hash = await bcrypt.hash('CorrectPass123!', 4);
    mockQuery.mockResolvedValueOnce({
      rows: [{ id: VALID_UUID, username: 'owner@example.com', password_hash: hash, full_name: 'Jane Dev' }],
    });

    const ok = await request(app)
      .post('/api/auth/login')
      .send({ username: 'owner@example.com', password: 'CorrectPass123!' });
    expect(ok.status).toBe(200);
    expect(typeof ok.body.token).toBe('string');
    expect(ok.body.user.username).toBe('owner@example.com');

    mockQuery.mockResolvedValueOnce({
      rows: [{ id: VALID_UUID, username: 'owner@example.com', password_hash: hash, full_name: 'Jane Dev' }],
    });
    const bad = await request(app)
      .post('/api/auth/login')
      .send({ username: 'owner@example.com', password: 'wrong' });
    expect(bad.status).toBe(401);
  });

  it('blocks unauthenticated requests to protected admin routes', async () => {
    const statsRes = await request(app).get('/api/stats');
    expect(statsRes.status).toBe(401);

    const createRes = await request(app).post('/api/projects').send({ title: 'X', description: 'Y' });
    expect(createRes.status).toBe(401);
  });

  it('validates project UUIDs and rejects unsafe URLs', async () => {
    const invalidId = await request(app).get('/api/projects/not-a-uuid');
    expect(invalidId.status).toBe(400);

    mockQuery.mockResolvedValueOnce({ rows: [] });
    const missing = await request(app).get(`/api/projects/${VALID_UUID}`);
    expect(missing.status).toBe(404);

    const badUrl = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${makeAdminToken()}`)
      .send({
        title: 'Bad URL Project',
        description: 'Should be rejected',
        liveLink: 'javascript:alert(1)',
      });
    expect(badUrl.status).toBe(400);
  });

  it('escapes wildcards in GET /api/projects?search=', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });
    const res = await request(app).get('/api/projects?search=100%25_node');
    expect(res.status).toBe(200);
    expect(mockQuery.mock.calls[0]?.[1]).toEqual(['%100\\%\\_node%']);
  });

  it('creates, updates, and deletes a project with valid auth', async () => {
    const token = makeAdminToken();
    const row = {
      id: VALID_UUID,
      title: 'API Platform',
      description: 'Desc',
      tech_stack: ['TypeScript'],
      status: 'Completed',
      github_link: null,
      live_link: null,
      image_url: null,
      problem: null,
      solution: null,
      features: ['Fast'],
      created_at: NOW,
      updated_at: NOW,
    };

    mockQuery.mockResolvedValueOnce({ rows: [row] });
    const created = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'API Platform', description: 'Desc', status: 'Completed', techStack: ['TypeScript'], features: ['Fast'] });
    expect(created.status).toBe(201);
    expect(created.body.techStack).toEqual(['TypeScript']);

    mockQuery.mockResolvedValueOnce({ rows: [{ ...row, title: 'Updated' }] });
    const updated = await request(app)
      .put(`/api/projects/${VALID_UUID}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Updated', description: 'Desc', status: 'Completed', techStack: ['TypeScript'], features: ['Fast'] });
    expect(updated.status).toBe(200);
    expect(updated.body.title).toBe('Updated');

    mockQuery.mockResolvedValueOnce({ rowCount: 1 });
    const deleted = await request(app)
      .delete(`/api/projects/${VALID_UUID}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(204);
  });

  it('maps duplicate tech logo PostgreSQL error 23505 to 409', async () => {
    const pgDup = Object.assign(new Error('duplicate'), { code: '23505' });
    mockQuery.mockRejectedValueOnce(pgDup);

    const res = await request(app)
      .post('/api/tech-logos')
      .set('Authorization', `Bearer ${makeAdminToken()}`)
      .send({ name: 'PostgreSQL', logoUrl: 'https://example.com/pg.svg' });
    expect(res.status).toBe(409);
  });

  it('persists valid contact messages even without SMTP configured', async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          id: VALID_UUID,
          name: 'Visitor',
          email: 'visitor@example.com',
          message: 'Hello there!',
          is_read: false,
          is_ignored: false,
          replied_at: null,
          reply_text: null,
          created_at: NOW,
          updated_at: NOW,
        },
      ],
    });

    const res = await request(app)
      .post('/api/messages')
      .send({ name: 'Visitor', email: 'visitor@example.com', message: 'Hello there!' });
    expect(res.status).toBe(201);
    expect(res.body.emailSent).toBe(false);

    const invalid = await request(app)
      .post('/api/messages')
      .send({ name: '', email: 'not-email', message: '' });
    expect(invalid.status).toBe(400);
  });

  it('returns 400 when profile credentials new password is shorter than 8 chars', async () => {
    const res = await request(app)
      .put('/api/profile/credentials')
      .set('Authorization', `Bearer ${makeAdminToken()}`)
      .send({
        username: 'owner@example.com',
        currentPassword: 'oldPassword',
        newPassword: 'short',
        confirmPassword: 'short',
      });
    expect(res.status).toBe(400);
  });
});
