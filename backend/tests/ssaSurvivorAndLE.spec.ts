import { calcPension } from '../src/engine/calcPension';
import { PensionCalculationInput } from '../src/types';

/**
 * SSA-focused tests: life expectancy usage, actuarial factor effect for survivor options,
 * and joint life expectancy behavior via applySurvivorReductionWithSSA path.
 */
describe('SSA-integrated pension calculations', () => {
  const base: Omit<PensionCalculationInput, 'birthDate' | 'retireDate' | 'employeeContributions' | 'spousalBirthDate' | 'option'> = {
    high3: 120000,
    years: 30,
    multiplier: 0.015,
    isFERS: false,
    useSimplifiedRule: false
  };

  it('single-life: includes SSA sources and life expectancy available', async () => {
    const input: PensionCalculationInput = {
      ...base,
      option: 'single-life',
      birthDate: '1960-06-15',
      retireDate: '2025-06-15',
      employeeContributions: 100000
    };

    const res = await calcPension(input);
    expect(res.sources).toContain('SSA Period Life Table 2020');
    // Life expectancy is used internally; output presence of sources validates fetch path
    expect(res.grossMonthly).toBeGreaterThan(0);
  });

  it('joint-and-survivor: applies SSA actuarial factor (reduces base amount)', async () => {
    const singleInput: PensionCalculationInput = {
      ...base,
      option: 'single-life',
      birthDate: '1960-01-01',
      retireDate: '2025-01-01',
      employeeContributions: 100000
    };
    const jointInput: PensionCalculationInput = {
      ...base,
      option: 'joint-and-survivor',
      birthDate: '1960-01-01',
      retireDate: '2025-01-01',
      spousalBirthDate: '1962-01-01',
      employeeContributions: 100000
    };

    const singleRes = await calcPension(singleInput);
    const jointRes = await calcPension(jointInput);

    // SSA actuarial factor at min(age, spouseAge) ~ around 0.72 (from mock table at ~65)
    expect(jointRes.grossMonthly).toBeLessThan(singleRes.grossMonthly);
  });

  it('survivor options (50% vs 100%) reduction ordering sanity', async () => {
    const baseInput = {
      ...base,
      birthDate: '1961-01-01',
      retireDate: '2025-01-01',
      employeeContributions: 60000
    } as PensionCalculationInput;

    const single = await calcPension({ ...baseInput, option: 'single-life' });
    const fifty = await calcPension({ ...baseInput, option: '50-survivor' });
    const hundred = await calcPension({ ...baseInput, option: '100-survivor' });

    expect(fifty.grossMonthly).toBeLessThan(single.grossMonthly);
    // 100-survivor uses factor 0.5 in fallback path
    expect(hundred.grossMonthly).toBeLessThan(fifty.grossMonthly);
  });
});