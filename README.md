# OrangeHRM Employee Lifecycle — Playwright + JavaScript

Automated end-to-end coverage of the full employee lifecycle on the
[OrangeHRM demo](https://opensource-demo.orangehrmlive.com/web/index.php/auth/login):
**authentication → employee creation → role-based validation → employee update → employee deletion**.

---

## 1. What is covered

| Area | Spec | Scenarios |
|---|---|---|
| Authentication | `tests/auth/authentication.spec.js` | Valid login, invalid password, unknown user, required-field validation, logout + protected-route redirect |
| Employee lifecycle (E2E) | `tests/employee/employee-lifecycle.spec.js` | 1. Create employee and verify in list → 2. Create an **ESS** login for that employee → 3. Log in as the ESS user and verify restricted menus + blocked direct URLs → 4. Update personal details and verify they persist → 5. Delete employee and verify it's gone |
| Role-based access (Admin) | `tests/rbac/role-based-access.spec.js` | Admin menus visible, User Management reachable, role filter returns only that role |

13 tests in total. The lifecycle runs in **serial mode**: each step builds on the one before. If one fails, the remaining steps are skipped and an `afterAll` hook removes any data left behind through the API.

---

## 2. Setup

**Prerequisites:** Node.js 20+ (LTS recommended), Git.

```bash
git clone https://github.com/Athira-kk/orangehrm-playwright-automation.git
cd orangehrm-playwright-automation
npm install
npx playwright install chromium        # add firefox webkit if you run cross-browser
```

Optional local overrides:

```bash
cp .env.example .env                   # Windows: copy .env.example .env
```

---

## 3. Execution

| Command | What it runs |
|---|---|
| `npm test` | Everything, default env (`demo`), headless |
| `npm run test:headed` | Everything with a visible browser |
| `npm run test:smoke` | `@smoke`: fast critical path (login, logout, create, delete, admin menus) |
| `npm run test:regression` | `@regression`: full suite |
| `npm run test:e2e` | `@e2e`: the employee lifecycle only |
| `npm run test:auth` / `test:employee` / `test:rbac` | One functional area |
| `npm run test:qa` / `test:staging` / `test:demo` | Full suite against a named environment |
| `npm run test:all-browsers` | Chromium + Firefox + WebKit |
| `npm run report` | Open the latest HTML report |
| `npm run clean` | Delete reports, results and saved sessions |

Combine freely with Playwright CLI flags, for example:

```bash
npx cross-env TEST_ENV=qa npx playwright test --grep @smoke --headed
npx playwright test --grep "@employee" --grep-invert "@smoke"
npx playwright test tests/auth --debug
```

---

## 4. Environment-based configuration

```
config/
├── env.config.js        # loads + validates settings, single source of truth
└── env/
    ├── demo.env         # default: public OrangeHRM demo
    ├── qa.env
    └── staging.env
```

- Choose the environment with `TEST_ENV` (default `demo`). An unknown name fails fast and lists the valid ones.
- **Precedence:** shell/CI variables › local `.env` › `config/env/<TEST_ENV>.env`. Real credentials for non-demo environments belong in CI secrets or a local `.env`, never in the repo.
- Tunables: `BASE_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `HEADLESS`, `BROWSERS` (comma list), `WORKERS`, `RETRIES`, `TEST_TIMEOUT`, `EXPECT_TIMEOUT`, `ACTION_TIMEOUT`, `NAVIGATION_TIMEOUT`, `LOG_LEVEL`.
- To add an environment, add `config/env/<name>.env` and run with `TEST_ENV=<name>`.

---

## 5. Reporting & observability

| Output | Location | When |
|---|---|---|
| HTML report (steps, attachments, traces) | `reports/html-report/index.html` | Every run |
| JUnit XML (CI dashboards) | `reports/junit/results.xml` | Every run |
| JSON results | `reports/json/results.json` | Every run |
| Screenshots | `test-results/<test>/` and embedded in HTML report | On failure |
| Videos | `test-results/<test>/` and embedded in HTML report | On failure (also for the secondary ESS browser session) |
| Playwright traces | `test-results/<test>/trace.zip` (`npx playwright show-trace <file>`) | On failure |
| Console log | stdout, `LOG_LEVEL=debug` for detail | Every run |

Tests use `test.step()`, so the HTML report reads as business steps ("create ESS user linked to the employee", "direct URL to Admin > Users is blocked") instead of raw clicks. The report header records the environment and base URL.

### Tagging strategy

Tags use Playwright's native `tag` option, so they show and filter in the HTML report.

| Tag | Meaning | Applied to |
|---|---|---|
| `@smoke` | Critical path, run on every commit | Login, logout, create, delete, admin menus |
| `@regression` | Full suite, run nightly / before release | All tests |
| `@e2e` | Multi-step business flows | Employee lifecycle |
| `@auth` | Authentication | Auth spec |
| `@employee` | PIM employee management | Lifecycle |
| `@rbac` | Role-based access control | Admin RBAC spec and the lifecycle (whole flow, because the ESS checks need the user created earlier) |

Tags are applied at `describe` level wherever tests depend on each other, so a filter never selects a step without its prerequisites.

---

## 6. Project structure

```
orangehrm-playwright-automation/
├── .github/workflows/playwright.yml   # CI: run, upload reports + failure evidence
├── config/                            # environment configuration (see §4)
├── fixtures/
│   └── baseTest.js                    # custom fixtures: page objects, API client, loginAs()
├── pages/                             # Page Object Model
│   ├── BasePage.js                    # shared navigation, header, toast, loaders
│   ├── components/                    # SideMenu, TopBar (shared across pages)
│   ├── LoginPage.js  DashboardPage.js
│   ├── pim/                           # AddEmployeePage, EmployeeListPage, PersonalDetailsPage
│   ├── admin/                         # SystemUsersPage, AddUserPage
│   └── index.js
├── tests/
│   ├── auth/  employee/  rbac/
├── test-data/roles.json               # expected menus per role
├── utils/
│   ├── uiHelpers.js                   # oxd dropdown / autocomplete / labelled input / toast / API-wait helpers
│   ├── dataFactory.js                 # unique test data per run
│   ├── apiClient.js                   # REST client for cleanup
│   └── logger.js
├── global-setup.js                    # log in once as Admin, save session
├── playwright.config.js
└── reports/                           # generated reports (committed sample run)
```

---

## 7. Key design decisions

1. **Page Object Model + component objects.** Every page owns its locators and actions. Shared UI (side menu, top bar) are components composed into `BasePage`, so the role-based tests can ask any page "which menus are visible?".
2. **Custom fixtures instead of `new Page()` in tests.** `fixtures/baseTest.js` injects page objects, an API client and a `loginAs(user, pass)` helper. Specs read as business steps and contain no setup code.
3. **Log in once, reuse the session.** `global-setup.js` logs in as Admin and stores `storageState`. Every test starts authenticated, which removes ~5 s per test and avoids flakiness from repeated logins. Auth tests opt out with an empty `storageState`, and the ESS user gets its own isolated browser context.
4. **Labels, not generated CSS.** OrangeHRM's Vue/oxd markup has few IDs. `uiHelpers.inputGroup(scope, 'Employee Id')` finds fields by their visible label, which is stable and readable. Widget logic (custom select, autocomplete, toast) lives in one helper file.
5. **No fixed sleeps.** Waits use web-first assertions and `waitForApi()`, which pairs an action with the backend response it triggers (for example, Search → `GET /api/v2/pim/employees`). The slow demo autocomplete is wrapped in `expect().toPass()` with retry.
6. **Unique, self-cleaning test data.** `DataFactory` generates unique names, Employee IDs and usernames for each run, so parallel runs and other users on the shared demo never collide. The UI is always what's tested. The API is used only in `afterAll` to clean up after a failed run.
7. **Serial lifecycle, parallel everything else.** The lifecycle is one ordered story (`describe.configure({ mode: 'serial' })`). Independent specs run in parallel across workers. A retry reloads the file in a new worker, which also regenerates the data.
8. **Role validation from both sides.** Admin sees privileged menus. A newly created ESS user doesn't see them, and *direct URLs* to Admin/PIM pages are also blocked, which checks enforcement and not just hidden links. Expected menus per role are kept as data in `test-data/roles.json`.
9. **Fail fast on configuration.** Missing settings or an unknown `TEST_ENV` throw a clear error before any browser opens. A failed global login saves `test-results/global-setup-failure.png`.
10. **CI-ready.** The GitHub Actions workflow runs on push/PR, nightly, or on demand with an env and tag picker. It uploads the HTML report on every run, uploads screenshots, videos and traces on failure, and publishes a JUnit summary.

---

## 8. Build artifacts & reports in this repository

- **Local:** after `npm test`, `reports/` contains the HTML, JUnit and JSON reports. `reports/` is deliberately not gitignored, so a sample run can be committed as part of the submission.
- **CI:** each GitHub Actions run publishes `html-report-<env>-<run>` and, on failure, `test-results-<env>-<run>` (screenshots, videos, traces) under **Actions → run → Artifacts**.

---

## 9. Notes on the public demo

- The demo is shared and reset periodically. Other users may add or delete data, and it can be slow. Timeouts are generous and `RETRIES=1` is set for `demo`.
- The demo Admin password is occasionally changed by other visitors. If global setup fails with *Invalid credentials*, try again later or override `ADMIN_PASSWORD`.
