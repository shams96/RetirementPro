import request from 'supertest';
import app from '../src/server';

/**
 * Social Security payload validation tests through HTTP route (/api/social-security/calculate).
 * Covers zod schema failures and domain validator failures, plus a success case.
 */
describe('Social Security payload validation', () => {
  it('fails when required fields are missing (zod)', async () => {
    const res = await request(app)
      .post('/api/social-security/calculate')
      .send({});
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Array.isArray(res.body.errors)).toBe(true);
  });

  it('fails domain validation: taxBracket out of range', async () => {
    const payload = {
      birthDate: '1960-01-01',
      earningsHistory: [{ year: 1990, earnings: 50000 }],
      filingStatus: 'single',
      taxBracket: 2, // invalid (should be 0..1)
    };
    const res = await request(app)
      .post('/api/social-security/calculate')
      .send(payload);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.join(' ')).toMatch(/Tax bracket must be between 0 and 1/);
  });

  it('fails domain validation: unrealistic birth year', async () => {
    const payload = {
      birthDate: '1880-01-01', // invalid per domain rules (1900..2010)
      earningsHistory: [{ year: 1990, earnings: 50000 }],
      filingStatus: 'single',
      taxBracket: 0.22
    };
    const res = await request(app)
      .post('/api/social-security/calculate')
      .send(payload);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.join(' ')).toMatch(/Birth year must be between 1900 and 2010/);
  });

  it('succeeds with valid payload', async () => {
    const payload = {
      birthDate: '1960-06-15',
      earningsHistory: Array.from({ length: 35 }, (_, i) => ({ year: 1985 + i, earnings: 60000 })),
      filingStatus: 'single',
      taxBracket: 0.22,
      currentAge: 64,
      portfolioValue: 250000,
      expectedReturn: 0.07
    };
    const res = await request(app)
      .post('/api/social-security/calculate')
      .send(payload);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.result).toBeDefined();
    expect(res.body.result.claimingStrategies.length).toBeGreaterThan(0);
  });
});