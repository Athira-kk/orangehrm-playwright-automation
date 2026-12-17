const { BasePage } = require('./BasePage');

class LoginPage extends BasePage {
  static PATH = '/web/index.php/auth/login';

  constructor(page) {
    super(page);
    this.username = page.locator('input[name="username"]');
    this.password = page.locator('input[name="password"]');
    this.loginButton = page.locator('button[type="submit"]');
    this.errorAlert = page.locator('.oxd-alert-content-text');
    this.fieldErrors = page.locator('.oxd-input-field-error-message');
  }

  async goto() {
    await this.page.goto(LoginPage.PATH);
    await this.username.waitFor({ state: 'visible' });
  }

  async login(username, password) {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.loginButton.click();
  }
}

module.exports = { LoginPage };
