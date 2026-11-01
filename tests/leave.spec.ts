import { test } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { LeavePage } from '../pages/LeavePage';
import { testData } from '../fixtures/test-data';
 
test.describe('OrangeHRM – Leave Management', () => {
 
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto('/web/index.php/auth/login');
    await loginPage.login(testData.admin.username, testData.admin.password);
    await loginPage.expectLoginSuccess();
  });
 
  test('TC-007: Podnošenje zahtjeva za godišnji odmor', async ({ page }) => {
    const leavePage = new LeavePage(page);
    await leavePage.ensureLeaveBalance(testData.leaveRequest.type);
    await leavePage.openLeaveModule();
    await leavePage.applyForLeave(
      testData.leaveRequest.type,
      testData.leaveRequest.fromDate,
      testData.leaveRequest.toDate,
      testData.leaveRequest.comment
    );
    await leavePage.expectLeaveApplied();
  });
});
 