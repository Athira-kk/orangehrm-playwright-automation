// Reusable helpers for OrangeHRM's "oxd" component library. Page objects build on these,
// so a change in how a widget renders is fixed in one place.
const { expect } = require('@playwright/test');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const exact = (text) => new RegExp(`^\\s*${escapeRegex(text)}\\s*$`);
const pageOf = (scope) => (typeof scope.page === 'function' ? scope.page() : scope);

/** The form group (label + control) whose label text matches exactly. */
function inputGroup(scope, label) {
  return scope.locator('.oxd-input-group').filter({ has: pageOf(scope).locator('label', { hasText: exact(label) }) });
}

/** The text input inside a labelled form group. */
function inputByLabel(scope, label) {
  return inputGroup(scope, label).locator('input').first();
}

/** Clear and type into a labelled input. */
async function fillByLabel(scope, label, value) {
  const input = inputByLabel(scope, label);
  await input.click();
  await input.fill('');
  await input.fill(String(value));
}

/** Pick an option in an oxd select dropdown, then confirm it took. */
async function selectDropdown(scope, label, option) {
  const group = inputGroup(scope, label);
  await group.locator('.oxd-select-text').click();
  await pageOf(scope).locator('.oxd-select-dropdown .oxd-select-option').filter({ hasText: exact(option) }).first().click();
  await expect(group.locator('.oxd-select-text-input')).toHaveText(option);
}

/** Read the displayed value of an oxd select dropdown. */
async function getDropdownValue(scope, label) {
  return (await inputGroup(scope, label).locator('.oxd-select-text-input').innerText()).trim();
}

/**
 * Type into an oxd autocomplete and pick the matching suggestion.
 * The demo site's suggestion API can be slow, so the whole type-and-pick is retried.
 */
async function selectAutocomplete(scope, label, searchText, optionText = searchText) {
  const page = pageOf(scope);
  const input = inputByLabel(scope, label);
  const option = page.locator('.oxd-autocomplete-dropdown .oxd-autocomplete-option').filter({ hasText: optionText }).first();

  await expect(async () => {
    await input.fill('');
    await input.pressSequentially(searchText, { delay: 60 });
    await option.waitFor({ state: 'visible', timeout: 10_000 });
    await option.click();
  }).toPass({ timeout: 60_000, intervals: [1_000, 2_000, 3_000] });
}

/** Assert a success/info toast with the given message. */
async function expectToast(page, message) {
  await expect(page.locator('.oxd-toast').filter({ hasText: message }).first()).toBeVisible();
}

/** Wait until OrangeHRM's loading spinners are gone. */
async function waitForLoaders(page) {
  await page.locator('.oxd-loading-spinner, .oxd-form-loader').first().waitFor({ state: 'hidden' }).catch(() => {});
}

/**
 * Run an action and wait for the matching API response (more reliable than fixed waits).
 * `urlParts` is a string or an array of strings that must all appear in the URL, e.g.
 * ['/api/v2/admin/users', 'username=jdoe'] so a background reload of the same endpoint isn't mistaken
 * for the response to this action.
 */
async function waitForApi(page, urlParts, action, method = 'GET') {
  const parts = [].concat(urlParts);
  const [response] = await Promise.all([
    page.waitForResponse((r) => parts.every((p) => r.url().includes(p)) && r.request().method() === method),
    action(),
  ]);
  return response;
}

module.exports = {
  exact,
  inputGroup,
  inputByLabel,
  fillByLabel,
  selectDropdown,
  getDropdownValue,
  selectAutocomplete,
  expectToast,
  waitForLoaders,
  waitForApi,
};
