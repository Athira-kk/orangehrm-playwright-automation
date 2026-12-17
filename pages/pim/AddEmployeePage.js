const { BasePage } = require('../BasePage');
const { inputByLabel, fillByLabel } = require('../../utils/uiHelpers');

class AddEmployeePage extends BasePage {
  static PATH = '/web/index.php/pim/addEmployee';

  constructor(page) {
    super(page);
    this.form = page.locator('form.oxd-form');
    this.firstName = page.locator('input[name="firstName"]');
    this.middleName = page.locator('input[name="middleName"]');
    this.lastName = page.locator('input[name="lastName"]');
    this.employeeId = inputByLabel(this.form, 'Employee Id');
    this.saveButton = page.locator('button[type="submit"]');
  }

  async goto() {
    await this.open(AddEmployeePage.PATH);
    await this.expectHeader('PIM');
  }

  /**
   * Fill and save the Add Employee form.
   * @returns {Promise<string>} the internal empNumber of the new employee
   */
  async addEmployee({ firstName, middleName, lastName, employeeId }) {
    await this.firstName.fill(firstName);
    if (middleName) await this.middleName.fill(middleName);
    await this.lastName.fill(lastName);
    if (employeeId) await fillByLabel(this.form, 'Employee Id', employeeId);

    await this.saveButton.click();
    await this.expectToast('Successfully Saved');
    await this.page.waitForURL(/\/pim\/viewPersonalDetails\/empNumber\/\d+/);
    return this.page.url().match(/empNumber\/(\d+)/)[1];
  }
}

module.exports = { AddEmployeePage };
