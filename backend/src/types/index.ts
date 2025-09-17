export interface PensionCalculationInput {
  high3: number;
  years: number;
  multiplier: number;
  option: 'single-life' | '50-survivor' | '100-survivor' | 'joint-and-survivor';
  birthDate: string;
  retireDate: string;
  employeeContributions: number;
  spousalBirthDate?: string;
  isFERS: boolean;
  useSimplifiedRule?: boolean;
  projectionYears?: number;
}

export interface PensionResult {
  grossMonthly: number;
  taxFreeMonthly: number;
  taxableMonthly: number;
  projectedGross?: number;
  // Pub 939: expose the exact expected return multiple used (months)
  pub939MultipleUsed?: number;
  pub939AgeUsed?: number;
  sources: string[];
  calculationId: string;
  timestamp: string;
}

export interface TaxSplitResult {
  taxFree: number;
  taxable: number;
  method: 'general' | 'simplified';
}

export interface SurvivorReduction {
  factor: number;
  ageDelta: number;
  tableSource: string;
}

export interface IRSTable {
  id: string;
  name: string;
  version: string;
  sha256: string;
  source: string;
  lastUpdated: string;
  data: any;
}

export interface ActuarialFactorsTable extends IRSTable {
  data: {
    age: number;
    factor: number;
  }[];
}

export interface LifeExpectancyTable extends IRSTable {
  data: {
    age: number;
    male: number;
    female: number;
    unisex: number;
  }[];
}

export interface DollarLimitTable extends IRSTable {
  data: {
    year: number;
    limit: number;
    colaAdjustment: number;
  }[];
}

export interface CalculationRequest {
  input: PensionCalculationInput;
  sessionId?: string;
  requestId: string;
}

export interface CalculationResponse {
  success: boolean;
  result?: PensionResult;
  errors?: string[];
  warnings?: string[];
  metadata: {
    processingTime: number;
    engineVersion: string;
    irsVersions: Record<string, string>;
  };
}

// Social Security Claiming Decision Engine Types

export interface SocialSecurityInput {
  birthDate: string;
  gender?: 'male' | 'female';
  earningsHistory: EarningsRecord[];
  currentAge?: number; // Calculated from birthDate if not provided
  spouseBirthDate?: string;
  spouseEarningsHistory?: EarningsRecord[];
  hasSpouse?: boolean;
  filingStatus: 'single' | 'married-filing-jointly' | 'married-filing-separately' | 'head-of-household';
  taxBracket: number; // Marginal tax rate (0-1)
  portfolioValue?: number;
  expectedReturn?: number; // Annual portfolio return rate (0-1)
  inflationRate?: number; // Expected inflation rate (0-1)
}

export interface EarningsRecord {
  year: number;
  earnings: number;
  indexedEarnings?: number; // AIME calculation
}

export interface ClaimingStrategy {
  claimingAge: number;
  monthlyBenefit: number;
  annualBenefit: number;
  lifetimeValue: number;
  taxImplications: TaxImplications;
  portfolioInteraction?: PortfolioImpact;
  isFRA: boolean;
  reductionFactor: number;
}

export interface SocialSecurityResult {
  primaryInsuranceAmount: number; // PIA at FRA
  claimingStrategies: ClaimingStrategy[];
  recommendedStrategy: ClaimingStrategy;
  spousalBenefits?: SpousalBenefitAnalysis;
  breakevenAnalysis: BreakevenAnalysis;
  sources: string[];
  calculationId: string;
  timestamp: string;
}

export interface SpousalBenefitAnalysis {
  spousalBenefit: number;
  survivorBenefit: number;
  optimalClaimingStrategy: 'file-and-suspend' | 'file-restrict' | 'both-claim-at-fra' | 'delayed-retirement';
  jointLifetimeValue: number;
}

export interface TaxImplications {
  marginalRate: number;
  effectiveRate: number;
  annualTaxSavings: number;
  lifetimeTaxImpact: number;
  taxBrackets: TaxBracket[];
}

export interface TaxBracket {
  minIncome: number;
  maxIncome: number;
  rate: number;
  standardDeduction: number;
}

export interface PortfolioImpact {
  opportunityCost: number;
  netPresentValue: number;
  riskAdjustedReturn: number;
  withdrawalStrategy: '4%' | 'dynamic' | 'bucket';
}

export interface BreakevenAnalysis {
  age62VsFRA: number; // Age at which FRA strategy breaks even
  age62Vs70: number; // Age at which 70 strategy breaks even
  fraVs70: number; // Age at which 70 strategy breaks even vs FRA
  sensitivityAnalysis: SensitivityResult[];
}

export interface SensitivityResult {
  variable: string; // e.g., 'investment-return', 'inflation', 'longevity'
  baseValue: number;
  optimisticValue: number;
  pessimisticValue: number;
  impact: number; // Percentage impact on optimal strategy
}

export interface SocialSecurityCalculationRequest {
  input: SocialSecurityInput;
  sessionId?: string;
  requestId: string;
}

export interface SocialSecurityCalculationResponse {
  success: boolean;
  result?: SocialSecurityResult;
  errors?: string[];
  warnings?: string[];
  metadata: {
    processingTime: number;
    engineVersion: string;
    ssaVersions: Record<string, string>;
  };
}