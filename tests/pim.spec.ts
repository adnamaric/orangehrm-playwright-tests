import { test } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { PimPage } from '../pages/PimPage';
import { testData } from '../fixtures/test-data';

test.describe('OrangeHRM – PIM modul', () => {

  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto('/web/index.php/auth/login');
    await loginPage.login(testData.admin.username, testData.admin.password);
    await loginPage.expectLoginSuccess();

    const pimPage = new PimPage(page);
    await pimPage.openPimModule();
  });

  test('TC-003: Dodavanje novog zaposlenika u PIM modulu', async ({ page }) => {
    const pimPage = new PimPage(page);
    await pimPage.addEmployee(
      testData.newEmployee.firstName,
      testData.newEmployee.lastName,
      testData.newEmployee.employeeId
    );
  });

  test('TC-004: Pretraga zaposlenika po imenu @smoke', async ({ page }) => {
    const pimPage = new PimPage(page);
    await pimPage.searchEmployee(testData.searchTerm);
    await pimPage.expectResultsFound();
  });

  test('TC-010: Brisanje zaposlenika iz sistema', async ({ page }) => {
    const pimPage = new PimPage(page);
    await pimPage.searchEmployee(testData.newEmployee.firstName);
    await pimPage.expectResultsFound();
    await pimPage.deleteFirstResult();
  });
});
