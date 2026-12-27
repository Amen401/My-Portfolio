import { describe, expect, it, vi, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Mock PostgreSQL & email transport so API security/contract tests run deterministically
const mockQuery = vi.fn();
const mockCheckDb = vi.fn();
const mockSendReply = vi.fn();
const mockSendNotify = vi.fn().mockResolvedValue(false);
const mockIsEmailConfigured = vi.fn().mockReturnValue(false);

vi.mock('../src/config/db.js', () => ({
  query: (...args: unknown[]) => mockQuery(...args),
  checkDatabaseHealth: () => mockCheckDb(),
  closePool: vi.fn(),
  pool: { on: vi.fn(), query: (...args: unknown[]) => mockQuery(...args), connect: vi.fn(), end: vi.fn() },
}));

vi.mock('../src/services/emailService.js', () => ({
  isEmailConfigured: () => mockIsEmailConfigured(),
  sendContactNotification: (...args: unknown[]) => mockSendNotify(...args),
  sendReplyEmail: (...args: unknown[]) => mockSendReply(...args),
  verifyEmailConnection: vi.fn().mockResolvedValue({ configured: false, ok: false, provider: 'gmail' }),
}));

import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { escapeLike } from '../src/utils/escapeLike.js';
import { isSafeAssetUrl, isSafeHttpUrl, sanitizeEmailHeader } from '../src/utils/urlValidation.js';
import { assertUuid } from '../src/utils/errors.js';

const VALID_UUID = '11111111-1111-4111-8111-111111111111';
const NOW = new Date('2026-12-26T00:00:00.000Z');

function makeAdminToken(expiresIn: jwt.SignOptions['expiresIn'] = '2h') {
  return jwt.sign({ sub: VALID_UUID, username: 'owner@example.com', role: 'admin' }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn,
  });
}

function makeProfileRow(extra: Record<string, unknown> = {}) {
  return {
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
    ...extra,
  };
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
    mockSendReply.mockReset();
    mockSendNotify.mockReset().mockResolvedValue(false);
    mockIsEmailConfigured.mockReset().mockReturnValue(false);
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

  it('rejects disallowed CORS origins with 403 and sets security headers', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'https://malicious.example');
    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/CORS/i);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['referrer-policy']).toBe('no-referrer');
  });

  it('returns 404 JSON on unknown routes, 400 on malformed JSON, and 413 on oversized bodies', async () => {
    const notFound = await request(app).get('/api/does-not-exist');
    expect(notFound.status).toBe(404);
    expect(notFound.body).toHaveProperty('error');

    const badJson = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"broken":');
    expect(badJson.status).toBe(400);
    expect(badJson.body.error).toMatch(/JSON/i);

    const tooLarge = await request(app)
      .post('/api/messages')
      .send({ name: 'Big', email: 'big@example.com', message: 'a'.repeat(110_000) });
    expect(tooLarge.status).toBe(413);
  });

  it('rejects tampered, unsigned, or expired JWTs with 401', async () => {
    const tampered = await request(app)
      .get('/api/stats')
      .set('Authorization', `Bearer ${makeAdminToken()}x`);
    expect(tampered.status).toBe(401);

    const expired = jwt.sign(
      { sub: VALID_UUID, username: 'owner@example.com', role: 'admin', exp: Math.floor(Date.now() / 1000) - 60 },
      env.JWT_SECRET,
      { algorithm: 'HS256' },
    );
    const expiredRes = await request(app).get('/api/stats').set('Authorization', `Bearer ${expired}`);
    expect(expiredRes.status).toBe(401);

    const noneAlg = `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${Buffer.from(
      JSON.stringify({ sub: VALID_UUID, role: 'admin' }),
    ).toString('base64url')}.`;
    const noneRes = await request(app).get('/api/stats').set('Authorization', `Bearer ${noneAlg}`);
    expect(noneRes.status).toBe(401);
  });

  it('GET /api/profile excludes username and password_hash', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [makeProfileRow()] });

    const res = await request(app).get('/api/profile');
    expect(res.status).toBe(200);
    expect(res.body.fullName).toBe('Jane Dev');
    expect(res.body.contactEmail).toBe('jane@public.test');
    expect(res.body).not.toHaveProperty('username');
    expect(res.body).not.toHaveProperty('password');
    expect(res.body).not.toHaveProperty('passwordHash');
  });

  it('GET /api/profile/admin requires auth, includes username, excludes passwordHash', async () => {
    const unauth = await request(app).get('/api/profile/admin');
    expect(unauth.status).toBe(401);

    mockQuery.mockResolvedValueOnce({ rows: [makeProfileRow({ username: 'owner@example.com' })] });
    const res = await request(app)
      .get('/api/profile/admin')
      .set('Authorization', `Bearer ${makeAdminToken()}`);
    expect(res.status).toBe(200);
    expect(res.body.username).toBe('owner@example.com');
    expect(res.body).not.toHaveProperty('password');
    expect(res.body).not.toHaveProperty('passwordHash');
  });

  it('updates profile identity, narratives, connections, and credentials safely', async () => {
    const token = makeAdminToken();

    mockQuery.mockResolvedValueOnce({ rows: [makeProfileRow({ username: 'owner@example.com', full_name: 'New Name' })] });
    const idRes = await request(app)
      .put('/api/profile/identity')
      .set('Authorization', `Bearer ${token}`)
      .send({
        fullName: 'New Name',
        profession: 'Principal Engineer',
        yearsOfExperience: '5+',
        address: 'Addis Ababa',
        profilePic: '/media/portrait.jpg',
        cvUrl: '/Pawlos_Gelgelo_Resume.pdf',
      });
    expect(idRes.status).toBe(200);
    expect(idRes.body.fullName).toBe('New Name');

    const badCv = await request(app)
      .put('/api/profile/identity')
      .set('Authorization', `Bearer ${token}`)
      .send({
        fullName: 'New Name',
        profession: 'Principal Engineer',
        yearsOfExperience: '5+',
        address: 'Addis Ababa',
        profilePic: '/media/portrait.jpg',
        cvUrl: '../secret.pdf',
      });
    expect(badCv.status).toBe(400);

    mockQuery.mockResolvedValueOnce({ rows: [makeProfileRow({ username: 'owner@example.com', bio: 'Updated bio' })] });
    const narRes = await request(app)
      .put('/api/profile/narratives')
      .set('Authorization', `Bearer ${token}`)
      .send({ description: 'New headline', bio: 'Updated bio' });
    expect(narRes.status).toBe(200);

    mockQuery.mockResolvedValueOnce({ rows: [makeProfileRow({ username: 'owner@example.com', phone: '+251900000000' })] });
    const conRes = await request(app)
      .put('/api/profile/connections')
      .set('Authorization', `Bearer ${token}`)
      .send({ contactEmail: 'hi@example.com', phone: '+251900000000', github: '', linkedin: '', telegram: '', website: '' });
    expect(conRes.status).toBe(200);

    // Wrong currentPassword returns 401
    const hash = await bcrypt.hash('CorrectPass123!', 4);
    mockQuery.mockResolvedValueOnce({ rows: [{ id: VALID_UUID, password_hash: hash }] });
    const wrongPass = await request(app)
      .put('/api/profile/credentials')
      .set('Authorization', `Bearer ${token}`)
      .send({ username: 'owner@example.com', currentPassword: 'wrongPassword' });
    expect(wrongPass.status).toBe(401);

    // Correct currentPassword succeeds
    mockQuery
      .mockResolvedValueOnce({ rows: [{ id: VALID_UUID, password_hash: hash }] })
      .mockResolvedValueOnce({ rows: [makeProfileRow({ username: 'newowner@example.com' })] });
    const okCreds = await request(app)
      .put('/api/profile/credentials')
      .set('Authorization', `Bearer ${token}`)
      .send({ username: 'newowner@example.com', currentPassword: 'CorrectPass123!' });
    expect(okCreds.status).toBe(200);
    expect(okCreds.body.username).toBe('newowner@example.com');
  });

  it('POST /api/auth/login returns JWT on valid credentials and 401 on wrong password or missing user', async () => {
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

    mockQuery.mockResolvedValueOnce({ rows: [] });
    const missingUser = await request(app)
      .post('/api/auth/login')
      .send({ username: 'nobody@example.com', password: 'wrong' });
    expect(missingUser.status).toBe(401);
  });

  it('blocks unauthenticated requests to protected admin routes', async () => {
    const statsRes = await request(app).get('/api/stats');
    expect(statsRes.status).toBe(401);

    const createRes = await request(app).post('/api/projects').send({ title: 'X', description: 'Y' });
    expect(createRes.status).toBe(401);

    const msgsRes = await request(app).get('/api/messages');
    expect(msgsRes.status).toBe(401);

    const emailStatusRes = await request(app).get('/api/messages/email-status');
    expect(emailStatusRes.status).toBe(401);
  });

  it('returns public stats and protected admin stats', async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [{ total: '6', completed: '4' }] })
      .mockResolvedValueOnce({ rows: [{ total: '12' }] });
    const pub = await request(app).get('/api/stats/public');
    expect(pub.status).toBe(200);
    expect(pub.body).toEqual({ projects: 6, completedProjects: 4, techStack: 12 });

    mockQuery
      .mockResolvedValueOnce({ rows: [{ total: '6', completed: '4' }] })
      .mockResolvedValueOnce({ rows: [{ total: '12' }] })
      .mockResolvedValueOnce({ rows: [{ total: '5', unread: '2' }] });
    const adm = await request(app)
      .get('/api/stats')
      .set('Authorization', `Bearer ${makeAdminToken()}`);
    expect(adm.status).toBe(200);
    expect(adm.body).toEqual({
      projects: 6,
      completedProjects: 4,
      totalMessages: 5,
      unreadMessages: 2,
      techStack: 12,
    });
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

  it('handles tech logo search, update, delete, and duplicate 409', async () => {
    const token = makeAdminToken();
    const logoRow = { id: VALID_UUID, name: 'PostgreSQL', logo_url: 'https://example.com/pg.svg', created_at: NOW, updated_at: NOW };

    mockQuery.mockResolvedValueOnce({ rows: [] });
    const searchRes = await request(app).get('/api/tech-logos?search=post_100%25');
    expect(searchRes.status).toBe(200);
    expect(mockQuery.mock.calls[0]?.[1]).toEqual(['%post\\_100\\%%']);

    const pgDup = Object.assign(new Error('duplicate'), { code: '23505' });
    mockQuery.mockRejectedValueOnce(pgDup);
    const dupRes = await request(app)
      .post('/api/tech-logos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'PostgreSQL', logoUrl: 'https://example.com/pg.svg' });
    expect(dupRes.status).toBe(409);

    mockQuery.mockResolvedValueOnce({ rows: [{ ...logoRow, name: 'Postgres 17' }] });
    const updRes = await request(app)
      .put(`/api/tech-logos/${VALID_UUID}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Postgres 17', logoUrl: 'https://example.com/pg.svg' });
    expect(updRes.status).toBe(200);
    expect(updRes.body.name).toBe('Postgres 17');

    mockQuery.mockResolvedValueOnce({ rowCount: 1 });
    const delRes = await request(app)
      .delete(`/api/tech-logos/${VALID_UUID}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(204);

    mockQuery.mockResolvedValueOnce({ rowCount: 0 });
    const delMissing = await request(app)
      .delete(`/api/tech-logos/${VALID_UUID}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delMissing.status).toBe(404);
  });

  it('handles full message lifecycle, email-status, and SMTP reply paths', async () => {
    const token = makeAdminToken();
    const msgRow = {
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
    };

    mockIsEmailConfigured.mockReturnValueOnce(false);
    const statusRes = await request(app)
      .get('/api/messages/email-status')
      .set('Authorization', `Bearer ${token}`);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body).toEqual({ configured: false });

    mockQuery.mockResolvedValueOnce({ rows: [msgRow] });
    const created = await request(app)
      .post('/api/messages')
      .send({ name: 'Visitor', email: 'visitor@example.com', message: 'Hello there!' });
    expect(created.status).toBe(201);
    expect(created.body.emailSent).toBe(false);

    mockQuery.mockResolvedValueOnce({ rows: [] });
    const searchRes = await request(app)
      .get('/api/messages?search=a%25b_c')
      .set('Authorization', `Bearer ${token}`);
    expect(searchRes.status).toBe(200);
    expect(mockQuery.mock.calls[1]?.[1]).toEqual(['%a\\%b\\_c%']);

    mockQuery.mockResolvedValueOnce({ rows: [{ ...msgRow, is_read: true }] });
    const readRes = await request(app)
      .put(`/api/messages/${VALID_UUID}/read`)
      .set('Authorization', `Bearer ${token}`);
    expect(readRes.status).toBe(200);
    expect(readRes.body.isRead).toBe(true);

    mockQuery.mockResolvedValueOnce({ rows: [{ ...msgRow, is_ignored: true }] });
    const ignRes = await request(app)
      .put(`/api/messages/${VALID_UUID}/ignore`)
      .set('Authorization', `Bearer ${token}`);
    expect(ignRes.status).toBe(200);
    expect(ignRes.body.isIgnored).toBe(true);

    // Reply fails with 503 when SMTP throws
    mockQuery.mockResolvedValueOnce({ rows: [msgRow] });
    mockSendReply.mockRejectedValueOnce(new Error('SMTP email service is not configured'));
    const failReply = await request(app)
      .post(`/api/messages/${VALID_UUID}/reply`)
      .set('Authorization', `Bearer ${token}`)
      .send({ replyText: 'Thanks for reaching out!' });
    expect(failReply.status).toBe(503);

    // Reply succeeds with 200 and updates repliedAt/isRead
    mockQuery
      .mockResolvedValueOnce({ rows: [msgRow] })
      .mockResolvedValueOnce({ rows: [{ ...msgRow, is_read: true, reply_text: 'Thanks!', replied_at: NOW }] });
    mockSendReply.mockResolvedValueOnce(undefined);
    const okReply = await request(app)
      .post(`/api/messages/${VALID_UUID}/reply`)
      .set('Authorization', `Bearer ${token}`)
      .send({ replyText: 'Thanks!' });
    expect(okReply.status).toBe(200);
    expect(okReply.body.replyText).toBe('Thanks!');
    expect(okReply.body.isRead).toBe(true);

    mockQuery.mockResolvedValueOnce({ rowCount: 1 });
    const delOk = await request(app)
      .delete(`/api/messages/${VALID_UUID}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delOk.status).toBe(204);

    mockQuery.mockResolvedValueOnce({ rowCount: 0 });
    const del404 = await request(app)
      .delete(`/api/messages/${VALID_UUID}`)
      .set('Authorization', `Bearer ${token}`);
    expect(del404.status).toBe(404);
  });

  it('rejects invalid contact message payload', async () => {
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
