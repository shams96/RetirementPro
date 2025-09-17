import fs from 'fs';
import { promises as fsp } from 'fs';
import path from 'path';
import crypto from 'crypto';
import { LifeExpectancyTable, ActuarialFactorsTable } from '../types';

// SSA API endpoints (mock for now - in production would use real SSA APIs)
const SSA_BASE_URL = 'https://www.ssa.gov';
const LIFE_EXPECTANCY_ENDPOINT = `${SSA_BASE_URL}/api/life-expectancy`;
const ACTUARIAL_ENDPOINT = `${SSA_BASE_URL}/api/actuarial-factors`;

// Cache settings
let lifeExpectancyCache: LifeExpectancyTable | null = null;
let actuarialFactorsCache: ActuarialFactorsTable | null = null;
let cacheTimestamp: number = 0;
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

// Filesystem cache helpers
function getCacheDir(): string {
  const envDir = process.env.TABLES_CACHE_DIR || './cache';
  const abs = path.isAbsolute(envDir) ? envDir : path.resolve(process.cwd(), envDir);
  if (!fs.existsSync(abs)) {
    fs.mkdirSync(abs, { recursive: true });
  }
  return abs;
}

function computeSha256(obj: unknown): string {
  const json = JSON.stringify(obj);
  return crypto.createHash('sha256').update(json).digest('hex');
}

async function readJson<T>(filePath: string): Promise<T | null> {
  try {
    const data = await fsp.readFile(filePath, 'utf-8');
    return JSON.parse(data) as T;
  } catch {
    return null;
  }
}

async function writeJson(filePath: string, value: unknown): Promise<void> {
  await fsp.writeFile(filePath, JSON.stringify(value, null, 2), 'utf-8');
}

function lifeExpectancyCachePath(): string {
  return path.join(getCacheDir(), 'ssa-life-expectancy-2020.json');
}

function actuarialFactorsCachePath(): string {
  return path.join(getCacheDir(), 'ssa-actuarial-factors-2024.json');
}

/**
 * Fetch life expectancy data from SSA (mock) with filesystem cache
 */
export async function fetchLifeExpectancyData(): Promise<LifeExpectancyTable> {
  // In-memory cache
  if (lifeExpectancyCache && (Date.now() - cacheTimestamp) < CACHE_DURATION) {
    return lifeExpectancyCache;
  }

  // Try filesystem cache
  const file = lifeExpectancyCachePath();
  const fromDisk = await readJson<LifeExpectancyTable>(file);
  if (fromDisk) {
    lifeExpectancyCache = fromDisk;
    cacheTimestamp = Date.now();
    return fromDisk;
  }

  // Fallback to mock data (would be fetched from real API in production)
  const mockData: LifeExpectancyTable = {
    id: 'ssa-life-expectancy-2020',
    name: 'SSA Period Life Table 2020',
    version: '2020',
    sha256: 'pending',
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
  mockData.sha256 = computeSha256({ ...mockData, sha256: undefined });

  await writeJson(file, mockData);
  lifeExpectancyCache = mockData;
  cacheTimestamp = Date.now();
  return mockData;
}

/**
 * Fetch actuarial factors (mock) with filesystem cache
 */
export async function fetchActuarialFactors(): Promise<ActuarialFactorsTable> {
  // In-memory cache
  if (actuarialFactorsCache && (Date.now() - cacheTimestamp) < CACHE_DURATION) {
    return actuarialFactorsCache;
  }

  // Try filesystem cache
  const file = actuarialFactorsCachePath();
  const fromDisk = await readJson<ActuarialFactorsTable>(file);
  if (fromDisk) {
    actuarialFactorsCache = fromDisk;
    cacheTimestamp = Date.now();
    return fromDisk;
  }

  // Fallback to mock data
  const mockData: ActuarialFactorsTable = {
    id: 'ssa-actuarial-factors-2024',
    name: 'SSA Actuarial Factors for Joint and Survivor Annuities',
    version: '2024',
    sha256: 'pending',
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
  mockData.sha256 = computeSha256({ ...mockData, sha256: undefined });

  await writeJson(file, mockData);
  actuarialFactorsCache = mockData;
  cacheTimestamp = Date.now();
  return mockData;
}

/**
 * Get life expectancy for specific age and gender
 */
export async function getLifeExpectancy(age: number, gender?: 'male' | 'female'): Promise<number> {
  const data = await fetchLifeExpectancyData();

  // Find the closest age in the table
  const ageData = data.data.reduce((prev, curr) => {
    return Math.abs(curr.age - age) < Math.abs(prev.age - age) ? curr : prev;
  });

  if (gender === 'male') return ageData.male;
  if (gender === 'female') return ageData.female;
  return ageData.unisex;
}

/**
 * Get actuarial factor for joint and survivor calculations
 */
export async function getActuarialFactor(age: number): Promise<number> {
  const data = await fetchActuarialFactors();

  // Find the closest age in the table
  const ageData = data.data.reduce((prev, curr) => {
    return Math.abs(curr.age - age) < Math.abs(prev.age - age) ? curr : prev;
  });

  return ageData.factor;
}

/**
 * Calculate joint life expectancy for survivor benefits (simplified)
 */
export async function calculateJointLifeExpectancy(
  primaryAge: number,
  spouseAge: number,
  primaryGender?: 'male' | 'female',
  spouseGender?: 'male' | 'female'
): Promise<number> {
  const primaryLE = await getLifeExpectancy(primaryAge, primaryGender);
  const spouseLE = await getLifeExpectancy(spouseAge, spouseGender);

  // Simplified joint calculation - in production would use more sophisticated actuarial math
  return Math.min(primaryLE, spouseLE) * 0.85; // Conservative estimate
}

/**
 * Refresh SSA data cache (memory + disk)
 */
export async function refreshSSACache(): Promise<void> {
  lifeExpectancyCache = null;
  actuarialFactorsCache = null;
  cacheTimestamp = 0;

  // Force refresh by fetching both datasets (will write to disk)
  await Promise.all([
    fetchLifeExpectancyData(),
    fetchActuarialFactors()
  ]);
}

/**
 * Get cache status including filesystem metadata
 */
export function getCacheStatus() {
  const lePath = lifeExpectancyCachePath();
  const afPath = actuarialFactorsCachePath();

  const leExists = fs.existsSync(lePath);
  const afExists = fs.existsSync(afPath);

  const leStat = leExists ? fs.statSync(lePath) : null;
  const afStat = afExists ? fs.statSync(afPath) : null;

  return {
    hasLifeExpectancyData: lifeExpectancyCache !== null,
    hasActuarialFactors: actuarialFactorsCache !== null,
    lastUpdated: cacheTimestamp ? new Date(cacheTimestamp).toISOString() : null,
    isExpired: cacheTimestamp ? (Date.now() - cacheTimestamp) > CACHE_DURATION : true,
    filesystem: {
      cacheDir: getCacheDir(),
      lifeExpectancy: {
        exists: leExists,
        path: lePath,
        size: leStat?.size ?? null,
        mtime: leStat ? leStat.mtime.toISOString() : null
      },
      actuarialFactors: {
        exists: afExists,
        path: afPath,
        size: afStat?.size ?? null,
        mtime: afStat ? afStat.mtime.toISOString() : null
      }
    }
  };
}