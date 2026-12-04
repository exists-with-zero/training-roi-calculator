// Acceptance tests for changing inputs and starting again: S-6 (AC-35 to AC-37, AC-40),
// and the announcement texts of AC-44 (D-31) and focus (D-37).
// Written by the independent QA tester from docs/ and CLAUDE.md only, never from src/.
// Typing, deleting and pasting all reach view.js as the same event: { type: 'input', field, text },
// where text is the field's whole new content (docs/architecture.md, "Public functions").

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
const W1 = ['50', '400', '10', '40', '2'];
const W7 = ['50', '600', '10', '40', '2'];
const W8_VALUES = ['40,000.00', '0.00', '-40,000.00', '-100.0%', 'Does not pay back'];
const W1_VALUES = ['40,000.00', '48,000.00', '8,000.00', '20.0%', '10.0 months'];

const N05 = 'This program costs more than it returns in Year 1';
const N09 = 'Inputs changed. Select Calculate to see updated results.';
const N17 = 'Results updated.';
const N18 = 'All fields cleared.';
const N23 = 'Results updated. This program costs more than it returns in Year 1.';
const N30 = 'Your Year 1 results will appear here.';
const M01 = [
  'Enter the number of learners',
  'Enter the license cost per learner',
  'Enter the training hours per learner',
  'Enter the average employee cost per hour',
  'Enter the hours saved per learner per month',
];
const M04 = 'Use a dot for decimals, e.g. 12.5';

const input = (state, field, text) => update(state, { type: 'input', field, text });
const calc = (state) => update(state, { type: 'calculate' });
const clear = (state) => update(state, { type: 'clear' });

function typeAll(state, texts) {
  return KEYS.reduce((s, field, i) => input(s, field, texts[i]), state);
}

function calculated(texts, state = initialState()) {
  return calc(typeAll(state, texts));
}

const fieldOf = (screen, key) => screen.fields.find((f) => f.key === key);
const errorsOf = (screen) => KEYS.map((key) => fieldOf(screen, key).error || null);
const valuesOf = (screen) => screen.results.rows.map((row) => row.value);

function assertResultsArea(screen, which) {
  assert.equal(screen.results === null ? 0 : 1, which === 'results' ? 1 : 0, 'results');
  assert.equal(screen.notice, which === 'notice' ? N09 : null, 'notice');
  assert.equal(screen.resultsPlaceholder, which === 'placeholder' ? N30 : null, 'placeholder');
}

// ---------- AC-35 Changing an input clears the results ----------

for (const [i, key] of KEYS.entries()) {
  test(`AC-35: changing ${LABEL[key]} after results clears them and shows N-09 in their place`, () => {
    const shown = calculated(W1);
    assert.ok(view(shown).results);
    const changed = view(input(shown, key, W1[i] + '1'));
    assertResultsArea(changed, 'notice');
  });
}

test('AC-35: the warning, working and assumptions disappear with the results (W-7)', () => {
  const shown = calculated(W7);
  assert.equal(view(shown).results.warning, N05);
  const changed = view(input(shown, 'hoursSaved', '3'));
  assert.equal(changed.results, null);
  const text = JSON.stringify(changed);
  for (const gone of [N05, 'How this was calculated', 'Assumptions']) {
    assert.ok(!text.includes(gone), `"${gone}" must not show after an input change`);
  }
});

test('AC-35: changing a value and changing it back still clears the results', () => {
  let state = calculated(W1);
  state = input(state, 'learners', '51');
  state = input(state, 'learners', '50');
  assertResultsArea(view(state), 'notice');
});

test('AC-35: deleting a value clears the results', () => {
  const changed = view(input(calculated(W1), 'licenseCost', ''));
  assertResultsArea(changed, 'notice');
});

test('AC-35: pasting a whole new value clears the results', () => {
  const changed = view(input(calculated(W1), 'hourlyCost', '1,000.00'));
  assertResultsArea(changed, 'notice');
});

// ---------- AC-36 Error messages stay until Calculate ----------

test('AC-36: error messages stay as they are while inputs change, until Calculate', () => {
  const withErrors = calculated(['', '400', '10', '12,5', '200']);
  const before = errorsOf(view(withErrors));
  assert.deepEqual(before, ['Enter the number of learners', null, null, M04, 'Hours saved per learner per month must be 160 or less']);

  // Fix every problem without selecting Calculate: the messages stay exactly as they were.
  let state = input(withErrors, 'learners', '50');
  assert.deepEqual(errorsOf(view(state)), before);
  state = input(state, 'hourlyCost', '40');
  state = input(state, 'hoursSaved', '2');
  assert.deepEqual(errorsOf(view(state)), before);
  assert.equal(view(state).results, null);

  // Calculate checks every field again.
  const after = view(calc(state));
  assert.deepEqual(errorsOf(after), [null, null, null, null, null]);
  assert.equal(after.errorSummary, null);
  assert.deepEqual(valuesOf(after), W1_VALUES);
});

test('AC-36: a field changed to something invalid gets no message until Calculate', () => {
  const withErrors = calculated(['', '400', '10', '40', '2']);
  const before = errorsOf(view(withErrors));
  const state = input(withErrors, 'licenseCost', 'abc');
  assert.deepEqual(errorsOf(view(state)), before, 'no new message before Calculate');
  const after = view(calc(state));
  assert.equal(fieldOf(after, 'learners').error, 'Enter the number of learners');
  assert.equal(fieldOf(after, 'licenseCost').error, 'License cost per learner must be a number, e.g. 40 or 12.5');
});

// ---------- AC-37 Calculate again ----------

test('AC-37: with N-09 showing, Calculate shows the results for the inputs as they are now', () => {
  const state = input(calculated(W1), 'hoursSaved', '0');
  assertResultsArea(view(state), 'notice');
  const after = view(calc(state));
  assertResultsArea(after, 'results');
  assert.deepEqual(valuesOf(after), W8_VALUES);
});

test('AC-37: with N-09 showing, Calculate with an invalid input shows its error and no results', () => {
  const state = input(calculated(W1), 'learners', '0');
  const after = view(calc(state));
  assert.equal(after.results, null);
  assert.equal(fieldOf(after, 'learners').error, 'Number of learners must be at least 1');
});

test('AC-37: with errors showing, fixing them and selecting Calculate shows results and no errors', () => {
  const state = input(calculated(['50', '400', '10', '0', '2']), 'hourlyCost', '40');
  const after = view(calc(state));
  assert.deepEqual(errorsOf(after), [null, null, null, null, null]);
  assert.equal(after.errorSummary, null);
  assert.deepEqual(valuesOf(after), W1_VALUES);
});

test('AC-37: with errors showing, Calculate shows the errors for the inputs as they are now', () => {
  let state = calculated(['', '400', '10', '40', '2']);
  state = input(state, 'learners', '50');
  state = input(state, 'trainingHours', '1001');
  const after = view(calc(state));
  assert.deepEqual(errorsOf(after), [null, null, 'Training hours per learner must be 1,000 or less', null, null]);
  assert.deepEqual(after.errorSummary.items.map((item) => item.field), ['trainingHours']);
  assert.equal(after.results, null);
});

test('AC-37: results, then a change, then Calculate again gives the new results (W-1 then W-7)', () => {
  let state = calculated(W1);
  state = input(state, 'licenseCost', '600');
  const after = view(calc(state));
  assert.deepEqual(valuesOf(after), ['50,000.00', '48,000.00', '-2,000.00', '-4.0%', '12.5 months']);
  assert.equal(after.results.warning, N05);
});

// ---------- AC-40 Clear all ----------

function assertCleared(screen) {
  for (const key of KEYS) {
    assert.equal(fieldOf(screen, key).value, '', `${LABEL[key]} must be empty`);
    assert.ok(!fieldOf(screen, key).error, `${LABEL[key]} must show no message`);
  }
  assert.equal(screen.errorSummary, null, 'no error summary');
  assert.equal(screen.results, null, 'no results, warning, working or assumptions');
  assert.equal(screen.notice, null, 'no N-09');
  assert.equal(screen.resultsPlaceholder, N30, 'the results area shows N-30 again');
}

test('AC-40: Clear all after results empties every field and shows N-30 again', () => {
  assertCleared(view(clear(calculated(W7))));
});

test('AC-40: Clear all after errors removes every message and the error summary', () => {
  assertCleared(view(clear(calculated(['', '£400', '-5', '0', '12,5']))));
});

test('AC-40: Clear all after M-11 removes it', () => {
  assertCleared(view(clear(calculated(['50', '0', '0', '40', '2']))));
});

test('AC-40: Clear all while N-09 shows removes it', () => {
  assertCleared(view(clear(input(calculated(W1), 'learners', '7'))));
});

test('AC-40: Clear all with errors showing and a field changed since leaves nothing behind', () => {
  assertCleared(view(clear(input(calculated(['', '400', '10', '40', '2']), 'learners', '50'))));
});

test('AC-40: Clear all on the untouched form leaves it empty with N-30', () => {
  assertCleared(view(clear(initialState())));
});

test('AC-40: Clear all with fields typed but never calculated empties them', () => {
  assertCleared(view(clear(typeAll(initialState(), W1))));
});

test('AC-40: Clear all moves focus to Number of learners', () => {
  for (const state of [initialState(), calculated(W1), calculated(['', '', '', '', ''])]) {
    assert.equal(view(clear(state)).focus, 'learners');
  }
});

test('AC-40: Calculate straight after Clear all shows the five M-01 messages from AC-07', () => {
  const after = view(calc(clear(calculated(W1))));
  assert.deepEqual(errorsOf(after), M01);
  assert.deepEqual(after.errorSummary.items.map((item) => [item.field, item.text]), KEYS.map((key, i) => [key, M01[i]]));
  assert.equal(after.results, null);
});

test('AC-40: after Clear all, new inputs and Calculate give fresh results', () => {
  const after = view(calculated(W1, clear(calculated(W7))));
  assert.deepEqual(valuesOf(after), W1_VALUES);
  assert.ok(!after.results.warning);
});

// ---------- AC-44 Announcements (the text; a person checks the screen reader) ----------

test('AC-44: results without the warning announce "Results updated."', () => {
  assert.equal(view(calculated(W1)).announce, N17);
});

test('AC-44: results with the warning announce "Results updated. This program costs more than it returns in Year 1."', () => {
  for (const texts of [W7, ['50', '400', '10', '40', '0'], ['50', '560.01', '10', '40', '2'], ['1', '0.12', '0.4', '0.01', '1']]) {
    assert.equal(view(calculated(texts)).announce, N23, texts.join(' · '));
  }
});

test('AC-44: the first input change after results announces N-09, and later keystrokes announce nothing', () => {
  let state = calculated(W1);
  state = input(state, 'learners', '5');
  assert.equal(view(state).announce, N09, 'first change');
  state = input(state, 'learners', '55');
  assert.equal(view(state).announce, null, 'second keystroke');
  state = input(state, 'licenseCost', '4');
  assert.equal(view(state).announce, null, 'keystroke in another field');
  assert.equal(view(state).notice, N09, 'N-09 still shows');
});

test('AC-44: new results after N-09 are announced again, and the next change announces N-09 again', () => {
  let state = calculated(W1);
  state = input(state, 'learners', '60');
  state = calc(state);
  assert.equal(view(state).announce, N17);
  state = input(state, 'learners', '70');
  assert.equal(view(state).announce, N09);
});

test('AC-44: Clear all announces "All fields cleared."', () => {
  assert.equal(view(clear(calculated(W1))).announce, N18);
  assert.equal(view(clear(calculated(['', '', '', '', '']))).announce, N18);
});

test('AC-44: Calculate that finds errors announces nothing and moves focus to the error summary', () => {
  for (const texts of [['', '400', '10', '40', '2'], ['abc', '£400', '-5', '0', '12,5'], ['50', '0', '0', '40', '2']]) {
    const screen = view(calculated(texts));
    assert.equal(screen.announce, null, texts.join(' · '));
    assert.equal(screen.focus, 'errorSummary', texts.join(' · '));
  }
});

test('AC-44: Calculate that finds errors after results were showing announces nothing', () => {
  const state = calc(input(calculated(W1), 'learners', 'abc'));
  assert.equal(view(state).announce, null);
  assert.equal(view(state).focus, 'errorSummary');
});

// ---------- D-37 Focus stays on Calculate when results appear ----------

test('D-37: focus does not move when results appear, with or without the warning', () => {
  assert.equal(view(calculated(W1)).focus, null);
  assert.equal(view(calculated(W7)).focus, null);
  assert.equal(view(calc(input(calculated(W1), 'learners', '60'))).focus, null);
});
