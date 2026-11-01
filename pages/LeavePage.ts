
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
    this.fromDateInput = page.locator('.oxd-date-input input').first();
    this.toDateInput = page.locator('.oxd-date-input input').nth(1);
    this.commentTextarea = page.locator('textarea');
    this.applyButton = page.getByRole('button', { name: 'Apply' });
    this.successMessage = page.locator('.oxd-toast-content');
  }
 
  /**
   * Osigurava da Admin ima stanje (entitlement) za odsustvo. Na dijeljenoj demo
   * instanci se podaci resetuju pa se desi "No Leave Types with Leave Balance".
   * Entitlement se dodaje preko API-ja aplikacije u postojecoj sesiji (bez UI-a).
   */
  async ensureLeaveBalance(leaveType: string, days = 10) {
    const api = '/web/index.php/api/v2';
    const req = this.page.request;
 
    const users = await (await req.get(`${api}/admin/users?username=Admin&limit=1`)).json();
    const empNumber = users?.data?.[0]?.employee?.empNumber;
    const types = await (await req.get(`${api}/leave/leave-types?limit=50`)).json();
    const allTypes: any[] = types?.data ?? [];
    const wanted = allTypes.find((t) => t.name === leaveType) ?? allTypes[0];
    const typeIds: number[] = wanted ? [wanted.id] : [];
    if (!empNumber || typeIds.length === 0) {
      throw new Error('Nije moguce dobiti empNumber ili tipove odsustva preko API-ja');
    }
 
    const year = new Date().getFullYear();
    const res = await req.post(`${api}/leave/employees/${empNumber}/leave-entitlements`, {
      data: {
        empNumber,
        leaveTypeId: typeIds[0],
        fromDate: `${year}-01-01`,
        toDate: `${year}-12-31`,
        entitlement: String(days),
      },
    });
    if (!res.ok()) {
      // rezervna ruta (starije verzije API-ja)
      const res2 = await req.post(`${api}/leave/leave-entitlements`, {
        data: {
          empNumber,
          leaveTypeId: typeIds[0],
          fromDate: `${year}-01-01`,
          toDate: `${year}-12-31`,
          entitlement: String(days),
        },
      });
      if (!res2.ok()) {
        throw new Error(`Dodavanje entitlementa nije uspjelo: ${res.status()} / ${res2.status()}`);
      }
    }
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
  private group(label: string): Locator {
    return this.page
      .locator('.oxd-input-group')
      .filter({ has: this.page.getByText(label, { exact: true }) })
      .first();
  }
 
  /** Formatira datum prema placeholderu polja (npr. yyyy-mm-dd ili yyyy-dd-mm). */
  private formatDate(d: Date, placeholder: string): string {
    const yyyy = String(d.getFullYear());
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return placeholder.replace('yyyy', yyyy).replace('mm', mm).replace('dd', dd);
  }
 
  private async fillDate(label: string, d: Date) {
    const input = this.group(label).locator('input').first();
    await input.waitFor({ state: 'visible', timeout: 15000 });
    const placeholder = (await input.getAttribute('placeholder')) || 'yyyy-mm-dd';
    await input.click();
    await input.fill('');
    await input.fill(this.formatDate(d, placeholder));
    // zatvori kalendar klikom na naslov forme
    await this.page.getByRole('heading', { name: 'Apply Leave' }).click();
  }
 
  /** Bira opciju u select polju koje ima zadanu labelu. Vraca false ako polje nije prikazano. */
  private async selectByLabel(label: string, optionText: string, required = true): Promise<boolean> {
    const select = this.group(label).locator('.oxd-select-text');
    try {
      await select.waitFor({ state: 'visible', timeout: required ? 15000 : 3000 });
    } catch {
      if (required) throw new Error(`Polje "${label}" nije prikazano`);
      return false;
    }
    await select.click();
    const options = this.page.locator('.oxd-select-dropdown .oxd-select-option');
    await options.first().waitFor({ state: 'visible', timeout: 10000 });
    const named = options.filter({ hasText: optionText });
    if ((await named.count()) > 0) await named.first().click();
    else await options.first().click();
    return true;
  }
 
  /**
   * Popunjava SVA polja forme Apply Leave: Leave Type, From Date, To Date,
   * Partial Days (All Days), Duration (Half Day - Morning, ako je prikazano) i Comments.
   * Ako trazeni tip odsustva ne postoji, bira se prvi dostupni.
   */
  async applyForLeave(leaveType: string, fromDate: Date, toDate: Date, comment: string) {
    await this.page.getByRole('heading', { name: 'Apply Leave' }).waitFor({ state: 'visible', timeout: 30000 });
 
    await this.selectByLabel('Leave Type', leaveType);
    await this.fillDate('From Date', fromDate);
    await this.fillDate('To Date', toDate);
 
    // Partial Days se pojavljuje kad je vise od jednog dana; Duration kad je jedan dan ili djelimicni dani
    await this.selectByLabel('Partial Days', 'All Days', false);
    await this.selectByLabel('Duration', 'Half Day - Morning', false);
 
    await this.commentTextarea.fill(comment);
    await this.applyButton.click();
  }
 
  async expectLeaveApplied() {
    await expect(this.successMessage).toBeVisible();
  }
}