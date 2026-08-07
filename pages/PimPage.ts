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
    this.tableRows = page.locator('.oxd-table-row');
    this.checkboxFirstRow = page.locator('.oxd-table-row .oxd-checkbox-wrapper').first();
    this.deleteSelectedButton = page.getByRole('button', { name: 'Delete Selected' });
    this.confirmDeleteButton = page.getByRole('button', { name: 'Yes, Delete' });
  }

  async openPimModule() {
    await this.pimMenuLink.click();
  }

  async addEmployee(firstName: string, lastName: string, employeeId?: string) {
    await this.addEmployeeButton.click();
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    if (employeeId) {
      await this.employeeIdInput.fill(employeeId);
    }
    await this.saveButton.click();
  }

  async searchEmployee(name: string) {
    await this.employeeNameSearchInput.fill(name);
    await this.searchButton.click();
  }

  async expectResultsFound() {
    await expect(this.tableRows.first()).toBeVisible();
    expect(await this.tableRows.count()).toBeGreaterThan(0);
  }

  async deleteFirstResult() {
    await this.checkboxFirstRow.click();
    await this.deleteSelectedButton.click();
    await this.confirmDeleteButton.click();
  }
}
