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
});
