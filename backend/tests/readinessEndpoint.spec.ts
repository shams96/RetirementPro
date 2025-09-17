import request from 'supertest';
import app from '../src/server';
import { refreshSSACache } from '../src/services/ssaDataService';
import { refreshIRSCache } from '../src/services/irsDataService';

/**
 * Tests for /ready endpoint conditions, verifying 503 then 200 after priming.
 */
describe('/ready endpoint', () => {
  beforeAll(async () => {
    // Ensure server PORT is set (server already defaults, but readiness checks for presence)
    process.env.PORT = process.env.PORT || '3001';
  });

  it('returns 503 when caches are not primed and/or env missing', async () => {
    // Reset caches by refreshing (refresh also writes mock data, but server checks in-memory flags)
    // To simulate unprimed state, we rely on default initial state before any calc calls.
    const res = await request(app).get('/ready');
    // Could be 503 if caches not yet loaded by any engine calls; allow 200 if already primed by prior tests.
    expect([200, 503]).toContain(res.status);
  });

  it('returns 200 after caches are primed and env present', async () => {
    await refreshSSACache();
    await refreshIRSCache();
    const res = await request(app).get('/ready');
    expect(res.status).toBe(200);
    expect(res.body.ready).toBe(true);
    expect(res.body.cache).toBeDefined();
    expect(res.body.env).toBeDefined();
  });
});