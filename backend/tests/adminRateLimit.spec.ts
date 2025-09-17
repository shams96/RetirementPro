import request from 'supertest';
import app from '../src/server';

// Test admin rate limiting: limit=50 requests per 15 min window
// We'll make 51 sequential authorized requests and expect the last to be 429

describe('Admin endpoints rate limiting', () => {
  const token = 'test_admin_token_rl';
  const authHeader = { Authorization: `Bearer ${token}` };

  beforeAll(() => {
    process.env.ADMIN_API_TOKEN = token;
    jest.setTimeout(20000);
  });

  it('returns 429 after exceeding limit', async () => {
    // First, ensure the endpoint works
    const first = await request(app)
      .get('/api/admin/ssa/cache/status')
      .set(authHeader);
    expect(first.status).toBe(200);

    // Now, make up to the limit-1 more requests
    for (let i = 0; i < 49; i++) {
      const res = await request(app)
        .get('/api/admin/ssa/cache/status')
        .set(authHeader);
      // Should be OK until we exceed the limit
      expect(res.status).toBe(200);
    }

    // 51st request should be rate-limited
    const limited = await request(app)
      .get('/api/admin/ssa/cache/status')
      .set(authHeader);
    expect(limited.status).toBe(429);

    // Headers should include standard rate limit fields
    // Header keys are lowercased in supertest
    expect(limited.headers).toHaveProperty('ratelimit-limit');
    expect(limited.headers).toHaveProperty('ratelimit-remaining');
  });
});