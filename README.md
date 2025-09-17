# PensionCalc-Pro

**IRS-aligned, transparent pension calculator for everyone**

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)](package.json)
[![TypeScript](https://img.shields.io/badge/typescript-%3E%3D5.0.0-blue)](package.json)
[![Backend CI](https://github.com/shams96/RetirementPro/actions/workflows/backend-ci.yml/badge.svg)](https://github.com/shams96/RetirementPro/actions/workflows/backend-ci.yml)
[![Frontend CI](https://github.com/shams96/RetirementPro/actions/workflows/frontend-ci.yml/badge.svg)](https://github.com/shams96/RetirementPro/actions/workflows/frontend-ci.yml)

## Overview

PensionCalc-Pro is a modern, mobile-first web application that provides transparent, IRS-compliant pension calculations. Unlike black-box calculators, PensionCalc-Pro shows every formula, IRS table, and calculation step, enabling users to verify results against official sources.

### Key Features
- ✅ **IRS-Compliant**: Uses verbatim data from official IRS/SSA publications
- ✅ **Transparent**: Open-formula engine with source citations
- ✅ **Mobile-First**: Optimized for smartphones with PWA capabilities
- ✅ **Modern UI**: 2025 design trends (glassmorphism, neumorphism, dark mode)
- ✅ **Multi-Scenario**: Compare different retirement options side-by-side
- ✅ **Export Options**: PDF reports and CSV exports for auditors
- ✅ **Offline Support**: PWA with service worker caching

## Architecture Overview

```mermaid
graph TB
    A[Mobile/Web Client] --> B[React Frontend]
    B --> C[Express API]
    C --> D[Calculation Engine]
    D --> E[IRS Data Cache]
    E --> F[PostgreSQL]
    C --> G[External APIs]
    G --> H[IRS.gov]
    G --> I[SSA.gov]
```

### Technology Stack
- **Frontend**: React 18 + TypeScript + Tailwind CSS
- **Backend**: Node.js + Express + GraphQL
- **Database**: PostgreSQL with Prisma ORM
- **Deployment**: Docker + AWS (ECS, RDS, CloudFront)
- **Testing**: Jest + Playwright + Lighthouse
- **CI/CD**: GitHub Actions

## Design Documentation

This repository contains comprehensive design documentation for PensionCalc-Pro:

### 📋 [Requirements](requirements.md)
- Core features and functionality
- IRS compliance requirements
- User interface specifications
- Technical constraints

### 🏗️ [Architecture](architecture.md)
- System architecture diagram
- Component descriptions
- Data flow patterns
- Security considerations
- Deployment architecture

### 📊 [Data Models](data-models.md)
- TypeScript interfaces for all data structures
- Database schema definitions
- Input validation rules
- Privacy and security models

### ⚙️ [Calculation Engine](calculation-engine.md)
- Pure function design for pension calculations
- IRS table integration
- Modularity and extensibility
- Performance optimizations

### 🎨 [UI/UX Design](ui-design.md)
- Mobile-first design principles
- 2025 design trends (glassmorphism, neumorphism)
- Color palette and typography
- Component specifications
- Accessibility features
- PWA capabilities

### 🔌 [API Design](api-design.md)
- RESTful and GraphQL endpoints
- Authentication and authorization
- Rate limiting and caching
- Error handling patterns
- Mobile optimization

### 🧪 [Testing & Deployment](testing-deployment.md)
- Comprehensive testing strategy
- IRS compliance validation
- CI/CD pipeline configuration
- Monitoring and observability
- Security and performance optimization

## Quick Start

### Prerequisites
- Node.js 18+
- Docker & Docker Compose
- PostgreSQL (for local development)

### Development Setup
```bash
# Clone the repository
git clone https://github.com/your-org/pensioncalc-pro.git
cd pensioncalc-pro

# Install dependencies
npm install

# Start development environment
docker-compose up -d

# Run the application
npm run dev
```

### Environment Variables
```bash
# .env.local
DATABASE_URL="postgresql://user:password@localhost:5432/pensioncalc"
JWT_SECRET="your-secret-key"
IRS_API_KEY="your-irs-api-key"
```

## Project Structure

```
pensioncalc-pro/
├── src/
│   ├── components/          # React components
│   ├── engine/             # Calculation engine
│   ├── pages/              # Next.js pages
│   ├── styles/             # Global styles
│   └── utils/              # Utility functions
├── public/
│   └── irs-tables/         # Cached IRS data
├── api/                    # Backend API routes
├── tests/                  # Test files
├── docs/                   # Documentation
├── docker/                 # Docker configurations
└── .github/                # CI/CD workflows
```

## IRS Compliance

PensionCalc-Pro maintains strict compliance with IRS regulations:

- **Data Sources**: All calculations use official IRS/SSA publications
- **Version Control**: SHA-256 hashing for data integrity
- **Audit Trail**: Complete calculation history with source citations
- **Updates**: Automatic notifications for IRS rule changes
- **Accuracy**: 100% match with official IRS examples

## Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

### Development Workflow
1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Quality
- **Linting**: ESLint with TypeScript rules
- **Formatting**: Prettier with consistent styling
- **Testing**: 100% coverage requirement
- **Security**: Automated vulnerability scanning

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

- 📧 **Email**: support@pensioncalc-pro.com
- 📖 **Documentation**: [docs.pensioncalc-pro.com](https://docs.pensioncalc-pro.com)
- 🐛 **Issues**: [GitHub Issues](https://github.com/your-org/pensioncalc-pro/issues)
- 💬 **Discussions**: [GitHub Discussions](https://github.com/your-org/pensioncalc-pro/discussions)

## Roadmap

### Phase 1 (Current)
- ✅ Core pension calculation engine
- ✅ Mobile-first responsive UI
- ✅ IRS data integration
- ✅ Basic export functionality

### Phase 2 (Next)
- 🔄 401(k) rollover integration
- 🔄 Social Security benefits calculator
- 🔄 AI-powered retirement recommendations
- 🔄 Multi-language support

### Future Enhancements
- 📱 Native mobile apps (React Native)
- 🤖 Advanced AI features
- 📊 Investment portfolio integration
- 🏢 Enterprise HR integrations

---

**Built with ❤️ for transparent retirement planning**

*Empowering retirees, advisors, and HR professionals with IRS-compliant, trustworthy pension calculations.*