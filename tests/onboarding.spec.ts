import { test } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { PimPage } from '../pages/PimPage';
import { BuzzPage } from '../pages/BuzzPage';
import { testData } from '../fixtures/test-data';

/**
 * TC-013: Onboarding novog korisnika i interakcija na Buzz feedu
 *
 * VAŽNO: Sve konstante (uniqueId, username, welcomeMessage...) su definisane
 * VAN describe bloka kako bi imale istu vrijednost u oba testa.
 * Ako su unutar describe bloka, Date.now() se poziva DVAPUT (jednom po testu)
 * i drugi test dobija drugačiji uniqueId — pa ne može pronaći objavu
 * kreiranom u prvom testu.
 */

// Generiše se JEDNOM pri učitavanju modula — ista vrijednost u oba testa
const uniqueId = Date.now();
const newEmployeeFirstName = `Nova${uniqueId}`;
const newEmployeeLastName = 'Kolegica';
const newUsername = `novi.user.${uniqueId}`;
const newPassword = 'Test123!Pass';
const welcomeMessage = `Dobrodošli u tim, @${newEmployeeFirstName}! 🎉 Drago nam je što si dio tima!`;
const commentText = `@${newUsername} Hvala svima, jedva čekam da počnemo! 😊`;

test.describe.serial('OrangeHRM – Onboarding novog korisnika (TC-013)', () => {

  test('Korak 1-2: Admin kreira zaposlenika sa login nalogom i welcome objavu', async ({ page }) => {
    // 1. Prijava kao Admin
    const loginPage = new LoginPage(page);
    await loginPage.goto('/web/index.php/auth/login');
    await loginPage.login(testData.admin.username, testData.admin.password);
    await loginPage.expectLoginSuccess();

    // 2. Kreiranje zaposlenika I login naloga u jednom koraku (PIM modul,
    //    prekidač "Create Login Details")
    const pimPage = new PimPage(page);
    await pimPage.openPimModule();
    await pimPage.addEmployeeWithLogin(
      newEmployeeFirstName,
      newEmployeeLastName,
      newUsername,
      newPassword,
      `TC013-${uniqueId}`
    );

    // 3. Objava welcome poruke na Buzz feedu
    const buzzPage = new BuzzPage(page);
    await buzzPage.openBuzz();
    await buzzPage.publishPost(welcomeMessage);

    // 4. Odjava Admin naloga
    await loginPage.logout();
    await loginPage.expectLoggedOut();
  });

  test('Korak 3-5: Novi korisnik se prijavljuje, lajkuje i komentariše objavu', async ({ page }) => {
    // Novi korisnik se prijavljuje sa nalogom kreiranim u prethodnom testu
    const loginPage = new LoginPage(page);
    await loginPage.goto('/web/index.php/auth/login');
    await loginPage.login(newUsername, newPassword);
    await loginPage.expectLoginSuccess();

    const buzzPage = new BuzzPage(page);
    await buzzPage.openBuzz();

    // Pronalazi admin welcome objavu, lajkuje je, pa komentariše ispod
    await buzzPage.expectPostVisible(welcomeMessage);
    await buzzPage.likePost(welcomeMessage);
    await buzzPage.addComment(welcomeMessage, commentText);
    await buzzPage.expectCommentVisible(welcomeMessage, commentText);
  });
});
