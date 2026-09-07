import { Page, Locator } from '@playwright/test';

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
    await this.page.waitForLoadState('domcontentloaded');
  }

  async waitForPageLoad() {
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Pronalazi input polje na osnovu teksta labele u istom redu forme (.oxd-form-row).
   * Zajednička pomoćna metoda za sve OrangeHRM forme (nemaju stabilne ID-jeve/name atribute).
   * @param label - tačan tekst labele; koristi RegExp (npr. /^Password$/) kad postoje
   *                slična polja (npr. "Password" vs "Confirm Password") da se izbjegne zabuna.
   */
  protected fieldByLabel(label: string | RegExp): Locator {
    return this.page.locator('.oxd-form-row', { hasText: label }).locator('input').first();
  }
}
