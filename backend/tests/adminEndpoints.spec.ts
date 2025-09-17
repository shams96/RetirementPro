import request from 'supertest';
import app from '../src/server';

/**
 * Integration tests for admin endpoints: auth + status/refresh calls.
 * Uses in-memory server from server.ts default export.
 */
describe('Admin endpoints - auth and functionality', () => {
  const token = 'test_admin_token';
  const authHeader = { Authorization: `Bearer ${token}` };

  beforeAll(() => {
    process.env.ADMIN_API_TOKEN = token;
  });

  it('rejects requests without token', async () => {
    const res = await request(app).get('/api/admin/ssa/cache/status');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('returns SSA cache status with valid token', async () => {
    const res = await request(app)
      .get('/api/admin/ssa/cache/status')
      .set(authHeader);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.cache).toBeDefined();
  });

  it('refreshes SSA cache with valid token', async () => {
    const res = await request(app)
      .post('/api/admin/ssa/cache/refresh')
      .set(authHeader);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('returns IRS cache status with valid token', async () => {
    const res = await request(app)
      .get('/api/admin/irs/cache/status')
      .set(authHeader);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.cache).toBeDefined();
  });

  it('refreshes IRS cache with valid token', async () => {
    const res = await request(app)
      .post('/api/admin/irs/cache/refresh')
      .set(authHeader);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('public IRS tables endpoint works without auth', async () => {
    const res = await request(app).get('/api/irs/tables');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.tables)).toBe(true);
  });
});