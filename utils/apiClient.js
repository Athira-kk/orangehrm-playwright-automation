// Thin wrapper over OrangeHRM's internal REST API (/api/v2), authenticated by the same
// session cookie as the browser. Used for test-data cleanup, never for the assertions themselves,
// so the UI is always what gets tested.
const logger = require('./logger');

const API = '/web/index.php/api/v2';

class OrangeHrmApi {
  /** @param {import('@playwright/test').APIRequestContext} request */
  constructor(request) {
    this.request = request;
  }

  async findEmployeeByEmployeeId(employeeId) {
    const res = await this.request.get(`${API}/pim/employees`, {
      params: { limit: 50, offset: 0, nameOrId: employeeId, includeEmployees: 'onlyCurrent' },
    });
    if (!res.ok()) return null;
    const body = await res.json();
    return (body.data || []).find((e) => e.employeeId === employeeId) || null;
  }

  async deleteEmployees(empNumbers) {
    const res = await this.request.delete(`${API}/pim/employees`, { data: { ids: empNumbers } });
    logger.debug(`DELETE employees ${empNumbers} -> ${res.status()}`);
    return res.ok();
  }

  async findUserByUsername(username) {
    const res = await this.request.get(`${API}/admin/users`, { params: { limit: 50, offset: 0, username } });
    if (!res.ok()) return null;
    const body = await res.json();
    return (body.data || []).find((u) => u.userName === username) || null;
  }

  async deleteUsers(userIds) {
    const res = await this.request.delete(`${API}/admin/users`, { data: { ids: userIds } });
    logger.debug(`DELETE users ${userIds} -> ${res.status()}`);
    return res.ok();
  }

  /** Best-effort removal of anything a failed run left behind. Never throws. */
  async cleanup({ employeeId, username } = {}) {
    try {
      if (username) {
        const user = await this.findUserByUsername(username);
        if (user) await this.deleteUsers([user.id]);
      }
      if (employeeId) {
        const employee = await this.findEmployeeByEmployeeId(employeeId);
        if (employee) await this.deleteEmployees([employee.empNumber]);
      }
    } catch (error) {
      logger.warn(`Cleanup skipped: ${error.message}`);
    }
  }
}

module.exports = { OrangeHrmApi };
