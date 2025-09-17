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
  sources: string[];
  calculationId: string;
  timestamp: string;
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

export interface CalculationState {
  isLoading: boolean;
  result: PensionResult | null;
  error: string | null;
}

// Social Security Types
export interface SocialSecurityInput {
  birthDate: string;
  gender?: 'male' | 'female';
  earningsHistory: EarningsRecord[];
  currentAge?: number;
  spouseBirthDate?: string;
  spouseEarningsHistory?: EarningsRecord[];
  hasSpouse?: boolean;
  filingStatus: 'single' | 'married-filing-jointly' | 'married-filing-separately' | 'head-of-household';
  taxBracket: number;
  portfolioValue?: number;
  expectedReturn?: number;
  inflationRate?: number;
}

export interface EarningsRecord {
  year: number;
  earnings: number;
  indexedEarnings?: number;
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
  primaryInsuranceAmount: number;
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
  optimalClaimingStrategy: string;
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
  withdrawalStrategy: string;
}

export interface BreakevenAnalysis {
  age62VsFRA: number;
  age62Vs70: number;
  fraVs70: number;
  sensitivityAnalysis: SensitivityResult[];
}

export interface SensitivityResult {
  variable: string;
  baseValue: number;
  optimisticValue: number;
  pessimisticValue: number;
  impact: number;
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

export interface SocialSecurityCalculationState {
  isLoading: boolean;
  result: SocialSecurityResult | null;
  error: string | null;
}