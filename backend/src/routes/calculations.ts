import express from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { OpenAPIRegistry, OpenApiGeneratorV3, extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import { calcPension, validatePensionInput } from '../engine/calcPension';
import { calcSocialSecurity, validateSocialSecurityInput } from '../engine/calcSocialSecurity';
import {
  PensionCalculationInput,
  CalculationResponse,
  SocialSecurityInput,
  SocialSecurityCalculationResponse
} from '../types';
import { refreshSSACache, getCacheStatus } from '../services/ssaDataService';
import { listIRSTables, getIRSCacheStatus, refreshIRSCache } from '../services/irsDataService';

const router = express.Router();

// Admin-specific rate limiting and audit logging
const adminLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: 'draft-7' });
function adminAudit(req: express.Request, res: express.Response, next: express.NextFunction) {
  const started = Date.now();
  const requestId = (res.locals as any)?.requestId;
  const userAgent = req.headers['user-agent'] || '-';
  res.on('finish', () => {
    const duration = Date.now() - started;
    console.info(`[ADMIN][${requestId || '-'}] ${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms - UA: ${userAgent}`);
  });
  next();
}
router.use('/admin', adminLimiter, adminAudit);

// Enable zod-to-openapi extensions
extendZodWithOpenApi(z);

// Admin auth middleware using bearer token
function adminAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const header = req.headers['authorization'] || '';
  const token = typeof header === 'string' ? header.replace(/^Bearer\s+/i, '') : '';
  const expected = process.env.ADMIN_API_TOKEN;
  if (!expected || token !== expected) {
    return res.status(401).json({ success: false, errors: ['Unauthorized'] });
  }
  next();
}

// Schemas
export const PensionInputSchema = z.object({
  high3: z.number().positive(),
  years: z.number().int().min(5).max(50),
  multiplier: z.number().min(0).max(2),
  option: z.enum(['single-life', '50-survivor', '100-survivor', 'joint-and-survivor']),
  birthDate: z.string().min(4),
  retireDate: z.string().min(4),
  employeeContributions: z.number().min(0),
  spousalBirthDate: z.string().optional(),
  isFERS: z.boolean(),
  useSimplifiedRule: z.boolean().optional(),
  projectionYears: z.number().int().min(0).max(50).optional()
});

export const SocialSecurityInputSchema = z.object({
  birthDate: z.string().min(4),
  gender: z.enum(['male', 'female']).optional(),
  earningsHistory: z.array(z.object({
    year: z.number().int(),
    earnings: z.number().min(0),
    indexedEarnings: z.number().min(0).optional()
  })).min(1),
  currentAge: z.number().int().min(0).max(120).optional(),
  spouseBirthDate: z.string().optional(),
  spouseEarningsHistory: z.array(z.object({
    year: z.number().int(),
    earnings: z.number().min(0),
    indexedEarnings: z.number().min(0).optional()
  })).optional(),
  hasSpouse: z.boolean().optional(),
  filingStatus: z.enum(['single','married-filing-jointly','married-filing-separately','head-of-household']),
  taxBracket: z.number().min(0).max(1),
  portfolioValue: z.number().min(0).optional(),
  expectedReturn: z.number().min(0).max(1).optional(),
  inflationRate: z.number().min(0).max(1).optional()
});

function zodValidate<T>(schema: z.ZodSchema<T>, data: unknown) {
  const result = schema.safeParse(data);
  if (!result.success) {
    return result.error.issues.map(i => `${i.path.join('.')}: ${i.message}`);
  }
  return [] as string[];
}

// OpenAPI registry and docs generator
export const registry = new OpenAPIRegistry();
registry.register('PensionCalculationInput', PensionInputSchema);
registry.register('SocialSecurityInput', SocialSecurityInputSchema);

export function generateOpenApiDoc() {
  // Register paths so generator builds the paths section
  registry.registerPath({
    method: 'post',
    path: '/api/calculate',
    summary: 'Pension calculation',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: PensionInputSchema }
        }
      }
    },
    responses: { 200: { description: 'OK' } }
  });

  registry.registerPath({
    method: 'post',
    path: '/api/compare',
    summary: 'Pension comparison',
    responses: { 200: { description: 'OK' } }
  });

  registry.registerPath({
    method: 'post',
    path: '/api/social-security/calculate',
    summary: 'Social Security calculation',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: SocialSecurityInputSchema }
        }
      }
    },
    responses: { 200: { description: 'OK' } }
  });

  registry.registerPath({
    method: 'post',
    path: '/api/social-security/compare',
    summary: 'Social Security comparison',
    responses: { 200: { description: 'OK' } }
  });

  registry.registerPath({
    method: 'get',
    path: '/health',
    summary: 'Health check',
    responses: { 200: { description: 'Healthy' } }
  });

  registry.registerPath({
    method: 'get',
    path: '/ready',
    summary: 'Readiness check',
    responses: { 200: { description: 'Ready' }, 503: { description: 'Not Ready' } }
  });

  // Public IRS tables
  registry.registerPath({
    method: 'get',
    path: '/api/irs/tables',
    summary: 'List IRS tables (Pub 939, 415(b) limits)',
    responses: { 200: { description: 'OK' } }
  });

  // Admin SSA cache endpoints
  registry.registerPath({
    method: 'get',
    path: '/api/admin/ssa/cache/status',
    summary: 'Get SSA cache status (admin)',
    responses: { 200: { description: 'OK' }, 401: { description: 'Unauthorized' } }
  });

  registry.registerPath({
    method: 'post',
    path: '/api/admin/ssa/cache/refresh',
    summary: 'Refresh SSA cache (admin)',
    responses: { 200: { description: 'OK' }, 401: { description: 'Unauthorized' } }
  });

  // Admin IRS cache endpoints
  registry.registerPath({
    method: 'get',
    path: '/api/admin/irs/cache/status',
    summary: 'Get IRS cache status (admin)',
    responses: { 200: { description: 'OK' }, 401: { description: 'Unauthorized' } }
  });

  registry.registerPath({
    method: 'post',
    path: '/api/admin/irs/cache/refresh',
    summary: 'Refresh IRS cache (admin)',
    responses: { 200: { description: 'OK' }, 401: { description: 'Unauthorized' } }
  });

  const generator = new OpenApiGeneratorV3(registry.definitions);
  return generator.generateDocument({
    openapi: '3.0.3',
    info: { title: 'RetirementPro API', version: '1.0.0' },
    servers: [{ url: '/' }]
  });
}

// POST /api/calculate
router.post('/calculate', async (req, res) => {
  try {
    const input: PensionCalculationInput = req.body;
    const startTime = Date.now();

    // Schema + domain validation
    const zodErrors = zodValidate(PensionInputSchema, input);
    const validationErrors = zodErrors.length ? zodErrors : validatePensionInput(input);
    if (validationErrors.length > 0) {
      const response: CalculationResponse = {
        success: false,
        errors: validationErrors,
        metadata: {
          processingTime: Date.now() - startTime,
          engineVersion: '1.0.0',
          irsVersions: {}
        }
      };
      return res.status(400).json(response);
    }

    const result = await calcPension(input);
    const processingTime = Date.now() - startTime;

    const response: CalculationResponse = {
      success: true,
      result,
      metadata: {
        processingTime,
        engineVersion: '1.0.0',
        irsVersions: {
          'pub939': '2024',
          'ssaTable': '2020'
        }
      }
    };

    res.json(response);
  } catch (error) {
    console.error('Calculation error:', error);
    const response: CalculationResponse = {
      success: false,
      errors: ['Internal calculation error'],
      metadata: {
        processingTime: 0,
        engineVersion: '1.0.0',
        irsVersions: {}
      }
    };
    res.status(500).json(response);
  }
});

// POST /api/compare
router.post('/compare', async (req, res) => {
  try {
    const { baseInput, scenarios } = req.body;
    const startTime = Date.now();

    const baseErrors = zodValidate(PensionInputSchema, baseInput);
    const validationErrors = baseErrors.length ? baseErrors : validatePensionInput(baseInput);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        errors: validationErrors,
        metadata: {
          processingTime: Date.now() - startTime,
          engineVersion: '1.0.0',
          irsVersions: {}
        }
      });
    }

    const baseResult = await calcPension(baseInput);

    const comparisonPromises = scenarios.map(async (scenario: Partial<PensionCalculationInput>) => {
      const scenarioInput = { ...baseInput, ...scenario };
      const zErr = zodValidate(PensionInputSchema, scenarioInput);
      const valErr = zErr.length ? zErr : validatePensionInput(scenarioInput);
      if (valErr.length > 0) return { errors: valErr };
      return await calcPension(scenarioInput);
    });

    const comparisons = await Promise.all(comparisonPromises);
    const processingTime = Date.now() - startTime;

    res.json({
      success: true,
      baseResult,
      comparisons,
      metadata: {
        processingTime,
        engineVersion: '1.0.0',
        irsVersions: {
          'pub939': '2024',
          'ssaTable': '2020'
        }
      }
    });
  } catch (error) {
    console.error('Comparison error:', error);
    res.status(500).json({
      success: false,
      errors: ['Internal comparison error'],
      metadata: {
        processingTime: 0,
        engineVersion: '1.0.0',
        irsVersions: {}
      }
    });
  }
});

// POST /api/social-security/calculate
router.post('/social-security/calculate', async (req, res) => {
  try {
    const input: SocialSecurityInput = req.body;
    const startTime = Date.now();

    const zodErrors = zodValidate(SocialSecurityInputSchema, input);
    const validationErrors = zodErrors.length ? zodErrors : validateSocialSecurityInput(input);
    if (validationErrors.length > 0) {
      const response: SocialSecurityCalculationResponse = {
        success: false,
        errors: validationErrors,
        metadata: {
          processingTime: Date.now() - startTime,
          engineVersion: '1.0.0',
          ssaVersions: {}
        }
      };
      return res.status(400).json(response);
    }

    const result = await calcSocialSecurity(input);
    const processingTime = Date.now() - startTime;

    const response: SocialSecurityCalculationResponse = {
      success: true,
      result,
      metadata: {
        processingTime,
        engineVersion: '1.0.0',
        ssaVersions: {
          'poms': '2024',
          'benefitFormula': '2024'
        }
      }
    };

    res.json(response);
  } catch (error) {
    console.error('Social Security calculation error:', error);
    const response: SocialSecurityCalculationResponse = {
      success: false,
      errors: ['Internal Social Security calculation error'],
      metadata: {
        processingTime: 0,
        engineVersion: '1.0.0',
        ssaVersions: {}
      }
    };
    res.status(500).json(response);
  }
});

// POST /api/social-security/compare
router.post('/social-security/compare', async (req, res) => {
  try {
    const { baseInput, scenarios } = req.body;
    const startTime = Date.now();

    const baseErrors = zodValidate(SocialSecurityInputSchema, baseInput);
    const validationErrors = baseErrors.length ? baseErrors : validateSocialSecurityInput(baseInput);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        errors: validationErrors,
        metadata: {
          processingTime: Date.now() - startTime,
          engineVersion: '1.0.0',
          ssaVersions: {}
        }
      });
    }

    const baseResult = await calcSocialSecurity(baseInput);

    const comparisonPromises = scenarios.map(async (scenario: Partial<SocialSecurityInput>) => {
      const scenarioInput = { ...baseInput, ...scenario };
      const zErr = zodValidate(SocialSecurityInputSchema, scenarioInput);
      const valErr = zErr.length ? zErr : validateSocialSecurityInput(scenarioInput);
      if (valErr.length > 0) return { errors: valErr };
      return await calcSocialSecurity(scenarioInput);
    });

    const comparisons = await Promise.all(comparisonPromises);
    const processingTime = Date.now() - startTime;

    res.json({
      success: true,
      baseResult,
      comparisons,
      metadata: {
        processingTime,
        engineVersion: '1.0.0',
        ssaVersions: {
          'poms': '2024',
          'benefitFormula': '2024'
        }
      }
    });
  } catch (error) {
    console.error('Social Security comparison error:', error);
    res.status(500).json({
      success: false,
      errors: ['Internal Social Security comparison error'],
      metadata: {
        processingTime: 0,
        engineVersion: '1.0.0',
        ssaVersions: {}
      }
    });
  }
});

// PUBLIC: GET /api/irs/tables
router.get('/irs/tables', async (req, res) => {
  try {
    const tables = await listIRSTables();
    res.json({ success: true, tables });
  } catch (error) {
    console.error('List IRS tables error:', error);
    res.status(500).json({ success: false, errors: ['Failed to list IRS tables'] });
  }
});

// ADMIN: GET /api/admin/ssa/cache/status
router.get('/admin/ssa/cache/status', adminAuth, (req, res) => {
  try {
    const status = getCacheStatus();
    res.json({ success: true, cache: status });
  } catch (error) {
    console.error('Cache status error:', error);
    res.status(500).json({ success: false, errors: ['Failed to get cache status'] });
  }
});

// ADMIN: POST /api/admin/ssa/cache/refresh
router.post('/admin/ssa/cache/refresh', adminAuth, async (req, res) => {
  try {
    await refreshSSACache();
    res.json({ success: true, message: 'SSA cache refreshed' });
  } catch (error) {
    console.error('Cache refresh error:', error);
    res.status(500).json({ success: false, errors: ['Failed to refresh SSA cache'] });
  }
});

// ADMIN: GET /api/admin/irs/cache/status
router.get('/admin/irs/cache/status', adminAuth, async (req, res) => {
  try {
    const status = getIRSCacheStatus();
    res.json({ success: true, cache: status });
  } catch (error) {
    console.error('IRS cache status error:', error);
    res.status(500).json({ success: false, errors: ['Failed to get IRS cache status'] });
  }
});

// ADMIN: POST /api/admin/irs/cache/refresh
router.post('/admin/irs/cache/refresh', adminAuth, async (req, res) => {
  try {
    await refreshIRSCache();
    res.json({ success: true, message: 'IRS cache refreshed' });
  } catch (error) {
    console.error('IRS cache refresh error:', error);
    res.status(500).json({ success: false, errors: ['Failed to refresh IRS cache'] });
  }
});

export { router as calculationRoutes };