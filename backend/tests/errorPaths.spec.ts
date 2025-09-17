import { calcPension } from '../src/engine/calcPension';
import * as ssa from '../src/services/ssaDataService';
import * as irs from '../src/services/irsDataService';
import { PensionCalculationInput } from '../src/types';

/**
 * Error-path tests: force SSA/IRS service failures and assert graceful fallbacks.
 */
describe('Error paths and graceful fallbacks', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it('falls back to standard survivor factors when SSA actuarial factor fetch fails', async () => {
    // Force getActuarialFactor to fail so code uses fallback survivor factor (0.75 for joint-and-survivor)
    jest.spyOn(ssa, 'getActuarialFactor').mockRejectedValue(new Error('SSA AF fail'));

    const inputSingle: PensionCalculationInput = {
      high3: 120000, // 10k/month high-3
      years: 30,
      multiplier: 0.015,
      option: 'single-life',
      birthDate: '1960-01-01',
      retireDate: '2025-01-01',
      employeeContributions: 60000,
      isFERS: false
    };

    const inputJoint: PensionCalculationInput = {
      ...inputSingle,
      option: 'joint-and-survivor',
      spousalBirthDate: '1962-01-01'
    };

    const single = await calcPension(inputSingle);
    const joint = await calcPension(inputJoint);

    // With fallback factor 0.75, joint should be exactly <= single * 0.75 (allow rounding tolerance)
    expect(joint.grossMonthly).toBeLessThan(single.grossMonthly);
    const maxExpected = Math.round(single.grossMonthly * 0.75 * 100) / 100 + 0.01;
    expect(joint.grossMonthly).toBeLessThanOrEqual(maxExpected);
  });

  it('uses embedded Pub939 table when IRS Pub939 fetch fails (checks age used and multiple value)', async () => {
    jest.spyOn(irs, 'fetchPub939ActuarialFactors').mockRejectedValue(new Error('Pub939 fail'));

    const input: PensionCalculationInput = {
      high3: 100000,
      years: 25,
      multiplier: 0.015,
      option: 'single-life',
      birthDate: '1960-06-15',
      retireDate: '2025-06-15', // Age ~65
      employeeContributions: 50000,
      isFERS: false
    };

    const res = await calcPension(input);

    // Fallback embedded table nearest age = 65 with multiple ~155.3 months
    expect(res.pub939AgeUsed).toBe(65);
    expect(res.pub939MultipleUsed).toBeGreaterThan(150);
    expect(res.pub939MultipleUsed).toBeLessThan(160);
  });

  it('continues without applying 415(b) cap when IRS limits fetch fails', async () => {
    jest.spyOn(irs, 'fetch415bLimits').mockRejectedValue(new Error('415(b) fail'));

    const input: PensionCalculationInput = {
      high3: 300000, // 25k/mo base before any reductions
      years: 30,
      multiplier: 0.02,
      option: 'single-life',
      birthDate: '1960-01-01',
      retireDate: '2025-01-01',
      employeeContributions: 100000,
      isFERS: false
    };

    const res = await calcPension(input);

    // Should still succeed and return numbers even if cap wasn't applied
    expect(res.grossMonthly).toBeGreaterThan(0);
    expect(res.taxFreeMonthly).toBeGreaterThanOrEqual(0);
    expect(res.sources.length).toBeGreaterThan(0);
  });
});