import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { PimPage } from '../pages/PimPage';
import { testData } from '../fixtures/test-data';

/**
 * Demo test: kreira konkretnog zaposlenika (Adna Marić) sa login nalogom
 * (username: adna.maric), zatim se odjavljuje i provjerava da se novi
 * nalog stvarno može koristiti za prijavu.
 *
 * NAPOMENA: username je namjerno FIKSAN (ne generiše se sa timestamp-om
 * kao u onboarding.spec.ts), zato što je cilj ovog testa da demonstrira
 * konkretan, prepoznatljiv scenario. Posljedica: ako ovaj test pokreneš
 * DRUGI put a da prethodno nisi obrisala nalog "adna.maric" sa demo sajta,
 * prvi test će pasti sa "Username already exists" - to je OČEKIVANO
 * ponašanje (isto pravilo kao za Employee Id), ne greška u testu.
 * Employee Id ipak generišemo jedinstveno (sa timestamp-om) da bar taj dio
 * uvijek prođe bez sukoba.
 */
test.describe.serial('Demo: kreiranje i prijava konkretnog korisnika (Adna Marić)', () => {
  const employeeId = `AM${Date.now()}`;
  const username = 'adna.maric';
  const password = 'Adna123!Pass';

  test('Kreiranje zaposlenika Adna Marić sa login nalogom', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto('/web/index.php/auth/login');
    await loginPage.login(testData.admin.username, testData.admin.password);
    await loginPage.expectLoginSuccess();

    const pimPage = new PimPage(page);
    await pimPage.openPimModule();
    await pimPage.addEmployeeWithLogin('Adna', 'Marić', username, password, employeeId);

    await loginPage.logout();
    await loginPage.expectLoggedOut();
  });

  test('Prijava sa novim nalogom (adna.maric)', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto('/web/index.php/auth/login');
    await loginPage.login(username, password);
    await loginPage.expectLoginSuccess();
  });
});
