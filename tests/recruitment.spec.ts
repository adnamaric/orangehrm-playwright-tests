import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { RecruitmentPage } from '../pages/RecruitmentPage';
import { testData } from '../fixtures/test-data';
 
// Testovi su serijski: TC-019 koristi kandidata kojeg je napravio TC-018 (isti worker, isti redoslijed)
test.describe.configure({ mode: 'serial' });
 
// Naziv pozicije iz TC-018, potreban TC-019 da pronađe istog kandidata
let sharedVacancyName = '';
 
test.describe('OrangeHRM – Recruitment', () => {
 
  test('TC-016/TC-017 Recruitment: admin dodaje poziciju i kandidata za tu poziciju', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto('/web/index.php/auth/login');
    await loginPage.login(testData.admin.username, testData.admin.password);
    await loginPage.expectLoginSuccess();
 
    // Jedinstven broj po izvršavanju: koristi se u nazivu pozicije i u emailu kandidata
    const id = Date.now() % 100000;
    const vacancyName = `QA Engineer ${id}`;
    const recruitmentPage = new RecruitmentPage(page);
 
    // TC-016: dodavanje pozicije
    await recruitmentPage.openVacancies();
    await recruitmentPage.addVacancy(vacancyName, 'QA Engineer', 'John', '2', 'Automatski kreirana pozicija (TC-016).');
    await expect(page).toHaveURL(/addJobVacancy\/\d+/);
    await expect(recruitmentPage.vacancyNameInput).toHaveValue(vacancyName);
 
    // TC-017: dodavanje kandidata za upravo dodanu poziciju
    await recruitmentPage.openCandidates();
    await recruitmentPage.addCandidate(
      'Adna',
      'Maric',
      vacancyName,
      `adna${id}@example.com`,
      '38976036646',
      'Playwright, QA'
    );
    await expect(page).toHaveURL(/addCandidate\/\d+/);
  });
 
  test('TC-018 Recruitment: admin pronalazi kandidata i klikne Shortlist', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto('/web/index.php/auth/login');
    await loginPage.login(testData.admin.username, testData.admin.password);
    await loginPage.expectLoginSuccess();
 
    // Priprema: samostalan test, pa sam kreira poziciju i kandidata za nju
    const id = Date.now() % 100000;
    const vacancyName = `QA Engineer ${id}`;
    sharedVacancyName = vacancyName;
    const recruitmentPage = new RecruitmentPage(page);
    await recruitmentPage.openVacancies();
    await recruitmentPage.addVacancy(vacancyName, 'QA Engineer', 'John', '2', 'Pozicija za TC-018.');
    await recruitmentPage.openCandidates();
    await recruitmentPage.addCandidate('Adna', 'Maric', vacancyName, `adna${id}@example.com`, '38976036646', 'Playwright, QA');
 
    // TC-018: Recruitment > Candidates, pronalazi kandidata i otvara njegovu stranicu
    await page.waitForTimeout(2000);
    await recruitmentPage.openCandidates();
    await recruitmentPage.searchCandidatesByVacancy(vacancyName);
    await recruitmentPage.openCandidateFromList(vacancyName);
    await expect(recruitmentPage.candidateStatus('Application Initiated')).toBeVisible({ timeout: 30000 });
 
    // Klik na Shortlist mijenja status kandidata
    await recruitmentPage.shortlistCandidate('Kandidat ispunjava uslove, ide u uži izbor (TC-018).');
    await page.waitForTimeout(2000);
    await expect(recruitmentPage.candidateStatus('Shortlisted')).toBeVisible({ timeout: 60000 });
 
    // Provjera na listi: kandidat za tu poziciju ima status Shortlisted
    await page.waitForTimeout(2000);
    await recruitmentPage.openCandidates();
    await recruitmentPage.searchCandidatesByVacancy(vacancyName);
    await expect(recruitmentPage.candidateRow(vacancyName)).toContainText('Shortlisted', { timeout: 60000 });
 
    // Otvori kandidata iz liste i klikni Schedule Interview
    await recruitmentPage.openCandidateFromList(vacancyName);
    await recruitmentPage.clickScheduleInterview();
    await expect(recruitmentPage.scheduleInterviewHeading).toBeVisible({ timeout: 60000 });
 
    // Popuni formu i snimi: status kandidata postaje Interview Scheduled
    // Datum intervjua: 5 dana od danas, a ako padne u vikend, pomjera se na ponedjeljak (radni dan)
    const interviewDate = new Date();
    interviewDate.setDate(interviewDate.getDate() + 5);
    if (interviewDate.getDay() === 6) interviewDate.setDate(interviewDate.getDate() + 2); // subota -> ponedjeljak
    if (interviewDate.getDay() === 0) interviewDate.setDate(interviewDate.getDate() + 1); // nedjelja -> ponedjeljak
    await recruitmentPage.scheduleInterview('Prvi intervju', 'John', interviewDate, '10:30', 'Intervju zakazan automatski (TC-018).');
    await expect(recruitmentPage.candidateStatus('Interview Scheduled')).toBeVisible({ timeout: 60000 });
  });
 
  test('TC-019 Recruitment: admin pronalazi kandidata i označava interview kao prošao', async ({ page }) => {
    // Kandidat iz TC-018 (isti worker); bez njega se test preskače
    test.skip(!sharedVacancyName, 'TC-018 nije kreirao kandidata');
 
    const loginPage = new LoginPage(page);
    await loginPage.goto('/web/index.php/auth/login');
    await loginPage.login(testData.admin.username, testData.admin.password);
    await loginPage.expectLoginSuccess();
 
    const recruitmentPage = new RecruitmentPage(page);
    await recruitmentPage.openCandidates();
    await recruitmentPage.searchCandidatesByVacancy(sharedVacancyName);
    await expect(recruitmentPage.candidateRow(sharedVacancyName)).toContainText('Interview Scheduled', { timeout: 60000 });
 
    await recruitmentPage.openCandidateFromList(sharedVacancyName);
    await expect(recruitmentPage.candidateStatus('Interview Scheduled')).toBeVisible({ timeout: 30000 });
 
    // Oznaka da je kandidat prošao interview
    await recruitmentPage.markInterviewPassed('Kandidat je uspješno prošao intervju (TC-019).');
    await expect(recruitmentPage.candidateStatus('Interview Passed')).toBeVisible({ timeout: 60000 });
  });
 
  test('TC-020 Recruitment: admin pronalazi kandidata i nudi mu posao (Offer Job)', async ({ page }) => {
    // Kandidat iz TC-018/TC-019 (isti worker); bez njega se test preskače
    test.skip(!sharedVacancyName, 'TC-018 nije kreirao kandidata');
 
    const loginPage = new LoginPage(page);
    await loginPage.goto('/web/index.php/auth/login');
    await loginPage.login(testData.admin.username, testData.admin.password);
    await loginPage.expectLoginSuccess();
 
    const recruitmentPage = new RecruitmentPage(page);
    await recruitmentPage.openCandidates();
    await recruitmentPage.searchCandidatesByVacancy(sharedVacancyName);
    await expect(recruitmentPage.candidateRow(sharedVacancyName)).toContainText('Interview Passed', { timeout: 60000 });
 
    await recruitmentPage.openCandidateFromList(sharedVacancyName);
    await expect(recruitmentPage.candidateStatus('Interview Passed')).toBeVisible({ timeout: 30000 });
 
    // Ponuda posla: status kandidata postaje Job Offered
    await recruitmentPage.offerJob('Kandidatu je ponuđen posao (TC-020).');
    await expect(recruitmentPage.candidateStatus('Job Offered')).toBeVisible({ timeout: 60000 });
  });
 
  test('TC-021 Recruitment: admin pronalazi kandidata i zapošljava ga (Hire)', async ({ page }) => {
    // Kandidat iz TC-018 do TC-020 (isti worker); bez njega se test preskače
    test.skip(!sharedVacancyName, 'TC-018 nije kreirao kandidata');
 
    const loginPage = new LoginPage(page);
    await loginPage.goto('/web/index.php/auth/login');
    await loginPage.login(testData.admin.username, testData.admin.password);
    await loginPage.expectLoginSuccess();
 
    const recruitmentPage = new RecruitmentPage(page);
    await recruitmentPage.openCandidates();
    await recruitmentPage.searchCandidatesByVacancy(sharedVacancyName);
    await expect(recruitmentPage.candidateRow(sharedVacancyName)).toContainText('Job Offered', { timeout: 60000 });
 
    await recruitmentPage.openCandidateFromList(sharedVacancyName);
    await expect(recruitmentPage.candidateStatus('Job Offered')).toBeVisible({ timeout: 30000 });
 
    // Zapošljavanje: status kandidata postaje Hired
    await recruitmentPage.hireCandidate('Kandidat je zaposlen (TC-021).');
    await expect(recruitmentPage.candidateStatus('Hired')).toBeVisible({ timeout: 60000 });
 
    // Provjera na listi: kandidat za tu poziciju ima status Hired
    await page.waitForTimeout(2000);
    await recruitmentPage.openCandidates();
    await recruitmentPage.searchCandidatesByVacancy(sharedVacancyName);
    await expect(recruitmentPage.candidateRow(sharedVacancyName)).toContainText('Hired', { timeout: 60000 });
  });
});
 