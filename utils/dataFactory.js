// Generates unique test data per run, so tests never collide on the shared demo instance
// and can be re-run (or retried) without manual cleanup.
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

const randomLetters = (length) =>
  Array.from({ length }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// OrangeHRM limits Employee Id to 10 characters.
const uniqueEmployeeId = () => `${String(Date.now()).slice(-7)}${randomInt(100, 999)}`;

const DataFactory = {
  employee(overrides = {}) {
    const tag = randomLetters(5);
    return {
      firstName: `Kk${capitalize(tag)}`,
      lastName: `Auto${capitalize(randomLetters(4))}`,
      employeeId: uniqueEmployeeId(),
      ...overrides,
    };
  },

  employeeUpdate(overrides = {}) {
    return {
      middleName: `Mid${capitalize(randomLetters(3))}`,
      lastName: `Updated${capitalize(randomLetters(4))}`,
      otherId: `OID${randomInt(10000, 99999)}`,
      nationality: 'Indian',
      maritalStatus: 'Married',
      ...overrides,
    };
  },

  systemUser(overrides = {}) {
    return {
      role: 'ESS',
      status: 'Enabled',
      username: `kk_ess_${randomLetters(6)}`,
      // Meets OrangeHRM password policy: >= 8 chars, upper, lower, number, special.
      password: `Kk@${randomLetters(4)}${randomInt(1000, 9999)}`,
      ...overrides,
    };
  },

  randomLetters,
  uniqueEmployeeId,
};

module.exports = { DataFactory };
