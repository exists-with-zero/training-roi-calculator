// Wording checks against the message catalog in docs/user-stories.md, through the screen model.
// Written by the independent QA tester from docs/ and CLAUDE.md only, never from src/.
// Every string below is typed from the catalog, character for character.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, update, view } from '../../src/view.js';

const KEYS = ['learners', 'licenseCost', 'trainingHours', 'hourlyCost', 'hoursSaved'];
const W1 = ['50', '400', '10', '40', '2'];

const input = (state, field, text) => update(state, { type: 'input', field, text });
const calc = (state) => update(state, { type: 'calculate' });

function typeAll(state, texts) {
  return KEYS.reduce((s, field, i) => input(s, field, texts[i]), state);
}

function screenFor(texts) {
  return view(calc(typeAll(initialState(), texts)));
}

function withField(key, text) {
  const texts = [...W1];
  texts[KEYS.indexOf(key)] = text;
  return texts;
}

const fieldOf = (screen, key) => screen.fields.find((f) => f.key === key);

// ---------- Page ----------

test('Catalog: the main heading is N-14 and the introduction is N-15', () => {
  const { page } = view(initialState());
  assert.equal(page.heading, 'Training ROI Calculator');
  assert.equal(page.intro, 'Enter five figures about a training program to see its Year 1 return.');
});

test('Catalog: the buttons read N-01 "Calculate" and N-02 "Clear all"', () => {
  const { page } = view(initialState());
  assert.equal(page.calculate, 'Calculate');
  assert.equal(page.clear, 'Clear all');
});

test('Catalog: the five fields have the labels and hints of the Fields table, in order', () => {
  const { fields } = view(initialState());
  assert.deepEqual(fields.map((f) => f.key), KEYS);
  assert.deepEqual(fields.map((f) => f.label), [
    'Number of learners',
    'License cost per learner',
    'Training hours per learner',
    'Average employee cost per hour',
    'Hours saved per learner per month',
  ]);
  // Fields 1 to 3 have no hint ("—" in the table).
  assert.deepEqual(fields.map((f) => f.hint || null), [null, null, null, 'Salary plus overheads', 'After training']);
});

test('Catalog: the empty form starts with empty fields and N-30 in the results area', () => {
  const screen = view(initialState());
  assert.deepEqual(screen.fields.map((f) => f.value), ['', '', '', '', '']);
  assert.equal(screen.resultsPlaceholder, 'Your Year 1 results will appear here.');
});

// ---------- Results, working and assumptions ----------

test('Catalog: results heading N-03, result labels N-04, working heading N-10, note N-12 and assumptions heading N-13', () => {
  const { results } = screenFor(W1);
  assert.equal(results.heading, 'Year 1 results');
  assert.deepEqual(results.rows.map((r) => r.label), ['Total cost', 'Annual benefit', 'Net benefit', 'ROI', 'Payback period']);
  assert.equal(results.working.heading, 'How this was calculated');
  assert.equal(results.working.note, 'Results are rounded: amounts to 2 decimal places, ROI and payback to 1. Where rounding hides digits, the working shows the exact amount used, so every step can be checked on a calculator.');
  assert.equal(results.assumptions.heading, 'Assumptions');
});

test('Catalog: formulas in words N-24 to N-28', () => {
  const { results } = screenFor(W1);
  assert.deepEqual(results.working.blocks.map((b) => b.lines[0]), [
    '= (License cost per learner + Training hours per learner × Average employee cost per hour) × Number of learners',
    '= Hours saved per learner per month × 12 × Average employee cost per hour × Number of learners',
    '= Annual benefit − Total cost',
    '= Net benefit ÷ Total cost × 100',
    '= Total cost ÷ (Annual benefit ÷ 12)',
  ]);
});

test('Catalog: warning N-05 and payback note N-07 (W-7)', () => {
  const { results } = screenFor(['50', '600', '10', '40', '2']);
  assert.equal(results.warning, 'This program costs more than it returns in Year 1');
  assert.equal(results.rows[4].note, 'Longer than the 12-month period this calculation covers');
});

test('Catalog: N-06 "Does not pay back" and N-11 (W-8)', () => {
  const { results } = screenFor(['50', '400', '10', '40', '0']);
  assert.equal(results.rows[4].value, 'Does not pay back');
  assert.ok(results.working.blocks[4].lines.includes('Annual benefit is 0, so the cost is never paid back.'));
});

test('Catalog: N-08 "Less than 0.1 months" (W-11)', () => {
  const { results } = screenFor(['1', '0', '0.01', '1', '160']);
  assert.equal(results.rows[4].value, 'Less than 0.1 months');
});

test('Catalog: N-19 "{value}%", N-20 "{value} months" and N-21 "{exact} (shown as {rounded})" (W-3)', () => {
  const { results } = screenFor(['2', '29.45', '0.75', '32.99', '0.75']);
  assert.equal(results.rows[3].value, '447.9%');
  assert.equal(results.rows[4].value, '2.2 months');
  assert.equal(results.working.blocks[0].lines[2], '= 108.385 (shown as 108.39)');
});

test('Catalog: N-09 shows after an input change', () => {
  const state = input(calc(typeAll(initialState(), W1)), 'learners', '5');
  assert.equal(view(state).notice, 'Inputs changed. Select Calculate to see updated results.');
});

test('Catalog: announcements N-17, N-23 and N-18', () => {
  assert.equal(screenFor(W1).announce, 'Results updated.');
  assert.equal(screenFor(['50', '600', '10', '40', '2']).announce, 'Results updated. This program costs more than it returns in Year 1.');
  assert.equal(view(update(initialState(), { type: 'clear' })).announce, 'All fields cleared.');
});

// ---------- Error messages ----------

test('Catalog: error summary heading M-12 "There is a problem"', () => {
  assert.equal(screenFor(withField('learners', '')).errorSummary.heading, 'There is a problem');
});

test('Catalog: M-01 to M-03 fill {name} and {Label} for every field', () => {
  const expected = {
    learners: ['Enter the number of learners', 'Enter the number of learners without a currency symbol', 'Number of learners cannot be negative'],
    licenseCost: ['Enter the license cost per learner', 'Enter the license cost per learner without a currency symbol', 'License cost per learner cannot be negative'],
    trainingHours: ['Enter the training hours per learner', 'Enter the training hours per learner without a currency symbol', 'Training hours per learner cannot be negative'],
    hourlyCost: ['Enter the average employee cost per hour', 'Enter the average employee cost per hour without a currency symbol', 'Average employee cost per hour cannot be negative'],
    hoursSaved: ['Enter the hours saved per learner per month', 'Enter the hours saved per learner per month without a currency symbol', 'Hours saved per learner per month cannot be negative'],
  };
  for (const key of KEYS) {
    const got = ['', '$1', '-1'].map((typed) => fieldOf(screenFor(withField(key, typed)), key).error);
    assert.deepEqual(got, expected[key], key);
  }
});

test('Catalog: M-04 to M-07 fill {Label} in fields 2 to 5', () => {
  const expected = {
    licenseCost: ['Use a dot for decimals, e.g. 12.5', 'License cost per learner must be a number, e.g. 40 or 12.5', 'License cost per learner can have up to 2 decimal places'],
    trainingHours: ['Use a dot for decimals, e.g. 12.5', 'Training hours per learner must be a number, e.g. 40 or 12.5', 'Training hours per learner can have up to 2 decimal places'],
    hourlyCost: ['Use a dot for decimals, e.g. 12.5', 'Average employee cost per hour must be a number, e.g. 40 or 12.5', 'Average employee cost per hour can have up to 2 decimal places'],
    hoursSaved: ['Use a dot for decimals, e.g. 12.5', 'Hours saved per learner per month must be a number, e.g. 40 or 12.5', 'Hours saved per learner per month can have up to 2 decimal places'],
  };
  for (const key of Object.keys(expected)) {
    const got = ['1,5', 'x', '1.555'].map((typed) => fieldOf(screenFor(withField(key, typed)), key).error);
    assert.deepEqual(got, expected[key], key);
  }
});

test('Catalog: M-06, M-08 and M-09 read exactly as in the catalog', () => {
  assert.equal(fieldOf(screenFor(withField('learners', 'x')), 'learners').error, 'Number of learners must be a whole number, e.g. 50');
  assert.equal(fieldOf(screenFor(withField('learners', '0')), 'learners').error, 'Number of learners must be at least 1');
  assert.equal(fieldOf(screenFor(withField('hourlyCost', '0')), 'hourlyCost').error, 'Average employee cost per hour must be more than 0');
});

test('Catalog: M-10 writes {maximum} with commas between thousands (100,000 · 1,000 · 160)', () => {
  const over = { learners: '100001', licenseCost: '100001', trainingHours: '1001', hourlyCost: '1001', hoursSaved: '161' };
  const expected = {
    learners: 'Number of learners must be 100,000 or less',
    licenseCost: 'License cost per learner must be 100,000 or less',
    trainingHours: 'Training hours per learner must be 1,000 or less',
    hourlyCost: 'Average employee cost per hour must be 1,000 or less',
    hoursSaved: 'Hours saved per learner per month must be 160 or less',
  };
  for (const key of KEYS) {
    assert.equal(fieldOf(screenFor(withField(key, over[key])), key).error, expected[key], key);
  }
});

test('Catalog: M-11 reads exactly as in the catalog', () => {
  assert.equal(
    fieldOf(screenFor(['50', '0', '0', '40', '2']), 'licenseCost').error,
    'Total cost must be more than 0. Enter a license cost or training hours.',
  );
});

test('Catalog: N-22 "{Label}: {message}" prefixes M-04 in the error summary, and nothing else', () => {
  const screen = screenFor(['x', '1,5', '', '-1', '1,5']);
  assert.deepEqual(screen.errorSummary.items.map((item) => item.text), [
    'Number of learners must be a whole number, e.g. 50',
    'License cost per learner: Use a dot for decimals, e.g. 12.5',
    'Enter the training hours per learner',
    'Average employee cost per hour cannot be negative',
    'Hours saved per learner per month: Use a dot for decimals, e.g. 12.5',
  ]);
});
