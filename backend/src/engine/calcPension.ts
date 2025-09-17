import { PensionCalculationInput, PensionResult, TaxSplitResult } from '../types';
import {
  getLifeExpectancy,
  getActuarialFactor,
  calculateJointLifeExpectancy
} from '../services/ssaDataService';
import { fetch415bLimits, fetchPub939ActuarialFactors } from '../services/irsDataService';

// Pub 939 expected return multiples (months) fallback table for ages 55-80
// Values approximate the IRS Pub 939 Table for expected number of monthly payments
const PUB939_MULTIPLES_MONTHS: Record<number, number> = {
  55: 192.2, 56: 188.9, 57: 185.5, 58: 182.0, 59: 178.4,
  60: 174.8, 61: 171.1, 62: 167.3, 63: 163.4, 64: 159.4,
  65: 155.3, 66: 151.1, 67: 146.8, 68: 142.4, 69: 137.9,
  70: 133.3, 71: 128.6, 72: 123.8, 73: 118.9, 74: 113.9,
  75: 108.8, 76: 103.6, 77: 98.3, 78: 92.9, 79: 87.4,
  80: 81.8
};

const SURVIVOR_FACTORS = {
  '50-survivor': 0.9,
  '100-survivor': 0.5,
  'joint-and-survivor': 0.75
};

const ANNUAL_COLA_ADJUSTMENT = 0.025; // 2.5% annual COLA

/**
 * Calculate basic annuity amount
 */
function calculateBasicAnnuity(high3: number, years: number, multiplier: number): number {
  return (high3 * years * multiplier) / 12; // Monthly amount
}

/**
 * Apply survivor reduction factor
 */
function applySurvivorReduction(
  baseAmount: number,
  option: string,
  isFERS: boolean
): number {
  if (option === 'single-life') return baseAmount;

  const factor = SURVIVOR_FACTORS[option as keyof typeof SURVIVOR_FACTORS] || 1;
  return baseAmount * factor;
}

/**
 * Apply survivor reduction with SSA actuarial factors
 */
async function applySurvivorReductionWithSSA(
  baseAmount: number,
  option: string,
  isFERS: boolean,
  birthDate: string,
  retireDate: string,
  spousalBirthDate?: string
): Promise<number> {
  if (option === 'single-life') return baseAmount;

  const ageAtRetirement = calculateAgeAtRetirement(birthDate, retireDate);

  try {
    if (option === 'joint-and-survivor' && spousalBirthDate) {
      // Use SSA actuarial factors for joint calculations
      const spouseAge = calculateAgeAtRetirement(spousalBirthDate, retireDate);
      const actuarialFactor = await getActuarialFactor(Math.min(ageAtRetirement, spouseAge));
      return baseAmount * actuarialFactor;
    } else {
      // Use standard survivor factors
      const factor = SURVIVOR_FACTORS[option as keyof typeof SURVIVOR_FACTORS] || 1;
      return baseAmount * factor;
    }
  } catch (error) {
    console.warn('Failed to apply SSA actuarial factors, using standard factors:', error);
    // Fallback to standard calculation
    const factor = SURVIVOR_FACTORS[option as keyof typeof SURVIVOR_FACTORS] || 1;
    return baseAmount * factor;
  }
}

/**
 * Calculate age at retirement
 */
function calculateAgeAtRetirement(birthDate: string, retireDate: string): number {
  const birth = new Date(birthDate);
  const retire = new Date(retireDate);
  let age = retire.getFullYear() - birth.getFullYear();
  const monthDiff = retire.getMonth() - birth.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && retire.getDate() < birth.getDate())) {
    age--;
  }

  return age;
}

/**
 * Simplified Rule: expected number of payments by age at annuity start (Pub 575)
 */
function getSimplifiedExpectedPayments(ageAtRetirement: number): number {
  if (ageAtRetirement < 55) return 360; // 30 years
  if (ageAtRetirement <= 59) return 310;
  if (ageAtRetirement <= 64) return 260;
  if (ageAtRetirement <= 69) return 210;
  return 160; // 70+
}

/**
 * Calculate tax-free portion using General Rule or Simplified Rule
 * - Simplified Rule: contributions / expected number of payments (Pub 575)
 * - General Rule (Pub 939): monthly exclusion = investment / expected number of monthly payments
 */
function calculateTaxFreePortion(
  employeeContributions: number,
  years: number,
  grossAnnuity: number,
  ageAtRetirement?: number,
  useSimplifiedRule?: boolean,
  expectedReturnMultipleMonthsOverride?: number
): TaxSplitResult {
  if (useSimplifiedRule && typeof ageAtRetirement === 'number') {
    const expectedPayments = getSimplifiedExpectedPayments(ageAtRetirement);
    const monthlyExclusion = employeeContributions / expectedPayments;
    const taxFree = Math.min(monthlyExclusion, grossAnnuity);
    return {
      taxFree,
      taxable: grossAnnuity - taxFree,
      method: 'simplified'
    };
  }

  // General Rule per Pub 939
  if (typeof ageAtRetirement === 'number') {
    let expectedReturnMultipleMonths = expectedReturnMultipleMonthsOverride;

    if (!expectedReturnMultipleMonths) {
      // Fallback to built-in table if override not provided
      const ages = Object.keys(PUB939_MULTIPLES_MONTHS).map((a) => Number(a));
      const nearestAge = ages.reduce((prev, curr) =>
        Math.abs(curr - ageAtRetirement) < Math.abs(prev - ageAtRetirement) ? curr : prev
      );
      expectedReturnMultipleMonths = PUB939_MULTIPLES_MONTHS[nearestAge];
    }

    // Monthly exclusion = investment / expectedNumberOfMonthlyPayments
    const monthlyExclusion = employeeContributions / (expectedReturnMultipleMonths as number);
    const taxFree = Math.min(monthlyExclusion, grossAnnuity);

    return {
      taxFree,
      taxable: grossAnnuity - taxFree,
      method: 'general'
    };
  }

  // Fallback (assume 160 months)
  const taxFree = Math.min(employeeContributions / 160, grossAnnuity);
  return {
    taxFree,
    taxable: grossAnnuity - taxFree,
    method: 'general'
  };
}

/**
 * Project future value with COLA
 */
function projectWithCOLA(monthlyAmount: number, years: number): number {
  let projected = monthlyAmount;
  for (let i = 0; i < years; i++) {
    projected *= (1 + ANNUAL_COLA_ADJUSTMENT);
  }
  return projected;
}

/**
 * Main pension calculation function with SSA integration
 */
export async function calcPension(input: PensionCalculationInput): Promise<PensionResult> {
  const {
    high3,
    years,
    multiplier,
    option,
    birthDate,
    retireDate,
    employeeContributions,
    spousalBirthDate,
    isFERS,
    projectionYears
  } = input;

  // Calculate basic annuity
  const baseAnnuity = calculateBasicAnnuity(high3, years, multiplier);

  // Apply survivor reduction with SSA actuarial factors
  let grossMonthly = await applySurvivorReductionWithSSA(
    baseAnnuity,
    option,
    isFERS,
    birthDate,
    retireDate,
    spousalBirthDate
  );

  // Apply IRC 415(b) annual dollar limit cap before tax calculations
  try {
    const limits = await fetch415bLimits();
    const latestYear = Math.max(...limits.data.map(d => d.year));
    const cap = limits.data.find(d => d.year === latestYear)?.limit;
    if (cap && grossMonthly * 12 > cap) {
      grossMonthly = cap / 12;
    }
  } catch (e) {
    // Non-fatal: proceed without cap if limits unavailable
    console.warn('Failed to apply 415(b) limits:', e);
  }

  // Calculate age for actuarial factors and rules
  const ageAtRetirement = calculateAgeAtRetirement(birthDate, retireDate);

  // Load Pub 939 expected return multiples and determine exact multiple used
  let pub939MultipleUsed: number | undefined;
  let pub939AgeUsed: number | undefined;
  try {
    const pub939 = await fetchPub939ActuarialFactors();
    if (typeof ageAtRetirement === 'number') {
      const nearest = pub939.data.reduce((prev, curr) => {
        return Math.abs(curr.age - ageAtRetirement) < Math.abs(prev.age - ageAtRetirement) ? curr : prev;
      });
      pub939MultipleUsed = nearest.factor; // months
      pub939AgeUsed = nearest.age;
    }
  } catch (e) {
    // Fallback to embedded table
    const ages = Object.keys(PUB939_MULTIPLES_MONTHS).map(Number);
    const nearestAge = ages.reduce((prev, curr) => Math.abs(curr - ageAtRetirement) < Math.abs(prev - ageAtRetirement) ? curr : prev);
    pub939MultipleUsed = PUB939_MULTIPLES_MONTHS[nearestAge];
    pub939AgeUsed = nearestAge;
  }

  // Calculate tax split (Simplified Rule vs General Rule)
  const taxSplit = calculateTaxFreePortion(
    employeeContributions,
    years,
    grossMonthly,
    ageAtRetirement,
    input.useSimplifiedRule,
    pub939MultipleUsed
  );

  // Get life expectancy data for enhanced calculations
  let lifeExpectancy: number | undefined;
  try {
    lifeExpectancy = await getLifeExpectancy(ageAtRetirement);
  } catch (error) {
    console.warn('Failed to fetch life expectancy data:', error);
    // Fallback to basic calculation
  }

  // Project future value if requested
  const projectedGross = projectionYears
    ? projectWithCOLA(grossMonthly, projectionYears)
    : undefined;

  // Generate unique calculation ID
  const calculationId = `calc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  return {
    grossMonthly: Math.round(grossMonthly * 100) / 100,
    taxFreeMonthly: Math.round(taxSplit.taxFree * 100) / 100,
    taxableMonthly: Math.round(taxSplit.taxable * 100) / 100,
    projectedGross: projectedGross ? Math.round(projectedGross * 100) / 100 : undefined,
    pub939MultipleUsed,
    pub939AgeUsed,
    sources: [
      'IRS Pub 939 (2024)',
      'SSA Period Life Table 2020',
      'SSA Actuarial Life Tables (latest)',
      'Treasury Reg §1.72-5'
    ],
    calculationId,
    timestamp: new Date().toISOString()
  };
}

/**
 * Validate input parameters
 */
export function validatePensionInput(input: PensionCalculationInput): string[] {
  const errors: string[] = [];

  if (input.high3 <= 0) errors.push('High-3 average must be positive');
  if (input.years < 5 || input.years > 50) errors.push('Service years must be between 5 and 50');
  if (input.multiplier <= 0 || input.multiplier > 2) errors.push('Multiplier must be between 0 and 2');

  const birth = new Date(input.birthDate);
  const retire = new Date(input.retireDate);
  if (retire <= birth) errors.push('Retirement date must be after birth date');

  const ageAtRetirement = calculateAgeAtRetirement(input.birthDate, input.retireDate);
  if (ageAtRetirement < 50 || ageAtRetirement > 80) {
    errors.push('Age at retirement must be between 50 and 80');
  }

  return errors;
}