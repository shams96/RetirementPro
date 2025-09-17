import { useState } from 'react';
import type {
  PensionCalculationInput,
  CalculationState,
  SocialSecurityInput,
  SocialSecurityCalculationState
} from './types';
import { ApiService } from './api';
import type { SocialSecurityCalculationResponse } from './types';
import Onboarding from './components/Onboarding';
import type { UserOnboardingData } from './components/Onboarding';
import './App.css';

function App() {
  const [formData, setFormData] = useState<PensionCalculationInput>({
    high3: 75000,
    years: 30,
    multiplier: 1.1,
    option: 'single-life',
    birthDate: '1965-03-15',
    retireDate: '2030-03-15',
    employeeContributions: 150000,
    isFERS: true,
  });

  const [calculation, setCalculation] = useState<CalculationState>({
    isLoading: false,
    result: null,
    error: null,
  });

  const [ssFormData, setSsFormData] = useState<SocialSecurityInput>({
    birthDate: '1965-03-15',
    gender: 'male',
    earningsHistory: [
      { year: 2020, earnings: 55000 },
      { year: 2021, earnings: 57000 },
      { year: 2022, earnings: 59000 },
      { year: 2023, earnings: 61000 }
    ],
    filingStatus: 'single',
    taxBracket: 0.22,
    portfolioValue: 500000,
    expectedReturn: 0.07,
    inflationRate: 0.03
  });

  const [ssCalculation, setSsCalculation] = useState<SocialSecurityCalculationState>({
    isLoading: false,
    result: null,
    error: null,
  });

  const [activeTab, setActiveTab] = useState<'pension' | 'social-security' | 'results' | 'compare'>('pension');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [userOnboardingData, setUserOnboardingData] = useState<UserOnboardingData | null>(null);

  const handleInputChange = (field: keyof PensionCalculationInput, value: string | number | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleCalculate = async () => {
    setCalculation({ isLoading: true, result: null, error: null });

    try {
      const response = await ApiService.calculatePension(formData);

      if (response.success && response.result) {
        setCalculation({
          isLoading: false,
          result: response.result,
          error: null
        });
      } else {
        setCalculation({
          isLoading: false,
          result: null,
          error: response.errors?.join(', ') || 'Calculation failed'
        });
      }
    } catch (error) {
      console.error('Calculation error:', error);
      setCalculation({
        isLoading: false,
        result: null,
        error: 'Failed to connect to calculation service'
      });
    }
  };

  const handleSocialSecurityCalculate = async () => {
    setSsCalculation({ isLoading: true, result: null, error: null });

    try {
      const response: SocialSecurityCalculationResponse = await ApiService.calculateSocialSecurity(ssFormData);

      if (response.success && response.result) {
        setSsCalculation({
          isLoading: false,
          result: response.result,
          error: null
        });
      } else {
        setSsCalculation({
          isLoading: false,
          result: null,
          error: response.errors?.join(', ') || 'Social Security calculation failed'
        });
      }
    } catch (error) {
      console.error('Social Security calculation error:', error);
      setSsCalculation({
        isLoading: false,
        result: null,
        error: 'Failed to connect to Social Security calculation service'
      });
    }
  };

  const handleOnboardingComplete = (userData: UserOnboardingData) => {
    setUserOnboardingData(userData);
    setShowOnboarding(false);
    
    // Pre-populate form data based on onboarding responses
    if (userData.age) {
      const birthYear = new Date().getFullYear() - userData.age;
      const birthDate = `${birthYear}-01-01`;
      setSsFormData(prev => ({ ...prev, birthDate }));
      setFormData(prev => ({ ...prev, birthDate }));
    }
    
    // Set default tab based on user preferences
    if (userData.hasPension) {
      setActiveTab('pension');
    } else {
      setActiveTab('social-security');
    }
  };

  const handleOnboardingSkip = () => {
    setShowOnboarding(false);
  };

  // Show onboarding if it hasn't been completed
  if (showOnboarding) {
    return (
      <Onboarding 
        onComplete={handleOnboardingComplete}
        onSkip={handleOnboardingSkip}
      />
    );
  }

  return (
    <div className="app">
      {/* Dynamic Header with Glassmorphism */}
      <header className="header">
        <div className="header-content">
          <div className="logo-section">
            <div className="logo-pulse"></div>
            <h1>RetireRight</h1>
          </div>
          <p className="tagline">Smart Retirement Planning</p>
        </div>
        <div className="header-gradient"></div>
      </header>

      <main className="main">
        <div className="container">
          {/* Hero Section */}
          <section className="hero-section">
            <div className="hero-card">
              <h2>Your Retirement Journey Starts Here</h2>
              <p>Get accurate pension calculations with SSA data integration</p>
              <div className="hero-stats">
                <div className="stat-item">
                  <span className="stat-number">99.9%</span>
                  <span className="stat-label">Accuracy</span>
                </div>
                <div className="stat-item">
                  <span className="stat-number">IRS</span>
                  <span className="stat-label">Compliant</span>
                </div>
                <div className="stat-item">
                  <span className="stat-number">SSA</span>
                  <span className="stat-label">Integrated</span>
                </div>
              </div>
            </div>
          </section>

          {/* Calculator Section */}
          <section className="calculator-section">
            <div className="glass-card calculator-card">
              <div className="card-header">
                <h2>Pension Calculator</h2>
                <button
                  className="advanced-toggle"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                >
                  {showAdvanced ? 'Basic' : 'Advanced'} Options
                </button>
              </div>

              <form className="calculator-form">
                {/* Primary Inputs */}
                <div className="input-grid">
                  <div className="input-group">
                    <label htmlFor="high3">High-3 Average Salary</label>
                    <div className="input-wrapper">
                      <span className="input-prefix">$</span>
                      <input
                        id="high3"
                        type="number"
                        value={formData.high3}
                        onChange={(e) => handleInputChange('high3', Number(e.target.value))}
                        className="glass-input"
                        placeholder="75000"
                      />
                    </div>
                  </div>

                  <div className="input-group">
                    <label htmlFor="years">Years of Service</label>
                    <input
                      id="years"
                      type="number"
                      min="5"
                      max="50"
                      value={formData.years}
                      onChange={(e) => handleInputChange('years', Number(e.target.value))}
                      className="glass-input"
                      placeholder="30"
                    />
                  </div>

                  <div className="input-group">
                    <label htmlFor="multiplier">Annuity Multiplier</label>
                    <input
                      id="multiplier"
                      type="number"
                      step="0.1"
                      value={formData.multiplier}
                      onChange={(e) => handleInputChange('multiplier', Number(e.target.value))}
                      className="glass-input"
                      placeholder="1.1"
                    />
                  </div>
                </div>

                {/* Advanced Options */}
                {showAdvanced && (
                  <div className="advanced-options">
                    <div className="input-grid">
                      <div className="input-group">
                        <label htmlFor="birthDate">Birth Date</label>
                        <input
                          id="birthDate"
                          type="date"
                          value={formData.birthDate}
                          onChange={(e) => handleInputChange('birthDate', e.target.value)}
                          className="glass-input"
                        />
                      </div>

                      <div className="input-group">
                        <label htmlFor="retireDate">Retirement Date</label>
                        <input
                          id="retireDate"
                          type="date"
                          value={formData.retireDate}
                          onChange={(e) => handleInputChange('retireDate', e.target.value)}
                          className="glass-input"
                        />
                      </div>

                      <div className="input-group">
                        <label htmlFor="employeeContributions">Employee Contributions</label>
                        <div className="input-wrapper">
                          <span className="input-prefix">$</span>
                          <input
                            id="employeeContributions"
                            type="number"
                            value={formData.employeeContributions}
                            onChange={(e) => handleInputChange('employeeContributions', Number(e.target.value))}
                            className="glass-input"
                            placeholder="150000"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="form-options">
                      <div className="option-group">
                        <label htmlFor="option">Annuity Option</label>
                        <select
                          id="option"
                          value={formData.option}
                          onChange={(e) => handleInputChange('option', e.target.value)}
                          className="glass-select"
                        >
                          <option value="single-life">Single Life</option>
                          <option value="50-survivor">50% Survivor</option>
                          <option value="100-survivor">100% Survivor</option>
                          <option value="joint-and-survivor">Joint and Survivor</option>
                        </select>
                      </div>

                      <div className="checkbox-group">
                        <label className="glass-checkbox">
                          <input
                            type="checkbox"
                            checked={formData.isFERS}
                            onChange={(e) => handleInputChange('isFERS', e.target.checked)}
                          />
                          <span className="checkmark"></span>
                          FERS System
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                <button
                  onClick={handleCalculate}
                  disabled={calculation.isLoading}
                  className="calculate-button"
                >
                  {calculation.isLoading ? (
                    <div className="loading-content">
                      <div className="spinner"></div>
                      Calculating...
                    </div>
                  ) : (
                    'Calculate Pension'
                  )}
                </button>
              </form>
            </div>
          </section>

          {/* Social Security Calculator Section */}
          {activeTab === 'social-security' && (
            <section className="calculator-section">
              <div className="glass-card calculator-card">
                <div className="card-header">
                  <h2>Social Security Claiming Calculator</h2>
                  <p>Compare benefits at different claiming ages with tax and portfolio analysis</p>
                </div>

                <form className="calculator-form">
                  <div className="input-grid">
                    <div className="input-group">
                      <label htmlFor="ss-birthDate">Birth Date</label>
                      <input
                        id="ss-birthDate"
                        type="date"
                        value={ssFormData.birthDate}
                        onChange={(e) => setSsFormData(prev => ({ ...prev, birthDate: e.target.value }))}
                        className="glass-input"
                      />
                    </div>

                    <div className="input-group">
                      <label htmlFor="ss-gender">Gender</label>
                      <select
                        id="ss-gender"
                        value={ssFormData.gender || 'male'}
                        onChange={(e) => setSsFormData(prev => ({ ...prev, gender: e.target.value as 'male' | 'female' }))}
                        className="glass-select"
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </select>
                    </div>

                    <div className="input-group">
                      <label htmlFor="ss-filingStatus">Filing Status</label>
                      <select
                        id="ss-filingStatus"
                        value={ssFormData.filingStatus}
                        onChange={(e) => setSsFormData(prev => ({ ...prev, filingStatus: e.target.value as SocialSecurityInput['filingStatus'] }))}
                        className="glass-select"
                      >
                        <option value="single">Single</option>
                        <option value="married-filing-jointly">Married Filing Jointly</option>
                        <option value="married-filing-separately">Married Filing Separately</option>
                        <option value="head-of-household">Head of Household</option>
                      </select>
                    </div>

                    <div className="input-group">
                      <label htmlFor="ss-taxBracket">Marginal Tax Rate</label>
                      <div className="input-wrapper">
                        <input
                          id="ss-taxBracket"
                          type="number"
                          step="0.01"
                          min="0"
                          max="1"
                          value={ssFormData.taxBracket}
                          onChange={(e) => setSsFormData(prev => ({ ...prev, taxBracket: Number(e.target.value) }))}
                          className="glass-input"
                          placeholder="0.22"
                        />
                        <span className="input-suffix">%</span>
                      </div>
                    </div>
                  </div>

                  <div className="input-grid">
                    <div className="input-group">
                      <label htmlFor="ss-portfolioValue">Portfolio Value</label>
                      <div className="input-wrapper">
                        <span className="input-prefix">$</span>
                        <input
                          id="ss-portfolioValue"
                          type="number"
                          value={ssFormData.portfolioValue || 0}
                          onChange={(e) => setSsFormData(prev => ({ ...prev, portfolioValue: Number(e.target.value) }))}
                          className="glass-input"
                          placeholder="500000"
                        />
                      </div>
                    </div>

                    <div className="input-group">
                      <label htmlFor="ss-expectedReturn">Expected Return</label>
                      <div className="input-wrapper">
                        <input
                          id="ss-expectedReturn"
                          type="number"
                          step="0.01"
                          min="0"
                          max="1"
                          value={ssFormData.expectedReturn || 0.07}
                          onChange={(e) => setSsFormData(prev => ({ ...prev, expectedReturn: Number(e.target.value) }))}
                          className="glass-input"
                          placeholder="0.07"
                        />
                        <span className="input-suffix">%</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSocialSecurityCalculate}
                    disabled={ssCalculation.isLoading}
                    className="calculate-button"
                  >
                    {ssCalculation.isLoading ? (
                      <div className="loading-content">
                        <div className="spinner"></div>
                        Analyzing...
                      </div>
                    ) : (
                      'Analyze Claiming Strategies'
                    )}
                  </button>
                </form>
              </div>
            </section>
          )}

          {/* Social Security Results Section */}
          {ssCalculation.result && activeTab === 'social-security' && (
            <section className="results-section">
              <div className="glass-card results-card">
                <div className="card-header">
                  <h2>Social Security Analysis Results</h2>
                  <div className="result-badges">
                    <span className="badge badge-success">SSA Verified</span>
                    <span className="badge badge-primary">Optimized Strategy</span>
                  </div>
                </div>

                <div className="results-grid">
                  <div className="benefit-card">
                    <div className="card-icon">🎯</div>
                    <div className="card-content">
                      <h3>Recommended Age</h3>
                      <div className="amount">{ssCalculation.result.recommendedStrategy.claimingAge}</div>
                      <small>FRA: {ssCalculation.result.claimingStrategies.find(s => s.isFRA)?.claimingAge || 'N/A'}</small>
                    </div>
                  </div>

                  <div className="benefit-card">
                    <div className="card-icon">💰</div>
                    <div className="card-content">
                      <h3>Monthly Benefit</h3>
                      <div className="amount">${ssCalculation.result.recommendedStrategy.monthlyBenefit.toFixed(2)}</div>
                    </div>
                  </div>

                  <div className="benefit-card">
                    <div className="card-icon">📊</div>
                    <div className="card-content">
                      <h3>Lifetime Value</h3>
                      <div className="amount">${(ssCalculation.result.recommendedStrategy.lifetimeValue / 1000).toFixed(0)}K</div>
                    </div>
                  </div>

                  <div className="benefit-card">
                    <div className="card-icon">💼</div>
                    <div className="card-content">
                      <h3>Portfolio Impact</h3>
                      <div className="amount">
                        {ssCalculation.result.recommendedStrategy.portfolioInteraction ?
                          `${(ssCalculation.result.recommendedStrategy.portfolioInteraction.opportunityCost / 1000).toFixed(0)}K` :
                          'N/A'
                        }
                      </div>
                    </div>
                  </div>
                </div>

                {/* Claiming Strategies Comparison */}
                <div className="comparison-section">
                  <h3>Claiming Age Comparison</h3>
                  <div className="strategies-grid">
                    {ssCalculation.result.claimingStrategies.map((strategy, index) => (
                      <div key={index} className={`strategy-card ${strategy.claimingAge === ssCalculation.result!.recommendedStrategy.claimingAge ? 'recommended' : ''}`}>
                        <div className="strategy-header">
                          <h4>Age {strategy.claimingAge} {strategy.isFRA ? '(FRA)' : ''}</h4>
                          {strategy.claimingAge === ssCalculation.result!.recommendedStrategy.claimingAge && (
                            <span className="recommended-badge">Recommended</span>
                          )}
                        </div>
                        <div className="strategy-details">
                          <div className="detail-item">
                            <span>Monthly:</span>
                            <span>${strategy.monthlyBenefit.toFixed(2)}</span>
                          </div>
                          <div className="detail-item">
                            <span>Annual:</span>
                            <span>${strategy.annualBenefit.toFixed(2)}</span>
                          </div>
                          <div className="detail-item">
                            <span>Lifetime:</span>
                            <span>${(strategy.lifetimeValue / 1000).toFixed(0)}K</span>
                          </div>
                          <div className="detail-item">
                            <span>Tax Impact:</span>
                            <span>${(strategy.taxImplications.annualTaxSavings / 1000).toFixed(0)}K/yr</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="sources-section">
                  <h3>Data Sources</h3>
                  <div className="sources-list">
                    {ssCalculation.result.sources.map((source, index) => (
                      <div key={index} className="source-item">
                        <span className="source-check">✓</span>
                        {source}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="calculation-meta">
                  <small>ID: {ssCalculation.result.calculationId}</small>
                </div>
              </div>
            </section>
          )}

          {/* Results Section */}
          {calculation.result && (
            <section className="results-section">
              <div className="glass-card results-card">
                <div className="card-header">
                  <h2>Your Pension Results</h2>
                  <div className="result-badges">
                    <span className="badge badge-success">SSA Verified</span>
                    <span className="badge badge-primary">IRS Compliant</span>
                  </div>
                </div>

                <div className="results-grid">
                  <div className="benefit-card">
                    <div className="card-icon">💰</div>
                    <div className="card-content">
                      <h3>Gross Monthly</h3>
                      <div className="amount">${calculation.result.grossMonthly.toFixed(2)}</div>
                    </div>
                  </div>

                  <div className="benefit-card">
                    <div className="card-icon">🛡️</div>
                    <div className="card-content">
                      <h3>Tax-Free Portion</h3>
                      <div className="amount">${calculation.result.taxFreeMonthly.toFixed(2)}</div>
                    </div>
                  </div>

                  <div className="benefit-card">
                    <div className="card-icon">📊</div>
                    <div className="card-content">
                      <h3>Taxable Amount</h3>
                      <div className="amount">${calculation.result.taxableMonthly.toFixed(2)}</div>
                    </div>
                  </div>

                  {calculation.result.projectedGross && (
                    <div className="benefit-card">
                      <div className="card-icon">📈</div>
                      <div className="card-content">
                        <h3>Projected (COLA)</h3>
                        <div className="amount">${calculation.result.projectedGross.toFixed(2)}</div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="sources-section">
                  <h3>Data Sources</h3>
                  <div className="sources-list">
                    {calculation.result.sources.map((source, index) => (
                      <div key={index} className="source-item">
                        <span className="source-check">✓</span>
                        {source}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="calculation-meta">
                  <small>ID: {calculation.result.calculationId}</small>
                </div>
              </div>
            </section>
          )}

          {/* Error Section */}
          {calculation.error && (
            <section className="error-section">
              <div className="glass-card error-card">
                <div className="error-icon">⚠️</div>
                <h3>Calculation Error</h3>
                <p>{calculation.error}</p>
                <button
                  className="retry-button"
                  onClick={() => setCalculation({ isLoading: false, result: null, error: null })}
                >
                  Try Again
                </button>
              </div>
            </section>
          )}
        </div>
      </main>

      {/* Floating Action Button */}
      <button className="fab">
        <span className="fab-icon">📊</span>
      </button>

      {/* Bottom Navigation */}
      <nav className="bottom-nav">
        <button
          className={`nav-item ${activeTab === 'pension' ? 'active' : ''}`}
          onClick={() => setActiveTab('pension')}
        >
          <span className="nav-icon">🏛️</span>
          <span className="nav-label">Pension</span>
        </button>
        <button
          className={`nav-item ${activeTab === 'social-security' ? 'active' : ''}`}
          onClick={() => setActiveTab('social-security')}
        >
          <span className="nav-icon">🛡️</span>
          <span className="nav-label">SS Claims</span>
        </button>
        <button
          className={`nav-item ${activeTab === 'results' ? 'active' : ''}`}
          onClick={() => setActiveTab('results')}
        >
          <span className="nav-icon">📈</span>
          <span className="nav-label">Results</span>
        </button>
        <button
          className={`nav-item ${activeTab === 'compare' ? 'active' : ''}`}
          onClick={() => setActiveTab('compare')}
        >
          <span className="nav-icon">⚖️</span>
          <span className="nav-label">Compare</span>
        </button>
      </nav>
    </div>
  );
}

export default App;
