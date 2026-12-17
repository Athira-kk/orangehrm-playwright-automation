// Logs in once as Admin and saves the session, so every test starts authenticated
// without repeating the login UI. Auth tests opt out of this state explicitly.
const fs = require('fs');
const path = require('path');
const { chromium, expect } = require('@playwright/test');
const env = require('./config/env.config');
const { LoginPage } = require('./pages/LoginPage');
const logger = require('./utils/logger');

module.exports = async () => {
  fs.mkdirSync(path.dirname(env.adminStorageState), { recursive: true });

  const browser = await chromium.launch({ headless: env.headless });
  const page = await browser.newPage({ baseURL: env.baseURL });
  page.setDefaultTimeout(env.actionTimeout);
  page.setDefaultNavigationTimeout(env.navigationTimeout);

  try {
    logger.info(`[global-setup] Logging in as ${env.adminUser} on ${env.baseURL} (env: ${env.name})`);
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(env.adminUser, env.adminPassword);
    await expect(page).toHaveURL(/\/dashboard\/index/, { timeout: env.navigationTimeout });
    await page.context().storageState({ path: env.adminStorageState });
    logger.info(`[global-setup] Admin session saved to ${env.adminStorageState}`);
  } catch (error) {
    fs.mkdirSync('test-results', { recursive: true });
    await page.screenshot({ path: 'test-results/global-setup-failure.png', fullPage: true }).catch(() => {});
    throw new Error(`Global setup login failed: ${error.message}`);
  } finally {
    await browser.close();
  }
};
