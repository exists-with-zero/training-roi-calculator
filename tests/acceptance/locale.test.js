// AC-04 "Same everywhere": the results don't depend on the language setting, and the same
// inputs always give the same results. The browser half of AC-04 is a manual check.
// Written by the independent QA tester from docs/ and CLAUDE.md only, never from src/.
//
// Node can't switch its locale while running, so this file makes German the default for every
// locale-sensitive number formatter BEFORE the app's modules load. Code that relies on the
// default locale would then write 40.000,00 instead of 40,000.00. node --test runs each test
// file in its own process, so this doesn't reach any other file.

import { test } from 'node:test';
import assert from 'node:assert/strict';

const GERMAN = 'de-DE';
const OriginalNumberFormat = Intl.NumberFormat;
function GermanNumberFormat(locales, options) {
  return new OriginalNumberFormat(locales ?? GERMAN, options);
}
GermanNumberFormat.prototype = OriginalNumberFormat.prototype;
GermanNumberFormat.supportedLocalesOf = OriginalNumberFormat.supportedLocalesOf.bind(OriginalNumberFormat);
Intl.NumberFormat = GermanNumberFormat;

const originalNumberToLocale = Number.prototype.toLocaleString;
Number.prototype.toLocaleString = function toLocaleString(locales, options) {
  return originalNumberToLocale.call(this, locales ?? GERMAN, options);
};
const originalBigIntToLocale = BigInt.prototype.toLocaleString;
BigInt.prototype.toLocaleString = function toLocaleString(locales, options) {
  return originalBigIntToLocale.call(this, locales ?? GERMAN, options);
};

// Load the app only now, so nothing it sets up at load time escapes the German default.
const { initialState, update, view } = await import('../../src/view.js');

const KEYS = ['learners', 'licenseCost', 'trainingHours', 'hourlyCost', 'hoursSaved'];

function screenFor(texts, state = initialState()) {
  let s = state;
  for (const [i, field] of KEYS.entries()) s = update(s, { type: 'input', field, text: texts[i] });
  s = update(s, { type: 'calculate' });
  return { state: s, screen: view(s) };
}
const values = (texts) => screenFor(texts).screen.results.rows.map((row) => row.value);

test('AC-04: this file\'s German number formatting is in effect (a check on the test itself)', () => {
  assert.equal((40000).toLocaleString(), '40.000');
  assert.equal(new Intl.NumberFormat().format(1234.5), '1.234,5');
});

test('AC-04: with German as the default language, W-1\'s total cost still shows 40,000.00, not 40.000,00', () => {
  assert.deepEqual(values(['50', '400', '10', '40', '2']), ['40,000.00', '48,000.00', '8,000.00', '20.0%', '10.0 months']);
});

test('AC-04: with German as the default language, negative and large figures keep their format (W-7, W-10, W-5)', () => {
  assert.deepEqual(values(['50', '600', '10', '40', '2']), ['50,000.00', '48,000.00', '-2,000.00', '-4.0%', '12.5 months']);
  assert.deepEqual(values(['100,000', '100,000', '1,000', '1,000', '160']), ['110,000,000,000.00', '192,000,000,000.00', '82,000,000,000.00', '74.5%', '6.9 months']);
  assert.deepEqual(values(['2', '8.37', '0.25', '14.88', '1.25']), ['24.18', '446.40', '422.22', '1,746.2%', '0.7 months']);
});

test('AC-04: with German as the default language, the working keeps commas for thousands and dots for decimals (W-3, W-10)', () => {
  const w3 = screenFor(['2', '29.45', '0.75', '32.99', '0.75']).screen.results.working.blocks;
  assert.equal(w3[0].lines[2], '= 108.385 (shown as 108.39)');
  assert.equal(w3[2].lines[1], '= 593.82 − 108.385');
  const w10 = screenFor(['100,000', '100,000', '1,000', '1,000', '160']).screen.results.working.blocks;
  assert.equal(w10[0].lines[1], '= (100,000.00 + 1,000 × 1,000.00) × 100,000');
});

test('AC-04: with German as the default language, input is still read with a dot for decimals ("12,5" gets M-04)', () => {
  const { screen } = screenFor(['50', '12,5', '10', '40', '2']);
  assert.equal(screen.fields.find((f) => f.key === 'licenseCost').error, 'Use a dot for decimals, e.g. 12.5');
  // "1,500" and "1,234.56" are still read with commas as thousands separators (AC-13, AC-21).
  // By hand: total = (1,234.56 + 10 × 40) × 1,500 = 1,634.56 × 1,500 = 2,451,840.00.
  assert.equal(values(['1,500', '1,234.56', '10', '40', '2'])[0], '2,451,840.00');
});

test('AC-04: the same inputs give identical results every time, whatever came before', () => {
  const w3 = ['2', '29.45', '0.75', '32.99', '0.75'];
  const first = screenFor(w3).screen.results;
  const again = screenFor(w3).screen.results;
  assert.deepEqual(again, first);
  // After other results, errors and Clear all, the same inputs still give the same results.
  let state = screenFor(['50', '600', '10', '40', '2']).state;
  state = screenFor(['', 'x', '-1', '0', '12,5'], state).state;
  state = update(state, { type: 'clear' });
  const later = screenFor(w3, state).screen.results;
  assert.deepEqual(later, first);
});
