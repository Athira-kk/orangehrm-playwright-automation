const { expect } = require('@playwright/test');
const { BasePage } = require('../BasePage');
const { inputByLabel, fillByLabel, selectDropdown, getDropdownValue } = require('../../utils/uiHelpers');

class PersonalDetailsPage extends BasePage {
  static path = (empNumber) => `/web/index.php/pim/viewPersonalDetails/empNumber/${empNumber}`;

  constructor(page) {
    super(page);
    // The page has several forms (personal details, custom fields, attachments); the first is personal details.
    this.form = page.locator('.orangehrm-edit-employee-content form').first();
    this.firstName = this.form.locator('input[name="firstName"]');
    this.middleName = this.form.locator('input[name="middleName"]');
    this.lastName = this.form.locator('input[name="lastName"]');
    this.employeeId = inputByLabel(this.form, 'Employee Id');
    this.otherId = inputByLabel(this.form, 'Other Id');
    this.saveButton = this.form.locator('button[type="submit"]');
    this.profileName = page.locator('.orangehrm-edit-employee-name');
  }

  async goto(empNumber) {
    await this.open(PersonalDetailsPage.path(empNumber));
    await this.waitForFormData();
  }

  /** The form renders empty first and is filled by an API call; wait for real data. */
  async waitForFormData() {
    await expect(this.firstName).not.toHaveValue('');
    await this.waitForLoaders();
  }

  async updateDetails({ middleName, lastName, otherId, nationality, maritalStatus }) {
    await this.waitForFormData();
    if (middleName !== undefined) await this.middleName.fill(middleName);
    if (lastName !== undefined) await this.lastName.fill(lastName);
    if (otherId !== undefined) await fillByLabel(this.form, 'Other Id', otherId);
    if (nationality) await selectDropdown(this.form, 'Nationality', nationality);
    if (maritalStatus) await selectDropdown(this.form, 'Marital Status', maritalStatus);

    await this.saveButton.click();
    await this.expectToast('Successfully Updated');
  }

  async readDetails() {
    await this.waitForFormData();
    return {
      firstName: await this.firstName.inputValue(),
      middleName: await this.middleName.inputValue(),
      lastName: await this.lastName.inputValue(),
      employeeId: await this.employeeId.inputValue(),
      otherId: await this.otherId.inputValue(),
      nationality: await getDropdownValue(this.form, 'Nationality'),
      maritalStatus: await getDropdownValue(this.form, 'Marital Status'),
    };
  }
}

module.exports = { PersonalDetailsPage };
