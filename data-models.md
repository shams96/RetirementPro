# PensionCalc-Pro Data Models

## Overview
This document defines the data structures used throughout the PensionCalc-Pro application, including user inputs, calculation results, IRS table formats, and database schemas.

## TypeScript Interfaces

### User Input Models

```typescript
interface PensionCalculationInput {
  high3: number; // High-3 average salary
  years: number; // Years of service
  multiplier: number; // Annuity multiplier (e.g., 1.1 for FERS)
  option: 'single-life' | '50-survivor' | '100-survivor' | 'joint-and-survivor';
  birthDate: string; // ISO date string
  retireDate: string; // ISO date string
  employeeContributions: number; // Total employee contributions
  spousalBirthDate?: string; // Required for joint options
  isFERS: boolean; // True for FERS, false for CSRS
  useSimplifiedRule?: boolean; // Optional: use simplified tax rule
  projectionYears?: number; // Optional: years for COLA projection
}

interface UserProfile {
  id: string;
  name?: string; // Optional for anonymity
  email?: string; // Optional for notifications
  preferences: {
    language: 'en' | 'es';
    currency: 'USD';
    theme: 'light' | 'dark';
  };
}
```

### Calculation Result Models

```typescript
interface PensionResult {
  grossMonthly: number;
  taxFreeMonthly: number;
  taxableMonthly: number;
  projectedGross?: number; // If projection requested
  sources: string[]; // Array of IRS source citations
  calculationId: string; // Unique ID for traceability
  timestamp: string; // ISO timestamp
}

interface TaxSplitResult {
  taxFree: number; // Annual tax-free portion
  taxable: number; // Annual taxable portion
  method: 'general' | 'simplified'; // Rule used
}

interface SurvivorReduction {
  factor: number; // Reduction factor from IRS tables
  ageDelta: number; // Age difference for joint calculations
  tableSource: string; // IRS table reference
}
```

### IRS Table Models

```typescript
interface IRSTable {
  id: string;
  name: string; // e.g., 'Pub 939 Actuarial Factors'
  version: string; // e.g., '2024'
  sha256: string; // Hash for integrity verification
  source: string; // URL or publication reference
  lastUpdated: string; // ISO date
  data: any; // Table-specific structure
}

interface ActuarialFactorsTable extends IRSTable {
  data: {
    age: number;
    factor: number;
  }[];
}

interface LifeExpectancyTable extends IRSTable {
  data: {
    age: number;
    male: number;
    female: number;
    unisex: number;
  }[];
}

interface DollarLimitTable extends IRSTable {
  data: {
    year: number;
    limit: number;
    colaAdjustment: number;
  }[];
}
```

## Database Schema

### PostgreSQL Tables

```sql
-- IRS Tables Cache
CREATE TABLE irs_tables (
  id UUID PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  version VARCHAR(50) NOT NULL,
  sha256 CHAR(64) NOT NULL,
  source TEXT NOT NULL,
  last_updated TIMESTAMP NOT NULL,
  data JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User Calculation Logs (Anonymized)
CREATE TABLE calculation_logs (
  id UUID PRIMARY KEY,
  input_hash CHAR(64) NOT NULL, -- Hash of inputs for privacy
  result_summary JSONB NOT NULL,
  sources TEXT[] NOT NULL,
  timestamp TIMESTAMP NOT NULL,
  user_agent TEXT, -- For analytics
  ip_hash CHAR(64) -- Anonymized IP for rate limiting
);

-- User Sessions
CREATE TABLE user_sessions (
  id UUID PRIMARY KEY,
  user_id UUID, -- Nullable for anonymous users
  token_hash CHAR(64) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- IRS Update Notifications
CREATE TABLE irs_updates (
  id UUID PRIMARY KEY,
  table_id UUID REFERENCES irs_tables(id),
  change_type VARCHAR(50) NOT NULL, -- 'new_version', 'update', 'deprecation'
  description TEXT NOT NULL,
  notified_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Data Validation Rules

### Input Validation
- `high3`: Must be positive number, max IRS limit
- `years`: 5-50 years (typical service range)
- `multiplier`: 0.5-2.0 (standard ranges)
- `birthDate`: Must be valid date, retiree age 50-80
- `retireDate`: Must be after birthDate + 50 years
- `employeeContributions`: Non-negative, reasonable percentage of salary

### IRS Data Integrity
- All tables must have valid SHA-256 hash
- Version must match official publication
- Data must conform to expected schema
- Updates require manual verification before deployment

## Data Flow Models

```typescript
interface CalculationRequest {
  input: PensionCalculationInput;
  sessionId?: string;
  requestId: string;
}

interface CalculationResponse {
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
```

## Caching Strategy
- IRS tables cached in PostgreSQL with TTL
- Static files in `/public/irs-tables` with CDN
- Calculation results cached for 24 hours (anonymized)
- User inputs not cached for privacy

## Privacy Considerations
- No personal data stored beyond session
- All logs anonymized with hashes
- IP addresses hashed for rate limiting
- Compliance with GDPR/CCPA for data handling