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
    this.firstNameInput = page.locator('input[name="firstName"]');
    this.lastNameInput = page.locator('input[name="lastName"]');
    // Employee ID polje je jedino input.oxd-input bez name atributa na Add Employee formi
    //this.employeeIdInput = page.locator('input.oxd-input:not([name])');
    this.employeeIdInput = page.locator('.oxd-input-group').filter({ has: page.getByText('Employee Id', { exact: true }) }).locator('input');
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
    await this.pimMenuLink.waitFor({ state: 'visible', timeout: 30000 });
    await this.pimMenuLink.click();
    await this.page.waitForLoadState('domcontentloaded');
    await this.page.waitForLoadState('networkidle');
  }

  async addEmployee(firstName: string, lastName: string, employeeId?: string) {
    await this.addEmployeeButton.click();
    await this.page.waitForLoadState('domcontentloaded');
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    if (employeeId) {
      await this.employeeIdInput.click({ clickCount: 3 });
      await this.employeeIdInput.fill(employeeId);
    }
    await this.saveButton.click();
    await this.page.waitForURL(/viewPersonalDetails/, { timeout: 30000 });
  }

  /**
   * Dodaje zaposlenika I ISTOVREMENO mu kreira login nalog (username/password),
   * koristeći prekidač "Create Login Details" koji se nalazi na istoj
   * "Add Employee" stranici (jednostavnija alternativa odvojenom kreiranju
   * naloga preko Admin > User Management, koje radi UserManagementPage klasa).
   *
   * @param employeeId - opcionalno; ako se ne proslijedi, OrangeHRM sam predloži
   *   sljedeći slobodni ID, ALI taj prijedlog zna kolidirati sa već postojećim
   *   zaposlenikom (pogotovo na dijeljenom demo sajtu) i izazvati grešku
   *   "Employee Id already exists". Proslijedi jedinstvenu vrijednost
   *   (npr. sa timestamp-om) da to izbjegneš.
   */
  async addEmployeeWithLogin(
    firstName: string,
    lastName: string,
    username: string,
    password: string,
    employeeId?: string
  ) {
    await this.addEmployeeButton.click();
    await this.page.waitForLoadState('domcontentloaded');
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);

    if (employeeId) {
      // Koristimo dinamički locator OVDJE (ne property iz konstruktora) jer
      // u ovom trenutku na stranici postoji TAČNO jedan input bez name atributa
      // (Employee ID). Nakon toggle-a za login detalje pojavljuju se novi inputi
      // bez name atributa (username) pa bi konstruktorski locator bio ambivalentan.
      const empIdField = this.page.locator('input.oxd-input').nth(3);
      await empIdField.click({ clickCount: 3 });
      await empIdField.fill(employeeId);
    }

    await this.enableCreateLoginDetails();

    const usernameInput = this.page.locator('input[autocomplete="off"]').first();
    await usernameInput.waitFor({ state: 'visible', timeout: 10000 });
    await usernameInput.fill(username);

    const passwordInputs = this.page.locator('input[type="password"]');
    await passwordInputs.nth(0).fill(password);
    await passwordInputs.nth(1).fill(password);

    await this.saveButton.click();

    const duplicateIdError = this.page.getByText(/already exists/i);
    await Promise.race([
      this.page.waitForURL(/viewPersonalDetails/, { timeout: 30000 }),
      duplicateIdError.waitFor({ state: 'visible', timeout: 30000 }).then(() => {
        throw new Error('Employee Id already exists - proslijedi drugačiji employeeId.');
      }),
    ]);
  }

  /**
   * Aktivira prekidač "Create Login Details" isprobavajući redom nekoliko
   * poznatih načina na koje OrangeHRM implementira ovakve UI prekidače,
   * i nakon SVAKOG pokušaja provjerava da li se username polje stvarno
   * pojavilo - tek tada smatra pokušaj uspješnim.
   *
   * Ovo je namjerno napravljeno otporno na varijacije u markupu (npr. ako
   * je prekidač implementiran kao pravi <input type="checkbox">, kao
   * pristupačni role="switch", ili kao obični <div> sa onClick handlerom),
   * jer force-klik na pogrešan/prekriven element ne baca grešku, samo
   * tiho ne uradi ništa - što je tačno ono što se desilo u prvom pokušaju.
   */
  private async enableCreateLoginDetails() {
    const candidates: Locator[] = [
      // Tačna struktura potvrđena u DOM-u:
      // .oxd-form-row.user-form-header (sadrži tekst "Create Login Details")
      //   > div.oxd-switch-wrapper > label > input[type=checkbox] + span.oxd-switch-input
      this.page
        .locator('.oxd-form-row.user-form-header', { hasText: 'Create Login Details' })
        .locator('label'),
      this.page.getByRole('switch'),
      this.page.locator('.oxd-switch-wrapper .oxd-switch-input'),
      this.page.locator('.oxd-form-row', { hasText: 'Create Login Details' }).locator('.oxd-switch-wrapper'),
      this.page.locator('div.oxd-switch-wrapper'),
    ];

    for (const candidate of candidates) {
      const el = candidate.first();
      if ((await el.count()) === 0) continue;

      try {
        await el.scrollIntoViewIfNeeded();
        // Prvo probaj normalan klik (Playwright provjerava da element stvarno
        // "prima" klikove); ako to ne uspije zbog overlay-a, probaj force.
        await el.click({ timeout: 2000 }).catch(() => el.click({ force: true, timeout: 2000 }));
      } catch {
        continue; // ovaj kandidat ne postoji/nije klikljiv, probaj sljedeći
      }

      const appeared = await this.page
        .locator('input[autocomplete="off"]')
        .first()
        .isVisible({ timeout: 1500 })
        .catch(() => false);
      if (appeared) return; // uspjeh - polja su se pojavila
    }

    throw new Error(
      'Nije uspjelo aktivirati "Create Login Details" prekidač ni jednim od poznatih selektora. ' +
      'Pokreni "npx playwright codegen <URL>" i klikni ručno na prekidač da dobiješ tačan selektor.'
    );
  }

  async searchEmployee(name: string) {
    // Polje je autocomplete (Vue): fill() ne pokrece listu prijedloga,
    // pa kucamo slovo po slovo, cekamo listu i biramo prvi prijedlog.
    await this.employeeNameSearchInput.click();
    await this.employeeNameSearchInput.pressSequentially(name, { delay: 80 });
    await this.page.waitForTimeout(1500);
    // Preskoci privremene stavke "Searching...." i "No Records Found"
    const option = this.page
      .locator('.oxd-autocomplete-option')
      .filter({ hasNotText: /Searching|No Records/i })
      .first();
    // Cekaj ILI stvarni prijedlog ILI poruku da nema rezultata (npr. obrisan zaposlenik)
    const noMatch = this.page.locator('.oxd-autocomplete-dropdown').getByText(/No Records Found/i);
    const outcome = await Promise.race([
      option.waitFor({ state: 'visible', timeout: 20000 }).then(() => 'option'),
      noMatch.waitFor({ state: 'visible', timeout: 20000 }).then(() => 'none'),
    ]).catch(() => 'none');
    try {
      if (outcome === 'none') throw new Error('nema prijedloga');
      await option.hover();
      await option.click();
      await this.page.waitForTimeout(500);
      // Ako klik nije stvarno izabrao stavku (u polju je ostao samo upisani tekst),
      // izaberi prijedlog tipkovnicom.
      if ((await this.employeeNameSearchInput.inputValue()).trim() === name) {
        await this.employeeNameSearchInput.click();
        await this.page.keyboard.press('ArrowDown');
        await this.page.keyboard.press('Enter');
        await this.page.waitForTimeout(500);
      }
    } catch {
      // nema prijedloga - nastavi pretragu sa upisanim tekstom
    }
    await this.searchButton.click();
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(1000);
  }

  /**
   * Vraća true ako postoji makar jedan red sa podacima (ne samo prazno zaglavlje).
   * Koristi race između stvarnog reda i poruke "No Records Found" da se izbjegne
   * lažno pozitivan rezultat kad tabela nema podataka.
   */
  async hasResults(): Promise<boolean> {
    const noRecords = this.page.getByText('No Records Found');
    await Promise.race([
      this.tableRows.first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {}),
      noRecords.waitFor({ state: 'visible', timeout: 20000 }).catch(() => {}),
    ]);
	
    return (await this.tableRows.count()) > 0;
  }

  async expectResultsFound() {
    expect(await this.hasResults(), 'Očekivan je barem jedan red sa podacima u tabeli').toBe(true);
  }
async openAddEmployeeForm() {
    await this.addEmployeeButton.click();
    await this.page.waitForLoadState('domcontentloaded');
    await this.firstNameInput.waitFor({ state: 'visible' });
  }

  /** Unosi vrijednost u First Name i izlazi iz polja da se pokrene validacija. */
  async enterFirstName(value: string) {
    await this.firstNameInput.fill(value);
    await this.lastNameInput.click();
  }

  /** Unosi vrijednost u Employee Id i izlazi iz polja da se pokrene validacija. */
  async enterEmployeeId(value: string) {
    await this.employeeIdInput.click({ clickCount: 3 });
    await this.employeeIdInput.fill(value);
    await this.firstNameInput.click();
  }
  /** Unosi vrijednost i izlazi iz polja (Tab) da se pokrene validacija. */
  async fillAndBlur(input: Locator, value: string) {
    await input.fill(value);
    await input.press('Tab');
  }

  /** Uključuje "Create Login Details" i vraća polja username i password. */
  async openLoginDetails() {
    await this.enableCreateLoginDetails();
    const username = this.page.locator('input[autocomplete="off"]').first();
    await username.waitFor({ state: 'visible', timeout: 10000 });
    const password = this.page.locator('input[type="password"]').first();
    return { username, password };
  }
  /** Poruka greške najbližeg polja (najbliži .oxd-input-group iznad inputa). */
  fieldError(input: Locator): Locator {
    return input
      .locator('xpath=ancestor::div[contains(@class,"oxd-input-group")][1]')
      .locator('.oxd-input-field-error-message');
  }
  async deleteFirstResult() {
    await this.checkboxFirstRow.click();
    await expect(this.deleteSelectedButton).toBeVisible({ timeout: 10000 });
    await this.deleteSelectedButton.click();
    await this.confirmDeleteButton.click();
  }
}
