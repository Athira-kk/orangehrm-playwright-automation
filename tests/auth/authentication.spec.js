const { test, expect } = require('../../fixtures/baseTest');
const env = require('../../config/env.config');

// Authentication must start logged out, so drop the shared admin session.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Authentication', { tag: ['@auth', '@regression'] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('admin can log in with valid credentials', { tag: '@smoke' }, async ({ loginPage, dashboardPage }) => {
    await loginPage.login(env.adminUser, env.adminPassword);

    await dashboardPage.expectLoaded();
    await expect(dashboardPage.topBar.userName).toBeVisible();
    await expect(dashboardPage.widgets.first()).toBeVisible();
  });

  test('login is rejected with an invalid password', async ({ loginPage, page }) => {
    await loginPage.login(env.adminUser, 'wrong-password-123');

    await expect(loginPage.errorAlert).toHaveText('Invalid credentials');
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test('login is rejected for an unknown user', async ({ loginPage }) => {
    await loginPage.login('no_such_user_kk', env.adminPassword);
    await expect(loginPage.errorAlert).toHaveText('Invalid credentials');
  });

  test('username and password are required', async ({ loginPage }) => {
    await loginPage.loginButton.click();

    await expect(loginPage.fieldErrors).toHaveCount(2);
    await expect(loginPage.fieldErrors.first()).toHaveText('Required');
  });

  test('user can log out and protected pages then redirect to login', { tag: '@smoke' }, async ({ loginPage, dashboardPage, page }) => {
    await loginPage.login(env.adminUser, env.adminPassword);
    await dashboardPage.expectLoaded();

    await dashboardPage.topBar.logout();
    await expect(loginPage.username).toBeVisible();

    await page.goto('/web/index.php/pim/viewEmployeeList');
    await expect(page).toHaveURL(/\/auth\/login/);
  });
});
