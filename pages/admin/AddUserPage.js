const { BasePage } = require('../BasePage');
const { fillByLabel, selectDropdown, selectAutocomplete, inputGroup } = require('../../utils/uiHelpers');

/** Admin > User Management > Add User */
class AddUserPage extends BasePage {
  static PATH = '/web/index.php/admin/saveSystemUser';

  constructor(page) {
    super(page);
    this.form = page.locator('form.oxd-form');
    this.saveButton = this.form.locator('button[type="submit"]');
  }

  async goto() {
    await this.open(AddUserPage.PATH);
    await this.expectHeader('Admin');
  }

  /**
   * Create a system user linked to an existing employee.
   * @param {{role:string, status:string, username:string, password:string, employeeSearch:string, employeeName:string}} user
   */
  async createUser({ role, status, username, password, employeeSearch, employeeName }) {
    await selectDropdown(this.form, 'User Role', role);
    await selectAutocomplete(this.form, 'Employee Name', employeeSearch, employeeName);
    await selectDropdown(this.form, 'Status', status);
    await fillByLabel(this.form, 'Username', username);
    await inputGroup(this.form, 'Password').locator('input[type="password"]').fill(password);
    await inputGroup(this.form, 'Confirm Password').locator('input[type="password"]').fill(password);

    await this.saveButton.click();
    await this.expectToast('Successfully Saved');
    await this.page.waitForURL(/\/admin\/viewSystemUsers/);
  }
}

module.exports = { AddUserPage };
