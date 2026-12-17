const { expect } = require('@playwright/test');
const { BasePage } = require('../BasePage');
const { fillByLabel, waitForApi } = require('../../utils/uiHelpers');

const EMPLOYEES_API = '/api/v2/pim/employees';
// Column order of the Employee List table
const COLUMNS = ['select', 'id', 'firstMiddleName', 'lastName', 'jobTitle', 'employmentStatus', 'subUnit', 'supervisor', 'actions'];

class EmployeeListPage extends BasePage {
  static PATH = '/web/index.php/pim/viewEmployeeList';

  constructor(page) {
    super(page);
    this.filterForm = page.locator('.oxd-table-filter form');
    this.searchButton = this.filterForm.locator('button[type="submit"]');
    this.resetButton = this.filterForm.locator('button[type="reset"]');
    this.rows = page.locator('.oxd-table-body .oxd-table-card');
    this.noRecords = page.locator('.orangehrm-horizontal-padding span.oxd-text', { hasText: 'No Records Found' });
    this.confirmDeleteButton = page.getByRole('button', { name: /Yes, Delete/ });
  }

  async goto() {
    await waitForApi(this.page, EMPLOYEES_API, () => this.page.goto(EmployeeListPage.PATH));
    await this.expectHeader('PIM');
  }

  async searchByEmployeeId(employeeId) {
    await fillByLabel(this.filterForm, 'Employee Id', employeeId);
    await waitForApi(this.page, EMPLOYEES_API, () => this.searchButton.click());
    await this.waitForLoaders();
  }

  rowByEmployeeId(employeeId) {
    return this.rows.filter({ has: this.page.locator('.oxd-table-cell', { hasText: new RegExp(`^\\s*${employeeId}\\s*$`) }) });
  }

  async readRow(row) {
    const cells = await row.locator('.oxd-table-cell').allInnerTexts();
    return Object.fromEntries(COLUMNS.map((key, i) => [key, (cells[i] || '').trim()]));
  }

  async openEmployee(employeeId) {
    await this.rowByEmployeeId(employeeId).locator('.oxd-table-cell').nth(2).click();
    await this.page.waitForURL(/\/pim\/viewPersonalDetails\/empNumber\/\d+/);
  }

  async deleteEmployee(employeeId) {
    const row = this.rowByEmployeeId(employeeId);
    await expect(row).toHaveCount(1);
    await row.locator('button:has(i.bi-trash)').click();
    await waitForApi(this.page, EMPLOYEES_API, () => this.confirmDeleteButton.click(), 'DELETE');
    await this.expectToast('Successfully Deleted');
  }

  async expectNoRecords() {
    await expect(this.rows).toHaveCount(0);
    await expect(this.noRecords).toBeVisible();
  }
}

module.exports = { EmployeeListPage };
