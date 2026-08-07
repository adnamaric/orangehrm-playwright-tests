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
  }

  async applyForLeave(leaveType: string, fromDate: string, toDate: string, comment: string) {
    await this.leaveTypeDropdown.click();
    await this.page.getByRole('option', { name: leaveType }).click();
    await this.fromDateInput.fill(fromDate);
    await this.toDateInput.fill(toDate);
    await this.commentTextarea.fill(comment);
    await this.applyButton.click();
  }

  async expectLeaveApplied() {
    await expect(this.successMessage).toBeVisible();
  }
}
