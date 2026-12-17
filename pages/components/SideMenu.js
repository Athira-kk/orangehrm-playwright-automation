const { expect } = require('@playwright/test');

/** Left navigation menu. Its contents depend on the logged-in user's role. */
class SideMenu {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.container = page.locator('aside nav.oxd-navbar-nav');
  }

  item(name) {
    return this.container.locator('a.oxd-main-menu-item').filter({ hasText: new RegExp(`^\\s*${name}\\s*$`) });
  }

  async goTo(name) {
    await this.item(name).click();
  }

  async visibleItems() {
    await expect(this.container).toBeVisible();
    return (await this.container.locator('a.oxd-main-menu-item').allInnerTexts()).map((t) => t.trim());
  }

  async expectVisible(names) {
    for (const name of names) await expect(this.item(name), `menu "${name}" should be visible`).toBeVisible();
  }

  async expectHidden(names) {
    for (const name of names) await expect(this.item(name), `menu "${name}" should be hidden`).toHaveCount(0);
  }
}

module.exports = { SideMenu };
