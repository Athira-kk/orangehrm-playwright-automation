const { expect } = require('@playwright/test');
const { SideMenu } = require('./components/SideMenu');
const { TopBar } = require('./components/TopBar');
const { expectToast, waitForLoaders } = require('../utils/uiHelpers');

/** Shared behaviour for every OrangeHRM page: navigation, header, menu, toasts. */
class BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.sideMenu = new SideMenu(page);
    this.topBar = new TopBar(page);
    this.breadcrumb = page.locator('.oxd-topbar-header-breadcrumb');
  }

  async open(path) {
    await this.page.goto(path);
    await waitForLoaders(this.page);
  }

  async expectHeader(text) {
    await expect(this.breadcrumb).toContainText(text);
  }

  async expectToast(message) {
    await expectToast(this.page, message);
  }

  async waitForLoaders() {
    await waitForLoaders(this.page);
  }
}

module.exports = { BasePage };
