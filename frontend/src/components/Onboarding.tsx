import React, { useState, useEffect } from 'react';
import './Onboarding.css';

interface OnboardingStep {
  id: string;
  title: string;
  subtitle: string;
  content: React.ReactNode;
  icon: string;
  progress: number;
}

interface OnboardingProps {
  onComplete: (userData: UserOnboardingData) => void;
  onSkip: () => void;
}

export interface UserOnboardingData {
  name: string;
  age: number;
  retirementGoal: 'early' | 'traditional' | 'late';
  primaryConcern: 'maximizing-benefits' | 'tax-optimization' | 'longevity-planning' | 'spousal-benefits';
  experienceLevel: 'beginner' | 'intermediate' | 'advanced';
  hasSSAAccount: boolean;
  hasPension: boolean;
  portfolioSize: 'none' | 'small' | 'medium' | 'large';
  preferredDataInput: 'upload' | 'manual' | 'guided';
}

const Onboarding: React.FC<OnboardingProps> = ({ onComplete, onSkip }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [userData, setUserData] = useState<Partial<UserOnboardingData>>({});
  const [isAnimating, setIsAnimating] = useState(false);

  const updateUserData = (field: keyof UserOnboardingData, value: any) => {
    setUserData(prev => ({ ...prev, [field]: value }));
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setIsAnimating(true);
      setTimeout(() => {
        setCurrentStep(prev => prev + 1);
        setIsAnimating(false);
      }, 300);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setIsAnimating(true);
      setTimeout(() => {
        setCurrentStep(prev => prev - 1);
        setIsAnimating(false);
      }, 300);
    }
  };

  const handleComplete = () => {
    onComplete(userData as UserOnboardingData);
  };

  const steps: OnboardingStep[] = [
    {
      id: 'welcome',
      title: 'Welcome to RetireRight',
      subtitle: 'Your personalized retirement planning companion',
      icon: '🎯',
      progress: 14,
      content: (
        <div className="welcome-step">
          <div className="welcome-hero">
            <div className="welcome-icon">🚀</div>
            <h3>Let's optimize your retirement strategy together</h3>
            <p>In just 3 minutes, we'll create a personalized plan to maximize your Social Security benefits and retirement income.</p>
          </div>
          
          <div className="welcome-benefits">
            <div className="benefit-item">
              <span className="benefit-icon">💰</span>
              <div>
                <h4>Maximize Benefits</h4>
                <p>Discover the optimal claiming strategy</p>
              </div>
            </div>
            <div className="benefit-item">
              <span className="benefit-icon">📊</span>
              <div>
                <h4>Clear Analysis</h4>
                <p>Visual comparisons and projections</p>
              </div>
            </div>
            <div className="benefit-item">
              <span className="benefit-icon">🔒</span>
              <div>
                <h4>Secure & Private</h4>
                <p>Your data is never stored permanently</p>
              </div>
            </div>
          </div>

          <div className="welcome-stats">
            <div className="stat">
              <span className="stat-number">$182K</span>
              <span className="stat-label">Average benefit increase</span>
            </div>
            <div className="stat">
              <span className="stat-number">94%</span>
              <span className="stat-label">User satisfaction</span>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'personal-info',
      title: 'Tell us about yourself',
      subtitle: 'This helps us personalize your experience',
      icon: '👤',
      progress: 28,
      content: (
        <div className="personal-info-step">
          <div className="input-group">
            <label htmlFor="name">What should we call you?</label>
            <input
              id="name"
              type="text"
              placeholder="Enter your first name"
              value={userData.name || ''}
              onChange={(e) => updateUserData('name', e.target.value)}
              className="onboarding-input"
            />
          </div>

          <div className="input-group">
            <label htmlFor="age">What's your current age?</label>
            <input
              id="age"
              type="number"
              min="50"
              max="80"
              placeholder="65"
              value={userData.age || ''}
              onChange={(e) => updateUserData('age', Number(e.target.value))}
              className="onboarding-input"
            />
            <small>This helps us calculate your Full Retirement Age (FRA)</small>
          </div>

          <div className="input-group">
            <label>When are you planning to retire?</label>
            <div className="option-grid">
              <button
                type="button"
                className={`option-card ${userData.retirementGoal === 'early' ? 'selected' : ''}`}
                onClick={() => updateUserData('retirementGoal', 'early')}
              >
                <span className="option-icon">⚡</span>
                <span className="option-title">Early (62-65)</span>
                <span className="option-desc">Retire as soon as possible</span>
              </button>
              <button
                type="button"
                className={`option-card ${userData.retirementGoal === 'traditional' ? 'selected' : ''}`}
                onClick={() => updateUserData('retirementGoal', 'traditional')}
              >
                <span className="option-icon">🎯</span>
                <span className="option-title">Traditional (65-67)</span>
                <span className="option-desc">Retire at Full Retirement Age</span>
              </button>
              <button
                type="button"
                className={`option-card ${userData.retirementGoal === 'late' ? 'selected' : ''}`}
                onClick={() => updateUserData('retirementGoal', 'late')}
              >
                <span className="option-icon">📈</span>
                <span className="option-title">Delayed (67-70)</span>
                <span className="option-desc">Maximize delayed credits</span>
              </button>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'priorities',
      title: 'What matters most to you?',
      subtitle: 'Help us focus on your primary concerns',
      icon: '🎯',
      progress: 42,
      content: (
        <div className="priorities-step">
          <div className="priority-options">
            <button
              type="button"
              className={`priority-card ${userData.primaryConcern === 'maximizing-benefits' ? 'selected' : ''}`}
              onClick={() => updateUserData('primaryConcern', 'maximizing-benefits')}
            >
              <div className="priority-icon">💰</div>
              <h4>Maximizing Benefits</h4>
              <p>Get the highest possible monthly and lifetime Social Security benefits</p>
              <div className="priority-highlight">Most Popular</div>
            </button>

            <button
              type="button"
              className={`priority-card ${userData.primaryConcern === 'tax-optimization' ? 'selected' : ''}`}
              onClick={() => updateUserData('primaryConcern', 'tax-optimization')}
            >
              <div className="priority-icon">📊</div>
              <h4>Tax Optimization</h4>
              <p>Minimize taxes on Social Security benefits and retirement income</p>
            </button>

            <button
              type="button"
              className={`priority-card ${userData.primaryConcern === 'longevity-planning' ? 'selected' : ''}`}
              onClick={() => updateUserData('primaryConcern', 'longevity-planning')}
            >
              <div className="priority-icon">🏥</div>
              <h4>Longevity Planning</h4>
              <p>Plan for a long retirement with healthcare and inflation considerations</p>
            </button>

            <button
              type="button"
              className={`priority-card ${userData.primaryConcern === 'spousal-benefits' ? 'selected' : ''}`}
              onClick={() => updateUserData('primaryConcern', 'spousal-benefits')}
            >
              <div className="priority-icon">👥</div>
              <h4>Spousal Benefits</h4>
              <p>Optimize claiming strategies for married couples and survivors</p>
            </button>
          </div>
        </div>
      )
    },
    {
      id: 'experience',
      title: 'How familiar are you with retirement planning?',
      subtitle: 'We\'ll adjust our explanations accordingly',
      icon: '🎓',
      progress: 56,
      content: (
        <div className="experience-step">
          <div className="experience-options">
            <button
              type="button"
              className={`experience-card ${userData.experienceLevel === 'beginner' ? 'selected' : ''}`}
              onClick={() => updateUserData('experienceLevel', 'beginner')}
            >
              <div className="experience-icon">🌱</div>
              <h4>Beginner</h4>
              <p>New to retirement planning</p>
              <ul>
                <li>Detailed explanations</li>
                <li>Step-by-step guidance</li>
                <li>Educational content</li>
              </ul>
            </button>

            <button
              type="button"
              className={`experience-card ${userData.experienceLevel === 'intermediate' ? 'selected' : ''}`}
              onClick={() => updateUserData('experienceLevel', 'intermediate')}
            >
              <div className="experience-icon">📚</div>
              <h4>Intermediate</h4>
              <p>Some retirement planning knowledge</p>
              <ul>
                <li>Balanced explanations</li>
                <li>Key insights highlighted</li>
                <li>Moderate detail level</li>
              </ul>
            </button>

            <button
              type="button"
              className={`experience-card ${userData.experienceLevel === 'advanced' ? 'selected' : ''}`}
              onClick={() => updateUserData('experienceLevel', 'advanced')}
            >
              <div className="experience-icon">🎯</div>
              <h4>Advanced</h4>
              <p>Experienced with retirement planning</p>
              <ul>
                <li>Concise information</li>
                <li>Advanced strategies</li>
                <li>Technical details</li>
              </ul>
            </button>
          </div>
        </div>
      )
    },
    {
      id: 'accounts',
      title: 'Do you have existing accounts?',
      subtitle: 'This helps us streamline your data input',
      icon: '🔗',
      progress: 70,
      content: (
        <div className="accounts-step">
          <div className="account-check">
            <div className="check-item">
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={userData.hasSSAAccount || false}
                  onChange={(e) => updateUserData('hasSSAAccount', e.target.checked)}
                />
                <span className="checkmark"></span>
                <div className="check-content">
                  <h4>my Social Security Account</h4>
                  <p>You can download your earnings statement for accurate calculations</p>
                </div>
              </label>
              {!userData.hasSSAAccount && (
                <a href="https://www.ssa.gov/myaccount/" target="_blank" rel="noopener noreferrer" className="create-account-link">
                  Create Account →
                </a>
              )}
            </div>

            <div className="check-item">
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={userData.hasPension || false}
                  onChange={(e) => updateUserData('hasPension', e.target.checked)}
                />
                <span className="checkmark"></span>
                <div className="check-content">
                  <h4>Pension or 401(k)</h4>
                  <p>We'll help coordinate your Social Security with other retirement income</p>
                </div>
              </label>
            </div>
          </div>

          <div className="portfolio-size">
            <label>What's your approximate retirement portfolio size?</label>
            <div className="portfolio-options">
              <button
                type="button"
                className={`portfolio-option ${userData.portfolioSize === 'none' ? 'selected' : ''}`}
                onClick={() => updateUserData('portfolioSize', 'none')}
              >
                <span>$0</span>
                <small>No savings</small>
              </button>
              <button
                type="button"
                className={`portfolio-option ${userData.portfolioSize === 'small' ? 'selected' : ''}`}
                onClick={() => updateUserData('portfolioSize', 'small')}
              >
                <span>$1K - $100K</span>
                <small>Getting started</small>
              </button>
              <button
                type="button"
                className={`portfolio-option ${userData.portfolioSize === 'medium' ? 'selected' : ''}`}
                onClick={() => updateUserData('portfolioSize', 'medium')}
              >
                <span>$100K - $500K</span>
                <small>Building wealth</small>
              </button>
              <button
                type="button"
                className={`portfolio-option ${userData.portfolioSize === 'large' ? 'selected' : ''}`}
                onClick={() => updateUserData('portfolioSize', 'large')}
              >
                <span>$500K+</span>
                <small>Well established</small>
              </button>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'data-input',
      title: 'How would you like to input your data?',
      subtitle: 'Choose the method that works best for you',
      icon: '📊',
      progress: 84,
      content: (
        <div className="data-input-step">
          <div className="input-method-options">
            <button
              type="button"
              className={`method-card ${userData.preferredDataInput === 'upload' ? 'selected' : ''}`}
              onClick={() => updateUserData('preferredDataInput', 'upload')}
            >
              <div className="method-icon">📄</div>
              <h4>Upload SSA Statement</h4>
              <p>Upload your Social Security earnings statement PDF for automatic data extraction</p>
              <div className="method-pros">
                <span className="pro">✓ Most accurate</span>
                <span className="pro">✓ Fastest setup</span>
                <span className="pro">✓ Complete history</span>
              </div>
              {userData.hasSSAAccount && <div className="recommended-badge">Recommended</div>}
            </button>

            <button
              type="button"
              className={`method-card ${userData.preferredDataInput === 'guided' ? 'selected' : ''}`}
              onClick={() => updateUserData('preferredDataInput', 'guided')}
            >
              <div className="method-icon">🎯</div>
              <h4>Guided Input</h4>
              <p>We'll ask you key questions and estimate your earnings history</p>
              <div className="method-pros">
                <span className="pro">✓ Quick estimates</span>
                <span className="pro">✓ No documents needed</span>
                <span className="pro">✓ Smart defaults</span>
              </div>
              {!userData.hasSSAAccount && <div className="recommended-badge">Recommended</div>}
            </button>

            <button
              type="button"
              className={`method-card ${userData.preferredDataInput === 'manual' ? 'selected' : ''}`}
              onClick={() => updateUserData('preferredDataInput', 'manual')}
            >
              <div className="method-icon">✏️</div>
              <h4>Manual Entry</h4>
              <p>Enter your earnings history year by year for maximum control</p>
              <div className="method-pros">
                <span className="pro">✓ Full control</span>
                <span className="pro">✓ Custom scenarios</span>
                <span className="pro">✓ Detailed input</span>
              </div>
            </button>
          </div>
        </div>
      )
    },
    {
      id: 'ready',
      title: 'You\'re all set!',
      subtitle: 'Let\'s create your personalized retirement strategy',
      icon: '🎉',
      progress: 100,
      content: (
        <div className="ready-step">
          <div className="ready-hero">
            <div className="ready-icon">🚀</div>
            <h3>Ready to optimize your retirement!</h3>
            <p>Based on your preferences, we've customized RetireRight to give you the best experience.</p>
          </div>

          <div className="personalization-summary">
            <h4>Your Personalized Setup:</h4>
            <div className="summary-grid">
              <div className="summary-item">
                <span className="summary-label">Experience Level:</span>
                <span className="summary-value">{userData.experienceLevel}</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Primary Focus:</span>
                <span className="summary-value">{userData.primaryConcern?.replace('-', ' ')}</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Data Input:</span>
                <span className="summary-value">{userData.preferredDataInput}</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Retirement Goal:</span>
                <span className="summary-value">{userData.retirementGoal}</span>
              </div>
            </div>
          </div>

          <div className="next-steps">
            <h4>What happens next:</h4>
            <div className="steps-preview">
              <div className="step-preview">
                <span className="step-number">1</span>
                <span className="step-text">Input your earnings data</span>
              </div>
              <div className="step-preview">
                <span className="step-number">2</span>
                <span className="step-text">Review claiming strategies</span>
              </div>
              <div className="step-preview">
                <span className="step-number">3</span>
                <span className="step-text">Get your personalized recommendation</span>
              </div>
            </div>
          </div>
        </div>
      )
    }
  ];

  const currentStepData = steps[currentStep];
  const isLastStep = currentStep === steps.length - 1;
  const isFirstStep = currentStep === 0;

  return (
    <div className="onboarding-overlay">
      <div className="onboarding-container">
        {/* Progress Bar */}
        <div className="progress-container">
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${currentStepData.progress}%` }}
            />
          </div>
          <div className="progress-text">
            {currentStep + 1} of {steps.length}
          </div>
        </div>

        {/* Skip Button */}
        <button className="skip-button" onClick={onSkip}>
          Skip Setup
        </button>

        {/* Step Content */}
        <div className={`step-container ${isAnimating ? 'animating' : ''}`}>
          <div className="step-header">
            <div className="step-icon">{currentStepData.icon}</div>
            <h2 className="step-title">{currentStepData.title}</h2>
            <p className="step-subtitle">{currentStepData.subtitle}</p>
          </div>

          <div className="step-content">
            {currentStepData.content}
          </div>
        </div>

        {/* Navigation */}
        <div className="onboarding-navigation">
          <button 
            className="nav-button secondary" 
            onClick={prevStep}
            disabled={isFirstStep}
          >
            Back
          </button>
          
          <div className="step-indicators">
            {steps.map((_, index) => (
              <div 
                key={index}
                className={`step-indicator ${index === currentStep ? 'active' : ''} ${index < currentStep ? 'completed' : ''}`}
              />
            ))}
          </div>

          <button 
            className="nav-button primary" 
            onClick={isLastStep ? handleComplete : nextStep}
          >
            {isLastStep ? 'Start Planning' : 'Continue'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Onboarding;
