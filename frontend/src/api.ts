import type {
  PensionCalculationInput,
  CalculationResponse,
  SocialSecurityInput,
  SocialSecurityCalculationResponse
} from './types';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? '' : window.location.origin);

export class ApiService {
  static async calculatePension(input: PensionCalculationInput): Promise<CalculationResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/calculate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('API call failed:', error);
      return {
        success: false,
        errors: ['Failed to connect to calculation service'],
        metadata: {
          processingTime: 0,
          engineVersion: 'unknown',
          irsVersions: {}
        }
      };
    }
  }

  static async compareScenarios(
    baseInput: PensionCalculationInput,
    scenarios: Partial<PensionCalculationInput>[]
  ): Promise<{
    success: boolean;
    baseResult?: unknown;
    comparisons?: unknown[];
    errors?: string[];
    metadata: unknown;
  }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/compare`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ baseInput, scenarios }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Comparison API call failed:', error);
      return {
        success: false,
        errors: ['Failed to connect to comparison service'],
        metadata: {
          processingTime: 0,
          engineVersion: 'unknown',
          irsVersions: {}
        }
      };
    }
  }

  static async calculateSocialSecurity(input: SocialSecurityInput): Promise<SocialSecurityCalculationResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/social-security/calculate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Social Security API call failed:', error);
      return {
        success: false,
        errors: ['Failed to connect to Social Security calculation service'],
        metadata: {
          processingTime: 0,
          engineVersion: 'unknown',
          ssaVersions: {}
        }
      };
    }
  }

  static async compareSocialSecurityScenarios(
    baseInput: SocialSecurityInput,
    scenarios: Partial<SocialSecurityInput>[]
  ): Promise<{
    success: boolean;
    baseResult?: unknown;
    comparisons?: unknown[];
    errors?: string[];
    metadata: unknown;
  }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/social-security/compare`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ baseInput, scenarios }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Social Security comparison API call failed:', error);
      return {
        success: false,
        errors: ['Failed to connect to Social Security comparison service'],
        metadata: {
          processingTime: 0,
          engineVersion: 'unknown',
          ssaVersions: {}
        }
      };
    }
  }
}