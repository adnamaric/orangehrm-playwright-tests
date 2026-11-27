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
  
  // ---- Analiza graničnih vrijednosti (forma Add Employee) ----
  // message = očekivana poruka greške; null = vrijednost mora biti prihvaćena
  type Boundary = { length: number; message: RegExp | null };
  const anyLengthError = /Should (not exceed|have at least)/i;

  async function expectBoundaries(
    pimPage: PimPage, input: Locator, cases: Boundary[], charFor: (n: number) => string
  ) {
    for (const { length, message } of cases) {
      await pimPage.fillAndBlur(input, charFor(length));
      const error = pimPage.fieldError(input);
      if (message === null) {
        await expect(error.filter({ hasText: anyLengthError }),
          `${length} znakova treba biti prihvaćeno`).toHaveCount(0);
      } else {
        await expect(error.filter({ hasText: message }),
          `${length} znakova treba biti odbijeno`).toBeVisible();
      }
    }
  }

  test('TC-022: Granična dužina imena i prezimena (30 i 31 znak)', async ({ page }) => {
    const pimPage = new PimPage(page);
    await pimPage.openAddEmployeeForm();
    const cases: Boundary[] = [
      { length: 1, message: null },
      { length: 30, message: null },
      { length: 31, message: /Should not exceed 30 characters/i },
    ];
    await expectBoundaries(pimPage, pimPage.firstNameInput, cases, n => 'A'.repeat(n));
    await expectBoundaries(pimPage, pimPage.lastNameInput, cases, n => 'A'.repeat(n));
  });

  test('TC-023: Granična dužina Employee Id (10 i 11 znakova)', async ({ page }) => {
    const pimPage = new PimPage(page);
    await pimPage.openAddEmployeeForm();
    await expectBoundaries(pimPage, pimPage.employeeIdInput, [
      { length: 10, message: null },
      { length: 11, message: /Should not exceed 10 characters/i },
    ], n => '1'.repeat(n));
  });

  test('TC-024: Granične dužine korisničkog imena i lozinke', async ({ page }) => {
    const pimPage = new PimPage(page);
    await pimPage.openAddEmployeeForm();
    const { username, password } = await pimPage.openLoginDetails();
    const anyLengthError = /(not exceed|at least)/i;

    // jedinstveno korisničko ime da provjera "Already exists" ne smeta
    const unique = 'u' + Math.random().toString(36).slice(2) + Date.now() + 'x'.repeat(60);
    await expectBoundaries(pimPage, username, [
      { length: 4, message: /at least 5 characters/i },
      { length: 5, message: null },
      { length: 40, message: null },
      { length: 41, message: /Should not exceed 40 characters/i },
    ], n => unique.slice(0, n));

    await expectBoundaries(pimPage, password, [
      { length: 6, message: /Should have at least 7 characters/i },
      { length: 7, message: null },
      { length: 64, message: null },
      { length: 65, message: /Should not exceed 64 characters/i },
    ], n => 'a'.repeat(n));
  });
  
   test('TC-026: Ime sa specijalnim znakovima i razmacima (pogađanje grešaka)', async ({ page }) => {
    const pimPage = new PimPage(page);

    // apostrof, crtica, razmak i dijakritici u jednom imenu
    const firstName = `Ana Marija-D'Arc${Date.now()}`;
    const lastName = 'Šimić-Đurić';
    await pimPage.addEmployee(firstName, lastName);

    await pimPage.openPimModule();
    await pimPage.searchEmployee(firstName);
    await pimPage.expectResultsFound();
  });
});
