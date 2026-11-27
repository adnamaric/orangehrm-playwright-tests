import { test } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { testData } from '../fixtures/test-data';

test.describe('OrangeHRM – Autentifikacija', () => {

  test('TC-001: Uspješna prijava sa validnim podacima @smoke', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto('/web/index.php/auth/login');
    await loginPage.login(testData.admin.username, testData.admin.password);
    await loginPage.expectLoginSuccess();
  });

  test('TC-002: Prijava sa neispravnom lozinkom', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto('/web/index.php/auth/login');
    await loginPage.login(testData.invalidLogin.username, testData.invalidLogin.password);
    await loginPage.expectInvalidCredentials();
  });

  test('TC-009: Odjava iz aplikacije', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto('/web/index.php/auth/login');
    await loginPage.login(testData.admin.username, testData.admin.password);
    await loginPage.expectLoginSuccess();

    await loginPage.logout();
    await loginPage.expectLoggedOut();
  });
  
   test('TC-025: Tabela odlučivanja za prijavu (pogrešan username, lozinka ili oboje)', async ({ page }) => {
    const loginPage = new LoginPage(page);

    const cases = [
      { opis: 'pogrešan username, ispravna lozinka', username: 'AdminPogresan', password: testData.admin.password },
      { opis: 'ispravan username, pogrešna lozinka', username: testData.admin.username, password: 'PogresnaLozinka123' },
      { opis: 'pogrešan username i pogrešna lozinka', username: 'AdminPogresan', password: 'PogresnaLozinka123' },
    ];

    for (const c of cases) {
      await test.step(c.opis, async () => {
        await loginPage.goto('/web/index.php/auth/login');
        await loginPage.login(c.username, c.password);
        await loginPage.expectInvalidCredentials();
      });
    }
  });
});
