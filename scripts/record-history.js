/**
 * record-history.js
 *
 * Čita rezultate posljednjeg Playwright izvršavanja (results/results.json,
 * generisan ugrađenim json reporterom) i dopisuje po jedan red u
 * test-history.csv za svaki testni slučaj, plus jedan sažeti red u
 * run-history.csv za cijeli run.
 *
 * Namjerno je napisan bez vanjskih zavisnosti (samo Node.js fs/path),
 * kako bi radio i lokalno i u CI/CD bez dodatne instalacije.
 *
 * Pokretanje: node scripts/record-history.js
 */
const fs = require('fs');
const path = require('path');
 
const RESULTS_JSON = path.join(__dirname, '..', 'results', 'results.json');
const TEST_HISTORY_CSV = path.join(__dirname, '..', 'test-history.csv');
const RUN_HISTORY_CSV = path.join(__dirname, '..', 'run-history.csv');
 
function csvEscape(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}
 
function ensureFileWithHeader(filePath, header) {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, header + '\n', 'utf8');
  }
}
 
function extractTestCaseId(title) {
  const match = title.match(/TC-\d{3}/);
  return match ? match[0] : '';
}
 
// Rekurzivno prolazi kroz suites (fajlovi -> describe blokovi -> testovi)
function collectTests(suites, acc = []) {
  for (const suite of suites || []) {
    for (const spec of suite.specs || []) {
      for (const test of spec.tests || []) {
        const lastResult = test.results?.[test.results.length - 1];
        acc.push({
          title: spec.title,
          tcId: extractTestCaseId(spec.title),
          status: test.status, // 'expected' | 'unexpected' | 'flaky' | 'skipped'
          retries: (test.results || []).length - 1,
          durationMs: lastResult ? lastResult.duration : 0,
        });
      }
    }
    if (suite.suites) collectTests(suite.suites, acc);
  }
  return acc;
}
 
function statusToLabel(status) {
  switch (status) {
    case 'expected': return 'PROŠAO';
    case 'unexpected': return 'PAO';
    case 'flaky': return 'PROŠAO (uz retry)';
    case 'skipped': return 'PRESKOČEN';
    default: return status || 'NEPOZNATO';
  }
}
 
 
const README_PATH = path.join(__dirname, '..', 'README.md');
const START = '<!-- RESULTS:START -->';
const END = '<!-- RESULTS:END -->';
 
function statusIcon(status) {
  if (status === 'expected') return '✅ Passed';
  if (status === 'flaky') return '⚠️ Passed (uz retry)';
  if (status === 'skipped') return '⏭️ Skipped';
  return '❌ Failed';
}
 
// Prepisuje tabelu rezultata u README.md izmedju oznaka RESULTS:START i RESULTS:END
function updateReadme(tests, runDate, passed, failed) {
  if (!fs.existsSync(README_PATH)) return;
  const readme = fs.readFileSync(README_PATH, 'utf8');
  if (!readme.includes(START) || !readme.includes(END)) {
    console.log('README.md nema oznake RESULTS:START/END - preskačem ažuriranje.');
    return;
  }
  const rows = tests
    .slice()
    .sort((a, b) => a.title.localeCompare(b.title))
    .map(t => {
      const ids = (t.title.match(/TC-\d{3}(\/TC-\d{3})?/) || [''])[0];
      const name = t.title.replace(/^TC-\d{3}(\/TC-\d{3})?:?\s*/, '').replace(/\|/g, '/');
      return `| ${ids} | ${name} | ${statusIcon(t.status)} | ${(t.durationMs / 1000).toFixed(1)} s |`;
    });
  const table = [
    `**Zadnje izvršavanje:** ${runDate.slice(0, 16).replace('T', ' ')} UTC – prošlo ${passed}, palo ${failed}, ukupno ${tests.length}`,
    '',
    '| TC | Test | Status | Trajanje |',
    '|----|------|--------|----------|',
    ...rows,
  ].join('\n');
  const before = readme.slice(0, readme.indexOf(START) + START.length);
  const after = readme.slice(readme.indexOf(END));
  fs.writeFileSync(README_PATH, `${before}\n${table}\n${after}`, 'utf8');
  console.log('README.md ažuriran sa zadnjim rezultatima.');
}
 
function main() {
  if (!fs.existsSync(RESULTS_JSON)) {
    console.error(`Nije pronađen ${RESULTS_JSON}. Prvo pokreni testove: npx playwright test`);
    process.exit(1);
  }
 
  const raw = JSON.parse(fs.readFileSync(RESULTS_JSON, 'utf8'));
  const runDate = new Date().toISOString();
  const tests = collectTests(raw.suites);
 
  // ---- test-history.csv: jedan red po testnom slučaju po run-u ----
  ensureFileWithHeader(TEST_HISTORY_CSV, 'Datum,ID testa,Naziv,Status,Broj pokušaja,Trajanje (s)');
  const testRows = tests.map(t => [
    runDate,
    t.tcId,
    t.title,
    statusToLabel(t.status),
    t.retries + 1,
    (t.durationMs / 1000).toFixed(1),
  ].map(csvEscape).join(','));
  fs.appendFileSync(TEST_HISTORY_CSV, testRows.join('\n') + '\n', 'utf8');
 
  // ---- run-history.csv: jedan red po cijelom run-u (sažetak) ----
  ensureFileWithHeader(RUN_HISTORY_CSV, 'Datum,Ukupno,Prošlo,Palo,Flaky,Preskočeno,Trajanje (min)');
  const passed = tests.filter(t => t.status === 'expected' || t.status === 'flaky').length;
  const failed = tests.filter(t => t.status === 'unexpected').length;
  const flaky = tests.filter(t => t.status === 'flaky').length;
  const skipped = tests.filter(t => t.status === 'skipped').length;
  const durationMin = raw.stats?.duration ? (raw.stats.duration / 60000).toFixed(2) : '';
 
  const runRow = [runDate, tests.length, passed, failed, flaky, skipped, durationMin]
    .map(csvEscape).join(',');
  fs.appendFileSync(RUN_HISTORY_CSV, runRow + '\n', 'utf8');
 
  updateReadme(tests, runDate, passed, failed);
 
  console.log(`Zapisano: ${tests.length} testova u test-history.csv, 1 red u run-history.csv`);
  console.log(`  Prošlo: ${passed} | Palo: ${failed} | Flaky: ${flaky} | Preskočeno: ${skipped}`);
}
 
main();