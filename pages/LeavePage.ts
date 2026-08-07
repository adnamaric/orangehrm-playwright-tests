import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * LeavePage - Page Object klasa za Leave Management modul (TC-007).
 */
export class LeavePage extends BasePage {
  readonly leaveMenuLink: Locator;
  readonly applyTab: Locator;
  readonly leaveTypeDropdown: Locator;
  readonly fromDateInput: Locator;
  readonly toDateInput: Locator;
  readonly commentTextarea: Locator;
  readonly applyButton: Locator;
  readonly successMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.leaveMenuLink = page.getByRole('link', { name: 'Leave' });
    this.applyTab = page.getByRole('link', { name: 'Apply' });
    this.leaveTypeDropdown = page.locator('.oxd-select-text').first();
    this.fromDateInput = page.locator('input[placeholder="yyyy-mm-dd"]').first();
    this.toDateInput = page.locator('input[placeholder="yyyy-mm-dd"]').nth(1);
    this.commentTextarea = page.locator('textarea');
    this.applyButton = page.getByRole('button', { name: 'Apply' });
    this.successMessage = page.locator('.oxd-toast-content');
  }

  async openLeaveModule() {
    await this.leaveMenuLink.click();
    await this.applyTab.click();
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Bira tip odsustva. Prvo pokušava naći opciju sa traženim nazivom (leaveType);
   * ako je demo instanca konfigurisana sa drugačijim nazivima tipova odsustva
   * (dijeljeni javni demo sajt, podaci se povremeno resetuju), test ne pada -
   * umjesto toga bira prvu dostupnu opciju, čime test ostaje stabilan i fokusiran
   * na provjeru toka podnošenja zahtjeva, a ne na tačan naziv tipa.
   */
  async applyForLeave(leaveType: string, fromDate: string, toDate: string, comment: string) {
    await this.leaveTypeDropdown.click();

    const optionsContainer = this.page.locator('.oxd-select-dropdown');
    await optionsContainer.waitFor({ state: 'visible', timeout: 10000 });

    const namedOption = optionsContainer.getByText(leaveType, { exact: false });
    const anyOption = optionsContainer.locator('.oxd-select-option');
    // Sačekaj da se opcije stvarno učitaju (mogu doći asinhrono s API-ja)
    await anyOption.first().waitFor({ state: 'visible', timeout: 10000 });

    if (await namedOption.count() > 0) {
      await namedOption.first().click();
    } else {
      await anyOption.first().click();
    }

    await this.fromDateInput.fill(fromDate);
    await this.toDateInput.fill(toDate);
    await this.commentTextarea.fill(comment);
    await this.applyButton.click();
  }

  async expectLeaveApplied() {
    await expect(this.successMessage).toBeVisible();
  }
}
