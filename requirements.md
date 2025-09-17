# PensionCalc-Pro Requirements

## Overview
PensionCalc-Pro is an IRS-aligned, transparent pension calculator designed for retirees, financial advisors, and HR professionals. The app provides full transparency by exposing all formulas, IRS tables, and calculations, enabling users to verify results against official sources and adapt to changing IRS rules.

## Core Principles
- **Transparency**: No black-box code; all math is visible and traceable to IRS sources.
- **Accuracy**: Uses verbatim data from official IRS and SSA publications.
- **Compliance**: Strictly adheres to IRS regulations for pension calculations.
- **Trust**: Empowers users with verifiable calculations for auditing purposes.

## Key Features
### 1. Accuracy & Compliance
- Sources data from official IRS and SSA publications (see table below).
- Caches IRS tables (CSV/JSON) in `/public/irs-tables` with SHA-256 versioning for diffing against official PDFs.
- Auto-updates tables via API integration with IRS.gov and SSA.gov, with user notifications for changes.

| IRS / Govt Source | Usage |
|-------------------|-------|
| IRS Pub 939 (2024) | General Rule actuarial factors for post-11/96 retirees |
| IRS Pub 575 | Simplified Rule formulas when user elects it |
| SSA Period Life Table 2020 | Life expectancy for joint-and-survivor annuities |
| Federal Register 88 FR 7015 (2023) | 415(b) dollar limit updates |
| Treasury Reg §1.72-5 & §1.72-9 | Taxable vs tax-free split math |
| IRS Pub 721 | Tax Guide to U.S. Civil Service Retirement Benefits (for FERS/CSRS specifics) |
| SSA Actuarial Life Tables (latest) | Unisex and gender-specific life expectancies |

### 2. Open-Formula Engine
- Core calculation in `src/engine/calcPension.ts` as pure functions.
- Supports FERS/CSRS adjustments, survivor reductions, 415(b) caps, tax splits, and COLA projections.
- Modular extensions for custom rules.
- Unit tests against IRS examples.

Example function signature:
```typescript
export function calcPension(
  high3: number,
  years: number,
  multiplier: number,
  option: 'single-life' | '50-survivor' | '100-survivor' | 'joint-and-survivor',
  birthDate: string,
  retireDate: string,
  employeeContributions: number,
  spousalBirthDate?: string,
  isFERS: boolean = false
): PensionResult {
  // Implementation details as provided
}
```

### 3. User Interface & Features
- **Input Form**: Fields for high-3 average, service years, annuity type, birth dates, election options. Real-time IRS limit validation.
- **Visualization**: Charts for pension growth, survivor benefits, tax implications over time.
- **Export Options**: PDF reports with formulas and source links; CSV for auditors.
- **Multi-Scenario Comparison**: Side-by-side calculations for different retirement ages or survivor options.
- **Accessibility**: WCAG-compliant, screen reader support, multilingual (English/Spanish).
- **Security**: End-to-end encryption; no persistent storage of sensitive data.

### 4. Technical Architecture
- **Frontend**: React with TypeScript.
- **Backend**: Node.js with Express; PostgreSQL for IRS data caching.
- **Deployment**: Dockerized, AWS-hosted with CI/CD.
- **Testing**: 100% Jest coverage; integration tests against IRS samples.
- **APIs**: RESTful for calculations; GraphQL for complex queries.

### 5. Future Enhancements
- 401(k) rollover and Social Security integration.
- AI-powered recommendations.
- Mobile app with offline mode.

## Non-Functional Requirements
- **Performance**: Real-time calculations with sub-second response times.
- **Scalability**: Handle multiple concurrent users; efficient caching of IRS data.
- **Maintainability**: Modular code structure for easy updates to IRS rules.
- **Security**: No data storage beyond session; encryption in transit and at rest.
- **Usability**: Intuitive interface for non-technical users; comprehensive help documentation.

## Constraints
- Must not invent formulas; all based on official sources.
- Prioritize user trust and legal compliance.
- Ensure ease of maintenance for IRS rule changes.