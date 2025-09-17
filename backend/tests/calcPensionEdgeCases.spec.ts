import { calcPension } from '../src/engine/calcPension';
import { PensionCalculationInput } from '../src/types';

describe('calcPension - Edge Cases and Boundaries', () => {
  const base: Omit<PensionCalculationInput, 'birthDate' | 'retireDate' | 'employeeContributions'> = {
    high3: 120000,
    years: 30,
    multiplier: 0.015,
    option: 'single-life',
    isFERS: false,
    useSimplifiedRule: false
  };

  it('boundary: age 55 uses Pub 939 multiple ~192.2 months', async () => {
    const input: PensionCalculationInput = {
      ...base,
      birthDate: '1970-01-01',
      retireDate: '2025-01-01', // exactly 55
      employeeContributions: 100000
    };
    const res = await calcPension(input);
    expect(res.pub939AgeUsed).toBe(55);
    expect(res.pub939MultipleUsed).toBeCloseTo(192.2, 1);
  });

  it('boundary: age 80 uses Pub 939 multiple ~81.8 months', async () => {
    const input: PensionCalculationInput = {
      ...base,
      birthDate: '1945-01-01',
      retireDate: '2025-01-01', // exactly 80
      employeeContributions: 100000
    };
    const res = await calcPension(input);
    expect(res.pub939AgeUsed).toBe(80);
    expect(res.pub939MultipleUsed).toBeCloseTo(81.8, 1);
  });

  it('simplified rule: monthly exclusion matches contributions/expected-payments table', async () => {
    const input: PensionCalculationInput = {
      ...base,
      birthDate: '1961-01-01',
      retireDate: '2025-01-01', // age 64 -> expected payments 260
      employeeContributions: 52000,
      useSimplifiedRule: true
    };
    const res = await calcPension(input);
    // expected monthly exclusion = 52000 / 260 = 200
    expect(res.taxFreeMonthly).toBeCloseTo(200, 2);
    const sum = Math.round((res.taxFreeMonthly + res.taxableMonthly) * 100) / 100;
    expect(sum).toBeCloseTo(res.grossMonthly, 2);
  });

  it('general rule: monthly exclusion cannot exceed gross monthly (clamped)', async () => {
    // Make gross very small and contributions very large
    const smallGrossInput: PensionCalculationInput = {
      high3: 24000, // annual
      years: 5,
      multiplier: 0.01,
      option: 'single-life',
      birthDate: '1960-01-01',
      retireDate: '2025-01-01', // age 65 -> multiple 155.3
      employeeContributions: 1000000,
      isFERS: false,
      useSimplifiedRule: false
    };

    const res = await calcPension(smallGrossInput);
    // Base gross should be 100/month; tax-free should clamp to gross
    expect(res.grossMonthly).toBeCloseTo(100, 2);
    expect(res.taxFreeMonthly).toBeCloseTo(res.grossMonthly, 2);
    expect(res.taxableMonthly).toBeCloseTo(0, 2);
  });

  it('applies 415(b) cap before tax split when benefit exceeds annual limit', async () => {
    const cappedInput: PensionCalculationInput = {
      ...base,
      high3: 600000,
      years: 40,
      multiplier: 0.02,
      birthDate: '1960-06-15',
      retireDate: '2025-06-15',
      employeeContributions: 120000
    };
    const res = await calcPension(cappedInput);

    // Mocked latest limit is 275,000 (2024)
    const capMonthly = 275000 / 12;
    expect(res.grossMonthly).toBeCloseTo(capMonthly, 2);

    // Tax split should still be valid and sum to capped gross
    const sum = Math.round((res.taxFreeMonthly + res.taxableMonthly) * 100) / 100;
    expect(sum).toBeCloseTo(res.grossMonthly, 2);
  });
});