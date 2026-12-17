// Custom test fixture: injects page objects and helpers into every test,
// so specs read as business steps and never construct pages themselves.
const base = require('@playwright/test');
const env = require('../config/env.config');
const {
  LoginPage,
  DashboardPage,
  AddEmployeePage,
  EmployeeListPage,
  PersonalDetailsPage,
  SystemUsersPage,
  AddUserPage,
} = require('../pages');
const { OrangeHrmApi } = require('../utils/apiClient');

const test = base.test.extend({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  dashboardPage: async ({ page }, use) => use(new DashboardPage(page)),
  addEmployeePage: async ({ page }, use) => use(new AddEmployeePage(page)),
  employeeListPage: async ({ page }, use) => use(new EmployeeListPage(page)),
  personalDetailsPage: async ({ page }, use) => use(new PersonalDetailsPage(page)),
  systemUsersPage: async ({ page }, use) => use(new SystemUsersPage(page)),
  addUserPage: async ({ page }, use) => use(new AddUserPage(page)),

  /** API client sharing the browser's (admin) session — used for cleanup only. */
  api: async ({ page }, use) => use(new OrangeHrmApi(page.request)),

  /**
   * Opens a fresh, unauthenticated browser context and logs in as the given user.
   * Usage: const { page } = await loginAs(username, password);
   * Videos/screenshots follow the same on-failure policy as the main page.
   */
  loginAs: async ({ browser }, use, testInfo) => {
    const contexts = [];
    await use(async (username, password) => {
      const context = await browser.newContext({
        baseURL: env.baseURL,
        viewport: { width: 1440, height: 900 },
        storageState: { cookies: [], origins: [] },
        recordVideo: { dir: testInfo.outputPath('videos') },
      });
      context.setDefaultTimeout(env.actionTimeout);
      context.setDefaultNavigationTimeout(env.navigationTimeout);
      contexts.push(context);
      const page = await context.newPage();
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.login(username, password);
      return { context, page, loginPage, dashboardPage: new DashboardPage(page) };
    });

    const failed = testInfo.status !== testInfo.expectedStatus;
    for (const context of contexts) {
      if (failed) {
        for (const p of context.pages()) {
          await testInfo.attach('secondary-user-screenshot', { body: await p.screenshot({ fullPage: true }), contentType: 'image/png' }).catch(() => {});
        }
      }
      const videos = context.pages().map((p) => p.video()).filter(Boolean);
      await context.close();
      if (failed) {
        for (const v of videos) await testInfo.attach('secondary-user-video', { path: await v.path(), contentType: 'video/webm' }).catch(() => {});
      }
    }
  },
});

module.exports = { test, expect: base.expect };
