const { BasePage } = require('./BasePage');

class DashboardPage extends BasePage {
  static PATH = '/web/index.php/dashboard/index';

  constructor(page) {
    super(page);
    this.widgets = page.locator('.orangehrm-dashboard-widget');
  }

  async goto() {
    await this.open(DashboardPage.PATH);
  }

  async expectLoaded() {
    await this.page.waitForURL(/\/dashboard\/index/);
    await this.expectHeader('Dashboard');
  }
}

module.exports = { DashboardPage };
