// @ts-check
const { defineConfig, devices } = require('@playwright/test');
const env = require('./config/env.config');

const BROWSER_DEVICES = {
  chromium: devices['Desktop Chrome'],
  firefox: devices['Desktop Firefox'],
  webkit: devices['Desktop Safari'],
};

module.exports = defineConfig({
  testDir: './tests',
  globalSetup: require.resolve('./global-setup'),
  timeout: env.testTimeout,
  expect: { timeout: env.expectTimeout },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? Math.max(env.retries, 1) : env.retries,
  workers: env.workers,
  outputDir: 'test-results',

  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/html-report', open: 'never' }],
    ['junit', { outputFile: 'reports/junit/results.xml' }],
    ['json', { outputFile: 'reports/json/results.json' }],
  ],

  metadata: {
    environment: env.name,
    baseURL: env.baseURL,
  },

  use: {
    baseURL: env.baseURL,
    headless: env.headless,
    storageState: env.adminStorageState,
    viewport: { width: 1440, height: 900 },
    actionTimeout: env.actionTimeout,
    navigationTimeout: env.navigationTimeout,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },

  projects: env.browsers.map((name) => {
    if (!BROWSER_DEVICES[name]) throw new Error(`Unsupported browser "${name}" in BROWSERS`);
    return {
      name,
      use: { ...BROWSER_DEVICES[name], viewport: { width: 1440, height: 900 } },
    };
  }),
});
