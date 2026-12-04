// Tests for src/text.js. The expected wording is read from the catalog in
// docs/user-stories.md, so the code can't drift from the docs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LABELS, NAMES, HINTS, MESSAGES, TEXT, RESULT_LABELS, ASSUMPTIONS, FORMULAS, FRAGMENTS, message, fill,
} from '../src/text.js';
import { DOC_MESSAGES, DOC_TEXT, DOC_ASSUMPTIONS, DOC_FIELDS, codeBlockAfter, groups } from './fixtures/catalog.js';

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

test('Catalog: every screen text N-01 to N-18 matches, character for character', () => {
  assert.deepEqual(Object.keys(DOC_TEXT), ids('N', 18));
  assert.deepEqual(TEXT, DOC_TEXT);
});

test('Catalog: the assumptions A-1 to A-6 match, in order', () => {
  assert.equal(DOC_ASSUMPTIONS.length, 6);
  assert.deepEqual(ASSUMPTIONS, DOC_ASSUMPTIONS);
});

test('Catalog: the result labels come from N-04, in order', () => {
  assert.deepEqual(RESULT_LABELS, ['Total cost', 'Annual benefit', 'Net benefit', 'ROI', 'Payback period']);
});

test('Catalog: the formulas in words match the W-1 working in AC-28', () => {
  const blocks = groups(codeBlockAfter('**AC-28 The working**'));
  const formula = (title) => blocks.find((b) => b[0] === title)[1].replace(/^= /, '');
  assert.equal(FORMULAS.totalCost, formula('Total cost'));
  assert.equal(FORMULAS.annualBenefit, formula('Annual benefit'));
  assert.equal(FORMULAS.netBenefit, formula('Net benefit'));
  assert.equal(FORMULAS.roi, formula('ROI'));
  assert.equal(FORMULAS.payback, formula('Payback period'));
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
  assert.equal(fill(FRAGMENTS.months, { value: '10.0' }), '10.0 months');
  assert.throws(() => fill(FRAGMENTS.months, {}));
});
