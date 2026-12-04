// AC-24 "Nothing broken, ever", swept over many valid and invalid inputs and event sequences,
// plus the rule that exactly one thing fills the results area (AC-02, docs/architecture.md).
// Written by the independent QA tester from docs/ and CLAUDE.md only, never from src/.
// The sweep is seeded, so every run is the same. A failure prints the seed and the inputs.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, update, view } from '../../src/view.js';

const SEED = 24_12_2026;
const KEYS = ['learners', 'licenseCost', 'trainingHours', 'hourlyCost', 'hoursSaved'];
const N09 = 'Inputs changed. Select Calculate to see updated results.';
const N30 = 'Your Year 1 results will appear here.';

// Valid and invalid texts, including everything named in AC-07 to AC-22.
const CANDIDATES = [
  '', '   ', '\t', '0', '00', '-0', '1', '2', '7', '0.01', '0.005', '0.5', '.5', '5.', '.', ',', '2.5', '12.5', '12,5',
  '0,5', ',5', '1,50', '1,5000', '1.500,00', '12,34,567', '1,500', '12,345.67', '160', '160.01', '1000', '1000.01',
  '100000', '100001', '100000.01', '99999999999999999999', '1' + '0'.repeat(999), '0.' + '0'.repeat(60) + '1',
  '-5', '−5', '+5', '1e3', '1E3', 'Infinity', '-Infinity', 'NaN', 'undefined', 'null', '0x10', 'abc', '12a',
  'abc,def', '12a,5', '1.2,3.4', '1 500', '1.2.3', '(400)', '£400', '$400', '400€', '¥', '₹400', '12.345', '12.340',
  ' 50 ', '007', '50.0', '1,234.56', '0.25', '0.75', '29.45', '32.99', '0.49', '0.01', '40', '400', '10',
];
const FORBIDDEN = ['NaN', 'Infinity', 'undefined', 'null'];

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rng, list) => list[Math.floor(rng() * list.length)];

// Every string the screen model holds, except what the user typed (a field's value),
// which is theirs and may legitimately read "NaN".
function shownStrings(node, path = 'screen', out = []) {
  if (typeof node === 'string') out.push([path, node]);
  else if (Array.isArray(node)) node.forEach((item, i) => shownStrings(item, `${path}[${i}]`, out));
  else if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      if (/^screen\.fields\[\d+\]$/.test(path) && key === 'value') continue;
      shownStrings(value, `${path}.${key}`, out);
    }
  }
  return out;
}

// Returns a description of what is broken on this screen, or null.
function problemsWith(screen) {
  for (const [path, text] of shownStrings(screen)) {
    for (const bad of FORBIDDEN) {
      if (text.includes(bad)) return `${path} shows "${text}"`;
    }
  }
  const filled = [screen.results !== null, screen.notice !== null, screen.resultsPlaceholder !== null].filter(Boolean).length;
  if (filled !== 1) return `results area has ${filled} of results, notice and placeholder`;
  if (screen.notice !== null && screen.notice !== N09) return `notice is ${JSON.stringify(screen.notice)}`;
  if (screen.resultsPlaceholder !== null && screen.resultsPlaceholder !== N30) return `placeholder is ${JSON.stringify(screen.resultsPlaceholder)}`;
  const anyError = screen.fields.some((f) => f.error);
  if (anyError && screen.results !== null) return 'results show alongside an error message';
  if (screen.results !== null) {
    if (screen.results.rows.length !== 5) return `${screen.results.rows.length} result rows`;
    for (const row of screen.results.rows) {
      if (typeof row.value !== 'string' || row.value.trim() === '') return `${row.label} has an empty value`;
    }
  }
  return null;
}

test(`AC-24: 4,000 seeded combinations of valid and invalid text never show NaN, Infinity, undefined, null or an empty result (seed ${SEED})`, () => {
  const rng = mulberry32(SEED);
  const failures = [];
  let withResults = 0;
  let withErrors = 0;
  for (let n = 0; n < 4000; n++) {
    // Mostly valid fields with one or two odd ones, so results and errors both get exercised.
    const texts = KEYS.map(() => (rng() < 0.3 ? pick(rng, CANDIDATES) : pick(rng, ['1', '2', '50', '0.5', '10', '40', '400', '0.25', '29.45'])));
    let state = initialState();
    let screen;
    try {
      for (const [i, field] of KEYS.entries()) state = update(state, { type: 'input', field, text: texts[i] });
      state = update(state, { type: 'calculate' });
      screen = view(state);
    } catch (error) {
      failures.push(`${JSON.stringify(texts)} threw ${error && error.message}`);
      continue;
    }
    const problem = problemsWith(screen);
    if (problem) failures.push(`${JSON.stringify(texts)}: ${problem}`);
    if (screen.results) withResults++;
    if (screen.fields.some((f) => f.error)) withErrors++;
  }
  assert.ok(withResults > 0 && withErrors > 0, `the sweep must reach both results (${withResults}) and errors (${withErrors})`);
  assert.equal(failures.length, 0, `seed ${SEED}, ${failures.length} failures, first ones:\n${failures.slice(0, 10).join('\n')}`);
});

test(`AC-24: 3,000 seeded random events (typing, Calculate, Clear all) never crash or show broken output (seed ${SEED})`, () => {
  const rng = mulberry32(SEED + 1);
  const history = [];
  let state = initialState();
  for (let n = 0; n < 3000; n++) {
    const roll = rng();
    let event;
    if (roll < 0.7) event = { type: 'input', field: pick(rng, KEYS), text: rng() < 0.5 ? pick(rng, CANDIDATES) : pick(rng, ['1', '50', '400', '10', '40', '2', '0']) };
    else if (roll < 0.95) event = { type: 'calculate' };
    else event = { type: 'clear' };
    history.push(event);
    let screen;
    try {
      state = update(state, event);
      screen = view(state);
    } catch (error) {
      assert.fail(`seed ${SEED + 1}, event ${n} threw ${error && error.message}. Last events: ${JSON.stringify(history.slice(-8))}`);
    }
    const problem = problemsWith(screen);
    assert.equal(problem, null, `seed ${SEED + 1}, after event ${n}: ${problem}. Last events: ${JSON.stringify(history.slice(-8))}`);
  }
});

test('AC-24: view() gives the same screen when called twice on the same state', () => {
  let state = initialState();
  for (const [i, field] of KEYS.entries()) state = update(state, { type: 'input', field, text: ['2', '29.45', '0.75', '32.99', '0.75'][i] });
  state = update(state, { type: 'calculate' });
  assert.deepEqual(view(state), view(state));
});

test('AC-02: exactly one of the results, N-09 and N-30 fills the results area through a typical session', () => {
  const steps = [
    { type: 'input', field: 'learners', text: '50' },
    { type: 'calculate' },
    { type: 'input', field: 'licenseCost', text: '400' },
    { type: 'input', field: 'trainingHours', text: '10' },
    { type: 'input', field: 'hourlyCost', text: '40' },
    { type: 'input', field: 'hoursSaved', text: '2' },
    { type: 'calculate' },
    { type: 'input', field: 'hoursSaved', text: '0' },
    { type: 'input', field: 'hoursSaved', text: 'x' },
    { type: 'calculate' },
    { type: 'input', field: 'hoursSaved', text: '2' },
    { type: 'calculate' },
    { type: 'clear' },
    { type: 'calculate' },
  ];
  let state = initialState();
  assert.equal(problemsWith(view(state)), null, 'initial');
  for (const [n, event] of steps.entries()) {
    state = update(state, event);
    assert.equal(problemsWith(view(state)), null, `after step ${n}: ${JSON.stringify(event)}`);
  }
});
