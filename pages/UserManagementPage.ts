import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * UserManagementPage - Page Object klasa za Admin > User Management (TC-006).
 * Kreira novi SISTEMSKI NALOG (username + password) za postojećeg zaposlenika,
 * za razliku od PimPage koja samo dodaje zaposlenika (bez login kredencijala).
 */
export class UserManagementPage extends BasePage {
  readonly adminMenuLink: Locator;
  readonly addButton: Locator;
  readonly userRoleDropdown: Locator;
  readonly employeeNameInput: Locator;
  readonly statusDropdown: Locator;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly confirmPasswordInput: Locator;
  readonly saveButton: Locator;
  readonly successToast: Locator;

  constructor(page: Page) {
    super(page);
    this.adminMenuLink = page.getByRole('link', { name: 'Admin' });
    this.addButton = page.getByRole('button', { name: 'Add' });

    // OrangeHRM koristi generičke oxd-* klase bez ID-jeva, pa se polja
    // pouzdano pronalaze preko labele koja im prethodi u istom redu forme.
    this.userRoleDropdown = this.fieldByLabel('User Role');
    this.employeeNameInput = page.getByPlaceholder('Type for hints...');
    this.statusDropdown = this.fieldByLabel('Status');
    this.usernameInput = this.fieldByLabel('Username');
    this.passwordInput = this.fieldByLabel(/^Password$/);
    this.confirmPasswordInput = this.fieldByLabel('Confirm Password');
    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.successToast = page.locator('.oxd-toast-content');
  }

  async openUserManagement() {
    await this.adminMenuLink.click();
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Kreira novi login nalog za postojećeg zaposlenika.
   * @param employeeSearchTerm - dio imena zaposlenika (za autocomplete pretragu)
   * @param username - jedinstven username (preporučeno: sa timestamp-om)
   * @param password - lozinka koja zadovoljava OrangeHRM pravila (min. 7 karaktera)
   */
  async createUserAccount(employeeSearchTerm: string, username: string, password: string) {
    await this.addButton.click();

    await this.userRoleDropdown.click();
    await this.page.getByRole('option', { name: 'ESS' }).click();

    await this.employeeNameInput.fill(employeeSearchTerm);
    // Sačekaj autocomplete listu i odaberi prvi ponuđeni rezultat
    const suggestion = this.page.locator('.oxd-autocomplete-option').first();
    await suggestion.waitFor({ state: 'visible', timeout: 10000 });
    await suggestion.click();

    await this.statusDropdown.click();
    await this.page.getByRole('option', { name: 'Enabled' }).click();

    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.confirmPasswordInput.fill(password);

    await this.saveButton.click();
  }

  async expectUserCreated() {
    await expect(this.successToast).toBeVisible({ timeout: 10000 });
  }
}
