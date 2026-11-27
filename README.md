# OrangeHRM – Automatizirani testni projekat (Playwright + TypeScript)
 
[![Playwright Tests](../../actions/workflows/playwright.yml/badge.svg)](../../actions/workflows/playwright.yml)
![Views](https://komarev.com/ghpvc/?username=adnamaric&label=Views&color=blue)
 
Projekat automatizira testiranje web aplikacije **OrangeHRM** (demo instanca
https://opensource-demo.orangehrmlive.com, korisnik `Admin` / `admin123`)
pomoću **Playwright Test + TypeScript** uz **Page Object Model (POM)** i
**CI/CD pipeline** na GitHub Actions.
 
## Struktura projekta
 
```text
orangehrm-playwright-tests/
├── .github/workflows/playwright.yml   # CI/CD pipeline
├── fixtures/
│   ├── test-data.ts                   # Zajednički testni podaci
│   └── onboarding-data.ts             # Podaci za onboarding (jedinstveni ID, username, poruke)
├── pages/                             # Page Object klase
│   ├── BasePage.ts                    # Zajedničke metode (navigacija, klik, čekanje)
│   ├── LoginPage.ts
│   ├── PimPage.ts                     # Zaposlenici (dodavanje, pretraga, brisanje, Create Login Details, granične vrijednosti)
│   ├── LeavePage.ts
│   ├── UserManagementPage.ts
│   ├── BuzzPage.ts                    # Objave, lajkovi, komentari
│   ├── TimesheetPage.ts               # Kreiranje i uređivanje timesheeta
│   ├── ClaimPage.ts                   # Claim: Submit Claim, My Claims, Employee Claims, odobravanje
│   └── RecruitmentPage.ts             # Recruitment: pozicije, kandidati, promjena statusa
├── tests/
│   ├── login.spec.ts                  # TC-001, TC-002, TC-009, TC-025
│   ├── pim.spec.ts                    # TC-003, TC-004, TC-010, TC-022 do TC-024, TC-026
│   ├── leave.spec.ts                  # TC-007
│   ├── onboarding.spec.ts             # TC-013 / TC-014 (objedinjeni scenarij u jednom testu)
│   ├── claim.spec.ts                  # TC-015 (zahtjev za smještaj, odobravanje)
│   └── recruitment.spec.ts            # TC-016 do TC-021 (Recruitment tok)
├── scripts/record-history.js          # Upisuje rezultate u CSV historiju
├── playwright.config.ts
└── package.json
```
 
U projektu je ukupno **19 automatiziranih testova u 6 datoteka**, koji pokrivaju **21 testni slučaj**
(TC-001 do TC-004, TC-007, TC-009, TC-010, TC-013 do TC-026). Preostalih 5 slučajeva
(TC-005, TC-006, TC-008, TC-011, TC-012) izvodi se ručno.
 
## Pokrivenost testnih slučajeva
 
| TC | Opis | Datoteka |
|----|------|----------|
| TC-001 | Uspješna prijava sa validnim podacima (@smoke) | login.spec.ts |
| TC-002 | Prijava sa neispravnom lozinkom | login.spec.ts |
| TC-003 | Dodavanje novog zaposlenika u PIM-u | pim.spec.ts |
| TC-004 | Pretraga zaposlenika po imenu (@smoke) | pim.spec.ts |
| TC-007 | Podnošenje zahtjeva za godišnji odmor | leave.spec.ts |
| TC-009 | Odjava iz aplikacije | login.spec.ts |
| TC-010 | Brisanje zaposlenika | pim.spec.ts |
| TC-013 | Onboarding: Buzz objava dobrodošlice, lajk i komentar novog korisnika | onboarding.spec.ts |
| TC-014 | Kreiranje timesheeta za novog zaposlenika (projekt Apache, aktivnost Implementation) | onboarding.spec.ts |
| TC-015 | Claim: zaposlenik predaje zahtjev za smještaj (Accommodation, 300 USD), admin ga odobrava (status Paid) | claim.spec.ts |
| TC-016 / TC-017 | Recruitment: admin dodaje poziciju i kandidata za tu poziciju | recruitment.spec.ts |
| TC-018 | Recruitment: pronalazak kandidata i Shortlist | recruitment.spec.ts |
| TC-019 | Recruitment: interview označen kao prošao | recruitment.spec.ts |
| TC-020 | Recruitment: kandidatu se nudi posao (Offer Job) | recruitment.spec.ts |
| TC-021 | Recruitment: kandidat se zapošljava (Hire) | recruitment.spec.ts |
| TC-022 | Granična dužina imena i prezimena (30 i 31 znak) | pim.spec.ts |
| TC-023 | Granična dužina Employee Id (10 i 11 znakova) | pim.spec.ts |
| TC-024 | Granične dužine korisničkog imena (5 / 40) i lozinke (7 / 64) | pim.spec.ts |
| TC-025 | Tabela odlučivanja za prijavu: pogrešan username, pogrešna lozinka, oboje pogrešno | login.spec.ts |
| TC-026 | Ime sa specijalnim znakovima i razmacima (pogađanje grešaka) | pim.spec.ts |
 
### Claim scenarij (TC-015)
1. Admin kreira zaposlenika sa login nalogom i odjavljuje se.
2. Zaposlenik se prijavljuje, u Claim modulu kreira zahtjev (Event: Accommodation), dodaje trošak (iznos 300 i napomena) i predaje ga; u My Claims status je Submitted.
3. Admin u Employee Claims pronalazi zahtjev (pretraga po imenu i Employee ID-u), odobrava ga i provjerava da je status Paid.
### Onboarding scenarij (TC-013 / TC-014)
1. Admin kreira zaposlenika sa Create Login Details (jedinstveni Employee ID, username, lozinka) i odmah mu kreira timesheet.
2. Admin objavljuje poruku dobrodošlice na Buzz feedu i odjavljuje se.
3. Novi korisnik se prijavljuje, lajkuje objavu dobrodošlice i ispod nje ostavlja komentar.
### Recruitment scenarij (TC-016 do TC-021)
Tok kandidata od prijave do zapošljavanja: dodavanje pozicije i kandidata, Shortlist, Interview (Pass), Offer Job i Hire.
Svaki korak je zaseban test, a status kandidata se provjerava nakon svake promjene.
 
### Granične vrijednosti (TC-022 do TC-024)
Testovi provjeravaju maksimalnu dužinu polja u formi Add Employee: ime i prezime (30), Employee Id (10),
korisničko ime (min 5, max 40) i lozinka (min 7, max 64). Za svako polje se provjerava vrijednost na granici
(prihvaćena) i neposredno izvan nje (odbijena uz poruku o grešci).
 
### Tabela odlučivanja i pogađanje grešaka (TC-025, TC-026)
TC-025 provjerava tri neispravne kombinacije podataka za prijavu (pogrešan username, pogrešna lozinka, oboje
pogrešno) i očekuje poruku "Invalid credentials"; četvrta kombinacija (oba ispravna) pokrivena je testom TC-001.
TC-026 dodaje zaposlenika čije ime sadrži apostrof, crticu, razmak i dijakritike, te provjerava da se zaposlenik
može pronaći pretragom.
 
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
 
> [!TIP]
> Na Windowsu `npm test <datoteka>` ne prosljeđuje argumente, pa se pojedina datoteka pokreće ovako:
 
```bash
npx playwright test tests/onboarding.spec.ts --headed
```
 
> [!NOTE]
> Za stabilnije izvršavanje na dijeljenoj demo instanci koristi se najviše 2 workera: `npx playwright test --workers=2`. Veći paralelizam opterećuje demo server i uzrokuje nasumične padove (npr. istek čekanja pri prijavi).
 
## CI/CD pipeline
 
Workflow `.github/workflows/playwright.yml` se pokreće na `push`, `pull_request` i ručno (`workflow_dispatch`):
 
1. instalacija zavisnosti i Chromiuma,
2. izvršavanje svih testova (`continue-on-error`, da se izvještaji uvijek generišu),
3. upis rezultata u CSV historiju (`scripts/record-history.js`),
4. automatski commit CSV datoteka (`permissions: contents: write`),
5. upload artefakata: `playwright-report` (HTML) i `junit-report` (14 dana).
> [!WARNING]
> Pipeline automatski commituje CSV historiju nakon svakog izvršavanja, pa prije svakog `git push` uradite `git pull --rebase`.
 
## Izvještaji i artefakti
 
- HTML izvještaj, JUnit XML i JSON (`playwright.config.ts`)
- trace, screenshot i video za neuspjele testove
- historija izvršavanja: `run-history.csv` i `test-history.csv`
## Napomene o demo instanci
 
Javna demo instanca je dijeljena, povremeno se resetuje i može biti spora, zato konfiguracija koristi duže timeoute
(test 180 s, akcija 30 s, navigacija 60 s) te 2 ponovna pokušaja i 2 workera u CI okruženju. Autocomplete polja
(Vue komponente) zahtijevaju `pressSequentially` umjesto `fill()`. Politika lozinke: najmanje 15 znakova ILI
najmanje 8 znakova uz broj i malo slovo. Ograničenja polja u formi Add Employee: ime/prezime 30, Employee Id 10,
korisničko ime 5–40, lozinka 7–64 znaka.
 
