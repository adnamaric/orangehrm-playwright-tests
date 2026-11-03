import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { RecruitmentPage } from '../pages/RecruitmentPage';
import { testData } from '../fixtures/test-data';
 
test.describe('OrangeHRM – Recruitment', () => {
 
  test('TC-016: Admin dodaje novu radnu poziciju (vacancy)', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto('/web/index.php/auth/login');
    await loginPage.login(testData.admin.username, testData.admin.password);
    await loginPage.expectLoginSuccess();
 
    // Jedinstven naziv po izvršavanju, da se pozicije ne sudaraju na dijeljenoj demo instanci
    const vacancyName = `QA Engineer ${Date.now() % 100000}`;
 
    const recruitmentPage = new RecruitmentPage(page);
    await recruitmentPage.openVacancies();
    await recruitmentPage.addVacancy(vacancyName, 'QA Engineer', 'John', '2', 'Automatski kreirana pozicija (TC-016).');
 
    // Nakon Save aplikacija sama otvara stranicu nove pozicije (addJobVacancy/ID)
    await expect(page).toHaveURL(/addJobVacancy\/\d+/);
    await expect(recruitmentPage.vacancyNameInput).toHaveValue(vacancyName);
  });
});
  