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
    await this.page.getByRole('option', { name: jobTitle }).click();
 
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
}
 