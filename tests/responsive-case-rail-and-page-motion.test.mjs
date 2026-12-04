import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('case sections share a sticky row above the reading column', async () => {
  const caseView = await readFile(
    new URL('../src/components/modules/CaseLawView.tsx', import.meta.url),
    'utf8',
  );

  assert.match(caseView, /aria-label="Case sections" className="sticky top-16/);
  assert.match(caseView, /aria-current=\{tab === id \? 'page' : undefined\}/);
  assert.match(caseView, /<summary[^>]*>Case details<\/summary>/);
  assert.doesNotMatch(caseView, /lawpex-case-mobile-rail/);
});

test('landing pages use the shared blur-free viewport reveal system only', async () => {
  const app = await readFile(new URL('../src/App.tsx', import.meta.url), 'utf8');
  const css = await readFile(new URL('../src/index.css', import.meta.url), 'utf8');

  assert.match(app, /const pageCardSelectors/);
  assert.match(app, /const animatedLandingPaths = new Set\(\[/);
  assert.match(app, /'\/areas-of-law'/);
  assert.match(app, /'\/nigerian-laws'/);
  assert.match(app, /'\/courtroom-practicals'/);
  assert.match(app, /'\/learning'/);
  assert.match(app, /if \(!animatedLandingPaths\.has\(pathname\)\)/);
  assert.match(app, /pathname\.startsWith\('\/documents\/'\)/);
  assert.doesNotMatch(app, /pathname\.startsWith\('\/documents\/'\).*animatedLandingPaths/);
  assert.match(app, /MutationObserver/);
  assert.match(app, /\.lawpex-report-page/);

  const revealRule = css.slice(css.indexOf('.lawpex-reveal {'), css.indexOf('.lawpex-reveal-in {'));
  assert.doesNotMatch(revealRule, /blur|filter/);
  assert.match(css, /prefers-reduced-motion: reduce/);

  const courtRules = await readFile(
    new URL('../src/components/modules/CourtRulesView.tsx', import.meta.url),
    'utf8',
  );
  const laws = await readFile(
    new URL('../src/components/modules/NigerianLawsView.tsx', import.meta.url),
    'utf8',
  );
  const card = await readFile(new URL('../src/components/LibraryCard.tsx', import.meta.url), 'utf8');
  assert.match(courtRules, /<LibraryCard/);
  assert.match(laws, /<LibraryCard/);
  assert.match(card, /<Link to=\{to\} data-lawpex-reveal/);
  assert.match(card, /<CardIllustration[^>]+lawpex-no-reveal/);
});
