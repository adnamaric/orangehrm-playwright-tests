import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class BuzzPage extends BasePage {
  readonly buzzMenuLink: Locator;
  readonly postTextarea: Locator;
  readonly postButton: Locator;

  constructor(page: Page) {
    super(page);
    this.buzzMenuLink = page.getByRole('link', { name: 'Buzz' });
    this.postTextarea = page.getByPlaceholder("What's on your mind?");
    this.postButton = page.locator('button.oxd-button--main', { hasText: 'Post' });
  }

  async openBuzz() {
    await this.buzzMenuLink.waitFor({ state: 'visible', timeout: 30000 });
    await this.buzzMenuLink.click();
    await this.page.waitForLoadState('domcontentloaded');
    await this.page.waitForLoadState('networkidle');
  }

  async publishPost(message: string) {
    await this.postTextarea.click();
    await this.postTextarea.fill(message);
    await this.postButton.click();
    await this.expectPostVisible(message);
  }

  async expectPostVisible(message: string) {
    // Skroluj cijelu stranicu tražeći tekst objave
    await expect(this.page.getByText(message).first()).toBeVisible({ timeout: 15000 });
  }

  /**
   * Pronalazi .oxd-sheet koji sadrži zadani tekst objave.
   * Koristimo .oxd-sheet (vanjski wrapper) jer .orangehrm-buzz-comment
   * sekcija (input za komentar) je SIBLING od .orangehrm-buzz-post unutar
   * istog .oxd-sheet — dakle sheet obuhvata i post i comment sekciju.
   */
  private postSheet(message: string): Locator {
    return this.page
      .locator('.oxd-sheet.orangehrm-buzz', { hasText: message })
      .first();
  }

  /**
   * Lajkuje objavu klikom na SVG srce.
   * Iz DOM-a: like je div > svg#heart-svg unutar .orangehrm-buzz-post-actions.
   * SVG nije button pa koristimo locator na div koji ga wrapa.
   */
  async likePost(postMessage: string) {
    const sheet = this.postSheet(postMessage);
    await sheet.waitFor({ state: 'visible', timeout: 15000 });
    await sheet.scrollIntoViewIfNeeded();

    const heartDiv = sheet.locator('.orangehrm-buzz-post-actions > div').first();
    await heartDiv.click();
  }

  /**
   * Klikne na chat dugme (bi-chat-text-fill) unutar post sheet-a,
   * pa upiše komentar u input koji se pojavi.
   * Iz DOM-a: comment button je prvi button.oxd-icon-button unutar
   * .orangehrm-buzz-post-actions. Input ima placeholder "Write your comment..."
   * i pojavljuje se unutar istog .oxd-sheet (u .orangehrm-buzz-comment sekciji).
   */
  async addComment(postMessage: string, comment: string) {
    const sheet = this.postSheet(postMessage);
    await sheet.waitFor({ state: 'visible', timeout: 15000 });
    await sheet.scrollIntoViewIfNeeded();

    // Klik na chat dugme — prvi button.oxd-icon-button u action bar-u
    const commentButton = sheet
      .locator('.orangehrm-buzz-post-actions button.oxd-icon-button')
      .first();
    await commentButton.click();

    // Input se pojavljuje u .orangehrm-buzz-comment unutar istog sheet-a
    const commentInput = sheet.getByPlaceholder('Write your comment...');
    await commentInput.waitFor({ state: 'visible', timeout: 10000 });
    await commentInput.click();
    await commentInput.pressSequentially(comment, { delay: 50 });
    await commentInput.press('Enter');
  }

  async expectCommentVisible(postMessage: string, comment: string) {
    const sheet = this.postSheet(postMessage);
    await expect(sheet.getByText(comment)).toBeVisible({ timeout: 10000 });
  }
}
