import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * TimesheetPage - Page Object klasa za Time > Timesheets modul.
 *
 * Flow (Admin pogled):
 *  1. Navigira na Time modul
 *  2. Upiše ime zaposlenika → View
 *  3. Klikne Edit na postojećem timesheetu
 *  4. Odabere Project (autocomplete) i Activity (dropdown)
 *  5. Unese sate po danima (Mon-Sun)
 *  6. Save
 */
export class TimesheetPage extends BasePage {
  readonly timeMenuLink: Locator;
  readonly employeeNameInput: Locator;
  readonly viewButton: Locator;
  readonly editButton: Locator;
  readonly saveButton: Locator;
  readonly projectInput: Locator;
  readonly activityDropdown: Locator;

  readonly createTimesheetButton: Locator;

  constructor(page: Page) {
    super(page);
    this.timeMenuLink = page.getByRole('link', { name: 'Time' });
    this.employeeNameInput = page.getByPlaceholder('Type for hints...');
    this.viewButton = page.locator('button[type="submit"].oxd-button--secondary', { hasText: 'View' });
    this.editButton = page.locator('button[type="button"].oxd-button--ghost', { hasText: 'Edit' });
    this.saveButton = page.locator('button[type="submit"]', { hasText: 'Save' });
    this.createTimesheetButton = page.locator('button[type="button"].oxd-button--secondary', { hasText: 'Create Timesheet' });
    this.projectInput = page.locator('.orangehrm-timesheet-table input[placeholder="Type for hints..."]');
    this.activityDropdown = page.locator('.orangehrm-timesheet-table .oxd-select-text').first();
  }

  async openTimeModule() {
    await this.timeMenuLink.waitFor({ state: 'visible', timeout: 30000 });
    await this.timeMenuLink.click();
    await this.page.waitForLoadState('domcontentloaded');
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Traži zaposlenika po imenu i otvara njegov timesheet.
   */
  async viewEmployeeTimesheet(employeeFirstName: string, employeeLastName: string, employeeId: string) {
    await this.employeeNameInput.waitFor({ state: 'visible', timeout: 15000 });
    await this.employeeNameInput.click();

    // Tipkaj ime pa pauziraj da Vue stigne poslati API zahtjev i prikazati listu
    await this.employeeNameInput.pressSequentially(employeeFirstName, { delay: 80 });
    await this.page.waitForTimeout(1500);

    // Tipkaj razmak + ID
    await this.employeeNameInput.pressSequentially(` ${employeeId}`, { delay: 80 });
    await this.page.waitForTimeout(1500);

    // Sačekaj da se lista pojavi
    const options = this.page.locator('.oxd-autocomplete-option');
    await options.first().waitFor({ state: 'visible', timeout: 15000 });
    await options.first().click();

    await this.viewButton.click();
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Klikne Create Timesheet (ako timesheet ne postoji) ili Edit (ako postoji).
   * Nakon Create Timesheet forma za unos se odmah otvori — nema posebnog Edit koraka.
   */
  async clickEdit() {
    const createBtn = this.createTimesheetButton;
    const editBtn = this.editButton;

    // Sačekaj da se jedno od dva dugmeta pojavi
    await Promise.race([
      createBtn.waitFor({ state: 'visible', timeout: 15000 }),
      editBtn.waitFor({ state: 'visible', timeout: 15000 }),
    ]);

    // Ako postoji "Create Timesheet", klikni ga i sačekaj da se
    // timesheet view učita — pa klikni Edit dugme koje se tada pojavi
    if (await createBtn.isVisible()) {
      await createBtn.click();
      await this.page.waitForLoadState('networkidle');
      await editBtn.waitFor({ state: 'visible', timeout: 15000 });
      await editBtn.click();
    } else {
      await editBtn.click();
    }

    await this.page.waitForLoadState('domcontentloaded');
  }

  /**
   * Odabere projekt iz autocomplete polja.
   * @param projectName - dio naziva projekta (autocomplete)
   */
  async selectProject(projectName: string) {
    await this.projectInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.projectInput.click();
    // Tipkaj slovo po slovo pa pauziraj da Vue stigne poslati zahtjev i prikazati listu
    await this.projectInput.pressSequentially(projectName, { delay: 100 });
    await this.page.waitForTimeout(1500);
    const suggestion = this.page.locator('.oxd-autocomplete-option').first();
    await suggestion.waitFor({ state: 'visible', timeout: 15000 });
    await suggestion.click();
  }

  /**
   * Odabere aktivnost iz dropdown-a.
   * @param activityName - tačan naziv aktivnosti (npr. "Bug Fixes")
   */
  async selectActivity(activityName: string) {
    await this.activityDropdown.click();
    await this.page.getByRole('option', { name: activityName }).click();
  }

  /**
   * Unosi sate po danima (Mon-Sun).
   * Polja su input[autocomplete="off"] unutar .--duration-input ćelija,
   * redom od 0 (ponedjeljak) do 6 (nedjelja).
   * @param hours - niz od 7 vrijednosti, npr. ['08:00','08:00','08:00','08:00','08:00','00:00','00:00']
   */
  async enterHours(hours: string[]) {
    const durationInputs = this.page
      .locator('.orangehrm-timesheet-table-body-cell.--duration-input input[autocomplete="off"]');

    for (let i = 0; i < hours.length; i++) {
      const input = durationInputs.nth(i);
      await input.click({ clickCount: 3 });
      await input.pressSequentially(hours[i], { delay: 50 });
      await input.press('Tab');
      // Kratka pauza da Vue registruje unos
      await this.page.waitForTimeout(200);
    }
  }

  async save() {
    await this.saveButton.click();
    await this.page.waitForLoadState('networkidle');
  }

  async expectTimesheetSaved() {
    // Nakon save-a stranica se vraća na view mod (Edit dugme je ponovo vidljivo)
    await expect(this.editButton).toBeVisible({ timeout: 15000 });
  }
}
