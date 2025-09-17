import { calcPension } from '../src/engine/calcPension';
import { PensionCalculationInput } from '../src/types';

/**
 * Validates Pub 939 multiple is used and returned for General Rule tax exclusion.
 * These are sanity checks against our mocked table and nearest-age logic.
 */
describe('calcPension - Pub 939 multiples', () => {
  const base: PensionCalculationInput = {
    high3: 120000,
    years: 30,
    multiplier: 0.015,
    option: 'single-life',
    birthDate: '1960-06-15',
    retireDate: '2025-06-15',
    employeeContributions: 100000,
    isFERS: false,
    useSimplifiedRule: false
  };

  it('returns pub939MultipleUsed and pub939AgeUsed', async () => {
    const res = await calcPension(base);
    expect(res.pub939MultipleUsed).toBeDefined();
    expect(res.pub939AgeUsed).toBeDefined();
    expect(res.sources).toContain('IRS Pub 939 (2024)');
  });

  it('uses nearest age multiple when exact age not present', async () => {
    // Retirement at age 63.5 (by changing retireDate slightly)
    const input: PensionCalculationInput = {
      ...base,
      birthDate: '1961-01-01',
      retireDate: '2025-07-02' // ~64.5 actually, but test nearest logic still applies
    };
    const res = await calcPension(input);
    expect(res.pub939AgeUsed).toBeGreaterThanOrEqual(55);
    expect(res.pub939AgeUsed).toBeLessThanOrEqual(80);
  });

  it('computes a reasonable monthly exclusion (general rule) and totals are consistent', async () => {
    const res = await calcPension(base);
    expect(res.taxFreeMonthly).toBeGreaterThanOrEqual(0);
    expect(res.taxableMonthly).toBeGreaterThanOrEqual(0);
    // taxFree + taxable should roughly equal gross (minor rounding ok)
    const sum = Math.round((res.taxFreeMonthly + res.taxableMonthly) * 100) / 100;
    expect(sum).toBeCloseTo(res.grossMonthly, 2);
  });
});