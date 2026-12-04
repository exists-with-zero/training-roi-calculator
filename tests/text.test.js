// Tests for src/text.js. The expected wording is read from the catalog in
// docs/user-stories.md, so the code can't drift from the docs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as textModule from '../src/text.js';
import {
  LABELS, NAMES, HINTS, MESSAGES, TEXT, RESULT_LABELS, ASSUMPTIONS, FORMULAS, message, fill,
} from '../src/text.js';
import { DOC_MESSAGES, DOC_TEXT, DOC_ASSUMPTIONS, DOC_FIELDS, codeBlockAfter, groups } from './fixtures/catalog.js';
import { readFileSync } from 'node:fs';

// index.html holds the only text that must exist before JavaScript runs (D-30).
// Read when a test needs it, so a missing file fails only those tests.
const page = () => readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
const START_HINT = /<p id="start-hint"[^>]*>([^<]*)<\/p>/;

const KEYS = ['learners', 'licenseCost', 'trainingHours', 'hourlyCost', 'hoursSaved'];
const ids = (prefix, count) => Array.from({ length: count }, (_, i) => `${prefix}-${String(i + 1).padStart(2, '0')}`);

test('Catalog: field labels, names and hints match the Fields table', () => {
  assert.equal(DOC_FIELDS.length, 5);
  DOC_FIELDS.forEach((row, i) => {
    const key = KEYS[i];
    assert.equal(LABELS[key], row[1], `${key} label`);
    assert.equal(HINTS[key], row[2] === '—' ? null : row[2], `${key} hint`);
    assert.equal(NAMES[key], row[3], `${key} name`);
  });
});

test('Catalog: every error message M-01 to M-12 matches, character for character', () => {
  assert.deepEqual(Object.keys(DOC_MESSAGES), ids('M', 12));
  assert.deepEqual(MESSAGES, DOC_MESSAGES);
});

test('Catalog: every screen text N-01 to N-30 matches, character for character', () => {
  assert.deepEqual(Object.keys(DOC_TEXT), ids('N', 30));
  assert.deepEqual(TEXT, DOC_TEXT);
});

test('Catalog: the assumptions A-1 to A-6 match, in order', () => {
  assert.equal(DOC_ASSUMPTIONS.length, 6);
  assert.deepEqual(ASSUMPTIONS, DOC_ASSUMPTIONS);
});

test('Catalog: the result labels come from N-04, in order', () => {
  assert.deepEqual(RESULT_LABELS, ['Total cost', 'Annual benefit', 'Net benefit', 'ROI', 'Payback period']);
});

test('Catalog: the formulas in words are N-24 to N-28, and match the W-1 working in AC-28', () => {
  const blocks = groups(codeBlockAfter('**AC-28 The working**'));
  const formula = (title) => blocks.find((b) => b[0] === title)[1].replace(/^= /, '');
  const expected = {
    totalCost: ['N-24', 'Total cost'],
    annualBenefit: ['N-25', 'Annual benefit'],
    netBenefit: ['N-26', 'Net benefit'],
    roi: ['N-27', 'ROI'],
    payback: ['N-28', 'Payback period'],
  };
  assert.deepEqual(Object.keys(FORMULAS), Object.keys(expected));
  for (const [key, [id, title]] of Object.entries(expected)) {
    assert.equal(FORMULAS[key], DOC_TEXT[id], `${key} is ${id}`);
    assert.equal(DOC_TEXT[id], formula(title), `${id} matches the AC-28 block`);
  }
});

test('D-36: text.js exports no wording that is not in the catalog', () => {
  assert.deepEqual(
    Object.keys(textModule).sort(),
    ['ASSUMPTIONS', 'FORMULAS', 'HINTS', 'LABELS', 'MESSAGES', 'NAMES', 'RESULT_LABELS', 'TEXT', 'fill', 'message'],
  );
  const catalog = new Set([
    ...Object.values(DOC_MESSAGES),
    ...Object.values(DOC_TEXT),
    ...DOC_TEXT['N-04'].split(' · '),
    ...DOC_ASSUMPTIONS,
    ...DOC_FIELDS.flatMap((row) => [row[1], row[2], row[3]]),
  ]);
  const strings = (value) => (typeof value === 'string' ? [value]
    : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : []);
  for (const [name, value] of Object.entries(textModule)) {
    for (const text of strings(value)) assert.ok(catalog.has(text), `${name}: "${text}" is not in the catalog`);
  }
});

test('AC-03: N-19 and N-20 give the ROI and payback formats', () => {
  assert.equal(fill(TEXT['N-19'], { value: '20.0' }), '20.0%');
  assert.equal(fill(TEXT['N-20'], { value: '10.0' }), '10.0 months');
});

test('AC-29: N-21 gives the exact amount followed by "(shown as …)"', () => {
  assert.equal(fill(TEXT['N-21'], { exact: '108.385', rounded: '108.39' }), '108.385 (shown as 108.39)');
});

test('AC-23: N-22 gives the error summary item for M-04, prefixed with the field label', () => {
  const text = fill(TEXT['N-22'], { Label: LABELS.hourlyCost, message: message('M-04', 'hourlyCost') });
  assert.equal(text, 'Average employee cost per hour: Use a dot for decimals, e.g. 12.5');
});

test('AC-44: N-23 joins N-17 and N-05 into the announcement with the warning', () => {
  const text = fill(TEXT['N-23'], { announcement: TEXT['N-17'], warning: TEXT['N-05'] });
  assert.equal(text, 'Results updated. This program costs more than it returns in Year 1.');
});

test('AC-07: M-01 fills in the field name', () => {
  assert.equal(message('M-01', 'learners'), 'Enter the number of learners');
  assert.equal(message('M-01', 'hoursSaved'), 'Enter the hours saved per learner per month');
});

test('AC-16: M-02 fills in the field name', () => {
  assert.equal(message('M-02', 'licenseCost'), 'Enter the license cost per learner without a currency symbol');
});

test('AC-17: M-03 fills in the field label', () => {
  assert.equal(message('M-03', 'trainingHours'), 'Training hours per learner cannot be negative');
});

test('AC-12: M-10 fills in the label and the maximum', () => {
  assert.equal(message('M-10', 'learners', '100,000'), 'Number of learners must be 100,000 or less');
  assert.equal(message('M-10', 'hoursSaved', '160'), 'Hours saved per learner per month must be 160 or less');
});

test('AC-14: M-04 and M-11 have no placeholders and come back unchanged', () => {
  assert.equal(message('M-04', 'hourlyCost'), 'Use a dot for decimals, e.g. 12.5');
  assert.equal(message('M-11', 'licenseCost'), 'Total cost must be more than 0. Enter a license cost or training hours.');
});

test('AC-24: message never returns a half-filled sentence', () => {
  assert.throws(() => message('M-10', 'learners'), /maximum/);
  assert.throws(() => message('M-99', 'learners'));
  assert.throws(() => message('M-01', 'nope'));
  for (const id of Object.keys(MESSAGES)) {
    for (const key of KEYS) {
      const text = message(id, key, '1,000');
      assert.doesNotMatch(text, /[{}]|undefined|null|NaN/, `${id} for ${key}`);
    }
  }
});

test('AC-24: fill refuses to leave a placeholder empty', () => {
  for (const id of ['N-19', 'N-20', 'N-21', 'N-22', 'N-23']) {
    assert.throws(() => fill(TEXT[id], {}), /No value/, id);
  }
});

test('D-30: index.html has the title N-14, the noscript text N-16 and the start hint N-29', () => {
  assert.equal(page().match(/<title>([^<]*)<\/title>/)[1], DOC_TEXT['N-14']);
  const noscript = page().match(/<noscript>([\s\S]*?)<\/noscript>/)[1].replace(/<[^>]+>/g, '').trim();
  assert.equal(noscript, DOC_TEXT['N-16']);
  assert.equal(page().match(START_HINT)[1].trim(), DOC_TEXT['N-29']);
});

test('D-36: index.html has no other text, and no attribute that holds wording', () => {
  const html = page();
  const rest = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<title>[^<]*<\/title>/, '')
    .replace(/<noscript>[\s\S]*?<\/noscript>/, '')
    .replace(START_HINT, '')
    .replace(/<[^>]+>/g, '');
  assert.equal(rest.trim(), '', 'visible text outside title, noscript and the start hint');
  for (const attribute of ['aria-label', 'placeholder', 'alt', 'title', 'value', 'aria-description']) {
    assert.doesNotMatch(html, new RegExp(`\\s${attribute}=`), `index.html has a ${attribute} attribute`);
  }
});

test('Catalog: message() rejects a field name that every object inherits, such as "toString", like any unknown field', () => {
  for (const field of ['toString', 'constructor', '__proto__', 'nope']) {
    assert.throws(() => message('M-01', field), { message: `Unknown field: ${field}` }, field);
  }
});
