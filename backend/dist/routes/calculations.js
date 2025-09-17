"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculationRoutes = exports.registry = exports.SocialSecurityInputSchema = exports.PensionInputSchema = void 0;
exports.generateOpenApiDoc = generateOpenApiDoc;
const express_1 = __importDefault(require("express"));
const zod_1 = require("zod");
const zod_to_openapi_1 = require("@asteasolutions/zod-to-openapi");
const calcPension_1 = require("../engine/calcPension");
const calcSocialSecurity_1 = require("../engine/calcSocialSecurity");
const router = express_1.default.Router();
exports.calculationRoutes = router;
// Enable zod-to-openapi extensions
(0, zod_to_openapi_1.extendZodWithOpenApi)(zod_1.z);
// Schemas
exports.PensionInputSchema = zod_1.z.object({
    high3: zod_1.z.number().positive(),
    years: zod_1.z.number().int().min(5).max(50),
    multiplier: zod_1.z.number().min(0).max(2),
    option: zod_1.z.enum(['single-life', '50-survivor', '100-survivor', 'joint-and-survivor']),
    birthDate: zod_1.z.string().min(4),
    retireDate: zod_1.z.string().min(4),
    employeeContributions: zod_1.z.number().min(0),
    spousalBirthDate: zod_1.z.string().optional(),
    isFERS: zod_1.z.boolean(),
    useSimplifiedRule: zod_1.z.boolean().optional(),
    projectionYears: zod_1.z.number().int().min(0).max(50).optional()
});
exports.SocialSecurityInputSchema = zod_1.z.object({
    birthDate: zod_1.z.string().min(4),
    gender: zod_1.z.enum(['male', 'female']).optional(),
    earningsHistory: zod_1.z.array(zod_1.z.object({
        year: zod_1.z.number().int(),
        earnings: zod_1.z.number().min(0),
        indexedEarnings: zod_1.z.number().min(0).optional()
    })).min(1),
    currentAge: zod_1.z.number().int().min(0).max(120).optional(),
    spouseBirthDate: zod_1.z.string().optional(),
    spouseEarningsHistory: zod_1.z.array(zod_1.z.object({
        year: zod_1.z.number().int(),
        earnings: zod_1.z.number().min(0),
        indexedEarnings: zod_1.z.number().min(0).optional()
    })).optional(),
    hasSpouse: zod_1.z.boolean().optional(),
    filingStatus: zod_1.z.enum(['single', 'married-filing-jointly', 'married-filing-separately', 'head-of-household']),
    taxBracket: zod_1.z.number().min(0).max(1),
    portfolioValue: zod_1.z.number().min(0).optional(),
    expectedReturn: zod_1.z.number().min(0).max(1).optional(),
    inflationRate: zod_1.z.number().min(0).max(1).optional()
});
function zodValidate(schema, data) {
    const result = schema.safeParse(data);
    if (!result.success) {
        return result.error.issues.map(i => `${i.path.join('.')}: ${i.message}`);
    }
    return [];
}
// OpenAPI registry and docs generator
exports.registry = new zod_to_openapi_1.OpenAPIRegistry();
exports.registry.register('PensionCalculationInput', exports.PensionInputSchema);
exports.registry.register('SocialSecurityInput', exports.SocialSecurityInputSchema);
function generateOpenApiDoc() {
    // Register paths so generator builds the paths section
    exports.registry.registerPath({
        method: 'post',
        path: '/api/calculate',
        summary: 'Pension calculation',
        request: {
            body: {
                required: true,
                content: {
                    'application/json': { schema: exports.PensionInputSchema }
                }
            }
        },
        responses: { 200: { description: 'OK' } }
    });
    exports.registry.registerPath({
        method: 'post',
        path: '/api/compare',
        summary: 'Pension comparison',
        responses: { 200: { description: 'OK' } }
    });
    exports.registry.registerPath({
        method: 'post',
        path: '/api/social-security/calculate',
        summary: 'Social Security calculation',
        request: {
            body: {
                required: true,
                content: {
                    'application/json': { schema: exports.SocialSecurityInputSchema }
                }
            }
        },
        responses: { 200: { description: 'OK' } }
    });
    exports.registry.registerPath({
        method: 'post',
        path: '/api/social-security/compare',
        summary: 'Social Security comparison',
        responses: { 200: { description: 'OK' } }
    });
    exports.registry.registerPath({
        method: 'get',
        path: '/health',
        summary: 'Health check',
        responses: { 200: { description: 'Healthy' } }
    });
    const generator = new zod_to_openapi_1.OpenApiGeneratorV3(exports.registry.definitions);
    return generator.generateDocument({
        openapi: '3.0.3',
        info: { title: 'RetirementPro API', version: '1.0.0' },
        servers: [{ url: '/' }]
    });
}
// POST /api/calculate
router.post('/calculate', async (req, res) => {
    try {
        const input = req.body;
        const startTime = Date.now();
        // Schema + domain validation
        const zodErrors = zodValidate(exports.PensionInputSchema, input);
        const validationErrors = zodErrors.length ? zodErrors : (0, calcPension_1.validatePensionInput)(input);
        if (validationErrors.length > 0) {
            const response = {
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
        const result = await (0, calcPension_1.calcPension)(input);
        const processingTime = Date.now() - startTime;
        const response = {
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
    }
    catch (error) {
        console.error('Calculation error:', error);
        const response = {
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
        const baseErrors = zodValidate(exports.PensionInputSchema, baseInput);
        const validationErrors = baseErrors.length ? baseErrors : (0, calcPension_1.validatePensionInput)(baseInput);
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
        const baseResult = await (0, calcPension_1.calcPension)(baseInput);
        const comparisonPromises = scenarios.map(async (scenario) => {
            const scenarioInput = { ...baseInput, ...scenario };
            const zErr = zodValidate(exports.PensionInputSchema, scenarioInput);
            const valErr = zErr.length ? zErr : (0, calcPension_1.validatePensionInput)(scenarioInput);
            if (valErr.length > 0)
                return { errors: valErr };
            return await (0, calcPension_1.calcPension)(scenarioInput);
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
    }
    catch (error) {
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
        const input = req.body;
        const startTime = Date.now();
        const zodErrors = zodValidate(exports.SocialSecurityInputSchema, input);
        const validationErrors = zodErrors.length ? zodErrors : (0, calcSocialSecurity_1.validateSocialSecurityInput)(input);
        if (validationErrors.length > 0) {
            const response = {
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
        const result = await (0, calcSocialSecurity_1.calcSocialSecurity)(input);
        const processingTime = Date.now() - startTime;
        const response = {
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
    }
    catch (error) {
        console.error('Social Security calculation error:', error);
        const response = {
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
        const baseErrors = zodValidate(exports.SocialSecurityInputSchema, baseInput);
        const validationErrors = baseErrors.length ? baseErrors : (0, calcSocialSecurity_1.validateSocialSecurityInput)(baseInput);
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
        const baseResult = await (0, calcSocialSecurity_1.calcSocialSecurity)(baseInput);
        const comparisonPromises = scenarios.map(async (scenario) => {
            const scenarioInput = { ...baseInput, ...scenario };
            const zErr = zodValidate(exports.SocialSecurityInputSchema, scenarioInput);
            const valErr = zErr.length ? zErr : (0, calcSocialSecurity_1.validateSocialSecurityInput)(scenarioInput);
            if (valErr.length > 0)
                return { errors: valErr };
            return await (0, calcSocialSecurity_1.calcSocialSecurity)(scenarioInput);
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
    }
    catch (error) {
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
