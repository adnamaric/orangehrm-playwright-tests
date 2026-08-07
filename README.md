# OrangeHRM Playwright Test Suite

Automatizirani testni projekat za OrangeHRM demo aplikaciju, izrađen za seminarski rad iz predmeta **Obezbjeđenje kvaliteta softvera** (Fakultet informacijskih tehnologija, Univerzitet "Džemal Bijedić" u Mostaru).

**Tehnologije:** Playwright, TypeScript, Page Object Model, GitHub Actions.

## Struktura projekta

```
orangehrm-playwright-tests/
├── pages/                  # Page Object klase
│   ├── BasePage.ts
│   ├── LoginPage.ts
│   ├── PimPage.ts
│   └── LeavePage.ts
├── tests/                  # Test skriptovi
│   ├── login.spec.ts       # TC-001, TC-002, TC-009
│   ├── pim.spec.ts         # TC-003, TC-004, TC-010
│   └── leave.spec.ts       # TC-007
├── fixtures/
│   └── test-data.ts        # Centralizovani testni podaci
├── .github/workflows/
│   └── playwright.yml      # CI/CD pipeline (GitHub Actions)
├── playwright.config.ts
├── tsconfig.json
└── package.json
```

## Instalacija

```bash
npm install
npx playwright install --with-deps chromium
```

## Pokretanje testova

```bash
# Svi testovi
npm test

# Uz prikaz pregledača (debug način)
npm run test:headed

# Samo smoke testovi
npm run test:smoke

# Interaktivni UI mod
npm run test:ui

# Pregled HTML izvještaja nakon izvršavanja
npm run test:report
```

## CI/CD

Testovi se automatski izvršavaju putem GitHub Actions pri svakom `push` na `main` granu i pri svakom `pull request`-u (vidi `.github/workflows/playwright.yml`). Izvještaji (HTML, JUnit, screenshot-ovi, video zapisi neuspjelih testova) čuvaju se kao artefakti 14 dana.

## Pokriveni testni slučajevi

| ID     | Naziv                                   | Fajl              |
|--------|------------------------------------------|-------------------|
| TC-001 | Uspješna prijava sa validnim podacima     | login.spec.ts     |
| TC-002 | Prijava sa neispravnom lozinkom           | login.spec.ts     |
| TC-003 | Dodavanje novog zaposlenika u PIM modulu  | pim.spec.ts       |
| TC-004 | Pretraga zaposlenika po imenu             | pim.spec.ts       |
| TC-007 | Podnošenje zahtjeva za godišnji odmor     | leave.spec.ts     |
| TC-009 | Odjava iz aplikacije                      | login.spec.ts     |
| TC-010 | Brisanje zaposlenika iz sistema           | pim.spec.ts       |

Napomena: TC-005, TC-006, TC-008, TC-011, TC-012 ostaju u opsegu ručnog testiranja (vidi seminarski rad, poglavlje 9.1).
