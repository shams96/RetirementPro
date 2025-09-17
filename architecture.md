# PensionCalc-Pro System Architecture

## Overview
PensionCalc-Pro follows a client-server architecture with a React-based frontend, Node.js backend, and PostgreSQL database for IRS data caching. The system emphasizes transparency, modularity, and compliance with IRS regulations.

## High-Level Architecture Diagram

```mermaid
graph TB
    A[User Browser] --> B[React Frontend]
    B --> C[Express API Server]
    C --> D[Calculation Engine]
    D --> E[IRS Data Cache]
    E --> F[PostgreSQL Database]
    C --> G[External APIs]
    G --> H[IRS.gov]
    G --> I[SSA.gov]
    B --> J[Static Assets]
    J --> K[/public/irs-tables]
```

## Components

### 1. Frontend (React + TypeScript)
- **Purpose**: User interface for input forms, visualizations, and result displays.
- **Key Features**:
  - Input validation against IRS limits.
  - Real-time calculation previews.
  - Charts and graphs for pension projections.
  - Export functionality (PDF/CSV).
  - Multi-scenario comparison views.
- **Technologies**: React, TypeScript, Chart.js/D3 for visualizations, React Router for navigation.

### 2. Backend (Node.js + Express)
- **Purpose**: API server handling requests, orchestrating calculations, and managing data.
- **Key Features**:
  - RESTful endpoints for pension calculations.
  - GraphQL for complex queries (e.g., multi-scenario comparisons).
  - IRS data synchronization and caching.
  - Session management with encryption.
- **Technologies**: Node.js, Express.js, GraphQL, JWT for authentication.

### 3. Calculation Engine
- **Purpose**: Pure function-based engine for all pension calculations.
- **Key Features**:
  - Modular design with separate functions for each calculation step.
  - Direct integration with IRS tables.
  - Support for FERS/CSRS, survivor options, tax splits, and COLA projections.
  - Traceability with source citations.
- **Location**: `src/engine/`
- **Technologies**: TypeScript (pure functions, no side effects).

### 4. IRS Data Cache
- **Purpose**: Store and version official IRS/SSA data for offline access and performance.
- **Key Features**:
  - SHA-256 hashing for version control and diffing.
  - Automatic updates via API polling.
  - User notifications for data changes.
- **Storage**: PostgreSQL for structured data; `/public/irs-tables` for static files.
- **Technologies**: PostgreSQL, Node.js cron jobs for updates.

### 5. Database (PostgreSQL)
- **Purpose**: Persistent storage for cached IRS data and user session metadata.
- **Schema**:
  - IRS tables (actuarial factors, life tables, limits).
  - Version history with hashes.
  - User calculation logs (anonymized, for analytics).

### 6. External Integrations
- **IRS.gov API**: Fetch updates to publications and tables.
- **SSA.gov API**: Retrieve latest life expectancy tables.
- **Deployment**: AWS services (EC2, RDS, S3 for static assets).

## Data Flow
1. User enters data via frontend form.
2. Frontend validates inputs and sends to backend API.
3. Backend retrieves relevant IRS data from cache/database.
4. Calculation engine processes data using pure functions.
5. Results returned to frontend with source citations.
6. Frontend displays results, charts, and export options.

## Security Architecture
- End-to-end encryption for data in transit (HTTPS/TLS).
- No persistent storage of sensitive user data.
- JWT tokens for session management.
- Input sanitization and rate limiting.

## Scalability Considerations
- Horizontal scaling of backend services via Docker containers.
- CDN for static assets and IRS tables.
- Database read replicas for high-traffic scenarios.
- Caching layers (Redis) for frequently accessed IRS data.

## Deployment Architecture
- **Containerization**: Docker for frontend, backend, and database.
- **Orchestration**: AWS ECS or Kubernetes for container management.
- **CI/CD**: GitHub Actions for automated testing and deployment.
- **Monitoring**: AWS CloudWatch for logs and metrics.
- **Backup**: Automated PostgreSQL backups to S3.

## Technology Stack Summary
- **Frontend**: React, TypeScript, CSS/SCSS
- **Backend**: Node.js, Express, GraphQL
- **Database**: PostgreSQL
- **Deployment**: Docker, AWS (EC2, RDS, S3, CloudFront)
- **Testing**: Jest, Cypress
- **Version Control**: Git with SHA-256 for IRS data integrity