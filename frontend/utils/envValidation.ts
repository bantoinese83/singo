/**
 * Environment Variable Validation
 * Validates required environment variables on startup
 */

interface EnvConfig {
  required?: string[];
  optional?: string[];
  defaults?: Record<string, string>;
}

interface ValidationResult {
  valid: boolean;
  missing: string[];
  warnings: string[];
  errors: string[];
}

/**
 * Validate environment variables
 */
export const validateEnv = (config: EnvConfig = {}): ValidationResult => {
  const { required = [], optional = [], defaults = {} } = config;
  const missing: string[] = [];
  const warnings: string[] = [];
  const errors: string[] = [];

  // Check required variables
  for (const key of required) {
    const value = import.meta.env[key] ?? defaults[key];
    if (!value || value.trim() === '') {
      missing.push(key);
      errors.push(`Required environment variable ${key} is missing`);
    }
  }

  // Check optional variables (warn if missing)
  for (const key of optional) {
    const value = import.meta.env[key] ?? defaults[key];
    if (!value || value.trim() === '') {
      warnings.push(`Optional environment variable ${key} is not set`);
    }
  }

  return {
    valid: missing.length === 0,
    missing,
    warnings,
    errors,
  };
};

/**
 * Validate frontend environment variables
 */
export const validateFrontendEnv = (): ValidationResult => {
  return validateEnv({
    optional: ['VITE_BACKEND_URL', 'VITE_GEMINI_API_KEY'],
    defaults: {
      VITE_BACKEND_URL: 'http://localhost:3001',
    },
  });
};

/**
 * Log validation results
 */
export const logValidationResults = (result: ValidationResult, context = 'Environment'): void => {
  if (result.valid && result.warnings.length === 0) {
    // Validation passed - no logging needed in production
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.log(`✅ ${context} validation passed`);
    }
    return;
  }

  if (result.errors.length > 0) {
    console.error(`❌ ${context} validation failed:`);
    for (const error of result.errors) {
      console.error(`  - ${error}`);
    }
  }

  if (result.warnings.length > 0) {
    console.warn(`⚠️ ${context} validation warnings:`);
    for (const warning of result.warnings) {
      console.warn(`  - ${warning}`);
    }
  }
};

/**
 * Validate and throw if invalid
 */
export const validateEnvOrThrow = (config: EnvConfig = {}): void => {
  const result = validateEnv(config);
  logValidationResults(result);

  if (!result.valid) {
    throw new Error(`Environment validation failed. Missing: ${result.missing.join(', ')}`);
  }
};
