# PensionCalc-Pro API Design

## Overview
The API provides RESTful and GraphQL endpoints for pension calculations, IRS data access, and user management. Designed for mobile-first usage with fast response times, caching, and offline support.

## Base URL
```
https://api.pensioncalc-pro.com/v1
```

## Authentication
- **Type**: JWT Bearer tokens
- **Anonymous Access**: Allowed for calculations (rate limited)
- **Session Management**: Stateless with refresh tokens

## Core Endpoints

### Pension Calculation
```http
POST /api/calculate
Content-Type: application/json

{
  "high3": 75000,
  "years": 30,
  "multiplier": 1.1,
  "option": "joint-and-survivor",
  "birthDate": "1965-03-15",
  "retireDate": "2030-03-15",
  "employeeContributions": 150000,
  "spousalBirthDate": "1967-07-22",
  "isFERS": true
}
```

**Response:**
```json
{
  "success": true,
  "result": {
    "grossMonthly": 4125.00,
    "taxFreeMonthly": 1250.00,
    "taxableMonthly": 2875.00,
    "projectedGross": 49500.00,
    "sources": ["IRS Pub 939", "SSA Table 2020"],
    "calculationId": "calc_123456",
    "timestamp": "2025-09-08T00:21:00.000Z"
  },
  "metadata": {
    "processingTime": 45,
    "engineVersion": "1.2.0",
    "irsVersions": {
      "pub939": "2024",
      "ssaTable": "2020"
    }
  }
}
```

### Multi-Scenario Comparison
```http
POST /api/compare
Content-Type: application/json

{
  "baseInput": { /* PensionCalculationInput */ },
  "scenarios": [
    { "retireDate": "2030-01-01", "option": "single-life" },
    { "retireDate": "2032-01-01", "option": "50-survivor" }
  ]
}
```

### IRS Data Access
```http
GET /api/irs-tables/{tableName}
GET /api/irs-tables/{tableName}/versions
GET /api/irs-updates
```

### Export Functionality
```http
POST /api/export/pdf
POST /api/export/csv
Content-Type: application/json

{
  "calculationId": "calc_123456",
  "format": "pdf",
  "includeFormulas": true,
  "includeSources": true
}
```

## GraphQL Schema

### Main Query
```graphql
type Query {
  calculate(input: PensionCalculationInput!): CalculationResult!
  compare(baseInput: PensionCalculationInput!, scenarios: [ScenarioInput!]!): ComparisonResult!
  irsTable(name: String!, version: String): IRSTable
  irsTables: [IRSTable!]!
  userCalculations(limit: Int, offset: Int): [CalculationLog!]!
}

type Mutation {
  saveCalculation(input: PensionCalculationInput!): CalculationResult!
  deleteCalculation(id: ID!): Boolean!
  updateUserPreferences(preferences: UserPreferencesInput!): User!
}

type Subscription {
  irsUpdates: IRSTableUpdate!
  calculationComplete(id: ID!): CalculationResult!
}
```

### Input/Output Types
```graphql
input PensionCalculationInput {
  high3: Float!
  years: Int!
  multiplier: Float!
  option: AnnuityOption!
  birthDate: String!
  retireDate: String!
  employeeContributions: Float!
  spousalBirthDate: String
  isFERS: Boolean
  useSimplifiedRule: Boolean
  projectionYears: Int
}

type CalculationResult {
  grossMonthly: Float!
  taxFreeMonthly: Float!
  taxableMonthly: Float!
  projectedGross: Float
  sources: [String!]!
  calculationId: ID!
  timestamp: String!
}
```

## Rate Limiting
- **Anonymous**: 10 calculations per hour per IP
- **Authenticated**: 100 calculations per hour per user
- **Headers**: `X-RateLimit-Remaining`, `X-RateLimit-Reset`

## Caching Strategy
- **CDN**: Static IRS data cached globally
- **Browser**: Calculation results cached for 1 hour
- **Server**: IRS tables cached in Redis with TTL
- **ETags**: For conditional requests

## Error Handling
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid retirement date",
    "details": {
      "field": "retireDate",
      "reason": "Must be after birth date + 50 years"
    }
  }
}
```

### Error Codes
- `VALIDATION_ERROR`: Input validation failed
- `CALCULATION_ERROR`: Engine calculation failed
- `DATA_NOT_FOUND`: IRS table not available
- `RATE_LIMITED`: Too many requests
- `AUTHENTICATION_ERROR`: Invalid credentials

## Mobile Optimization
- **Compression**: gzip/brotli enabled
- **Pagination**: Cursor-based for large datasets
- **Partial Responses**: GraphQL field selection
- **Offline Support**: Service worker caching

## Security
- **HTTPS Only**: All endpoints require TLS 1.3
- **CORS**: Configured for web app domains
- **Input Validation**: Strict schema validation
- **Audit Logging**: All calculations logged (anonymized)

## Monitoring
- **Metrics**: Response times, error rates, usage patterns
- **Health Checks**: `/health` endpoint for load balancers
- **Logging**: Structured logs with correlation IDs

## Versioning
- **URL Versioning**: `/v1/` prefix
- **Backward Compatibility**: Maintain for 2 major versions
- **Deprecation Notices**: Headers for deprecated endpoints

## Testing
- **Contract Tests**: API specification testing
- **Load Tests**: Simulate mobile user patterns
- **Integration Tests**: Full request/response cycles

## Documentation
- **OpenAPI 3.0**: REST API specification
- **GraphQL Schema**: Introspective documentation
- **Postman Collection**: For manual testing
- **SDKs**: Generated client libraries for web/mobile