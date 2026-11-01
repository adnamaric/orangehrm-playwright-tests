# OrangeHRM – Automatizirani testni projekat (Playwright + TypeScript)

[![Playwright Tests](../../actions/workflows/playwright.yml/badge.svg)](../../actions/workflows/playwright.yml)

Projekat automatizira testiranje web aplikacije **OrangeHRM** (demo instanca
https://opensource-demo.orangehrmlive.com, korisnik `Admin` / `admin123`)
pomoću **Playwright Test + TypeScript** uz **Page Object Model (POM)** i
**CI/CD pipeline** na GitHub Actions.

## Struktura projekta

```
orangehrm-playwright-tests/
├── .github/workflows/playwright.yml   # CI/CD pipeline
├── fixtures/
│   ├── test-data.ts                   # Zajednički testni podaci
│   └── onboarding-data.ts             # Podaci za onboarding (jedinstveni ID, username, poruke)
├── pages/                             # Page Object klase
│   ├── BasePage.ts                    # Zajedničke metode (navigacija, klik, čekanje)
│   ├── LoginPage.ts
│   ├── PimPage.ts                     # Zaposlenici (dodavanje, pretraga, brisanje, Create Login Details)
│   ├── LeavePage.ts
│   ├── UserManagementPage.ts
│   ├── BuzzPage.ts                    # Objave, lajkovi, komentari
│   ├── TimesheetPage.ts               # Kreiranje i uređivanje timesheeta
│   └── ClaimPage.ts                   # Claim: Submit Claim, My Claims, Employee Claims, odobravanje
├── tests/
│   ├── login.spec.ts                  # TC-001, TC-002, TC-009
│   ├── pim.spec.ts                    # TC-003, TC-004, TC-010
│   ├── leave.spec.ts                  # TC-007
│   ├── onboarding.spec.ts             # TC-013 / TC-014 (objedinjeni scenarij u jednom testu)
│   └── claim.spec.ts                  # TC-015 (zahtjev za smještaj, odobravanje)
├── scripts/record-history.js          # Upisuje rezultate u CSV historiju
├── playwright.config.ts
└── package.json
```

U projektu je ukupno **9 automatiziranih testova u 5 datoteka**, koji pokrivaju **10 testnih slučajeva**
(TC-001, TC-002, TC-003, TC-004, TC-007, TC-009, TC-010, TC-013, TC-014, TC-015).

## Pokrivenost testnih slučajeva

| TC | Opis | Datoteka |
|----|------|----------|
| TC-001 | Uspješna prijava sa validnim podacima | login.spec.ts |
| TC-002 | Prijava sa neispravnom lozinkom | login.spec.ts |
| TC-003 | Dodavanje novog zaposlenika u PIM-u | pim.spec.ts |
| TC-004 | Pretraga zaposlenika po imenu | pim.spec.ts |
| TC-007 | Podnošenje zahtjeva za godišnji odmor | leave.spec.ts |
| TC-009 | Odjava iz aplikacije | login.spec.ts |
| TC-010 | Brisanje zaposlenika | pim.spec.ts |
| TC-013 | Onboarding: Buzz objava dobrodošlice, lajk i komentar novog korisnika | onboarding.spec.ts |
| TC-014 | Kreiranje timesheeta za novog zaposlenika (projekt Apache, aktivnost Implementation) | onboarding.spec.ts |
| TC-015 | Claim: zaposlenik predaje zahtjev za smještaj (Accommodation, 300 USD), admin ga odobrava (status Paid) | claim.spec.ts |

### Claim scenarij (TC-015)
1. Admin kreira zaposlenika sa login nalogom i odjavljuje se.
2. Zaposlenik se prijavljuje, u Claim modulu kreira zahtjev (Event: Accommodation), dodaje trošak (iznos 300 i napomena) i predaje ga; u My Claims status je Submitted.
3. Admin u Employee Claims pronalazi zahtjev (pretraga po imenu i Employee ID-u), odobrava ga i provjerava da je status Paid.

### Onboarding scenarij (TC-013 / TC-014)
1. Admin kreira zaposlenika sa Create Login Details (jedinstveni Employee ID, username, lozinka) i odmah mu kreira timesheet.
2. Admin objavljuje poruku dobrodošlice na Buzz feedu i odjavljuje se.
3. Novi korisnik se prijavljuje, lajkuje objavu dobrodošlice i ispod nje ostavlja komentar.

## Pokretanje lokalno

```bash
npm install
npx playwright install --with-deps chromium

npm test                  # svi testovi
npm run test:smoke        # samo @smoke testovi
npm run test:headed       # sa vidljivim preglednikom
npm run test:ui           # Playwright UI mod
npm run test:report       # otvara HTML izvještaj
```

Pokretanje jedne datoteke (Windows napomena: `npm test <datoteka>` ne prosljeđuje argumente):

```bash
npx playwright test tests/onboarding.spec.ts --headed
```

Za stabilnije lokalno izvršavanje na dijeljenoj demo instanci koristi se jedan worker: `npx playwright test --workers=1`.

## CI/CD pipeline

Workflow `.github/workflows/playwright.yml` se pokreće na `push`, `pull_request` i ručno (`workflow_dispatch`):

1. instalacija zavisnosti i Chromiuma,
2. izvršavanje svih testova (`continue-on-error`, da se izvještaji uvijek generišu),
3. upis rezultata u CSV historiju (`scripts/record-history.js`),
4. automatski commit CSV datoteka (`permissions: contents: write`),
5. upload artefakata: `playwright-report` (HTML) i `junit-report` (14 dana).

Napomena: pošto pipeline sam commit-a CSV historiju, prije svakog `git push` uradite `git pull --rebase`.

## Izvještaji i artefakti

- HTML izvještaj, JUnit XML i JSON (`playwright.config.ts`)
- trace, screenshot i video za neuspjele testove
- historija izvršavanja: `run-history.csv` i `test-history.csv`

## Napomene o demo instanci

Javna demo instanca je dijeljena, povremeno se resetuje i može biti spora, zato konfiguracija koristi duže timeoute
(test 180 s, akcija 30 s, navigacija 60 s) te 2 ponovna pokušaja i 2 workera u CI okruženju. Autocomplete polja
(Vue komponente) zahtijevaju `pressSequentially` umjesto `fill()`. Politika lozinke: najmanje 15 znakova ILI
najmanje 8 znakova uz broj i malo slovo.
