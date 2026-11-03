import { Page, Locator } from '@playwright/test';
import { BasePage } from './BasePage';
 
/**
 * RecruitmentPage - Page Object klasa za Recruitment > Vacancies (TC-016).
 * Admin dodaje novu radnu poziciju (vacancy) i provjerava da je sačuvana.
 */
export class RecruitmentPage extends BasePage {
  readonly recruitmentMenuLink: Locator;
  readonly addButton: Locator;
  readonly vacancyNameInput: Locator;
  readonly descriptionInput: Locator;
  readonly hiringManagerInput: Locator;
  readonly positionsInput: Locator;
  readonly saveButton: Locator;
  readonly successToast: Locator;
 
  constructor(page: Page) {
    super(page);
    this.recruitmentMenuLink = page.getByRole('link', { name: 'Recruitment' });
    this.addButton = page.getByRole('button', { name: 'Add' });
    this.vacancyNameInput = this.groupByLabel('Vacancy Name').locator('input');
    this.descriptionInput = page.getByPlaceholder('Type description here');
    this.hiringManagerInput = page.getByPlaceholder('Type for hints...');
    this.positionsInput = this.groupByLabel('Number of Positions').locator('input');
    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.successToast = page.locator('.oxd-toast-content');
  }
 
  /** Polje forme pronalazi po labeli (OrangeHRM nema stabilne ID-jeve). */
  private groupByLabel(label: string): Locator {
    return this.page
      .locator('.oxd-input-group')
      .filter({ has: this.page.getByText(label, { exact: true }) });
  }
 
  /** Kratka pauza da se tok može pratiti (npr. na odbrani). */
  private async pause(ms = 1500) {
    await this.page.waitForTimeout(ms);
  }
 
  async openVacancies() {
    await this.recruitmentMenuLink.click();
    await this.page.locator('.oxd-topbar-body-nav-tab-item', { hasText: 'Vacancies' }).click();
    await this.page.waitForLoadState('networkidle');
  }
 
  async addVacancy(name: string, jobTitle: string, hiringManager: string, positions: string, description: string) {
    await this.addButton.click();
    await this.vacancyNameInput.waitFor({ state: 'visible', timeout: 30000 });
    await this.vacancyNameInput.fill(name);
 
    // Job Title je padajuća lista
    await this.groupByLabel('Job Title').locator('.oxd-select-text').click();
    await this.page.getByRole('option', { name: jobTitle, exact: true }).click();
 
    await this.descriptionInput.fill(description);
 
    // Hiring Manager je autocomplete: unos slovo po slovo i izbor stvarnog prijedloga
    await this.hiringManagerInput.click();
    await this.hiringManagerInput.pressSequentially(hiringManager, { delay: 80 });
    const option = this.page
      .locator('.oxd-autocomplete-option')
      .filter({ hasNotText: /Searching|No Records/i })
      .first();
    await option.waitFor({ state: 'visible', timeout: 20000 });
    await option.click();
 
    await this.positionsInput.fill(positions);
    await this.saveButton.click();
    // Nakon snimanja aplikacija sama otvara stranicu nove pozicije (addJobVacancy/ID)
    await this.page.waitForURL(/addJobVacancy\/\d+/, { timeout: 60000 });
    await this.vacancyNameInput.waitFor({ state: 'visible', timeout: 60000 });
  }
 
  /** Otvara Recruitment > Candidates (viewCandidates). */
  async openCandidates() {
    await this.page.goto('/web/index.php/recruitment/viewCandidates');
    await this.addButton.waitFor({ state: 'visible', timeout: 60000 });
  }
 
  /**
   * Dodaje kandidata za zadanu poziciju (TC-017).
   * @param vacancyName - naziv pozicije (mora postojati u padajućoj listi Vacancy)
   */
  async addCandidate(
    firstName: string,
    lastName: string,
    vacancyName: string,
    email: string,
    phone: string,
    keywords: string
  ) {
    await this.addButton.click();
    await this.page.getByPlaceholder('First Name').waitFor({ state: 'visible', timeout: 30000 });
    await this.pause();
    await this.page.getByPlaceholder('First Name').fill(firstName);
    await this.page.getByPlaceholder('Last Name').fill(lastName);
 
    await this.pause();
    await this.groupByLabel('Vacancy').locator('.oxd-select-text').click();
    await this.page.getByRole('option', { name: vacancyName, exact: true }).click();
    await this.pause();
 
    await this.groupByLabel('Email').locator('input').fill(email);
    await this.groupByLabel('Contact Number').locator('input').fill(phone);
    await this.page.getByPlaceholder(/Enter comma/).fill(keywords);
 
    await this.pause();
    await this.saveButton.click();
    // Nakon snimanja aplikacija otvara stranicu kandidata (addCandidate/ID)
    await this.page.waitForURL(/addCandidate\/\d+/, { timeout: 60000 });
  }
 
  /** Na listi kandidata filtrira po poziciji (Vacancy) i klikne Search. */
  async searchCandidatesByVacancy(vacancyName: string) {
    await this.groupByLabel('Vacancy').locator('.oxd-select-text').click();
    await this.page.getByRole('option', { name: vacancyName, exact: true }).click();
    await this.page.getByRole('button', { name: 'Search' }).click();
    await this.page.locator('.oxd-table-body').waitFor({ state: 'visible', timeout: 60000 });
  }
 
  /** Otvara stranicu kandidata (Application Stage) iz reda koji sadrži naziv pozicije. */
  async openCandidateFromList(vacancyName: string) {
    const row = this.page.locator('.oxd-table-body .oxd-table-card', { hasText: vacancyName }).first();
    await row.waitFor({ state: 'visible', timeout: 60000 });
    await row.locator('.bi-eye-fill').click();
    await this.page.waitForURL(/addCandidate\/\d+/, { timeout: 60000 });
  }
 
  /** Klikne Shortlist, upiše bilješku i klikne Save na formi Shortlist Candidate (TC-018). */
  async shortlistCandidate(note: string) {
    await this.pause();
    await this.page.getByRole('button', { name: 'Shortlist' }).click();
    // Ne čeka se tačan URL forme, nego da se pojavi polje za bilješku
    const notes = this.page.getByPlaceholder('Type here');
    await notes.waitFor({ state: 'visible', timeout: 60000 });
    await this.pause();
    await notes.fill(note);
    await this.pause();
    await this.saveButton.click();
    await this.pause(2000);
  }
 
  /** Status kandidata u Application Stage (kontejner orangehrm-recruitment-status). */
  candidateStatus(status: string): Locator {
    return this.page.locator('.orangehrm-recruitment-status', { hasText: status });
  }
 
  /** Red kandidata u tabeli Candidates koji sadrži naziv pozicije (sadrži i kolonu Status). */
  candidateRow(vacancyName: string): Locator {
    return this.page.locator('.oxd-table-body .oxd-table-card', { hasText: vacancyName }).first();
  }
 
  /** Na stranici kandidata sa statusom Shortlisted klikne Schedule Interview. */
  async clickScheduleInterview() {
    await this.pause();
    await this.page.getByRole('button', { name: 'Schedule Interview' }).click();
  }
 
  /** Naslov forme koja se otvori nakon klika na Schedule Interview. */
  get scheduleInterviewHeading(): Locator {
    return this.page.getByRole('heading', { name: 'Schedule Interview' });
  }
 
  /**
   * Popunjava formu Schedule Interview i snima je (TC-018).
   * @param time - vrijeme u formatu hh:mm (npr. '10:30')
   */
  async scheduleInterview(title: string, interviewer: string, date: Date, time: string, note: string) {
    await this.groupByLabel('Interview Title').locator('input').fill(title);
    await this.pause();
 
    // Interviewer je autocomplete: unos slovo po slovo i izbor stvarnog prijedloga
    const interviewerInput = this.page.getByPlaceholder('Type for hints...');
    await interviewerInput.click();
    await interviewerInput.pressSequentially(interviewer, { delay: 80 });
    const option = this.page
      .locator('.oxd-autocomplete-option')
      .filter({ hasNotText: /Searching|No Records/i })
      .first();
    await option.waitFor({ state: 'visible', timeout: 20000 });
    await option.click();
    await this.pause();
 
    // Format datuma se očitava iz placeholder-a polja (demo koristi yyyy-dd-mm)
    const dateInput = this.groupByLabel('Date').locator('input');
    const placeholder = (await dateInput.getAttribute('placeholder')) ?? 'yyyy-mm-dd';
    const yyyy = String(date.getFullYear());
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    await dateInput.fill(/yyyy-dd-mm/i.test(placeholder) ? `${yyyy}-${dd}-${mm}` : `${yyyy}-${mm}-${dd}`);
    await this.page.keyboard.press('Escape');
 
    await this.groupByLabel('Time').locator('input').first().fill(time);
    await this.pause();
    await this.page.getByPlaceholder('Type here').fill(note);
    await this.pause();
    await this.saveButton.click();
  }
 
  /** Na stranici kandidata sa statusom Interview Scheduled klikne Mark Interview Passed, upiše bilješku i snimi (TC-019). */
  async markInterviewPassed(note: string) {
    await this.pause();
    await this.page.getByRole('button', { name: 'Mark Interview Passed' }).click();
    const notes = this.page.getByPlaceholder('Type here');
    await notes.waitFor({ state: 'visible', timeout: 60000 });
    await this.pause();
    await notes.fill(note);
    await this.pause();
    await this.saveButton.click();
    await this.pause(2000);
  }
 
  /** Na stranici kandidata sa statusom Interview Passed klikne Offer Job, upiše bilješku i snimi (TC-020). */
  async offerJob(note: string) {
    await this.pause();
    await this.page.getByRole('button', { name: 'Offer Job' }).click();
    const notes = this.page.getByPlaceholder('Type here');
    await notes.waitFor({ state: 'visible', timeout: 60000 });
    await this.pause();
    await notes.fill(note);
    await this.pause();
    await this.saveButton.click();
    await this.pause(2000);
  }
 
  /** Na stranici kandidata sa statusom Job Offered klikne Hire, upiše bilješku i snimi (TC-021). */
  async hireCandidate(note: string) {
    await this.pause();
    await this.page.getByRole('button', { name: 'Hire', exact: true }).click();
    const notes = this.page.getByPlaceholder('Type here');
    await notes.waitFor({ state: 'visible', timeout: 60000 });
    await this.pause();
    await notes.fill(note);
    await this.pause();
    await this.saveButton.click();
    await this.pause(2000);
  }
}
 
