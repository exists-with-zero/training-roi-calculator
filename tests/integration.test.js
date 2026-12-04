// Integration: from raw text, typed one key at a time, to the screen model,
// through the real modules with nothing faked (phase 6).
//
// view.test.js checks each rule of the screen model on its own. This file
// drives the whole chain the way the page does: app.js sends an input event
// with the field's full text after every keystroke, then Calculate or Clear
// all. Expected values come from the worked examples in docs/user-stories.md,
// through tests/fixtures/, never from running the code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, update, view } from '../src/view.js';
import { WITH_RESULTS, FIELD_ORDER, byId } from './fixtures/worked-examples.js';
import { DOC_MESSAGES, DOC_TEXT } from './fixtures/catalog.js';

const CALCULATE = { type: 'calculate' };
const CLEAR = { type: 'clear' };
const RESULT_KEYS = ['totalCost', 'annualBenefit', 'netBenefit', 'roi', 'payback'];

// The input events for typing `text` into an empty field, one key at a time.
function keys(field, text) {
  const characters = Array.from(text);
  return characters.map((_, i) => ({ type: 'input', field, text: characters.slice(0, i + 1).join('') }));
}

// Selecting a field's text and typing over it: the field empties, then fills.
const retype = (field, text) => [{ type: 'input', field, text: '' }, ...keys(field, text)];

const typeAll = (typed, order = FIELD_ORDER) => order.flatMap((field) => keys(field, typed[field]));

function screenAfter(events, state = initialState()) {
  const end = events.reduce(update, state);
  return { state: end, screen: view(end) };
}

const shownValues = (screen) => screen.results.rows.map((row) => row.value);
const expectedValues = (w) => RESULT_KEYS.map((key) => w.shown[key]);

// "1500" → "1,500"; "12345.6" → "12,345.6". Valid in every field (D-06).
function withCommas(value) {
  const [whole, fraction] = value.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
}

// ---------- The worked examples, typed key by key ----------

for (const w of WITH_RESULTS) {
  test(`AC-01: ${w.id} typed one key at a time shows its five results, warning and note exactly as in the worked example`, () => {
    const { screen } = screenAfter([...typeAll(w.typed), CALCULATE]);
    assert.deepEqual(shownValues(screen), expectedValues(w));
    assert.equal(screen.results.warning, w.warning ? DOC_TEXT['N-05'] : null, 'warning');
    assert.equal(screen.results.rows[4].note, w.note ? DOC_TEXT['N-07'] : null, 'payback note');
    assert.equal(screen.errorSummary, null);
    assert.equal(screen.notice, null);
    assert.equal(screen.resultsPlaceholder, null);
  });
}

test('AC-32: W-14 typed one key at a time shows M-11 under License cost and in the error summary, and no results', () => {
  const { screen } = screenAfter([...typeAll(byId('W-14').typed), CALCULATE]);
  const m11 = DOC_MESSAGES['M-11'];
  assert.equal(screen.results, null);
  assert.equal(screen.fields.find((f) => f.key === 'licenseCost').error, m11);
  assert.deepEqual(screen.errorSummary.items, [{ field: 'licenseCost', text: m11 }]);
  assert.equal(screen.focus, 'errorSummary');
});

test('AC-01: the same inputs typed another way (fields in reverse order, thousands separators, spaces around them) give exactly the same screen', () => {
  for (const w of WITH_RESULTS) {
    const plain = screenAfter([...typeAll(w.typed), CALCULATE]).screen;
    const styled = Object.fromEntries(FIELD_ORDER.map((key) => [key, ` ${withCommas(w.values[key])} `]));
    const other = screenAfter([...typeAll(styled, [...FIELD_ORDER].reverse()), CALCULATE]).screen;
    assert.deepEqual(other.results, plain.results, w.id);
  }
});

test('AC-01: a typing mistake corrected before Calculate leaves no trace in the results', () => {
  const w = byId('W-3');
  const typo = [...keys('licenseCost', '29.4x'), { type: 'input', field: 'licenseCost', text: '29.4' }, ...keys('licenseCost', '29.45').slice(4)];
  const events = [...typeAll(w.typed).filter((e) => e.field !== 'licenseCost'), ...typo, CALCULATE];
  assert.deepEqual(shownValues(screenAfter(events).screen), expectedValues(w));
});

// ---------- Carrying on after a result or an error ----------

test('AC-37: after W-1\'s results, retyping every field to W-2\'s inputs and calculating again shows W-2\'s results exactly', () => {
  const w1 = byId('W-1');
  const w2 = byId('W-2');
  const first = screenAfter([...typeAll(w1.typed), CALCULATE]);
  assert.deepEqual(shownValues(first.screen), expectedValues(w1));

  const changing = screenAfter(retype('learners', w2.typed.learners), first.state);
  assert.equal(changing.screen.results, null, 'the old results go at the first change');
  assert.equal(changing.screen.notice, DOC_TEXT['N-09']);

  const events = FIELD_ORDER.flatMap((field) => retype(field, w2.typed[field]));
  const second = screenAfter([...events, CALCULATE], first.state);
  assert.deepEqual(shownValues(second.screen), expectedValues(w2));
});

test('AC-37: after Calculate finds errors, correcting each field and calculating again shows the results', () => {
  const w7 = byId('W-7');
  const bad = { ...w7.typed, learners: '', hourlyCost: '12,5', hoursSaved: '200' };
  const errors = screenAfter([...typeAll(bad), CALCULATE]);
  assert.equal(errors.screen.results, null);
  assert.deepEqual(errors.screen.errorSummary.items.map((item) => item.field), ['learners', 'hourlyCost', 'hoursSaved']);

  const fixes = ['learners', 'hourlyCost', 'hoursSaved'].flatMap((field) => retype(field, w7.typed[field]));
  const fixed = screenAfter([...fixes, CALCULATE], errors.state);
  assert.equal(fixed.screen.errorSummary, null);
  assert.deepEqual(fixed.screen.fields.map((f) => f.error), [null, null, null, null, null]);
  assert.deepEqual(shownValues(fixed.screen), expectedValues(w7));
});

test('AC-40: Clear all after results, then W-8 typed afresh, shows W-8 with nothing left over from before', () => {
  const first = screenAfter([...typeAll(byId('W-7').typed), CALCULATE]);
  const cleared = screenAfter([CLEAR], first.state);
  assert.deepEqual(cleared.screen.fields.map((f) => f.value), ['', '', '', '', '']);
  assert.equal(cleared.screen.results, null);
  assert.equal(cleared.screen.resultsPlaceholder, DOC_TEXT['N-30']);

  const w8 = byId('W-8');
  const again = screenAfter([...typeAll(w8.typed), CALCULATE], cleared.state);
  assert.deepEqual(shownValues(again.screen), expectedValues(w8));
  assert.equal(again.screen.results.rows[4].note, null, 'W-8 has no payback, so no note');
});

// ---------- The sweep: nothing broken, ever ----------

// A small seeded generator (mulberry32), so every run is the same and a
// failure can be replayed from the seed it prints.
function generator(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SEED = 20261204;

// Text no field should ever turn into a broken screen.
const NASTY = [
  '', ' ', '   ', ' ', 'abc', '1e3', '1E3', '1e-3', '£400', '$1', '€5', '-5', '−5', '+5', '12,5', '1,2', '1,000,0',
  ',', '.', '..', '1.2.3', 'Infinity', '-Infinity', 'NaN', 'null', 'undefined', '0x10', '0b1', '1_000', '١٢٣', '１２',
  '5 000', '1 000', '<b>1</b>', '0.001', '0.005', '0', '0.00', '00', '.5', '5.', '100000.01', '160.01', '1000.01',
  '9'.repeat(400), `1${'0'.repeat(999)}`, `0.${'0'.repeat(300)}1`, '٫5', 'Ⅻ',
];

// Valid text near the edges of each field's limits (D-05), as a person might type it.
const EDGES = {
  learners: ['1', '2', '99,999', '100000', '100,000', '50', '7'],
  licenseCost: ['0', '0.01', '0.99', '99999.99', '100,000', '29.45', '400'],
  trainingHours: ['0', '0.01', '0.5', '999.99', '1,000', '0.75', '10'],
  hourlyCost: ['0.01', '0.02', '999.99', '1,000', '32.99', '40'],
  hoursSaved: ['0', '0.01', '159.99', '160', '0.75', '2'],
};

function randomText(random, field, nastyRate) {
  const pick = (list) => list[Math.floor(random() * list.length)];
  const roll = random();
  if (roll < nastyRate) return pick(NASTY);
  if (roll < nastyRate + 0.35) return pick(EDGES[field]);
  const max = { learners: 100000, licenseCost: 100000, trainingHours: 1000, hourlyCost: 1000, hoursSaved: 160 }[field];
  const whole = Math.floor(random() * (random() < 0.5 ? 100 : max));
  if (field === 'learners') return String(Math.max(1, whole));
  return random() < 0.5 ? String(whole) : `${whole}.${String(Math.floor(random() * 100)).padStart(2, '0')}`;
}

// Everything wrong with a screen model, as a list of strings.
function problems(screen) {
  const found = [];
  const walk = (value, path) => {
    if (value === undefined) found.push(`${path} is undefined`);
    else if (typeof value === 'number' && !Number.isFinite(value)) found.push(`${path} is ${value}`);
    else if (typeof value === 'string') {
      if (/\bNaN\b|Infinity|undefined|\bnull\b|\[object /.test(value)) found.push(`${path} shows "${value}"`);
    } else if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${path}[${i}]`));
    else if (value !== null && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) {
        // What the person typed is theirs, whatever it says ("NaN" included).
        if (!(/^screen\.fields\[\d+\]$/.test(path) && k === 'value')) walk(v, `${path}.${k}`);
      }
    }
  };
  walk(screen, 'screen');

  const filled = [screen.results, screen.notice, screen.resultsPlaceholder].filter((part) => part !== null);
  if (filled.length !== 1) found.push(`${filled.length} of results, notice and placeholder fill the results area`);

  if (screen.results) {
    if (screen.errorSummary) found.push('results and the error summary show together');
    if (screen.results.rows.length !== 5) found.push(`${screen.results.rows.length} result rows`);
    for (const row of screen.results.rows) if (!row.label || !row.value) found.push(`empty result: ${JSON.stringify(row)}`);
    if (screen.results.working.blocks.length !== 5) found.push('the working has no block for every result');
    for (const block of screen.results.working.blocks) {
      if (!block.title || block.lines.length < 3 || block.lines.some((line) => !line)) found.push(`incomplete working: ${block.title}`);
    }
    if (screen.results.assumptions.items.length !== 6) found.push('not all six assumptions');
  }
  if (screen.errorSummary) {
    const fieldsWithErrors = screen.fields.filter((f) => f.error !== null).map((f) => f.key);
    if (screen.errorSummary.items.length === 0) found.push('an empty error summary');
    if (screen.errorSummary.items.some((item) => !item.text)) found.push('an error summary item with no text');
    if (screen.errorSummary.items.map((item) => item.field).join() !== fieldsWithErrors.join()) {
      found.push('the error summary and the field messages name different fields');
    }
  }
  return found;
}

// The results a fresh page gives for these five texts, typed and calculated.
function freshResults(texts) {
  const events = FIELD_ORDER.filter((key) => texts[key] !== '').flatMap((key) => keys(key, texts[key]));
  return screenAfter([...events, CALCULATE]).screen.results;
}

// Seeded random sessions: typing (sometimes over existing text), Calculate and
// Clear all in any order. Runs once and is shared by the two tests below.
let sweep;
function runSweep() {
  if (sweep) return sweep;
  const random = generator(SEED);
  const broken = [];
  const stale = [];
  let screens = 0;
  let withResults = 0;
  for (let session = 0; session < 1500; session++) {
    // Most sessions start with all five fields filled in validly, as a person
    // would, so that many screens have results to check.
    const opening = random() < 0.8 ? FIELD_ORDER.flatMap((field) => keys(field, randomText(random, field, 0))) : [];
    const events = [...opening];
    let state = opening.reduce(update, initialState());
    const steps = 1 + Math.floor(random() * 14);
    for (let step = 0; step < steps; step++) {
      const roll = random();
      let batch;
      if (roll < 0.25) batch = [CALCULATE];
      else if (roll < 0.3) batch = [CLEAR];
      else {
        const field = FIELD_ORDER[Math.floor(random() * 5)];
        batch = retype(field, randomText(random, field, 0.25));
      }
      for (const event of batch) {
        events.push(event);
        state = update(state, event);
        const screen = view(state);
        screens++;
        const found = problems(screen);
        if (found.length) broken.push({ session, events: [...events], found });
        if (screen.results) {
          withResults++;
          const texts = Object.fromEntries(screen.fields.map((f) => [f.key, f.value]));
          const expected = freshResults(texts);
          try {
            assert.deepEqual(screen.results, expected);
          } catch {
            stale.push({ session, texts, events: [...events] });
          }
        }
      }
    }
    // Every session ends with Calculate, so each one checks at least one result or error screen.
    state = update(state, CALCULATE);
    const screen = view(state);
    screens++;
    const found = problems(screen);
    if (found.length) broken.push({ session, events: [...events, CALCULATE], found });
    if (screen.results) withResults++;
  }
  sweep = { broken, stale, screens, withResults };
  return sweep;
}

const report = (list) => list.slice(0, 3).map((item) => JSON.stringify(item)).join('\n');

test('AC-24: every nasty text in every field gives a clean screen: no NaN, Infinity, undefined, null or empty value, and no results', () => {
  const w1 = byId('W-1').typed;
  for (const field of FIELD_ORDER) {
    for (const text of NASTY) {
      const typed = { ...w1, [field]: text };
      const { screen } = screenAfter([...FIELD_ORDER.flatMap((key) => keys(key, typed[key])), CALCULATE]);
      assert.deepEqual(problems(screen), [], `${field} = ${JSON.stringify(text)}`);
      // Some of these texts are valid ("0", ".5", "5."), so only check that
      // what isn't valid never reaches the results.
      if (screen.fields.some((f) => f.error !== null)) assert.equal(screen.results, null, `${field} = ${JSON.stringify(text)}`);
    }
  }
});

test(`AC-24: 1,500 seeded random sessions of typing, Calculate and Clear all never show a broken screen (seed ${SEED})`, () => {
  const { broken, screens, withResults } = runSweep();
  assert.ok(screens > 10000, `only ${screens} screens checked`);
  assert.ok(withResults > 1000, `only ${withResults} screens had results`);
  assert.equal(broken.length, 0, `seed ${SEED}:\n${report(broken)}`);
});

test(`AC-35: in the same sessions, any results on screen are exactly the results for the inputs on screen (seed ${SEED})`, () => {
  const { stale, withResults } = runSweep();
  assert.ok(withResults > 1000, `only ${withResults} screens had results`);
  assert.equal(stale.length, 0, `seed ${SEED}:\n${report(stale)}`);
});
