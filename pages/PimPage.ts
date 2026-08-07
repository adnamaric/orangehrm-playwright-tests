import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * PimPage - Page Object klasa za PIM modul (TC-003, TC-004, TC-005, TC-010).
 */
export class PimPage extends BasePage {
  readonly pimMenuLink: Locator;
  readonly addEmployeeButton: Locator;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly employeeIdInput: Locator;
  readonly saveButton: Locator;
  readonly employeeNameSearchInput: Locator;
  readonly searchButton: Locator;
  readonly tableRows: Locator;
  readonly checkboxFirstRow: Locator;
  readonly deleteSelectedButton: Locator;
  readonly confirmDeleteButton: Locator;

  constructor(page: Page) {
    super(page);
    this.pimMenuLink = page.getByRole('link', { name: 'PIM' });
    this.addEmployeeButton = page.getByRole('button', { name: 'Add' });
    this.firstNameInput = page.getByPlaceholder('First Name');
    this.lastNameInput = page.getByPlaceholder('Last Name');
    this.employeeIdInput = page.locator('.oxd-input').nth(2);
    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.employeeNameSearchInput = page.getByPlaceholder('Type for hints...').first();
    this.searchButton = page.getByRole('button', { name: 'Search' });
    // Skopirano samo na tijelo tabele (bez zaglavlja), da se izbjegne lažno pozitivan rezultat
    this.tableRows = page.locator('.oxd-table-body .oxd-table-row');
    this.checkboxFirstRow = this.tableRows.first().locator('.oxd-checkbox-wrapper');
    this.deleteSelectedButton = page.getByRole('button', { name: 'Delete Selected' });
    this.confirmDeleteButton = page.getByRole('button', { name: 'Yes, Delete' });
  }

  async openPimModule() {
    await this.pimMenuLink.click();
    await this.page.waitForLoadState('networkidle');
  }

  async addEmployee(firstName: string, lastName: string, employeeId?: string) {
    await this.addEmployeeButton.click();
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    if (employeeId) {
      await this.employeeIdInput.fill(employeeId);
    }
    await this.saveButton.click();
    // Sačekaj da se profil zaposlenika stvarno otvori (potvrda da je save uspio)
    await this.page.waitForURL(/viewPersonalDetails/, { timeout: 15000 });
  }

  async searchEmployee(name: string) {
    await this.employeeNameSearchInput.fill(name);
    await this.searchButton.click();
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Vraća true ako postoji makar jedan red sa podacima (ne samo prazno zaglavlje).
   * Koristi race između stvarnog reda i poruke "No Records Found" da se izbjegne
   * lažno pozitivan rezultat kad tabela nema podataka.
   */
  async hasResults(): Promise<boolean> {
    const noRecords = this.page.getByText('No Records Found');
    await Promise.race([
      this.tableRows.first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => {}),
      noRecords.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {}),
    ]);
    return (await this.tableRows.count()) > 0;
  }

  async expectResultsFound() {
    expect(await this.hasResults(), 'Očekivan je barem jedan red sa podacima u tabeli').toBe(true);
  }

  async deleteFirstResult() {
    await this.checkboxFirstRow.click();
    await expect(this.deleteSelectedButton).toBeVisible({ timeout: 10000 });
    await this.deleteSelectedButton.click();
    await this.confirmDeleteButton.click();
  }
}
