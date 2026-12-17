const { expect } = require('@playwright/test');
const { BasePage } = require('../BasePage');
const { fillByLabel, selectDropdown, waitForApi } = require('../../utils/uiHelpers');

const USERS_API = '/api/v2/admin/users';
const COLUMNS = ['select', 'username', 'userRole', 'employeeName', 'status', 'actions'];

/** Admin > User Management > Users */
class SystemUsersPage extends BasePage {
  static PATH = '/web/index.php/admin/viewSystemUsers';

  constructor(page) {
    super(page);
    this.title = page.locator('h5', { hasText: 'System Users' });
    this.filterForm = page.locator('.oxd-table-filter form');
    this.searchButton = this.filterForm.locator('button[type="submit"]');
    this.addButton = page.locator('.orangehrm-header-container button', { hasText: 'Add' });
    this.rows = page.locator('.oxd-table-body .oxd-table-card');
  }

  async goto() {
    await waitForApi(this.page, USERS_API, () => this.page.goto(SystemUsersPage.PATH));
    await expect(this.title).toBeVisible();
  }

  async searchByUsername(username) {
    await fillByLabel(this.filterForm, 'Username', username);
    // Match on the filter itself: the list also reloads unfiltered after a save.
    await waitForApi(this.page, [USERS_API, `username=${encodeURIComponent(username)}`], () => this.searchButton.click());
    await this.waitForLoaders();
  }

  async searchByRole(role) {
    await selectDropdown(this.filterForm, 'User Role', role);
    await waitForApi(this.page, USERS_API, () => this.searchButton.click());
    await this.waitForLoaders();
  }

  async readRows() {
    const rows = await this.rows.all();
    const data = [];
    for (const row of rows) {
      const cells = await row.locator('.oxd-table-cell').allInnerTexts();
      data.push(Object.fromEntries(COLUMNS.map((key, i) => [key, (cells[i] || '').trim()])));
    }
    return data;
  }
}

module.exports = { SystemUsersPage };
