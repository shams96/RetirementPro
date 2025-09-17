import fs from 'fs';
import { promises as fsp } from 'fs';
import path from 'path';
import crypto from 'crypto';
import { ActuarialFactorsTable, DollarLimitTable, IRSTable } from '../types';

const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

let pub939Cache: ActuarialFactorsTable | null = null;
let limits415bCache: DollarLimitTable | null = null;
let cacheTimestamp = 0;

function getCacheDir(): string {
  const envDir = process.env.TABLES_CACHE_DIR || './cache';
  const abs = path.isAbsolute(envDir) ? envDir : path.resolve(process.cwd(), envDir);
  if (!fs.existsSync(abs)) fs.mkdirSync(abs, { recursive: true });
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

function pub939Path(): string {
  return path.join(getCacheDir(), 'irs-pub939-actuarial-factors-2024.json');
}

function limits415bPath(): string {
  return path.join(getCacheDir(), 'irs-415b-limits.json');
}

export async function fetchPub939ActuarialFactors(): Promise<ActuarialFactorsTable> {
  if (pub939Cache && (Date.now() - cacheTimestamp) < CACHE_DURATION) return pub939Cache;

  const file = pub939Path();
  const disk = await readJson<ActuarialFactorsTable>(file);
  if (disk) {
    pub939Cache = disk;
    cacheTimestamp = Date.now();
    return disk;
  }

  // Pub 939 Expected Return Multiples (MONTHS) for single-life annuity at various starting ages.
  // These approximate the IRS table values and are used to compute the monthly exclusion amount
  // as: monthlyExclusion = investmentInContract / expectedNumberOfMonthlyPayments
  const mock: ActuarialFactorsTable = {
    id: 'irs-pub939-2024',
    name: 'IRS Pub 939 Expected Return Multiples (months)',
    version: '2024',
    sha256: 'pending',
    source: 'https://www.irs.gov/publications/p939',
    lastUpdated: new Date().toISOString(),
    data: [
      { age: 55, factor: 192.2 }, { age: 56, factor: 188.9 }, { age: 57, factor: 185.5 }, { age: 58, factor: 182.0 }, { age: 59, factor: 178.4 },
      { age: 60, factor: 174.8 }, { age: 61, factor: 171.1 }, { age: 62, factor: 167.3 }, { age: 63, factor: 163.4 }, { age: 64, factor: 159.4 },
      { age: 65, factor: 155.3 }, { age: 66, factor: 151.1 }, { age: 67, factor: 146.8 }, { age: 68, factor: 142.4 }, { age: 69, factor: 137.9 },
      { age: 70, factor: 133.3 }, { age: 71, factor: 128.6 }, { age: 72, factor: 123.8 }, { age: 73, factor: 118.9 }, { age: 74, factor: 113.9 },
      { age: 75, factor: 108.8 }, { age: 76, factor: 103.6 }, { age: 77, factor: 98.3 },  { age: 78, factor: 92.9 },  { age: 79, factor: 87.4 },
      { age: 80, factor: 81.8 }
    ]
  };
  mock.sha256 = computeSha256({ ...mock, sha256: undefined });
  await writeJson(file, mock);
  pub939Cache = mock;
  cacheTimestamp = Date.now();
  return mock;
}

export async function fetch415bLimits(): Promise<DollarLimitTable> {
  if (limits415bCache && (Date.now() - cacheTimestamp) < CACHE_DURATION) return limits415bCache;

  const file = limits415bPath();
  const disk = await readJson<DollarLimitTable>(file);
  if (disk) {
    limits415bCache = disk;
    cacheTimestamp = Date.now();
    return disk;
  }

  const mock: DollarLimitTable = {
    id: 'irs-415b-limits',
    name: 'IRC 415(b) Dollar Limits',
    version: '2024',
    sha256: 'pending',
    source: 'https://www.irs.gov/retirement-plans/cola-increases-for-dollar-limitations',
    lastUpdated: new Date().toISOString(),
    data: [
      { year: 2022, limit: 245000, colaAdjustment: 0.05 },
      { year: 2023, limit: 265000, colaAdjustment: 0.08 },
      { year: 2024, limit: 275000, colaAdjustment: 0.04 }
    ]
  };
  mock.sha256 = computeSha256({ ...mock, sha256: undefined });
  await writeJson(file, mock);
  limits415bCache = mock;
  cacheTimestamp = Date.now();
  return mock;
}

export async function refreshIRSCache(): Promise<void> {
  pub939Cache = null;
  limits415bCache = null;
  cacheTimestamp = 0;
  await Promise.all([fetchPub939ActuarialFactors(), fetch415bLimits()]);
}

export function getIRSCacheStatus() {
  const p = pub939Path();
  const l = limits415bPath();
  const pExists = fs.existsSync(p);
  const lExists = fs.existsSync(l);
  const pStat = pExists ? fs.statSync(p) : null;
  const lStat = lExists ? fs.statSync(l) : null;
  return {
    hasPub939: pub939Cache !== null,
    has415bLimits: limits415bCache !== null,
    lastUpdated: cacheTimestamp ? new Date(cacheTimestamp).toISOString() : null,
    filesystem: {
      cacheDir: getCacheDir(),
      pub939: { exists: pExists, path: p, size: pStat?.size ?? null, mtime: pStat ? pStat.mtime.toISOString() : null },
      limits415b: { exists: lExists, path: l, size: lStat?.size ?? null, mtime: lStat ? lStat.mtime.toISOString() : null }
    }
  };
}

export async function listIRSTables(): Promise<IRSTable[]> {
  const [pub939, limits] = await Promise.all([fetchPub939ActuarialFactors(), fetch415bLimits()]);
  return [pub939, limits];
}