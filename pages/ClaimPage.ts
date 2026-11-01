import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';
 
/**
 * ClaimPage - Page Object klasa za Claim modul (TC-015):
 * Submit Claim (zaposlenik), My Claims i Employee Claims (admin).
 */
export class ClaimPage extends BasePage {
  readonly claimMenuLink: Locator;
  readonly createButton: Locator;
  readonly remarksTextarea: Locator;
 
  constructor(page: Page) {
    super(page);
    this.claimMenuLink = page.getByRole('link', { name: 'Claim', exact: true });
    this.createButton = page.getByRole('button', { name: 'Create' });
    this.remarksTextarea = page.locator('textarea').first();
  }
 
  private group(label: string, scope: Page | Locator = this.page): Locator {
    return scope
      .locator('.oxd-input-group')
      .filter({ has: this.page.getByText(label, { exact: true }) })
      .first();
  }
 
  private async selectByLabel(label: string, optionText: string, scope: Page | Locator = this.page) {
    const select = this.group(label, scope).locator('.oxd-select-text');
    await select.waitFor({ state: 'visible', timeout: 20000 });
    await select.click();
    const options = this.page.locator('.oxd-select-dropdown .oxd-select-option');
    await options.first().waitFor({ state: 'visible', timeout: 10000 });
    const named = options.filter({ hasText: optionText });
    if ((await named.count()) > 0) await named.first().click();
    else await options.nth(1).click(); // nth(0) je "-- Select --"
  }
 
  private formatDate(d: Date, placeholder: string): string {
    const yyyy = String(d.getFullYear());
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return placeholder.replace('yyyy', yyyy).replace('mm', mm).replace('dd', dd);
  }
 
  async openClaimModule() {
    await this.claimMenuLink.waitFor({ state: 'visible', timeout: 30000 });
    await this.claimMenuLink.click();
    await this.page.waitForLoadState('networkidle');
  }
 
  private async openTab(name: string) {
    const tab = this.page.locator('.oxd-topbar-body-nav-tab-item', { hasText: name }).first();
    await tab.waitFor({ state: 'visible', timeout: 20000 });
    await tab.click();
    await this.page.waitForLoadState('networkidle');
  }
 
  /** Zaposlenik: Submit Claim > event, currency, remarks > Create. */
  async createClaim(eventName: string, currency: string, remarks: string) {
    await this.openTab('Submit Claim');
    await this.selectByLabel('Event', eventName);
    await this.selectByLabel('Currency', currency);
    await this.remarksTextarea.fill(remarks);
    await this.createButton.click();
    // čekaj da se zahtjev kreira i otvori (stranica je spora)
    await this.page.waitForURL(/submitClaim\/id\//, { timeout: 60000 });
    await this.page.waitForLoadState('networkidle');
    await this.page.getByText('Expenses', { exact: true }).first().waitFor({ state: 'visible', timeout: 60000 });
  }
 
  /** Dodaje trosak (Expense Type, Date, Amount, Note) u otvoreni zahtjev. */
  async addExpense(expenseType: string, date: Date, amount: string, note: string) {
    await this.page.getByRole('button', { name: 'Add' }).first().click();
    const dialog = this.page.locator('.oxd-dialog-container-default');
    await dialog.waitFor({ state: 'visible', timeout: 15000 });
 
    await this.selectByLabel('Expense Type', expenseType, dialog);
 
    const dateInput = this.group('Date', dialog).locator('input').first();
    const placeholder = (await dateInput.getAttribute('placeholder')) || 'yyyy-mm-dd';
    await dateInput.fill('');
    await dateInput.fill(this.formatDate(date, placeholder));
    await dateInput.press('Escape'); // zatvori kalendar
 
    const amountInput = this.group('Amount', dialog).locator('input').first();
    await amountInput.fill(amount);
    await amountInput.press('Tab');
 
    const noteField = dialog.locator('textarea, .oxd-textarea').first();
    await noteField.waitFor({ state: 'visible', timeout: 15000 });
    await noteField.fill(note);
 
    const save = dialog.locator('button[type="submit"]');
    await save.waitFor({ state: 'visible', timeout: 15000 });
    await save.click();
    await dialog.waitFor({ state: 'hidden', timeout: 30000 });
    await this.page.waitForLoadState('networkidle');
  }
 
  /** Predaje zahtjev (dugme Submit). */
  async submitClaim() {
    const submit = this.page.getByRole('button', { name: 'Submit', exact: true });
    await submit.waitFor({ state: 'visible', timeout: 20000 });
    await submit.click();
    await this.page.waitForLoadState('networkidle');
  }
 
  async openMyClaims() {
    await this.openTab('My Claims');
  }
 
  private rowWith(...texts: string[]): Locator {
    let row = this.page.locator('.oxd-table-body .oxd-table-row');
    for (const t of texts) row = row.filter({ hasText: t });
    return row.first();
  }
 
  async expectClaimInMyClaims(eventName: string, status: string) {
    await expect(this.rowWith(eventName, status)).toBeVisible({ timeout: 30000 });
  }
 
  /** Admin: Employee Claims > filtriranje po imenu zaposlenika (autocomplete) > Search. */
  async openEmployeeClaims() {
    await this.openTab('Employee Claims');
  }
 
  async searchEmployeeClaims(employeeName: string) {
    const input = this.group('Employee Name').locator('input').first();
    await input.click();
    await input.pressSequentially(employeeName, { delay: 80 });
    await this.page.waitForTimeout(1500);
    const option = this.page
      .locator('.oxd-autocomplete-option')
      .filter({ hasNotText: /Searching|No Records/i })
      .first();
    await option.waitFor({ state: 'visible', timeout: 20000 });
    await option.click();
    await this.page.getByRole('button', { name: 'Search' }).click();
    await this.page.waitForLoadState('networkidle');
  }
 
  async expectEmployeeClaim(eventName: string, status: string) {
    await expect(this.rowWith(eventName, status)).toBeVisible({ timeout: 30000 });
  }
 
  /** Admin: otvara zahtjev (View Details) i odobrava ga (Approve). */
  async approveClaim(eventName: string) {
    const row = this.rowWith(eventName, 'Submitted');
    await row.waitFor({ state: 'visible', timeout: 30000 });
    await row.getByRole('button', { name: 'View Details' }).click();
    await this.page.waitForLoadState('networkidle');
 
    const approve = this.page.getByRole('button', { name: 'Approve' });
    await approve.waitFor({ state: 'visible', timeout: 30000 });
    await approve.click();
    await this.page.waitForTimeout(3000); // sačekaj da se status sačuva
  }
}