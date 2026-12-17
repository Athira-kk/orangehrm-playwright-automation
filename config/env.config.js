// Environment-based configuration.
// Precedence (highest first): shell/CI variables  >  local .env (gitignored)  >  config/env/<TEST_ENV>.env
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const ENV_NAME = (process.env.TEST_ENV || 'demo').toLowerCase();
const envFile = path.resolve(__dirname, 'env', `${ENV_NAME}.env`);

if (!fs.existsSync(envFile)) {
  const available = fs
    .readdirSync(path.resolve(__dirname, 'env'))
    .filter((f) => f.endsWith('.env'))
    .map((f) => f.replace('.env', ''));
  throw new Error(`Unknown TEST_ENV "${ENV_NAME}". Available: ${available.join(', ')}`);
}

// Treat empty variables (e.g. unset CI secrets) as missing so file values still apply.
for (const key of Object.keys(process.env)) if (process.env[key] === '') delete process.env[key];

// dotenv never overrides variables that are already set, which gives us the precedence above.
dotenv.config({ path: path.resolve(__dirname, '..', '.env'), quiet: true });
dotenv.config({ path: envFile, quiet: true });

const bool = (value, fallback) => (value === undefined ? fallback : String(value).toLowerCase() === 'true');
const int = (value, fallback) => (value === undefined || value === '' ? fallback : parseInt(value, 10));

const required = (key) => {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required setting "${key}" for TEST_ENV="${ENV_NAME}" (${envFile})`);
  return value;
};

module.exports = {
  name: ENV_NAME,
  baseURL: required('BASE_URL'),
  adminUser: required('ADMIN_USERNAME'),
  adminPassword: required('ADMIN_PASSWORD'),
  headless: bool(process.env.HEADLESS, true),
  browsers: (process.env.BROWSERS || 'chromium').split(',').map((b) => b.trim()).filter(Boolean),
  workers: int(process.env.WORKERS, 2),
  retries: int(process.env.RETRIES, 0),
  testTimeout: int(process.env.TEST_TIMEOUT, 120_000),
  expectTimeout: int(process.env.EXPECT_TIMEOUT, 15_000),
  actionTimeout: int(process.env.ACTION_TIMEOUT, 20_000),
  navigationTimeout: int(process.env.NAVIGATION_TIMEOUT, 60_000),
  logLevel: process.env.LOG_LEVEL || 'info',
  adminStorageState: path.resolve(__dirname, '..', '.auth', `admin-${ENV_NAME}.json`),
};
