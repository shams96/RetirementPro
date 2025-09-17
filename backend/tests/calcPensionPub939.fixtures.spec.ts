import path from 'path';
import fs from 'fs';
import { calcPension } from '../src/engine/calcPension';
import { PensionCalculationInput } from '../src/types';

describe('calcPension - Pub 939 fixtures', () => {
  const fixturesPath = path.resolve(__dirname, 'fixtures', 'pub939-cases.json');
  const cases = JSON.parse(fs.readFileSync(fixturesPath, 'utf-8')) as Array<{
    name: string;
    birthDate: string;
    retireDate: string;
    expectedAgeUsed: number;
    employeeContributions: number;
    expectedMultipleMonths: number;
    expectedMonthlyExclusion: number;
  }>;

  const base: Omit<PensionCalculationInput, 'birthDate' | 'retireDate' | 'employeeContributions'> = {
    high3: 120000,
    years: 30,
    multiplier: 0.015,
    option: 'single-life',
    isFERS: false,
    useSimplifiedRule: false
  };

  it.each(cases.map(c => [c.name, c]))('%s', async (_name, c) => {
    const input: PensionCalculationInput = {
      ...base,
      birthDate: c.birthDate,
      retireDate: c.retireDate,
      employeeContributions: c.employeeContributions
    };

    const res = await calcPension(input);

    // Verify age used is the expected nearest table age
    expect(res.pub939AgeUsed).toBe(c.expectedAgeUsed);

    // Verify multiple used matches the fixture table value (within tolerance)
    expect(res.pub939MultipleUsed).toBeDefined();
    expect(res.pub939MultipleUsed!).toBeCloseTo(c.expectedMultipleMonths, 2);

    // Compute gross monthly (from engine) and recalc expected monthly exclusion from fixture multiple
    // General Rule: monthly exclusion = contributions / expected number of monthly payments
    const expectedMonthlyExclusion = c.employeeContributions / c.expectedMultipleMonths;

    // Ensure engine’s tax-free amount approximately matches the fixture-based calculation
    expect(res.taxFreeMonthly).toBeCloseTo(expectedMonthlyExclusion, 2);

    // Consistency: taxFree + taxable = gross (within rounding)
    const sum = Math.round((res.taxFreeMonthly + res.taxableMonthly) * 100) / 100;
    expect(sum).toBeCloseTo(res.grossMonthly, 2);
  });
});