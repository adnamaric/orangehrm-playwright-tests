import { Page } from '@playwright/test';

/**
 * BasePage - zajednička klasa koju nasljeđuju sve Page Object klase.
 * Sadrži referencu na Playwright Page objekat i zajedničke pomoćne metode.
 */
export class BasePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goto(path: string = '') {
    await this.page.goto(path);
  }

  async waitForPageLoad() {
    await this.page.waitForLoadState('networkidle');
  }
}
