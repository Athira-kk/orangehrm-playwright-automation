/** Header bar with the user dropdown (profile name, logout). */
class TopBar {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.userDropdown = page.locator('.oxd-userdropdown-tab');
    this.userName = page.locator('.oxd-userdropdown-name');
    this.logoutLink = page.locator('a[href*="/auth/logout"]');
  }

  async logout() {
    await this.userDropdown.click();
    await this.logoutLink.click();
    await this.page.waitForURL(/\/auth\/login/);
  }
}

module.exports = { TopBar };
