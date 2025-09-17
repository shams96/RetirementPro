import { calcPension } from '../src/engine/calcPension';
import { PensionCalculationInput } from '../src/types';

describe('calcPension', () => {
  const baseInput: PensionCalculationInput = {
    high3: 120000, // annual
    years: 30,
    multiplier: 0.015, // 1.5%
    option: 'single-life',
    birthDate: '1960-06-15',
    retireDate: '2025-06-15',
    employeeContributions: 100000,
    isFERS: false,
    useSimplifiedRule: false
  };

  it('computes gross monthly and tax split (General Rule via Pub 939 multiple)', async () => {
    const result = await calcPension(baseInput);
    expect(result.grossMonthly).toBeGreaterThan(0);
    expect(result.taxFreeMonthly).toBeGreaterThanOrEqual(0);
    expect(result.taxableMonthly).toBeGreaterThanOrEqual(0);
    expect(result.sources.length).toBeGreaterThan(0);
  });

  it('applies IRC 415(b) cap when benefit exceeds annual limit', async () => {
    const highBenefitInput: PensionCalculationInput = {
      ...baseInput,
      high3: 600000, // large high-3 to exceed limits
      years: 40,
      multiplier: 0.02
    };
    const res = await calcPension(highBenefitInput);
    expect(res.grossMonthly * 12).toBeLessThanOrEqual(300000); // sanity against mock limits
  });

  it('uses Simplified Rule when enabled', async () => {
    const simplifiedInput = { ...baseInput, useSimplifiedRule: true };
    const general = await calcPension(baseInput);
    const simplified = await calcPension(simplifiedInput);

    // With Simplified Rule, monthly exclusion is contributions/expectedPayments.
    // We only assert that values are computed and differ to reflect rule change.
    expect(simplified.taxFreeMonthly).toBeGreaterThanOrEqual(0);
    expect(simplified.taxFreeMonthly).not.toEqual(general.taxFreeMonthly);
  });

  it('supports survivor options without crashing', async () => {
    const options: PensionCalculationInput['option'][] = [
      'single-life',
      '50-survivor',
      '100-survivor',
      'joint-and-survivor'
    ];

    for (const opt of options) {
      const res = await calcPension({ ...baseInput, option: opt, spousalBirthDate: '1962-05-10' });
      expect(res.grossMonthly).toBeGreaterThan(0);
    }
  });
});