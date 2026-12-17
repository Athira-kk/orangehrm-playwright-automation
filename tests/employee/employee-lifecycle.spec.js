const { test, expect } = require('../../fixtures/baseTest');
const { DataFactory } = require('../../utils/dataFactory');
const { OrangeHrmApi } = require('../../utils/apiClient');
const env = require('../../config/env.config');
const roles = require('../../test-data/roles.json');
const logger = require('../../utils/logger');

/**
 * Full employee lifecycle as one ordered story:
 *   create -> give ESS login -> validate ESS role restrictions -> update -> delete
 * Runs in serial mode: each step depends on the previous one, and if one fails the rest are skipped
 * (a retry regenerates the data, because the file is reloaded in a fresh worker).
 */
test.describe('Employee lifecycle', { tag: ['@e2e', '@employee', '@rbac', '@regression'] }, () => {
  test.describe.configure({ mode: 'serial' });

  const employee = DataFactory.employee();
  const essUser = DataFactory.systemUser({ role: 'ESS' });
  const update = DataFactory.employeeUpdate();
  const fullName = () => `${employee.firstName} ${employee.lastName}`;

  test.beforeAll(() => {
    logger.info(`Lifecycle data: ${JSON.stringify({ employee, username: essUser.username })}`);
  });

  test('1. create a new employee', { tag: '@smoke' }, async ({ addEmployeePage, personalDetailsPage, employeeListPage }) => {
    await test.step('add employee from PIM', async () => {
      await addEmployeePage.goto();
      employee.empNumber = await addEmployeePage.addEmployee(employee);
    });

    await test.step('personal details show the saved values', async () => {
      await personalDetailsPage.waitForFormData();
      await expect(personalDetailsPage.firstName).toHaveValue(employee.firstName);
      await expect(personalDetailsPage.lastName).toHaveValue(employee.lastName);
      await expect(personalDetailsPage.employeeId).toHaveValue(employee.employeeId);
    });

    await test.step('employee is searchable in the employee list', async () => {
      await employeeListPage.goto();
      await employeeListPage.searchByEmployeeId(employee.employeeId);
      const row = employeeListPage.rowByEmployeeId(employee.employeeId);
      await expect(row).toHaveCount(1);

      const data = await employeeListPage.readRow(row);
      expect(data.firstMiddleName).toContain(employee.firstName);
      expect(data.lastName).toBe(employee.lastName);
    });
  });

  test('2. assign an ESS login to the employee', async ({ addUserPage, systemUsersPage }) => {
    await test.step('create ESS user linked to the employee', async () => {
      await addUserPage.goto();
      await addUserPage.createUser({
        ...essUser,
        employeeSearch: employee.firstName,
        employeeName: fullName(),
      });
    });

    await test.step('user is listed with the ESS role', async () => {
      await systemUsersPage.searchByUsername(essUser.username);
      const users = await systemUsersPage.readRows();
      expect(users).toHaveLength(1);
      expect(users[0]).toMatchObject({ username: essUser.username, userRole: 'ESS', status: 'Enabled' });
      expect(users[0].employeeName).toContain(employee.firstName);
    });
  });

  test('3. ESS user only gets employee-level access', async ({ loginAs }) => {
    const { page, dashboardPage } = await loginAs(essUser.username, essUser.password);

    await test.step('ESS user can log in', async () => {
      await dashboardPage.expectLoaded();
      await expect(dashboardPage.topBar.userName).toContainText(employee.firstName);
    });

    await test.step('privileged menus are hidden, self-service menus visible', async () => {
      await dashboardPage.sideMenu.expectVisible(roles.ESS.visibleMenus);
      await dashboardPage.sideMenu.expectHidden(roles.ESS.hiddenMenus);
    });

    await test.step('direct URL to Admin > Users is blocked', async () => {
      await page.goto('/web/index.php/admin/viewSystemUsers');
      await page.waitForLoadState('networkidle').catch(() => {});
      await expect(page.locator('h5', { hasText: 'System Users' })).toHaveCount(0);
      await expect(page.locator('.orangehrm-header-container button', { hasText: 'Add' })).toHaveCount(0);
    });

    await test.step('direct URL to PIM > Add Employee is blocked', async () => {
      await page.goto('/web/index.php/pim/addEmployee');
      await page.waitForLoadState('networkidle').catch(() => {});
      await expect(page.locator('input[name="firstName"]')).toHaveCount(0);
    });
  });

  test('4. update employee personal details', async ({ personalDetailsPage, employeeListPage, page }) => {
    await test.step('edit and save personal details', async () => {
      await personalDetailsPage.goto(employee.empNumber);
      await personalDetailsPage.updateDetails(update);
    });

    await test.step('changes persist after reload', async () => {
      await page.reload();
      const details = await personalDetailsPage.readDetails();
      expect(details).toMatchObject({
        firstName: employee.firstName,
        middleName: update.middleName,
        lastName: update.lastName,
        employeeId: employee.employeeId,
        otherId: update.otherId,
        nationality: update.nationality,
        maritalStatus: update.maritalStatus,
      });
    });

    await test.step('employee list reflects the new name', async () => {
      await employeeListPage.goto();
      await employeeListPage.searchByEmployeeId(employee.employeeId);
      const data = await employeeListPage.readRow(employeeListPage.rowByEmployeeId(employee.employeeId));
      expect(data.firstMiddleName).toContain(update.middleName);
      expect(data.lastName).toBe(update.lastName);
    });
    employee.lastName = update.lastName;
  });

  test('5. delete the employee', { tag: '@smoke' }, async ({ employeeListPage }) => {
    await test.step('delete from the employee list', async () => {
      await employeeListPage.goto();
      await employeeListPage.searchByEmployeeId(employee.employeeId);
      await employeeListPage.deleteEmployee(employee.employeeId);
    });

    await test.step('employee can no longer be found', async () => {
      await employeeListPage.goto();
      await employeeListPage.searchByEmployeeId(employee.employeeId);
      await employeeListPage.expectNoRecords();
    });
    employee.deleted = true;
  });

  // Safety net: if any step failed, remove what was created so the shared instance stays clean.
  test.afterAll(async ({ browser }) => {
    if (employee.deleted) return;
    const context = await browser.newContext({ baseURL: env.baseURL, storageState: env.adminStorageState });
    await new OrangeHrmApi(context.request).cleanup({ employeeId: employee.employeeId, username: essUser.username });
    await context.close();
  });
});
