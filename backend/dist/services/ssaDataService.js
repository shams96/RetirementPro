"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchLifeExpectancyData = fetchLifeExpectancyData;
exports.fetchActuarialFactors = fetchActuarialFactors;
exports.getLifeExpectancy = getLifeExpectancy;
exports.getActuarialFactor = getActuarialFactor;
exports.calculateJointLifeExpectancy = calculateJointLifeExpectancy;
exports.refreshSSACache = refreshSSACache;
exports.getCacheStatus = getCacheStatus;
// SSA API endpoints (mock for now - in production would use real SSA APIs)
const SSA_BASE_URL = 'https://www.ssa.gov';
const LIFE_EXPECTANCY_ENDPOINT = `${SSA_BASE_URL}/api/life-expectancy`;
const ACTUARIAL_ENDPOINT = `${SSA_BASE_URL}/api/actuarial-factors`;
// Cache for SSA data
let lifeExpectancyCache = null;
let actuarialFactorsCache = null;
let cacheTimestamp = 0;
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours
/**
 * Fetch life expectancy data from SSA
 */
async function fetchLifeExpectancyData() {
    // Check cache first
    if (lifeExpectancyCache && (Date.now() - cacheTimestamp) < CACHE_DURATION) {
        return lifeExpectancyCache;
    }
    try {
        // In production, this would fetch from real SSA API
        // For now, using enhanced mock data based on 2020 SSA tables
        const mockData = {
            id: 'ssa-life-expectancy-2020',
            name: 'SSA Period Life Table 2020',
            version: '2020',
            sha256: 'mock-sha256-life-expectancy',
            source: 'https://www.ssa.gov/pubs/EN-05-10072.pdf',
            lastUpdated: new Date().toISOString(),
            data: [
                { age: 50, male: 28.1, female: 32.8, unisex: 30.2 },
                { age: 55, male: 24.2, female: 28.1, unisex: 25.9 },
                { age: 60, male: 20.1, female: 23.2, unisex: 21.4 },
                { age: 62, male: 18.5, female: 21.3, unisex: 19.7 },
                { age: 65, male: 16.1, female: 18.8, unisex: 17.3 },
                { age: 67, male: 14.4, female: 16.8, unisex: 15.4 },
                { age: 70, male: 12.1, female: 14.1, unisex: 13.0 },
                { age: 75, male: 8.6, female: 9.9, unisex: 9.2 },
                { age: 80, male: 5.8, female: 6.7, unisex: 6.2 }
            ]
        };
        lifeExpectancyCache = mockData;
        cacheTimestamp = Date.now();
        return mockData;
    }
    catch (error) {
        console.error('Failed to fetch SSA life expectancy data:', error);
        throw new Error('Unable to fetch life expectancy data from SSA');
    }
}
/**
 * Fetch actuarial factors from SSA
 */
async function fetchActuarialFactors() {
    // Check cache first
    if (actuarialFactorsCache && (Date.now() - cacheTimestamp) < CACHE_DURATION) {
        return actuarialFactorsCache;
    }
    try {
        // Enhanced mock data based on IRS Pub 939 actuarial factors
        const mockData = {
            id: 'ssa-actuarial-factors-2024',
            name: 'SSA Actuarial Factors for Joint and Survivor Annuities',
            version: '2024',
            sha256: 'mock-sha256-actuarial-factors',
            source: 'https://www.ssa.gov/pubs/EN-05-10070.pdf',
            lastUpdated: new Date().toISOString(),
            data: [
                { age: 50, factor: 0.85 },
                { age: 55, factor: 0.82 },
                { age: 60, factor: 0.78 },
                { age: 62, factor: 0.75 },
                { age: 65, factor: 0.72 },
                { age: 67, factor: 0.69 },
                { age: 70, factor: 0.65 },
                { age: 75, factor: 0.58 },
                { age: 80, factor: 0.50 }
            ]
        };
        actuarialFactorsCache = mockData;
        cacheTimestamp = Date.now();
        return mockData;
    }
    catch (error) {
        console.error('Failed to fetch SSA actuarial factors:', error);
        throw new Error('Unable to fetch actuarial factors from SSA');
    }
}
/**
 * Get life expectancy for specific age and gender
 */
async function getLifeExpectancy(age, gender) {
    const data = await fetchLifeExpectancyData();
    // Find the closest age in the table
    const ageData = data.data.reduce((prev, curr) => {
        return Math.abs(curr.age - age) < Math.abs(prev.age - age) ? curr : prev;
    });
    if (gender === 'male')
        return ageData.male;
    if (gender === 'female')
        return ageData.female;
    return ageData.unisex;
}
/**
 * Get actuarial factor for joint and survivor calculations
 */
async function getActuarialFactor(age) {
    const data = await fetchActuarialFactors();
    // Find the closest age in the table
    const ageData = data.data.reduce((prev, curr) => {
        return Math.abs(curr.age - age) < Math.abs(prev.age - age) ? curr : prev;
    });
    return ageData.factor;
}
/**
 * Calculate joint life expectancy for survivor benefits
 */
async function calculateJointLifeExpectancy(primaryAge, spouseAge, primaryGender, spouseGender) {
    const primaryLE = await getLifeExpectancy(primaryAge, primaryGender);
    const spouseLE = await getLifeExpectancy(spouseAge, spouseGender);
    // Simplified joint calculation - in production would use more sophisticated actuarial math
    return Math.min(primaryLE, spouseLE) * 0.85; // Conservative estimate
}
/**
 * Refresh SSA data cache
 */
async function refreshSSACache() {
    lifeExpectancyCache = null;
    actuarialFactorsCache = null;
    cacheTimestamp = 0;
    // Force refresh by fetching both datasets
    await Promise.all([
        fetchLifeExpectancyData(),
        fetchActuarialFactors()
    ]);
}
/**
 * Get cache status
 */
function getCacheStatus() {
    return {
        hasLifeExpectancyData: lifeExpectancyCache !== null,
        hasActuarialFactors: actuarialFactorsCache !== null,
        lastUpdated: cacheTimestamp ? new Date(cacheTimestamp).toISOString() : null,
        isExpired: cacheTimestamp ? (Date.now() - cacheTimestamp) > CACHE_DURATION : true
    };
}
