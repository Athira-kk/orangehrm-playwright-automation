const { test, expect } = require('../../fixtures/baseTest');
const roles = require('../../test-data/roles.json');

// Admin-side role checks. The ESS-side checks run inside the employee lifecycle,
// against a user created for that purpose.
test.describe('Role-based access: Admin', { tag: ['@rbac', '@regression'] }, () => {
  test('admin sees all privileged menus', { tag: '@smoke' }, async ({ dashboardPage }) => {
    await dashboardPage.goto();
    await dashboardPage.sideMenu.expectVisible(roles.Admin.visibleMenus);
  });

  test('admin can open User Management', async ({ systemUsersPage }) => {
    await systemUsersPage.goto();
    await systemUsersPage.expectHeader('Admin');
    await expect(systemUsersPage.addButton).toBeVisible();
  });

  test('filtering users by role returns only that role', async ({ systemUsersPage }) => {
    await systemUsersPage.goto();
    await systemUsersPage.searchByRole('Admin');

    const users = await systemUsersPage.readRows();
    expect(users.length).toBeGreaterThan(0);
    for (const user of users) expect(user.userRole).toBe('Admin');
  });
});
