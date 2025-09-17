# RetirementPro Repo Context

## Overview
- **Root**: `c:\Users\New User\dev\RetirementPro`
- **Apps**: Frontend (Vite React TS), Backend (Express TS)

## Backend
- **Path**: `backend`
- **Main**: `src/server.ts` → builds to `dist/server.js`
- **Scripts**:
  - `npm run dev`: Nodemon + ts-node (`src/server.ts`)
  - `npm run build`: TypeScript compile
  - `npm start`: Run compiled server
- **Server**:
  - Port: `PORT` env or `3001`
  - CORS: `CORS_ORIGIN` or `http://localhost:5173`
  - Middleware: helmet, cors, morgan, compression, express.json/urlencoded
  - Rate limit: 300 req / 15 min on `/api`
  - Health: `GET /health`
- **Validation**:
  - zod schemas + domain validators
- **Docs**:
  - Swagger UI at `/docs`
  - Generated from zod with `@asteasolutions/zod-to-openapi`
- **Routes**:
  - `POST /api/calculate`
  - `POST /api/compare`
  - `POST /api/social-security/calculate`
  - `POST /api/social-security/compare`

## Frontend
- **Path**: `frontend`
- **Dev server**: Vite default (5173)
- **Scripts**:
  - `npm run dev`, `npm run build`, `npm run preview`
- **Proxy**:
  - `/api` → `http://localhost:3001`
  - `/health` → `http://localhost:3001`

## Quick Start
1. Backend
   - `npm install` in `backend`
   - `npm run dev` (or `npm run build` then `npm start`)
2. Frontend
   - `npm install` in `frontend`
   - `npm run dev`
3. Docs: Open `http://localhost:3001/docs`

## Environment
- `.env.development`, `.env.production`, `.env.example` at repo root
- Important vars: `PORT`, `CORS_ORIGIN`

## Notes
- Keep zod schemas in `src/routes/calculations.ts` in sync with domain validators.
- If Swagger UI fails to compile, ensure `@types/swagger-ui-express` and `swagger-ui-express` versions are compatible.