import request from 'supertest';
import app from '../src/server';

/**
 * Tests for /api/social-security/compare
 * - Success with minimal earnings history
 * - Mixed valid/invalid scenarios returns results and error objects
 * - Spousal scenario produces spousalBenefits in result
 */
describe('/api/social-security/compare', () => {
  it('succeeds with minimal earnings history and returns comparisons', async () => {
    const baseInput = {
      birthDate: '1960-06-15',
      earningsHistory: [{ year: 1990, earnings: 50000 }],
      filingStatus: 'single',
      taxBracket: 0.22,
      currentAge: 64
    };

    const scenarios = [
      { currentAge: 65 },
      { expectedReturn: 0.05 }
    ];

    const res = await request(app)
      .post('/api/social-security/compare')
      .send({ baseInput, scenarios });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.comparisons)).toBe(true);
    expect(res.body.comparisons.length).toBe(scenarios.length);
    // Valid result objects include claimingStrategies
    expect(res.body.comparisons[0].claimingStrategies?.length).toBeGreaterThan(0);
  });

  it('returns error object for invalid scenario while others succeed', async () => {
    const baseInput = {
      birthDate: '1960-01-01',
      earningsHistory: [{ year: 1990, earnings: 60000 }],
      filingStatus: 'single',
      taxBracket: 0.22,
      currentAge: 64
    };

    const scenarios = [
      { currentAge: 66 }, // valid
      { taxBracket: 2 }   // invalid domain (0..1)
    ];

    const res = await request(app)
      .post('/api/social-security/compare')
      .send({ baseInput, scenarios });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.comparisons.length).toBe(2);

    // First comparison should be a result object
    expect(res.body.comparisons[0].claimingStrategies?.length).toBeGreaterThan(0);

    // Second comparison should be an error object
    expect(Array.isArray(res.body.comparisons[1].errors)).toBe(true);
    expect(res.body.comparisons[1].errors.join(' ')).toMatch(/Tax bracket must be between 0 and 1/);
  });

  it('produces spousalBenefits when spouse data provided in a scenario', async () => {
    const baseInput = {
      birthDate: '1960-06-15',
      earningsHistory: Array.from({ length: 10 }, (_, i) => ({ year: 1985 + i, earnings: 55000 })),
      filingStatus: 'married-filing-jointly',
      taxBracket: 0.22,
      currentAge: 64
    };

    const scenarios = [
      {
        hasSpouse: true,
        spouseBirthDate: '1962-07-20',
        spouseEarningsHistory: Array.from({ length: 10 }, (_, i) => ({ year: 1986 + i, earnings: 45000 }))
      }
    ];

    const res = await request(app)
      .post('/api/social-security/compare')
      .send({ baseInput, scenarios });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.comparisons.length).toBe(1);
    expect(res.body.comparisons[0].spousalBenefits).toBeDefined();
  });
});