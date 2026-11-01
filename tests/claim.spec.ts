import { test } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { PimPage } from '../pages/PimPage';
import { ClaimPage } from '../pages/ClaimPage';
import { testData } from '../fixtures/test-data';
 
// Jedinstveni podaci pri svakom pokretanju (dijeljena demo instanca)
const id = Date.now() % 100000;
const firstName = 'Amira';
const lastName = `Claim${id}`;
const username = `amira.claim.${id}`;
const password = 'Test@12345678!';
 
/** Prijava sa ponovnim pokušajima: demo baza novog korisnika nekad vidi tek nakon nekoliko sekundi. */
async function loginWithRetry(loginPage: LoginPage, page: any, user: string, pass: string) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    await page.context().clearCookies(); // odjavi sesiju prije svakog pokušaja
    await page.waitForTimeout(attempt === 1 ? 3000 : 8000);
    await loginPage.goto('/web/index.php/auth/login');
    await loginPage.login(user, pass);
    try {
      await loginPage.expectLoginSuccess();
      return;
    } catch {
      // nije uspjelo, pokušaj ponovo
    }
  }
  throw new Error(`Prijava korisnika ${user} nije uspjela nakon 4 pokušaja`);
}
 
test('TC-015 Claim: novi zaposlenik predaje zahtjev za smještaj, admin ga vidi u Employee Claims', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const pimPage = new PimPage(page);
  const claimPage = new ClaimPage(page);
 
  // 1. Admin kreira zaposlenika sa login nalogom
  await loginPage.goto('/web/index.php/auth/login');
  await loginPage.login(testData.admin.username, testData.admin.password);
  await loginPage.expectLoginSuccess();
  await pimPage.openPimModule();
  await pimPage.addEmployeeWithLogin(firstName, lastName, username, password, String(id));
  await loginPage.logout();
  await loginPage.expectLoggedOut();
 
  // 2. Zaposlenik predaje zahtjev za smještaj (Accommodation)
  await loginWithRetry(loginPage, page, username, password);
  await claimPage.openClaimModule();
  await claimPage.createClaim('Accommodation', 'United States Dollar', 'Smještaj za službeni put');
  await claimPage.addExpense('Accommodation', new Date(), '300', 'Smještaj u hotelu za službeni put');
  await claimPage.submitClaim();
  await claimPage.openMyClaims();
  await claimPage.expectClaimInMyClaims('Accommodation', 'Submitted');
  await loginPage.logout();
  await loginPage.expectLoggedOut();
 
  // 3. Admin pronalazi zahtjev u Employee Claims
  await loginPage.login(testData.admin.username, testData.admin.password);
  await loginPage.expectLoginSuccess();
  await claimPage.openClaimModule();
  await claimPage.openEmployeeClaims();
  await claimPage.searchEmployeeClaims(`${firstName} ${id}`);
  await claimPage.expectEmployeeClaim('Accommodation', 'Submitted');
 
  // 4. Admin odobrava zahtjev i provjerava novi status
  await claimPage.approveClaim('Accommodation');
  await claimPage.openEmployeeClaims();
  await claimPage.searchEmployeeClaims(`${firstName} ${id}`);
  await claimPage.expectEmployeeClaim('Accommodation', 'Paid');
});
 
