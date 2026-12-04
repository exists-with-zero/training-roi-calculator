// Acceptance tests for the six criteria added since the first QA pass:
// AC-60, AC-61, AC-62 and AC-63 (S-6), AC-64 (S-3) and AC-65 (S-2).
// Written by the independent QA tester from docs/ and CLAUDE.md only, never from src/.
// Expected values come from docs/user-stories.md (the message catalog, the worked examples and
// the field tables), or from the hand calculations written in comments next to the assertions.
// Typing, deleting and pasting reach view.js as { type: 'input', field, text }, where text is
// the field's whole content after the change (docs/architecture.md, "Public functions").
// Fields not named in a case hold W-1's values: 50 · 400 · 10 · 40 · 2.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, update, view } from '../../src/view.js';

const KEYS = ['learners', 'licenseCost', 'trainingHours', 'hourlyCost', 'hoursSaved'];
const LABEL = {
  learners: 'Number of learners',
  licenseCost: 'License cost per learner',
  trainingHours: 'Training hours per learner',
  hourlyCost: 'Average employee cost per hour',
  hoursSaved: 'Hours saved per learner per month',
};
const NAME = {
  learners: 'number of learners',
  licenseCost: 'license cost per learner',
  trainingHours: 'training hours per learner',
  hourlyCost: 'average employee cost per hour',
  hoursSaved: 'hours saved per learner per month',
};
const MAXIMUM = { learners: '100,000', licenseCost: '100,000', trainingHours: '1,000', hourlyCost: '1,000', hoursSaved: '160' };

// Catalog: error messages (docs/user-stories.md, "Error messages").
const M01 = (k) => `Enter the ${NAME[k]}`;
const M02 = (k) => `Enter the ${NAME[k]} without a currency symbol`;
const M03 = (k) => `${LABEL[k]} cannot be negative`;
const M04 = 'Use a dot for decimals, e.g. 12.5';
const M05 = (k) => `${LABEL[k]} must be a number, e.g. 40 or 12.5`;
const M06 = 'Number of learners must be a whole number, e.g. 50';
const M08 = 'Number of learners must be at least 1';
const M09 = 'Average employee cost per hour must be more than 0';
const M10 = (k) => `${LABEL[k]} must be ${MAXIMUM[k]} or less`;
const M11 = 'Total cost must be more than 0. Enter a license cost or training hours.';
const M12 = 'There is a problem';

// Catalog: other screen text.
const N05 = 'This program costs more than it returns in Year 1';
const N07 = 'Longer than the 12-month period this calculation covers';
const N09 = 'Inputs changed. Select Calculate to see updated results.';
const N17 = 'Results updated.';
const N18 = 'All fields cleared.';
const N23 = 'Results updated. This program costs more than it returns in Year 1.';
const N30 = 'Your Year 1 results will appear here.';

// What a non-number gets: M-06 in Number of learners, M-05 in fields 2–5 (AC-20, AC-65).
const notANumber = (k) => (k === 'learners' ? M06 : M05(k));
// In the error summary, M-04 is prefixed with the field label (N-22, AC-23). Every other message is as is.
const summaryText = (k, message) => (message === M04 ? `${LABEL[k]}: ${M04}` : message);

// Characters used by AC-65, written as escapes so they can't be lost in an editor.
const TAB = '\t';
const NBSP = ' '; // NO-BREAK SPACE
const TRUE_MINUS = '−'; // MINUS SIGN, as in AC-17's "−5"
const ARABIC_INDIC_50 = '٥٠'; // "٥٠", AC-65's own example
const FULL_WIDTH_50 = '５０'; // "５０", AC-65's own example
const PERSIAN_50 = '۵۰'; // "۵۰", extended Arabic-Indic digits
const DEVANAGARI_50 = '५०'; // "५०"
const MIXED_50 = '5٠'; // "5٠": an ASCII 5 followed by an Arabic-Indic zero
const ARABIC_INDIC_0 = '٠'; // "٠"
const FULL_WIDTH_1500 = '１,５００'; // "１,５００"
const FULL_WIDTH_12_5 = '１２.５'; // "１２.５"

// Worked examples (docs/user-stories.md), inputs and "Shown" figures.
const W1 = ['50', '400', '10', '40', '2'];
const W1_VALUES = ['40,000.00', '48,000.00', '8,000.00', '20.0%', '10.0 months'];
// How W-1's values appear in the working (AC-29).
const W1_SHOWN = { learners: '50', licenseCost: '400.00', trainingHours: '10', hourlyCost: '40.00', hoursSaved: '2' };
const W7 = ['50', '600', '10', '40', '2'];
const W8 = ['50', '400', '10', '40', '0'];
const W10 = ['100,000', '100,000', '1,000', '1,000', '160'];
const W11 = ['1', '0', '0.01', '1', '160'];
const W12 = ['50', '560.01', '10', '40', '2'];
const W13 = ['1', '0', '0.5', '0.01', '1'];
// AC-25's example: net benefit exactly -0.004, shown as 0.00 (D-34).
const AC25_EXAMPLE = ['1', '0.12', '0.4', '0.01', '1'];

const EXAMPLES = [
  { id: 'W-1', inputs: W1, shown: W1_VALUES },
  { id: 'W-2', inputs: ['100', '200', '10', '30', '2'], shown: ['50,000.00', '72,000.00', '22,000.00', '44.0%', '8.3 months'] },
  { id: 'W-3', inputs: ['2', '29.45', '0.75', '32.99', '0.75'], shown: ['108.39', '593.82', '485.44', '447.9%', '2.2 months'] },
  { id: 'W-4', inputs: ['5', '27.27', '0.5', '3.06', '1.5'], shown: ['144.00', '275.40', '131.40', '91.3%', '6.3 months'] },
  { id: 'W-5', inputs: ['2', '8.37', '0.25', '14.88', '1.25'], shown: ['24.18', '446.40', '422.22', '1,746.2%', '0.7 months'] },
  { id: 'W-6', inputs: ['50', '560', '10', '40', '2'], shown: ['48,000.00', '48,000.00', '0.00', '0.0%', '12.0 months'] },
  { id: 'W-7', inputs: W7, shown: ['50,000.00', '48,000.00', '-2,000.00', '-4.0%', '12.5 months'] },
  { id: 'W-8', inputs: W8, shown: ['40,000.00', '0.00', '-40,000.00', '-100.0%', 'Does not pay back'] },
  { id: 'W-9', inputs: ['50', '0', '10', '40', '2'], shown: ['20,000.00', '48,000.00', '28,000.00', '140.0%', '5.0 months'] },
  { id: 'W-10', inputs: W10, shown: ['110,000,000,000.00', '192,000,000,000.00', '82,000,000,000.00', '74.5%', '6.9 months'] },
  { id: 'W-11', inputs: W11, shown: ['0.01', '1,920.00', '1,919.99', '19,199,900.0%', 'Less than 0.1 months'] },
  { id: 'W-12', inputs: W12, shown: ['48,000.50', '48,000.00', '-0.50', '0.0%', '12.0 months'] },
  { id: 'W-13', inputs: W13, shown: ['0.01', '0.12', '0.12', '2,300.0%', '0.5 months'] },
];
const byId = (id) => EXAMPLES.find((ex) => ex.id === id);

// ---------- Helpers ----------

const input = (state, field, text) => update(state, { type: 'input', field, text });
const calc = (state) => update(state, { type: 'calculate' });
const clear = (state) => update(state, { type: 'clear' });

function typeAll(state, texts) {
  return KEYS.reduce((s, field, i) => input(s, field, texts[i]), state);
}

function calculated(texts, state = initialState()) {
  return calc(typeAll(state, texts));
}

function withField(key, text, base = W1) {
  const texts = [...base];
  texts[KEYS.indexOf(key)] = text;
  return texts;
}

// The field's content after each keystroke when `text` is typed into it, starting from `from`.
function keystrokes(text, from = '') {
  const chars = [...text];
  return chars.map((_, i) => from + chars.slice(0, i + 1).join(''));
}

// Type `text` one key at a time after `from`, calling check(screen, where) after every keystroke.
function typeSlowly(state, field, text, check, from = '') {
  for (const content of keystrokes(text, from)) {
    state = input(state, field, content);
    if (check) check(view(state), `${field} now ${JSON.stringify(content)}`);
  }
  return state;
}

const fieldOf = (screen, key) => screen.fields.find((f) => f.key === key);
const errorsOf = (screen) => KEYS.map((key) => fieldOf(screen, key).error || null);
const valuesOf = (screen) => screen.results.rows.map((row) => row.value);
const marksOf = (screen) => screen.results.rows.map((row) => Boolean(row.negative));
const summaryOf = (screen) => screen.errorSummary.items.map((item) => [item.field, item.text]);
const NO_ERRORS = [null, null, null, null, null];

// ======================================================================================
// AC-60 The error summary stays until Calculate
// ======================================================================================

const AC60_START = ['', '12,5', '10', '40', '2'];
const AC60_ITEMS = [
  ['learners', 'Enter the number of learners'],
  ['licenseCost', 'License cost per learner: Use a dot for decimals, e.g. 12.5'],
];

test('AC-60: the example, Number of learners empty and License cost "12,5": typing 50 and 12.5 leaves both items in the summary until Calculate', () => {
  let state = calculated(AC60_START);
  const before = view(state).errorSummary;
  assert.equal(before.heading, M12);
  assert.deepEqual(summaryOf(view(state)), AC60_ITEMS);

  const unchanged = (screen, where) => assert.deepEqual(screen.errorSummary, before, `summary changed after ${where}`);
  state = typeSlowly(state, 'learners', '50', unchanged);
  // Retype the license cost: delete back to "12", then type ".5".
  for (const content of ['12,', '12', '12.', '12.5']) {
    state = input(state, 'licenseCost', content);
    unchanged(view(state), `licenseCost now ${JSON.stringify(content)}`);
  }

  const after = view(calc(state));
  assert.equal(after.errorSummary, null, 'Calculate checks every field again');
  assert.deepEqual(errorsOf(after), NO_ERRORS);
  // By hand, 50 · 12.5 · 10 · 40 · 2:
  // total   = (12.50 + 10 × 40) × 50 = 412.50 × 50 = 20,625            -> 20,625.00
  // benefit = 2 × 12 × 40 × 50 = 48,000                                -> 48,000.00
  // net     = 48,000 − 20,625 = 27,375                                 -> 27,375.00
  // ROI     = 27,375 ÷ 20,625 × 100 = 132.7272…                        -> 132.7%
  // payback = 20,625 ÷ (48,000 ÷ 12) = 20,625 ÷ 4,000 = 5.15625        -> 5.2 months
  assert.deepEqual(valuesOf(after), ['20,625.00', '48,000.00', '27,375.00', '132.7%', '5.2 months']);
});

test('AC-60: changing a field to a different invalid value leaves its summary item as it was, until Calculate', () => {
  let state = calculated(['', '400', '10', '40', '2']);
  const before = view(state).errorSummary;
  assert.deepEqual(summaryOf(view(state)), [['learners', 'Enter the number of learners']]);
  state = typeSlowly(state, 'learners', 'abc', (screen, where) => assert.deepEqual(screen.errorSummary, before, where));
  const after = view(calc(state));
  assert.deepEqual(summaryOf(after), [['learners', M06]]);
});

test('AC-60: breaking fields that passed adds no summary item until Calculate', () => {
  let state = calculated(AC60_START);
  const before = view(state).errorSummary;
  state = input(state, 'learners', '50');
  state = input(state, 'trainingHours', '1001');
  state = input(state, 'hourlyCost', '');
  assert.deepEqual(view(state).errorSummary, before, 'same items and links as the last Calculate');
  const after = view(calc(state));
  assert.deepEqual(summaryOf(after), [
    ['licenseCost', 'License cost per learner: Use a dot for decimals, e.g. 12.5'],
    ['trainingHours', 'Training hours per learner must be 1,000 or less'],
    ['hourlyCost', 'Enter the average employee cost per hour'],
  ]);
});

test('AC-60: emptying every field by deleting leaves the summary as it was, and Calculate then lists five M-01 messages', () => {
  let state = calculated(AC60_START);
  const before = view(state).errorSummary;
  for (const key of KEYS) {
    state = input(state, key, '');
    assert.deepEqual(view(state).errorSummary, before, `after deleting ${LABEL[key]}`);
  }
  const after = view(calc(state));
  assert.deepEqual(summaryOf(after), KEYS.map((key) => [key, M01(key)]));
});

test('AC-60: changing a value and changing it back leaves the summary as it was', () => {
  let state = calculated(AC60_START);
  const before = view(state).errorSummary;
  for (const [key, content] of [['licenseCost', '12,'], ['licenseCost', '12,5'], ['learners', '5'], ['learners', '']]) {
    state = input(state, key, content);
    assert.deepEqual(view(state).errorSummary, before, `${key} now ${JSON.stringify(content)}`);
  }
});

test('AC-60: an M-11 summary stays while training hours are typed, until Calculate shows the results (W-9)', () => {
  let state = calculated(['50', '0', '0', '40', '2']);
  const before = view(state).errorSummary;
  assert.deepEqual(summaryOf(view(state)), [['licenseCost', M11]]);
  // Replace the 0 in training hours with 10.
  for (const content of ['', '1', '10']) {
    state = input(state, 'trainingHours', content);
    assert.deepEqual(view(state).errorSummary, before, `trainingHours now ${JSON.stringify(content)}`);
  }
  const after = view(calc(state));
  assert.equal(after.errorSummary, null);
  assert.deepEqual(valuesOf(after), byId('W-9').shown);
});

test('AC-60: fixing one of two problems and selecting Calculate leaves only the other item, which then stays until the next Calculate', () => {
  let state = input(calculated(AC60_START), 'learners', '50');
  state = calc(state);
  let screen = view(state);
  assert.deepEqual(summaryOf(screen), [AC60_ITEMS[1]]);
  assert.deepEqual(errorsOf(screen), [null, M04, null, null, null]);
  const before = screen.errorSummary;
  state = input(state, 'licenseCost', '12.5');
  assert.deepEqual(view(state).errorSummary, before);
  screen = view(calc(state));
  assert.equal(screen.errorSummary, null);
  assert.ok(screen.results);
});

test('AC-60: a summary that took the place of N-09 stays while inputs change, until Calculate', () => {
  let state = calc(input(calculated(W1), 'learners', ''));
  const before = view(state).errorSummary;
  assert.deepEqual(summaryOf(view(state)), [['learners', 'Enter the number of learners']]);
  state = typeSlowly(state, 'learners', '50', (screen, where) => assert.deepEqual(screen.errorSummary, before, where));
  const after = view(calc(state));
  assert.equal(after.errorSummary, null);
  assert.deepEqual(valuesOf(after), W1_VALUES);
});

test('AC-60: very large and very small values typed after errors leave the summary as it was, each time until Calculate', () => {
  let state = calculated(['', '400', '10', '40', '2']);
  let before = view(state).errorSummary;
  state = input(state, 'learners', '1' + '0'.repeat(999));
  assert.deepEqual(view(state).errorSummary, before, 'after a 1 followed by 999 zeros');
  state = calc(state);
  assert.deepEqual(summaryOf(view(state)), [['learners', M10('learners')]]);

  before = view(state).errorSummary;
  state = input(state, 'learners', '100000');
  state = input(state, 'hourlyCost', '0');
  assert.deepEqual(view(state).errorSummary, before, 'after learners 100000 and hourly cost 0');
  state = calc(state);
  assert.deepEqual(summaryOf(view(state)), [['hourlyCost', M09]]);

  before = view(state).errorSummary;
  state = input(state, 'hourlyCost', '1000');
  assert.deepEqual(view(state).errorSummary, before, 'after hourly cost 1000');
  const after = view(calc(state));
  assert.equal(after.errorSummary, null);
  // By hand, 100,000 · 400 · 10 · 1,000 · 2:
  // total   = (400 + 10 × 1,000) × 100,000 = 10,400 × 100,000 = 1,040,000,000      -> 1,040,000,000.00
  // benefit = 2 × 12 × 1,000 × 100,000 = 2,400,000,000                            -> 2,400,000,000.00
  // net     = 2,400,000,000 − 1,040,000,000 = 1,360,000,000                       -> 1,360,000,000.00
  // ROI     = 1,360,000,000 ÷ 1,040,000,000 × 100 = 130.769…                      -> 130.8%
  // payback = 1,040,000,000 ÷ (2,400,000,000 ÷ 12) = 1,040,000,000 ÷ 200,000,000 = 5.2 -> 5.2 months
  assert.deepEqual(valuesOf(after), ['1,040,000,000.00', '2,400,000,000.00', '1,360,000,000.00', '130.8%', '5.2 months']);
});

test('AC-60: Clear all still removes the summary (AC-40), and Calculate straight afterwards builds a new one', () => {
  let state = input(calculated(AC60_START), 'learners', '50');
  state = clear(state);
  const cleared = view(state);
  assert.equal(cleared.errorSummary, null);
  assert.equal(cleared.resultsPlaceholder, N30);
  const after = view(calc(state));
  assert.equal(after.errorSummary.heading, M12);
  assert.deepEqual(summaryOf(after), KEYS.map((key) => [key, M01(key)]));
});

// ======================================================================================
// AC-61 Errors where "Inputs changed" was
// ======================================================================================

// Given a state where N-09 shows, select Calculate and check everything AC-61 lists.
// expected is [[key, field message], ...] in field order.
function expectErrorsWhereNoticeWas(stateWithNotice, expected) {
  assert.equal(view(stateWithNotice).notice, N09, 'N-09 shows before Calculate');
  const screen = view(calc(stateWithNotice));
  assert.equal(screen.notice, null, 'N-09 goes');
  assert.equal(screen.results, null, 'no results show');
  assert.equal(screen.resultsPlaceholder, N30, 'the results area shows N-30');
  const want = Object.fromEntries(expected);
  for (const key of KEYS) {
    assert.equal(fieldOf(screen, key).error || null, want[key] ?? null, `message for ${LABEL[key]}`);
  }
  assert.ok(screen.errorSummary, 'the error summary shows');
  assert.equal(screen.errorSummary.heading, M12);
  assert.deepEqual(summaryOf(screen), expected.map(([key, message]) => [key, summaryText(key, message)]));
  assert.equal(screen.focus, 'errorSummary', 'focus moves to the error summary');
  return screen;
}

test('AC-61: the example, calculate W-1, clear Number of learners, then Calculate: N-09 goes, the message and summary show, focus moves to the summary, N-30 shows', () => {
  const state = input(calculated(W1), 'learners', '');
  expectErrorsWhereNoticeWas(state, [['learners', 'Enter the number of learners']]);
});

const AC61_PER_FIELD = [
  ['learners', '0', M08],
  ['licenseCost', '£400', M02('licenseCost')],
  ['trainingHours', '-5', M03('trainingHours')],
  ['hourlyCost', '12,5', M04],
  ['hoursSaved', '160.01', M10('hoursSaved')],
];
for (const [key, typed, message] of AC61_PER_FIELD) {
  test(`AC-61: with N-09 showing, ${LABEL[key]} changed to ${JSON.stringify(typed)} gives its message, the summary, focus on the summary and N-30`, () => {
    const state = input(calculated(W1), key, typed);
    expectErrorsWhereNoticeWas(state, [[key, message]]);
  });
}

test('AC-61: with N-09 showing, several invalid inputs give every message and the summary in field order (AC-23 example)', () => {
  let state = calculated(W1);
  state = input(state, 'learners', '');
  state = input(state, 'hourlyCost', '12,5');
  state = input(state, 'hoursSaved', '200');
  expectErrorsWhereNoticeWas(state, [
    ['learners', 'Enter the number of learners'],
    ['hourlyCost', M04],
    ['hoursSaved', 'Hours saved per learner per month must be 160 or less'],
  ]);
});

test('AC-61: with N-09 showing after W-13, training hours 0.49 (exact total cost 0.0049) gives M-11 the same way', () => {
  // W-13 is 1 · 0 · 0.5 · 0.01 · 1. Changing 0.5 to 0.49 makes total cost (0 + 0.49 × 0.01) × 1 = 0.0049 (AC-32).
  let state = calculated(W13);
  for (const content of ['0.', '0.4', '0.49']) state = input(state, 'trainingHours', content);
  expectErrorsWhereNoticeWas(state, [['licenseCost', M11]]);
});

test('AC-61: with N-09 showing after W-10, learners one over the maximum gives M-10 the same way', () => {
  const state = input(calculated(W10), 'learners', '100,001');
  expectErrorsWhereNoticeWas(state, [['learners', M10('learners')]]);
});

test('AC-61: after results with the warning (W-7), errors replace N-09 and no warning or results remain', () => {
  const state = input(calculated(W7), 'hoursSaved', 'abc');
  const screen = expectErrorsWhereNoticeWas(state, [['hoursSaved', M05('hoursSaved')]]);
  assert.ok(!JSON.stringify(screen).includes(N05), 'the warning must not show');
});

test('AC-61: N-09 shown after several keystrokes is replaced the same way', () => {
  let state = calculated(W1);
  // Number of learners goes from "50" to "50a", "50ab", "50abc".
  state = typeSlowly(state, 'learners', 'abc', null, '50');
  expectErrorsWhereNoticeWas(state, [['learners', M06]]);
});

test('AC-61: carrying on, fixing the input and selecting Calculate replaces N-30 with results, and a later change shows N-09 again', () => {
  let state = calc(input(calculated(W1), 'learners', ''));
  state = typeSlowly(state, 'learners', '50');
  state = calc(state);
  let screen = view(state);
  assert.deepEqual(valuesOf(screen), W1_VALUES);
  assert.equal(screen.resultsPlaceholder, null);
  assert.equal(screen.notice, null);
  assert.equal(screen.errorSummary, null);
  assert.deepEqual(errorsOf(screen), NO_ERRORS);
  assert.equal(screen.announce, N17);

  state = input(state, 'learners', '5');
  screen = view(state);
  assert.equal(screen.notice, N09);
  assert.equal(screen.results, null);
  // By hand, 5 · 400 · 10 · 40 · 2: total = 800 × 5 = 4,000; benefit = 2 × 12 × 40 × 5 = 4,800;
  // net = 800; ROI = 800 ÷ 4,000 × 100 = 20.0%; payback = 4,000 ÷ (4,800 ÷ 12) = 4,000 ÷ 400 = 10.0 months.
  assert.deepEqual(valuesOf(view(calc(state))), ['4,000.00', '4,800.00', '800.00', '20.0%', '10.0 months']);
});

test('AC-61: carrying on, Clear all after the errors leaves the form empty with N-30', () => {
  const state = clear(calc(input(calculated(W1), 'learners', '')));
  const screen = view(state);
  for (const key of KEYS) assert.equal(fieldOf(screen, key).value, '', `${LABEL[key]} must be empty`);
  assert.deepEqual(errorsOf(screen), NO_ERRORS);
  assert.equal(screen.errorSummary, null);
  assert.equal(screen.notice, null);
  assert.equal(screen.results, null);
  assert.equal(screen.resultsPlaceholder, N30);
});

// ======================================================================================
// AC-62 Changing an input when no results show
// ======================================================================================

function assertQuiet(screen, where) {
  assert.equal(screen.notice, null, `N-09 must not show (${where})`);
  assert.equal(screen.announce, null, `nothing may be announced (${where})`);
  assert.equal(screen.results, null, `no results (${where})`);
  assert.equal(screen.resultsPlaceholder, N30, `the results area keeps showing N-30 (${where})`);
}

test('AC-62: before the first Calculate, typing W-1 one key at a time shows no N-09, announces nothing and keeps N-30', () => {
  let state = initialState();
  assert.equal(view(state).resultsPlaceholder, N30);
  for (const [i, key] of KEYS.entries()) state = typeSlowly(state, key, W1[i], assertQuiet);
});

test('AC-62: before the first Calculate, deleting and pasting show no N-09 and announce nothing', () => {
  let state = initialState();
  for (const content of ['400', '', '1,000.00', '', '   ']) {
    state = input(state, 'licenseCost', content);
    assertQuiet(view(state), `licenseCost now ${JSON.stringify(content)}`);
  }
});

test('AC-62: before the first Calculate, very large, very small and invalid values show no N-09 and announce nothing', () => {
  let state = initialState();
  for (const [key, content] of [['learners', '1' + '0'.repeat(999)], ['hourlyCost', '0.01'], ['hoursSaved', '0'], ['trainingHours', 'abc'], ['licenseCost', '-5']]) {
    state = input(state, key, content);
    assertQuiet(view(state), `${key} changed`);
  }
});

test('AC-62: after Clear all, typing shows no N-09, announces nothing and keeps N-30', () => {
  const starts = {
    'results (W-7)': calculated(W7),
    'N-09': input(calculated(W1), 'learners', '7'),
    'error messages': calculated(AC60_START),
    'the untouched form': initialState(),
  };
  for (const [name, start] of Object.entries(starts)) {
    let state = clear(start);
    assert.equal(view(state).announce, N18, `Clear all from ${name} announces N-18`);
    state = typeSlowly(state, 'learners', '50', (screen, where) => assertQuiet(screen, `after Clear all from ${name}, ${where}`));
  }
});

test('AC-62: while error messages show, typing shows no N-09, announces nothing and keeps N-30', () => {
  let state = calculated(AC60_START);
  assertQuiet(view(state), 'right after Calculate found errors');
  state = typeSlowly(state, 'learners', '50', assertQuiet);
  for (const content of ['12,', '12', '12.', '12.5']) {
    state = input(state, 'licenseCost', content);
    assertQuiet(view(state), `licenseCost now ${JSON.stringify(content)}`);
  }
  // Every field would now pass, but nothing shows until Calculate.
  const after = view(calc(state));
  assert.ok(after.results);
  assert.equal(after.resultsPlaceholder, null);
  assert.equal(after.announce, N17);
});

test('AC-62: while M-11 shows, typing shows no N-09 and announces nothing', () => {
  let state = calculated(['50', '0', '0', '40', '2']);
  state = typeSlowly(state, 'licenseCost', '400', assertQuiet, '');
});

test('AC-62: while errors show that took the place of N-09 (AC-61), typing shows no N-09 and announces nothing', () => {
  let state = calc(input(calculated(W1), 'learners', ''));
  assertQuiet(view(state), 'errors where N-09 was');
  state = typeSlowly(state, 'learners', '50', assertQuiet);
  state = input(state, 'hoursSaved', '3');
  assertQuiet(view(state), 'hoursSaved now "3"');
});

test('AC-62: N-09 only ever takes the place of results, through a whole session', () => {
  // Typing before any Calculate: no N-09.
  let state = typeAll(initialState(), ['', '400', '10', '40', '2']);
  assertQuiet(view(state), 'typed, never calculated');
  // Calculate finds errors, then typing: no N-09.
  state = calc(state);
  state = input(state, 'learners', '50');
  assertQuiet(view(state), 'typing while errors show');
  // Calculate shows results, then typing: N-09, announced once.
  state = calc(state);
  assert.ok(view(state).results);
  state = input(state, 'learners', '5');
  assert.equal(view(state).notice, N09, 'N-09 takes the place of results');
  assert.equal(view(state).announce, N09);
  // Calculate with an invalid input: errors and N-30 (AC-61), then typing: no N-09.
  state = input(state, 'learners', '');
  state = calc(state);
  state = input(state, 'learners', '6');
  assertQuiet(view(state), 'typing while errors that replaced N-09 show');
  // Clear all, then typing: no N-09.
  state = input(clear(state), 'learners', '7');
  assertQuiet(view(state), 'typing after Clear all');
});

// ======================================================================================
// AC-63 Calculate again with nothing changed
// ======================================================================================

function expectSameResultsAgain(texts, announcement, times = 3) {
  let state = calculated(texts);
  const first = view(state);
  assert.ok(first.results, `results for ${texts.join(' · ')}`);
  assert.equal(first.announce, announcement, 'first Calculate');
  for (let i = 2; i <= times; i += 1) {
    state = calc(state);
    const again = view(state);
    assert.deepEqual(again.results, first.results, `Calculate number ${i} shows the same results`);
    assert.equal(again.announce, announcement, `Calculate number ${i} makes the announcement again`);
    assert.equal(again.notice, null, `no N-09 after Calculate number ${i}`);
    assert.equal(again.resultsPlaceholder, null, `no N-30 after Calculate number ${i}`);
    assert.equal(again.errorSummary, null, `no error summary after Calculate number ${i}`);
    assert.deepEqual(errorsOf(again), NO_ERRORS);
  }
  return state;
}

test('AC-63: W-1 results, Calculate again with nothing changed shows the same results and announces "Results updated." again', () => {
  const state = expectSameResultsAgain(W1, N17);
  assert.deepEqual(valuesOf(view(state)), W1_VALUES);
});

for (const [name, texts] of [['W-7', W7], ['W-8', W8], ['W-12', W12], ['the AC-25 example', AC25_EXAMPLE]]) {
  test(`AC-63: ${name} with the warning, Calculate again shows the same results and announces N-23 again`, () => {
    const state = expectSameResultsAgain(texts, N23);
    assert.equal(view(state).results.warning, N05);
  });
}

for (const id of ['W-10', 'W-11', 'W-13']) {
  test(`AC-63: ${id}, Calculate again shows the same results and announces "Results updated." again`, () => {
    const state = expectSameResultsAgain(byId(id).inputs, N17);
    assert.deepEqual(valuesOf(view(state)), byId(id).shown);
  });
}

function expectSameErrorsAgain(state, times = 3) {
  const first = view(state);
  assert.ok(first.errorSummary, 'errors show');
  assert.equal(first.focus, 'errorSummary');
  assert.equal(first.announce, null);
  for (let i = 2; i <= times; i += 1) {
    state = calc(state);
    const again = view(state);
    assert.deepEqual(errorsOf(again), errorsOf(first), `Calculate number ${i} shows the same messages`);
    assert.deepEqual(again.errorSummary, first.errorSummary, `Calculate number ${i} shows the same summary`);
    assert.equal(again.focus, 'errorSummary', `Calculate number ${i} moves focus to the error summary again`);
    assert.equal(again.announce, null, `Calculate number ${i} announces nothing`);
    assert.equal(again.results, null);
    assert.equal(again.notice, null);
    assert.equal(again.resultsPlaceholder, N30);
  }
  return state;
}

test('AC-63: with error messages showing (AC-23 example), Calculate again shows the same messages, moves focus to the summary again and announces nothing', () => {
  const state = expectSameErrorsAgain(calculated(['', '400', '10', '12,5', '200']));
  assert.deepEqual(errorsOf(view(state)), ['Enter the number of learners', null, null, M04, 'Hours saved per learner per month must be 160 or less']);
});

test('AC-63: an empty form gives the five M-01 messages again on every Calculate', () => {
  const state = expectSameErrorsAgain(calc(initialState()));
  assert.deepEqual(errorsOf(view(state)), KEYS.map(M01));
});

test('AC-63: M-11 shows again on Calculate again, with focus on the summary and nothing announced', () => {
  const state = expectSameErrorsAgain(calculated(['50', '0', '0', '40', '2']));
  assert.deepEqual(summaryOf(view(state)), [['licenseCost', M11]]);
});

test('AC-63: errors that took the place of N-09 (AC-61) show again the same way on Calculate again', () => {
  expectSameErrorsAgain(calc(input(calculated(W1), 'learners', '')));
});

test('AC-63: very large and very small invalid values show the same messages again on Calculate again', () => {
  const state = expectSameErrorsAgain(calculated(['1' + '0'.repeat(999), '400', '10', '0', '160.01']));
  assert.deepEqual(errorsOf(view(state)), [M10('learners'), null, null, M09, M10('hoursSaved')]);
});

test('AC-63: carrying on, after Calculate again a change still shows N-09, announced once, and Calculate shows the new results', () => {
  let state = expectSameResultsAgain(W1, N17, 2);
  state = input(state, 'licenseCost', '6');
  assert.equal(view(state).notice, N09);
  assert.equal(view(state).announce, N09);
  state = input(state, 'licenseCost', '60');
  assert.equal(view(state).announce, null, 'not announced on the second keystroke');
  state = input(state, 'licenseCost', '600');
  state = calc(state);
  assert.deepEqual(valuesOf(view(state)), byId('W-7').shown);
  assert.equal(view(state).announce, N23);
  state = calc(state);
  assert.equal(view(state).announce, N23, 'and again with nothing changed');
});

test('AC-63: carrying on, after Calculate again with errors, fixing them and selecting Calculate shows results', () => {
  let state = expectSameErrorsAgain(calculated(AC60_START), 2);
  state = input(state, 'learners', '50');
  state = input(state, 'licenseCost', '400');
  const screen = view(calc(state));
  assert.deepEqual(valuesOf(screen), W1_VALUES);
  assert.equal(screen.announce, N17);
});

test('AC-63: carrying on, Clear all after Calculate again empties everything and announces "All fields cleared."', () => {
  for (const start of [expectSameResultsAgain(W7, N23, 2), expectSameErrorsAgain(calculated(AC60_START), 2)]) {
    const screen = view(clear(start));
    assert.equal(screen.announce, N18);
    assert.equal(screen.results, null);
    assert.equal(screen.errorSummary, null);
    assert.equal(screen.notice, null);
    assert.equal(screen.resultsPlaceholder, N30);
    for (const key of KEYS) assert.equal(fieldOf(screen, key).value, '');
  }
});

// ======================================================================================
// AC-64 Only figures shown below zero are marked
// ======================================================================================

// Order of rows: Total cost · Annual benefit · Net benefit · ROI · Payback period (N-04).
function expectMarks(texts, values, marks, warning) {
  const screen = view(calculated(texts));
  assert.ok(screen.results, `results for ${texts.join(' · ')}`);
  assert.deepEqual(valuesOf(screen), values, `figures for ${texts.join(' · ')}`);
  assert.deepEqual(marksOf(screen), marks, `marks for ${texts.join(' · ')}`);
  if (warning) assert.equal(screen.results.warning, N05, 'the warning shows');
  else assert.ok(!screen.results.warning, 'no warning');
  return screen;
}

test('AC-64: W-7 marks net benefit -2,000.00 and ROI -4.0%, and nothing else; the warning shows', () => {
  expectMarks(W7, byId('W-7').shown, [false, false, true, true, false], true);
});

test('AC-64: W-12 marks net benefit -0.50, but not ROI 0.0%; the warning shows', () => {
  expectMarks(W12, byId('W-12').shown, [false, false, true, false, false], true);
});

test('AC-64: the AC-25 example (1 · 0.12 · 0.4 · 0.01 · 1) marks ROI -3.2%, but not net benefit 0.00; the warning shows', () => {
  // AC-25: total 0.124 (shown 0.12), benefit 0.12, net -0.004 (shown 0.00), ROI -3.2%, payback 12.4 months.
  expectMarks(AC25_EXAMPLE, ['0.12', '0.12', '0.00', '-3.2%', '12.4 months'], [false, false, false, true, false], true);
});

for (const ex of EXAMPLES) {
  test(`AC-64: ${ex.id} marks exactly the figures that show a minus sign`, () => {
    // The expected marks come from the documented figures, not from the app's output.
    const expected = ex.shown.map((value, i) => (i === 2 || i === 3) && value.startsWith('-'));
    const screen = view(calculated(ex.inputs));
    assert.deepEqual(valuesOf(screen), ex.shown);
    assert.deepEqual(marksOf(screen), expected);
  });
}

test('AC-64: total cost, annual benefit and payback period are never marked, whatever the payback shows', () => {
  // Includes a loss with a note (W-7), "Does not pay back" (W-8), "Less than 0.1 months" (W-11),
  // a payback just over 12 (W-12) and the largest figures (W-10).
  for (const texts of [...EXAMPLES.map((ex) => ex.inputs), AC25_EXAMPLE]) {
    const marks = marksOf(view(calculated(texts)));
    assert.deepEqual([marks[0], marks[1], marks[4]], [false, false, false], texts.join(' · '));
  }
});

test('AC-64: a net benefit of exactly -0.0049 shows 0.00 and is not marked (1 · 0.12 · 0.49 · 0.01 · 1)', () => {
  // By hand:
  // total   = (0.12 + 0.49 × 0.01) × 1 = 0.1249                 -> 0.12
  // benefit = 1 × 12 × 0.01 × 1 = 0.12                          -> 0.12
  // net     = 0.12 − 0.1249 = -0.0049                           -> 0.00 (no minus sign)
  // ROI     = -0.0049 ÷ 0.1249 × 100 = -3.923…                  -> -3.9%
  // payback = 0.1249 ÷ (0.12 ÷ 12) = 0.1249 ÷ 0.01 = 12.49      -> 12.5 months, with the note
  const screen = expectMarks(['1', '0.12', '0.49', '0.01', '1'], ['0.12', '0.12', '0.00', '-3.9%', '12.5 months'], [false, false, false, true, false], true);
  assert.equal(screen.results.rows[4].note, N07);
});

test('AC-64: a net benefit of exactly -0.005 shows -0.01 and is marked (1 · 0.12 · 0.5 · 0.01 · 1)', () => {
  // By hand:
  // total   = (0.12 + 0.5 × 0.01) × 1 = 0.125                   -> 0.13 (half away from zero)
  // benefit = 0.12                                              -> 0.12
  // net     = 0.12 − 0.125 = -0.005                             -> -0.01 (half away from zero)
  // ROI     = -0.005 ÷ 0.125 × 100 = -4                         -> -4.0%
  // payback = 0.125 ÷ 0.01 = 12.5                               -> 12.5 months, with the note
  expectMarks(['1', '0.12', '0.5', '0.01', '1'], ['0.13', '0.12', '-0.01', '-4.0%', '12.5 months'], [false, false, true, true, false], true);
});

test('AC-64: a net benefit of exactly -0.0051 shows -0.01 and is marked (1 · 0.12 · 0.51 · 0.01 · 1)', () => {
  // By hand:
  // total   = (0.12 + 0.51 × 0.01) × 1 = 0.1251                 -> 0.13
  // net     = 0.12 − 0.1251 = -0.0051                           -> -0.01
  // ROI     = -0.0051 ÷ 0.1251 × 100 = -4.0767…                 -> -4.1%
  // payback = 0.1251 ÷ 0.01 = 12.51                             -> 12.5 months, with the note
  expectMarks(['1', '0.12', '0.51', '0.01', '1'], ['0.13', '0.12', '-0.01', '-4.1%', '12.5 months'], [false, false, true, true, false], true);
});

test('AC-64: an ROI of exactly -0.05% shows -0.1% and is marked (1 · 240 · 0 · 19.99 · 1)', () => {
  // By hand:
  // total   = (240 + 0 × 19.99) × 1 = 240                       -> 240.00
  // benefit = 1 × 12 × 19.99 × 1 = 239.88                       -> 239.88
  // net     = 239.88 − 240 = -0.12                              -> -0.12
  // ROI     = -0.12 ÷ 240 × 100 = -0.05                         -> -0.1% (half away from zero)
  // payback = 240 ÷ (239.88 ÷ 12) = 240 ÷ 19.99 = 12.006…       -> 12.0 months, with the note
  expectMarks(['1', '240', '0', '19.99', '1'], ['240.00', '239.88', '-0.12', '-0.1%', '12.0 months'], [false, false, true, true, false], true);
});

test('AC-64: an ROI of -0.0458…% shows 0.0% and is not marked, while net benefit -0.11 is (1 · 239.99 · 0 · 19.99 · 1)', () => {
  // By hand:
  // total   = 239.99                                            -> 239.99
  // benefit = 239.88                                            -> 239.88
  // net     = 239.88 − 239.99 = -0.11                           -> -0.11
  // ROI     = -0.11 ÷ 239.99 × 100 = -0.04583…                  -> 0.0% (no minus sign)
  // payback = 239.99 ÷ 19.99 = 12.0055…                         -> 12.0 months, with the note
  expectMarks(['1', '239.99', '0', '19.99', '1'], ['239.99', '239.88', '-0.11', '0.0%', '12.0 months'], [false, false, true, false, false], true);
});

test('AC-64: an ROI of -0.0541…% shows -0.1% and is marked (1 · 240.01 · 0 · 19.99 · 1)', () => {
  // By hand:
  // total   = 240.01; benefit = 239.88; net = -0.13             -> -0.13
  // ROI     = -0.13 ÷ 240.01 × 100 = -0.05416…                  -> -0.1%
  // payback = 240.01 ÷ 19.99 = 12.0065…                         -> 12.0 months, with the note
  expectMarks(['1', '240.01', '0', '19.99', '1'], ['240.01', '239.88', '-0.13', '-0.1%', '12.0 months'], [false, false, true, true, false], true);
});

test('AC-64: a net benefit of exactly -0.0001 shows 0.00 and ROI 0.0%, so nothing is marked, but the warning shows (1 · 12 · 0.01 · 0.01 · 100)', () => {
  // By hand:
  // total   = (12 + 0.01 × 0.01) × 1 = 12.0001                  -> 12.00
  // benefit = 100 × 12 × 0.01 × 1 = 12                          -> 12.00
  // net     = 12 − 12.0001 = -0.0001                            -> 0.00 (no minus sign)
  // ROI     = -0.0001 ÷ 12.0001 × 100 = -0.00083…               -> 0.0% (no minus sign)
  // payback = 12.0001 ÷ (12 ÷ 12) = 12.0001                     -> 12.0 months, with the note
  const screen = expectMarks(['1', '12', '0.01', '0.01', '100'], ['12.00', '12.00', '0.00', '0.0%', '12.0 months'], [false, false, false, false, false], true);
  assert.equal(screen.results.rows[4].note, N07);
});

test('AC-64: the largest loss, every input at its maximum and no hours saved, marks net benefit and ROI only', () => {
  // By hand, 100,000 · 100,000 · 1,000 · 1,000 · 0:
  // total   = (100,000 + 1,000 × 1,000) × 100,000 = 1,100,000 × 100,000 = 110,000,000,000
  // benefit = 0
  // net     = -110,000,000,000; ROI = -100.0%; payback "Does not pay back"
  expectMarks(
    ['100,000', '100,000', '1,000', '1,000', '0'],
    ['110,000,000,000.00', '0.00', '-110,000,000,000.00', '-100.0%', 'Does not pay back'],
    [false, false, true, true, false],
    true,
  );
});

test('AC-64: carrying on, the marks follow the latest results through changes, Calculate again and Clear all', () => {
  let state = calculated(W7);
  assert.deepEqual(marksOf(view(state)), [false, false, true, true, false]);
  state = input(state, 'licenseCost', '560.01'); // now W-12
  assert.equal(view(state).results, null, 'no marked figures while N-09 shows');
  state = calc(state);
  assert.deepEqual(valuesOf(view(state)), byId('W-12').shown);
  assert.deepEqual(marksOf(view(state)), [false, false, true, false, false]);
  state = calc(state);
  assert.deepEqual(marksOf(view(state)), [false, false, true, false, false], 'same marks on Calculate again');
  state = calc(input(state, 'licenseCost', '400')); // now W-1
  assert.deepEqual(marksOf(view(state)), [false, false, false, false, false]);
  state = clear(state);
  assert.equal(view(state).results, null);
  state = calculated(AC25_EXAMPLE, state);
  assert.deepEqual(marksOf(view(state)), [false, false, false, true, false]);
});

// ======================================================================================
// AC-65 Tabs, other spaces and other digits
// ======================================================================================

// One field has a problem: it shows the message, no other field does, the summary lists just
// that message (with the N-22 prefix for M-04), and no results show.
function expectOnlyError(texts, key, message) {
  const screen = view(calculated(texts));
  const where = `${LABEL[key]} typed as ${JSON.stringify(texts[KEYS.indexOf(key)])}`;
  assert.equal(fieldOf(screen, key).error, message, where);
  for (const other of KEYS) {
    if (other !== key) assert.ok(!fieldOf(screen, other).error, `${LABEL[other]} must show no message (${where})`);
  }
  assert.equal(screen.results, null, `no results may show (${where})`);
  assert.ok(screen.errorSummary, `the error summary must show (${where})`);
  assert.equal(screen.errorSummary.heading, M12);
  assert.deepEqual(summaryOf(screen), [[key, summaryText(key, message)]], where);
}

// "Accepted (x)": the field shows no message, and x is the value as the working shows it (AC-29).
function expectAccepted(key, typed, shownAs) {
  const screen = view(calculated(withField(key, typed)));
  const where = `${LABEL[key]} typed as ${JSON.stringify(typed)}`;
  assert.ok(!fieldOf(screen, key).error, `${where} must be accepted, got ${JSON.stringify(fieldOf(screen, key).error)}`);
  assert.equal(screen.errorSummary, null, where);
  assert.ok(screen.results, `${where} must give results`);
  const d = { ...W1_SHOWN, [key]: shownAs };
  const [total, benefit] = screen.results.working.blocks;
  const totalLine = `= (${d.licenseCost} + ${d.trainingHours} × ${d.hourlyCost}) × ${d.learners}`;
  const benefitLine = `= ${d.hoursSaved} × 12 × ${d.hourlyCost} × ${d.learners}`;
  assert.ok(total.lines.includes(totalLine), `${where}: total cost working must include "${totalLine}", got ${JSON.stringify(total.lines)}`);
  assert.ok(benefit.lines.includes(benefitLine), `${where}: annual benefit working must include "${benefitLine}", got ${JSON.stringify(benefit.lines)}`);
  return screen;
}

for (const [i, key] of KEYS.entries()) {
  test(`AC-65: ${LABEL[key]} with a tab before and after ${W1[i]} is accepted (${W1_SHOWN[key]})`, () => {
    const screen = expectAccepted(key, TAB + W1[i] + TAB, W1_SHOWN[key]);
    assert.deepEqual(valuesOf(screen), W1_VALUES);
  });
}

for (const [i, key] of KEYS.entries()) {
  test(`AC-65: ${LABEL[key]} with a non-breaking space before and after ${W1[i]} is accepted (${W1_SHOWN[key]})`, () => {
    const screen = expectAccepted(key, NBSP + W1[i] + NBSP, W1_SHOWN[key]);
    assert.deepEqual(valuesOf(screen), W1_VALUES);
  });
}

test('AC-65: a mix of spaces, tabs and non-breaking spaces around 50 in Number of learners is accepted (50)', () => {
  expectAccepted('learners', ' ' + TAB + NBSP + '50' + NBSP + TAB + ' ', '50');
  expectAccepted('learners', TAB + TAB + '50', '50');
  expectAccepted('learners', '50' + NBSP + NBSP, '50');
});

for (const key of KEYS) {
  test(`AC-65: " -5" (a space, then -5) in ${LABEL[key]} shows "${M03(key)}"`, () => {
    expectOnlyError(withField(key, ' -5'), key, M03(key));
  });
}

test('AC-65: spaces, tabs or non-breaking spaces before a minus sign never hide it, in any field', () => {
  const variants = ['   -5', TAB + '-5', NBSP + '-5', ' ' + TAB + NBSP + '-5', '  ' + TRUE_MINUS + '5', ' -5 ', TAB + '-0'];
  for (const key of KEYS) {
    for (const typed of variants) expectOnlyError(withField(key, typed), key, M03(key));
  }
});

for (const key of KEYS) {
  test(`AC-65: only a tab in ${LABEL[key]} shows "${M01(key)}", as for spaces`, () => {
    expectOnlyError(withField(key, TAB), key, M01(key));
  });
}

test('AC-65: several tabs, or tabs mixed with spaces, count as empty too, in any field', () => {
  for (const key of KEYS) {
    for (const typed of [TAB + TAB, ' ' + TAB + ' ', TAB + '   ' + TAB]) expectOnlyError(withField(key, typed), key, M01(key));
  }
});

test('AC-65: only non-breaking spaces count as only spaces and show M-01, in any field', () => {
  // AC-65 calls the non-breaking space one of the "other spaces", and M-01 is for a field that "holds only spaces".
  for (const key of KEYS) {
    for (const typed of [NBSP, NBSP + NBSP + NBSP, ' ' + NBSP + TAB]) expectOnlyError(withField(key, typed), key, M01(key));
  }
});

test('AC-65: "٥٠" (Arabic-Indic digits) and "５０" (full-width digits) in Number of learners show M-06', () => {
  expectOnlyError(withField('learners', ARABIC_INDIC_50), 'learners', M06);
  expectOnlyError(withField('learners', FULL_WIDTH_50), 'learners', M06);
});

for (const key of KEYS.slice(1)) {
  test(`AC-65: "٥٠" and "５０" in ${LABEL[key]} show "${M05(key)}"`, () => {
    expectOnlyError(withField(key, ARABIC_INDIC_50), key, M05(key));
    expectOnlyError(withField(key, FULL_WIDTH_50), key, M05(key));
  });
}

test('AC-65: only 0 to 9 are digits: "۵۰", "५०" and "5٠" are not numbers, in any field', () => {
  for (const key of KEYS) {
    for (const typed of [PERSIAN_50, DEVANAGARI_50, MIXED_50]) expectOnlyError(withField(key, typed), key, notANumber(key));
  }
});

test('AC-65: an Arabic-Indic zero "٠" is not read as 0', () => {
  // In hourly cost it gets M-05, not M-09, because it is never read as 0 at all.
  for (const key of KEYS.slice(1)) {
    expectOnlyError(withField(key, ARABIC_INDIC_0), key, M05(key));
  }
  expectOnlyError(withField('learners', ARABIC_INDIC_0), 'learners', M06);
});

test('AC-65: full-width digits with a comma or dot ("１,５００", "１２.５") are not numbers, so they never get M-04', () => {
  // "１,５００" without its comma is "１５００", which isn't digits 0 to 9, so M-04 doesn't apply (D-35).
  expectOnlyError(withField('learners', FULL_WIDTH_1500), 'learners', M06);
  expectOnlyError(withField('learners', FULL_WIDTH_12_5), 'learners', M06);
  for (const key of KEYS.slice(1)) {
    expectOnlyError(withField(key, FULL_WIDTH_1500), key, M05(key));
    expectOnlyError(withField(key, FULL_WIDTH_12_5), key, M05(key));
  }
});

test('AC-65: other digits with tabs around them are still not numbers', () => {
  expectOnlyError(withField('learners', TAB + ARABIC_INDIC_50 + TAB), 'learners', M06);
  expectOnlyError(withField('hoursSaved', NBSP + FULL_WIDTH_50 + NBSP), 'hoursSaved', M05('hoursSaved'));
});

test('AC-65: a tab or non-breaking space inside a number is not ignored, as with "1 500" (AC-20)', () => {
  for (const key of KEYS) {
    for (const typed of ['1' + TAB + '500', '1' + NBSP + '500']) expectOnlyError(withField(key, typed), key, notANumber(key));
  }
});

test('AC-65: tabs and non-breaking spaces around values at the limits: each limit accepted, one step past it rejected', () => {
  expectAccepted('learners', TAB + '100000' + TAB, '100,000');
  expectOnlyError(withField('learners', TAB + '100001' + TAB), 'learners', M10('learners'));
  expectAccepted('learners', TAB + '1' + TAB, '1');
  expectOnlyError(withField('learners', TAB + '0' + TAB), 'learners', M08);
  expectAccepted('hoursSaved', NBSP + '160' + NBSP, '160');
  expectOnlyError(withField('hoursSaved', NBSP + '160.01' + NBSP), 'hoursSaved', M10('hoursSaved'));
  expectAccepted('hourlyCost', TAB + '0.01' + TAB, '0.01');
  expectOnlyError(withField('hourlyCost', TAB + '0' + TAB), 'hourlyCost', M09);
  expectAccepted('licenseCost', NBSP + '100000' + NBSP, '100,000.00');
  expectOnlyError(withField('licenseCost', NBSP + '100000.01' + NBSP), 'licenseCost', M10('licenseCost'));
  expectOnlyError(withField('trainingHours', TAB + '1' + '0'.repeat(999) + TAB), 'trainingHours', M10('trainingHours'));
});

test('AC-65: tabs around "12,5" in License cost per learner still get M-04, prefixed in the summary', () => {
  expectOnlyError(withField('licenseCost', TAB + '12,5' + TAB), 'licenseCost', M04);
});

test('AC-65: carrying on, tabs, a hidden minus sign and other digits through Calculate, changes and Clear all', () => {
  let state = calculated([TAB + '50' + TAB, NBSP + '400' + NBSP, '10', '40', '2']);
  assert.deepEqual(valuesOf(view(state)), W1_VALUES);

  state = input(state, 'learners', ' -5');
  assert.equal(view(state).notice, N09);
  state = calc(state);
  assert.deepEqual(errorsOf(view(state)), [M03('learners'), null, null, null, null]);

  state = input(state, 'learners', ARABIC_INDIC_50);
  assert.deepEqual(errorsOf(view(state)), [M03('learners'), null, null, null, null], 'the message stays until Calculate');
  state = calc(state);
  assert.deepEqual(errorsOf(view(state)), [M06, null, null, null, null]);

  state = calc(input(state, 'learners', TAB));
  assert.deepEqual(errorsOf(view(state)), [M01('learners'), null, null, null, null]);

  state = calc(input(state, 'learners', TAB + '50'));
  assert.deepEqual(valuesOf(view(state)), W1_VALUES);

  state = clear(state);
  const cleared = view(state);
  for (const key of KEYS) assert.equal(fieldOf(cleared, key).value, '');
  assert.equal(cleared.resultsPlaceholder, N30);

  state = calc(input(state, 'learners', TAB));
  assert.deepEqual(errorsOf(view(state)), KEYS.map(M01));
});
