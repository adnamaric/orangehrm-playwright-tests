import { test, expect } from '@playwright/test';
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
    const uniqueName = `Pretraga${Date.now()}`;
    await pimPage.addEmployee(uniqueName, 'Test');

    await pimPage.openPimModule();
    await pimPage.searchEmployee(uniqueName);
    await pimPage.expectResultsFound();
  });

  test('TC-010: Brisanje zaposlenika iz sistema', async ({ page }) => {
    const pimPage = new PimPage(page);

    // Test je namjerno samostalan: kreira svog zaposlenika sa jedinstvenim imenom
    // (umjesto da zavisi od TC-003), kako bi izbjegao "race condition" kada se
    // testovi izvršavaju paralelno u više workera.
    const uniqueName = `ZaBrisanje${Date.now()}`;
	const uniqueId = String(Date.now() % 100000); // novi ID pri svakom pokretanju
    await pimPage.addEmployee(uniqueName, 'Test', uniqueId);


    await pimPage.openPimModule();
    await pimPage.searchEmployee(uniqueName);
    await pimPage.expectResultsFound();
    await pimPage.deleteFirstResult();

    // Potvrda da je zaposlenik zaista obrisan - ponovna pretraga ne smije dati rezultat
    await pimPage.searchEmployee(uniqueName);
    const stillExists = await pimPage.hasResults();
    expect(stillExists, 'Zaposlenik bi trebao biti obrisan i više se ne prikazivati').toBe(false);
  });
});
