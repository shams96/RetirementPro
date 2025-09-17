"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calcSocialSecurity = calcSocialSecurity;
exports.validateSocialSecurityInput = validateSocialSecurityInput;
const ssaDataService_1 = require("../services/ssaDataService");
// SSA Constants
const FRA_AGES = {
    1943: 65,
    1955: 66,
    1960: 67
};
const MAX_BENEFIT_2024 = 3763.20; // Maximum monthly benefit at FRA
const BEND_POINTS_2024 = {
    first: 1115,
    second: 6726
};
const COLA_RATE = 0.032; // 3.2% average COLA
const DISCOUNT_RATE = 0.03; // 3% discount rate for NPV calculations
/**
 * Calculate Full Retirement Age based on birth year
 */
function calculateFRA(birthDate) {
    const birthYear = new Date(birthDate).getFullYear();
    if (birthYear <= 1937)
        return 65;
    if (birthYear >= 1960)
        return 67;
    // Gradual increase from 65 to 67 between 1938-1959
    const yearsAfter1937 = birthYear - 1937;
    const monthsToAdd = Math.min(yearsAfter1937 * 2, 24); // 2 months per year, max 24 months
    return 65 + (monthsToAdd / 12);
}
/**
 * Calculate Average Indexed Monthly Earnings (AIME)
 */
function calculateAIME(earningsHistory) {
    // Sort earnings by year and take highest 35 years
    const sortedEarnings = earningsHistory
        .sort((a, b) => b.earnings - a.earnings)
        .slice(0, 35);
    // Calculate average of indexed earnings
    const totalIndexed = sortedEarnings.reduce((sum, record) => {
        return sum + (record.indexedEarnings || record.earnings);
    }, 0);
    return totalIndexed / 420; // 35 years * 12 months
}
/**
 * Calculate Primary Insurance Amount (PIA) using 2024 bend points
 */
function calculatePIA(aime) {
    let pia = 0;
    if (aime <= BEND_POINTS_2024.first) {
        pia = aime * 0.9;
    }
    else if (aime <= BEND_POINTS_2024.second) {
        pia = (BEND_POINTS_2024.first * 0.9) +
            ((aime - BEND_POINTS_2024.first) * 0.32);
    }
    else {
        pia = (BEND_POINTS_2024.first * 0.9) +
            ((BEND_POINTS_2024.second - BEND_POINTS_2024.first) * 0.32) +
            ((aime - BEND_POINTS_2024.second) * 0.15);
    }
    return Math.min(pia, MAX_BENEFIT_2024);
}
/**
 * Calculate benefit amount at specific claiming age
 */
function calculateBenefitAtAge(pia, claimingAge, fra) {
    if (claimingAge === fra)
        return pia;
    const monthsFromFRA = (claimingAge - fra) * 12;
    if (claimingAge < fra) {
        // Early claiming reduction: 5/9% per month for first 36 months, 5/12% thereafter
        const reductionMonths = Math.abs(monthsFromFRA);
        let reductionRate = 0;
        if (reductionMonths <= 36) {
            reductionRate = (reductionMonths * 5) / (9 * 100);
        }
        else {
            reductionRate = ((36 * 5) / 9 + ((reductionMonths - 36) * 5) / 12) / 100;
        }
        return pia * (1 - reductionRate);
    }
    else {
        // Delayed retirement credits: 8% per year
        const delayYears = monthsFromFRA / 12;
        const creditRate = delayYears * 0.08;
        return pia * (1 + creditRate);
    }
}
/**
 * Calculate lifetime value of benefit stream
 */
async function calculateLifetimeValue(monthlyBenefit, claimingAge, birthDate, gender, discountRate = DISCOUNT_RATE) {
    const lifeExpectancy = await (0, ssaDataService_1.getLifeExpectancy)(claimingAge, gender);
    const totalMonths = Math.round(lifeExpectancy * 12);
    let lifetimeValue = 0;
    for (let month = 0; month < totalMonths; month++) {
        const benefit = monthlyBenefit * Math.pow(1 + COLA_RATE, Math.floor(month / 12));
        lifetimeValue += benefit / Math.pow(1 + discountRate, month / 12);
    }
    return lifetimeValue;
}
/**
 * Calculate tax implications
 */
function calculateTaxImplications(annualBenefit, taxBracket, filingStatus) {
    // Simplified tax calculation - in production would use full tax brackets
    const taxableIncome = annualBenefit * 0.85; // Assuming 15% of SS is taxable
    const marginalRate = taxBracket;
    const effectiveRate = marginalRate * 0.8; // Effective rate is typically lower
    const annualTaxSavings = annualBenefit * (1 - effectiveRate);
    // Estimate lifetime tax impact (simplified)
    const lifetimeTaxImpact = annualTaxSavings * 20; // 20 year average
    return {
        marginalRate,
        effectiveRate,
        annualTaxSavings,
        lifetimeTaxImpact,
        taxBrackets: [] // Would populate with actual tax brackets
    };
}
/**
 * Analyze portfolio interaction
 */
function analyzePortfolioInteraction(monthlyBenefit, claimingAge, portfolioValue = 0, expectedReturn = 0.07, currentAge) {
    const yearsToClaiming = claimingAge - currentAge;
    const futurePortfolioValue = portfolioValue * Math.pow(1 + expectedReturn, yearsToClaiming);
    // Opportunity cost of claiming early vs investing
    const opportunityCost = futurePortfolioValue * 0.04; // 4% safe withdrawal rate
    // Net present value calculation
    const monthlyInvestment = monthlyBenefit * 12 / Math.pow(1 + expectedReturn, yearsToClaiming);
    const npv = monthlyInvestment * (1 - Math.pow(1 + expectedReturn, -20)) / expectedReturn;
    return {
        opportunityCost,
        netPresentValue: npv,
        riskAdjustedReturn: expectedReturn * 0.8, // Conservative estimate
        withdrawalStrategy: portfolioValue > 1000000 ? 'bucket' : '4%'
    };
}
/**
 * Calculate breakeven analysis
 */
async function calculateBreakevenAnalysis(pia, fra, birthDate, gender) {
    const benefit62 = calculateBenefitAtAge(pia, 62, fra);
    const benefitFRA = pia;
    const benefit70 = calculateBenefitAtAge(pia, 70, fra);
    // Calculate cumulative benefits at different points
    const calculateCumulative = (monthlyBenefit, startAge, endAge) => {
        const months = (endAge - startAge) * 12;
        return monthlyBenefit * months;
    };
    // Age 62 vs FRA breakeven
    const cumulative62ToFRA = calculateCumulative(benefit62, 62, fra);
    const cumulativeFRATo70 = calculateCumulative(benefitFRA, fra, 70);
    const age62VsFRA = fra + (cumulative62ToFRA / (benefitFRA - benefit62)) / 12;
    // Age 62 vs 70 breakeven
    const cumulative62To70 = calculateCumulative(benefit62, 62, 70);
    const cumulative70ToEnd = calculateCumulative(benefit70, 70, 80); // Assume 80 as end
    const age62Vs70 = 70 + (cumulative62To70 / (benefit70 - benefit62)) / 12;
    // FRA vs 70 breakeven
    const cumulativeFRAToEnd = calculateCumulative(benefitFRA, fra, 80);
    const cumulative70ToEnd2 = calculateCumulative(benefit70, 70, 80);
    const fraVs70 = 70 + (cumulativeFRAToEnd / (benefit70 - benefitFRA)) / 12;
    return {
        age62VsFRA,
        age62Vs70,
        fraVs70,
        sensitivityAnalysis: [
            {
                variable: 'investment-return',
                baseValue: 0.07,
                optimisticValue: 0.10,
                pessimisticValue: 0.04,
                impact: 15
            },
            {
                variable: 'inflation',
                baseValue: 0.032,
                optimisticValue: 0.025,
                pessimisticValue: 0.04,
                impact: 8
            },
            {
                variable: 'longevity',
                baseValue: 85,
                optimisticValue: 90,
                pessimisticValue: 80,
                impact: 25
            }
        ]
    };
}
/**
 * Main Social Security calculation function
 */
async function calcSocialSecurity(input) {
    const { birthDate, gender, earningsHistory, spouseBirthDate, spouseEarningsHistory, hasSpouse, filingStatus, taxBracket, portfolioValue, expectedReturn, currentAge } = input;
    // Calculate current age if not provided
    const calculatedCurrentAge = currentAge || Math.floor((Date.now() - new Date(birthDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    // Calculate FRA and AIME
    const fra = calculateFRA(birthDate);
    const aime = calculateAIME(earningsHistory);
    const pia = calculatePIA(aime);
    // Calculate claiming strategies
    const claimingAges = [62, fra, 70];
    const claimingStrategies = [];
    for (const age of claimingAges) {
        const monthlyBenefit = calculateBenefitAtAge(pia, age, fra);
        const annualBenefit = monthlyBenefit * 12;
        const lifetimeValue = await calculateLifetimeValue(monthlyBenefit, age, birthDate, gender);
        const taxImplications = calculateTaxImplications(annualBenefit, taxBracket, filingStatus);
        const portfolioInteraction = portfolioValue ?
            analyzePortfolioInteraction(monthlyBenefit, age, portfolioValue, expectedReturn, calculatedCurrentAge) :
            undefined;
        claimingStrategies.push({
            claimingAge: age,
            monthlyBenefit,
            annualBenefit,
            lifetimeValue,
            taxImplications,
            portfolioInteraction,
            isFRA: Math.abs(age - fra) < 0.1,
            reductionFactor: age < fra ? (fra - age) * 0.00556 : (age - fra) * 0.08
        });
    }
    // Determine recommended strategy (highest lifetime value)
    const recommendedStrategy = claimingStrategies.reduce((best, current) => current.lifetimeValue > best.lifetimeValue ? current : best);
    // Calculate spousal benefits if applicable
    let spousalBenefits;
    if (hasSpouse && spouseBirthDate && spouseEarningsHistory) {
        const spouseFRA = calculateFRA(spouseBirthDate);
        const spouseAIME = calculateAIME(spouseEarningsHistory);
        const spousePIA = calculatePIA(spouseAIME);
        // Simplified spousal benefit calculation
        const spousalBenefit = Math.max(spousePIA * 0.5, pia * 0.5);
        const survivorBenefit = Math.max(spousePIA, pia);
        spousalBenefits = {
            spousalBenefit,
            survivorBenefit,
            optimalClaimingStrategy: 'both-claim-at-fra',
            jointLifetimeValue: recommendedStrategy.lifetimeValue * 1.3 // Simplified joint calculation
        };
    }
    // Calculate breakeven analysis
    const breakevenAnalysis = await calculateBreakevenAnalysis(pia, fra, birthDate, gender);
    // Generate unique calculation ID
    const calculationId = `ss_calc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    return {
        primaryInsuranceAmount: pia,
        claimingStrategies,
        recommendedStrategy,
        spousalBenefits,
        breakevenAnalysis,
        sources: [
            'SSA Program Operations Manual System (POMS)',
            'Social Security Act § 215',
            '2024 Social Security Benefit Amounts',
            'IRS Publication 915'
        ],
        calculationId,
        timestamp: new Date().toISOString()
    };
}
/**
 * Validate Social Security input parameters
 */
function validateSocialSecurityInput(input) {
    const errors = [];
    if (!input.birthDate)
        errors.push('Birth date is required');
    if (!input.earningsHistory || input.earningsHistory.length === 0) {
        errors.push('Earnings history is required');
    }
    if (input.taxBracket < 0 || input.taxBracket > 1) {
        errors.push('Tax bracket must be between 0 and 1');
    }
    const birthYear = new Date(input.birthDate).getFullYear();
    if (birthYear < 1900 || birthYear > 2010) {
        errors.push('Birth year must be between 1900 and 2010');
    }
    return errors;
}
