import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { randomUUID } from 'crypto';
import { calculationRoutes, generateOpenApiDoc } from './routes/calculations';
import { getCacheStatus } from './services/ssaDataService';
import { getIRSCacheStatus } from './services/irsDataService';

dotenv.config();

const app = express();

// Core config
const PORT = Number(process.env.PORT) || 3001;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';
const NODE_ENV = process.env.NODE_ENV || 'development';
const BODY_LIMIT = process.env.BODY_LIMIT || '2mb';
const TRUST_PROXY = process.env.TRUST_PROXY || '';
const APP_VERSION = process.env.APP_VERSION || 'dev';
const SWAGGER_ENABLED = (
  typeof process.env.SWAGGER_ENABLED === 'string'
    ? process.env.SWAGGER_ENABLED === 'true'
    : NODE_ENV !== 'production'
);

// Trust proxy if behind a load balancer (e.g., Heroku, Nginx)
if (TRUST_PROXY) {
  // Accept numeric hop count like "1" or boolean-like values
  app.set('trust proxy', TRUST_PROXY === 'true' ? true : TRUST_PROXY === 'false' ? false : Number(TRUST_PROXY) || 1);
}

// Disable the X-Powered-By header
app.disable('x-powered-by');

// Attach a per-request ID for tracing
app.use((req, res, next) => {
  const headerId = req.header('x-request-id');
  const requestId = headerId && headerId.trim() !== '' ? headerId : randomUUID();
  // Expose the request id downstream
  (res.locals as any).requestId = requestId;
  res.setHeader('x-request-id', requestId);
  next();
});

// Logging with request id
morgan.token('id', (req, res: any) => (res.locals?.requestId as string) || '-');
app.use(morgan(':id :method :url :status :response-time ms'));

// Security headers; relax CSP in non-production to avoid breaking Swagger UI during local dev
app.use(helmet({
  contentSecurityPolicy: NODE_ENV === 'production' ? undefined : false,
}));
if (NODE_ENV === 'production') {
  // Enforce HTTPS in production
  app.use(helmet.hsts({ maxAge: 15552000, includeSubDomains: true, preload: true })); // 180 days
}

// CORS and preflight support
app.use(cors({ origin: CORS_ORIGIN }));
app.options('*', cors({ origin: CORS_ORIGIN }));

// Optional HTTPS redirect in production when behind a proxy
if (NODE_ENV === 'production' && TRUST_PROXY) {
  app.use((req, res, next) => {
    if ((req.secure as boolean) || req.headers['x-forwarded-proto'] === 'https') return next();
    // Preserve original host and path
    const host = req.headers['host'];
    return res.redirect(301, `https://${host}${req.originalUrl}`);
  });
}

// Compression
app.use(compression({ threshold: 1024 }));

// Body parsing with JSON error handling
app.use((req, res, next) => {
  express.json({ limit: BODY_LIMIT })(req, res, (err) => {
    if (err) {
      const requestId = (res.locals as any)?.requestId;
      return res.status(400).json({
        success: false,
        error: 'Invalid JSON payload',
        requestId,
        timestamp: new Date().toISOString(),
      });
    }
    next();
  });
});
app.use(express.urlencoded({ extended: true }));

// Rate limiting for API routes
const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-7' });

// Docs route using generated OpenAPI from zod schemas; gated for production
if (SWAGGER_ENABLED) {
  const openApiDoc = generateOpenApiDoc();
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDoc));
}

// Routes
app.use('/api', apiLimiter, calculationRoutes);

// Health check (liveness)
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: APP_VERSION,
  });
});

// Readiness check: verifies essential dependencies and env
app.get('/ready', async (req, res) => {
  try {
    // Required envs for production safety
    const requiredEnv = ['PORT'];
    const missingEnv = requiredEnv.filter((k) => !process.env[k]);

    const ssa = getCacheStatus();
    const irs = getIRSCacheStatus();

    const issues: string[] = [];
    if (missingEnv.length > 0) issues.push(`Missing env: ${missingEnv.join(', ')}`);
    if (ssa.isExpired) issues.push('SSA cache expired');
    if (!ssa.hasLifeExpectancyData || !ssa.hasActuarialFactors) issues.push('SSA cache not primed');
    if (!(irs.hasPub939 && irs.has415bLimits)) issues.push('IRS tables not primed');

    const ready = issues.length === 0;

    res.status(ready ? 200 : 503).json({
      ready,
      issues,
      env: {
        nodeEnv: NODE_ENV,
        trustProxy: TRUST_PROXY,
        corsOrigin: CORS_ORIGIN,
        swaggerEnabled: SWAGGER_ENABLED,
      },
      cache: {
        ssa: {
          hasLifeExpectancyData: ssa.hasLifeExpectancyData,
          hasActuarialFactors: ssa.hasActuarialFactors,
          isExpired: ssa.isExpired,
          lastUpdated: ssa.lastUpdated,
        },
        irs: {
          hasPub939: irs.hasPub939,
          has415bLimits: irs.has415bLimits,
          lastUpdated: irs.lastUpdated,
        }
      },
      timestamp: new Date().toISOString(),
      version: APP_VERSION,
    });
  } catch (err) {
    const requestId = (res.locals as any)?.requestId;
    res.status(503).json({ ready: false, error: 'Readiness check failed', requestId });
  }
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  const requestId = (res.locals as any)?.requestId;
  if (NODE_ENV !== 'test') {
    console.error(`[${requestId}]`, err);
  }
  res.status(500).json({
    success: false,
    error: NODE_ENV === 'production' ? 'Internal server error' : (err?.message || 'Internal server error'),
    requestId,
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  const requestId = (res.locals as any)?.requestId;
  res.status(404).json({
    success: false,
    error: 'Route not found',
    requestId,
    timestamp: new Date().toISOString(),
  });
});

const server = app.listen(PORT, () => {
  console.log(`PensionCalc-Pro API server running on port ${PORT} (env: ${NODE_ENV})`);
});

// Graceful shutdown
const shutdown = (signal: string) => {
  console.log(`${signal} received: closing server...`);
  server.close((err?: Error) => {
    if (err) {
      console.error('Error during server close:', err);
      process.exit(1);
    }
    console.log('HTTP server closed.');
    process.exit(0);
  });
  // Force exit if not closed within timeout
  setTimeout(() => {
    console.error('Force exiting after timeout');
    process.exit(1);
  }, 10000).unref();
};

['SIGINT', 'SIGTERM'].forEach((sig) => {
  process.on(sig as NodeJS.Signals, () => shutdown(sig));
});

export default app;