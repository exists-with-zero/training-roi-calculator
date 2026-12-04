// Tests for src/view.js: state changes and the screen model. Expected values
// come from the worked examples, from text and working read out of
// docs/user-stories.md, or from hand calculation shown in the comments.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, update, view } from '../src/view.js';
import { WORKED_EXAMPLES, WITH_RESULTS, FIELD_ORDER, byId } from './fixtures/worked-examples.js';
import { DOC_TEXT, DOC_ASSUMPTIONS, DOC_FIELDS, codeBlockAfter, groups } from './fixtures/catalog.js';

const type = (field, text) => ({ type: 'input', field, text });
const CALCULATE = { type: 'calculate' };
const CLEAR = { type: 'clear' };
const enter = (texts) => FIELD_ORDER.map((key) => type(key, texts[key]));
const run = (events, state = initialState()) => events.reduce((s, e) => update(s, e), state);
const screenAfter = (events) => view(run(events));
const calculateWith = (texts) => screenAfter([...enter(texts), CALCULATE]);
const rowValues = (screen) => screen.results.rows.map((r) => r.value);
const blocks = (screen) => screen.results.working.blocks.map((b) => [b.title, ...b.lines]);
const shownRow = (w) => [w.shown.totalCost, w.shown.annualBenefit, w.shown.netBenefit, w.shown.roi, w.shown.payback];

const W1 = byId('W-1').typed;
const N09 = 'Inputs changed. Select Calculate to see updated results.';
const N30 = 'Your Year 1 results will appear here.';
const M01_ALL = [
  'Enter the number of learners',
  'Enter the license cost per learner',
  'Enter the training hours per learner',
  'Enter the average employee cost per hour',
  'Enter the hours saved per learner per month',
];

// ---------- Before anything happens ----------

test('D-30: before the first Calculate, the page has its heading, empty fields and N-30 in the results area, and nothing else', () => {
  const s = view(initialState());
  assert.deepEqual(s.page, {
    heading: 'Training ROI Calculator',
    intro: 'Enter five figures about a training program to see its Year 1 return.',
    calculate: 'Calculate',
    clear: 'Clear all',
  });
  assert.deepEqual(s.fields.map((f) => f.value), ['', '', '', '', '']);
  assert.deepEqual(s.fields.map((f) => f.error), [null, null, null, null, null]);
  assert.equal(s.errorSummary, null);
  assert.equal(s.notice, null);
  assert.equal(s.results, null);
  assert.equal(s.resultsPlaceholder, N30);
  assert.equal(s.focus, null);
  assert.equal(s.announce, null);
});

test('D-23: each field has its label and hint from the Fields table, and a digits or decimal keypad', () => {
  const s = view(initialState());
  assert.deepEqual(
    s.fields.map((f) => [f.key, f.label, f.hint, f.inputMode]),
    DOC_FIELDS.map((row, i) => [FIELD_ORDER[i], row[1], row[2] === '—' ? null : row[2], i === 0 ? 'numeric' : 'decimal']),
  );
});

// ---------- S-1 Results ----------

for (const w of WITH_RESULTS) {
  test(`AC-01: ${w.id} shows the five results exactly as in the worked example`, () => {
    assert.deepEqual(rowValues(calculateWith(w.typed)), shownRow(w));
  });
}

test('AC-02: results are headed "Year 1 results" and labeled as in N-04, in that order', () => {
  const s = calculateWith(W1);
  assert.equal(s.results.heading, 'Year 1 results');
  assert.deepEqual(s.results.rows.map((r) => r.label), ['Total cost', 'Annual benefit', 'Net benefit', 'ROI', 'Payback period']);
});

test('AC-02: N-30 goes when results show, and stays away while N-09 shows', () => {
  assert.equal(calculateWith(W1).resultsPlaceholder, null);
  const changed = screenAfter([...enter(W1), CALCULATE, type('learners', '5')]);
  assert.equal(changed.notice, N09);
  assert.equal(changed.resultsPlaceholder, null);
});

test('AC-02: N-30 shows when Calculate finds errors and no results are showing', () => {
  assert.equal(calculateWith({ ...W1, learners: '' }).resultsPlaceholder, N30);
  // Results, then an invalid change and Calculate: the results go, so N-30 is back.
  const s = screenAfter([...enter(W1), CALCULATE, type('learners', ''), CALCULATE]);
  assert.equal(s.results, null);
  assert.equal(s.notice, null);
  assert.equal(s.resultsPlaceholder, N30);
});

test('AC-02: exactly one of the results, N-09 and N-30 fills the results area, in every state', () => {
  const screens = [
    view(initialState()),
    calculateWith(W1),
    calculateWith({ ...W1, hoursSaved: 'abc' }),
    screenAfter([...enter(W1), CALCULATE, type('learners', '9')]),
    screenAfter([...enter(W1), CALCULATE, CLEAR]),
    screenAfter(enter(W1)),
  ];
  for (const s of screens) {
    assert.equal([s.results, s.notice, s.resultsPlaceholder].filter((x) => x !== null).length, 1);
  }
});

test('AC-03: amounts, ROI, payback and negative values are formatted as specified', () => {
  assert.equal(rowValues(calculateWith(W1))[0], '40,000.00');
  assert.equal(rowValues(calculateWith(byId('W-11').typed))[0], '0.01');
  assert.equal(rowValues(calculateWith(byId('W-10').typed))[0], '110,000,000,000.00');
  assert.equal(rowValues(calculateWith(W1))[3], '20.0%');
  assert.equal(rowValues(calculateWith(byId('W-5').typed))[3], '1,746.2%');
  assert.equal(rowValues(calculateWith(byId('W-11').typed))[3], '19,199,900.0%');
  assert.equal(rowValues(calculateWith(W1))[4], '10.0 months');
  const w7 = rowValues(calculateWith(byId('W-7').typed));
  assert.equal(w7[2], '-2,000.00');
  assert.equal(w7[3], '-4.0%');
  assert.equal(w7[4], '12.5 months');
  assert.equal(rowValues(calculateWith(byId('W-12').typed))[3], '0.0%');
  for (const w of WITH_RESULTS) {
    for (const value of rowValues(calculateWith(w.typed))) {
      assert.doesNotMatch(value, /[()−]/, `${w.id}: no brackets and no U+2212 minus in "${value}"`);
    }
  }
});

test('D-32: the working and the assumptions always show with the results', () => {
  for (const w of WITH_RESULTS) {
    const s = calculateWith(w.typed);
    assert.equal(s.results.working.blocks.length, 5, w.id);
    assert.equal(s.results.assumptions.items.length, 6, w.id);
  }
});

// ---------- S-2 Errors ----------

test('AC-23: several problems show at once, and the summary lists them in field order', () => {
  const s = calculateWith({ ...W1, learners: '', hourlyCost: '12,5', hoursSaved: '200' });
  assert.deepEqual(s.fields.map((f) => f.error), [
    'Enter the number of learners',
    null,
    null,
    'Use a dot for decimals, e.g. 12.5',
    'Hours saved per learner per month must be 160 or less',
  ]);
  assert.equal(s.errorSummary.heading, 'There is a problem');
  assert.deepEqual(s.errorSummary.items, [
    { field: 'learners', text: 'Enter the number of learners' },
    { field: 'hourlyCost', text: 'Average employee cost per hour: Use a dot for decimals, e.g. 12.5' },
    { field: 'hoursSaved', text: 'Hours saved per learner per month must be 160 or less' },
  ]);
});

test('AC-24: when any input is invalid, no results, warning, working or assumptions show', () => {
  for (const key of FIELD_ORDER) {
    const s = calculateWith({ ...byId('W-7').typed, [key]: 'abc' });
    assert.equal(s.results, null, key);
    assert.notEqual(s.errorSummary, null, key);
  }
});

// Every string on screen except what the user typed, and whether any value is a number.
function screenText(model) {
  const out = [];
  const walk = (value, path) => {
    if (typeof value === 'string') out.push([path, value]);
    else if (typeof value === 'number') out.push([path, value]);
    else if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${path}[${i}]`));
    else if (value && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) {
        const typedByUser = /^screen\.fields\[\d+\]$/.test(path) && k === 'value';
        if (!typedByUser) walk(v, `${path}.${k}`);
      }
    }
  };
  walk(model, 'screen');
  return out;
}

test('AC-24: nothing on screen is ever NaN, Infinity, undefined, null, empty or a raw number', () => {
  const screens = [
    view(initialState()),
    ...WORKED_EXAMPLES.map((w) => calculateWith(w.typed)),
    calculateWith({ learners: 'Infinity', licenseCost: 'NaN', trainingHours: '1e999', hourlyCost: '0x10', hoursSaved: '-0' }),
    calculateWith({ learners: '1' + '0'.repeat(999), licenseCost: '', trainingHours: '   ', hourlyCost: '£1', hoursSaved: '1,5' }),
    calculateWith({ ...W1, licenseCost: '0', trainingHours: '0' }),
    screenAfter([...enter(W1), CALCULATE, type('learners', '5')]),
  ];
  for (const s of screens) {
    for (const [path, value] of screenText(s)) {
      assert.equal(typeof value, 'string', `${path} is a ${typeof value}`);
      assert.notEqual(value, '', `${path} is empty`);
      assert.doesNotMatch(value, /NaN|Infinity|undefined|null/, `${path}: "${value}"`);
    }
  }
});

const LABELS = DOC_FIELDS.map((row) => row[1]);
const NAMES = DOC_FIELDS.map((row) => row[3]);

test('AC-65: a tab or a non-breaking space before and after a number is ignored, like a space', () => {
  for (const text of ['\t50\t', ' 50 ']) {
    const s = calculateWith({ ...W1, learners: text });
    assert.equal(s.fields[0].error, null, JSON.stringify(text));
    assert.deepEqual(rowValues(s), shownRow(byId('W-1')), JSON.stringify(text));
    assert.equal(s.fields[0].value, text, 'what was typed is kept');
  }
});

test('AC-65: " -5" shows "{Label} cannot be negative" and a field holding only a tab shows "Enter the {name}", in every field', () => {
  for (const [i, key] of FIELD_ORDER.entries()) {
    assert.equal(calculateWith({ ...W1, [key]: ' -5' }).fields[i].error, `${LABELS[i]} cannot be negative`, key);
    assert.equal(calculateWith({ ...W1, [key]: '\t' }).fields[i].error, `Enter the ${NAMES[i]}`, key);
  }
});

test('AC-65: digits other than 0 to 9, such as "٥٠" and "５０", aren\'t read as numbers: M-06 in learners, M-05 in fields 2 to 5', () => {
  for (const text of ['٥٠', '５０']) {
    for (const [i, key] of FIELD_ORDER.entries()) {
      const s = calculateWith({ ...W1, [key]: text });
      const expected = i === 0 ? 'Number of learners must be a whole number, e.g. 50' : `${LABELS[i]} must be a number, e.g. 40 or 12.5`;
      assert.equal(s.fields[i].error, expected, `${key} ${text}`);
      assert.equal(s.results, null, `${key} ${text}`);
    }
  }
});

// Any kind of space counts as a space (AC-65). Written as escapes so they can't be lost in an editor:
// tab, non-breaking, en, thin, narrow non-breaking and ideographic spaces.
const OTHER_SPACES = ['\t', ' ', ' ', ' ', ' ', '　'];
const codePoint = (ch) => `U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`;

test('AC-65: any kind of space, such as a thin or ideographic space, is ignored around a number, counts as empty on its own, and doesn\'t hide a minus sign', () => {
  for (const sp of OTHER_SPACES) {
    const around = calculateWith({ ...W1, learners: `${sp}50${sp}` });
    assert.equal(around.fields[0].error, null, codePoint(sp));
    assert.deepEqual(rowValues(around), shownRow(byId('W-1')), codePoint(sp));
    for (const [i, key] of FIELD_ORDER.entries()) {
      assert.equal(calculateWith({ ...W1, [key]: sp + sp }).fields[i].error, `Enter the ${NAMES[i]}`, `${key} ${codePoint(sp)}`);
      assert.equal(calculateWith({ ...W1, [key]: `${sp}-5` }).fields[i].error, `${LABELS[i]} cannot be negative`, `${key} ${codePoint(sp)}`);
    }
  }
});

test('AC-65: a space of any kind inside a number is rejected, as for "1 500": M-06 in learners, M-05 in fields 2 to 5', () => {
  for (const sp of [' ', ...OTHER_SPACES]) {
    for (const [i, key] of FIELD_ORDER.entries()) {
      const s = calculateWith({ ...W1, [key]: `1${sp}5` });
      const expected = i === 0 ? 'Number of learners must be a whole number, e.g. 50' : `${LABELS[i]} must be a number, e.g. 40 or 12.5`;
      assert.equal(s.fields[i].error, expected, `${key} ${codePoint(sp)}`);
      assert.equal(s.results, null, `${key} ${codePoint(sp)}`);
    }
  }
});

test('AC-14: "0,750" in Training hours per learner stops the calculation with "Use a dot for decimals", rather than being read as 750', () => {
  const s = calculateWith({ ...W1, trainingHours: '0,750' });
  assert.equal(s.fields[2].error, 'Use a dot for decimals, e.g. 12.5');
  assert.deepEqual(s.errorSummary.items.map((i) => i.text), ['Training hours per learner: Use a dot for decimals, e.g. 12.5']);
  assert.equal(s.results, null);
});

// ---------- S-3 Stand out ----------

test('AC-25: the warning shows at the top of the results for W-7, W-8 and W-12, and for no other example', () => {
  for (const w of WITH_RESULTS) {
    const expected = ['W-7', 'W-8', 'W-12'].includes(w.id) ? 'This program costs more than it returns in Year 1' : null;
    assert.equal(calculateWith(w.typed).results.warning, expected, w.id);
  }
});

test('AC-25: the warning shows even when net benefit displays as 0.00 (D-34), and the working shows the exact -0.004', () => {
  // From AC-25: 1 · 0.12 · 0.4 · 0.01 · 1.
  //   total cost     = (0.12 + 0.4 × 0.01) × 1 = 0.124, shown as 0.12
  //   annual benefit = 1 × 12 × 0.01 × 1     = 0.12
  //   net benefit    = 0.12 − 0.124          = -0.004, shown as 0.00
  //   ROI            = -0.004 ÷ 0.124 × 100  = -3.2258…, so -3.2%
  //   payback        = 0.124 ÷ (0.12 ÷ 12)   = 12.4 months, over 12 so the note shows
  const s = calculateWith({ learners: '1', licenseCost: '0.12', trainingHours: '0.4', hourlyCost: '0.01', hoursSaved: '1' });
  assert.deepEqual(rowValues(s), ['0.12', '0.12', '0.00', '-3.2%', '12.4 months']);
  assert.equal(s.results.warning, 'This program costs more than it returns in Year 1');
  assert.equal(s.results.rows[4].note, 'Longer than the 12-month period this calculation covers');
  assert.deepEqual(s.results.rows.map((r) => r.negative), [false, false, false, true, false]);
  assert.deepEqual(blocks(s)[2].slice(2), ['= 0.12 − 0.124', '= -0.004 (shown as 0.00)']);
  assert.equal(s.announce, 'Results updated. This program costs more than it returns in Year 1.');
});

test('AC-26: the payback note shows for W-7 (12.5) and W-12 (12.0), but not for W-6 (exactly 12)', () => {
  const note = 'Longer than the 12-month period this calculation covers';
  const payback = (id) => calculateWith(byId(id).typed).results.rows[4];
  assert.deepEqual(payback('W-7'), { label: 'Payback period', value: '12.5 months', note, negative: false });
  assert.deepEqual(payback('W-12'), { label: 'Payback period', value: '12.0 months', note, negative: false });
  assert.deepEqual(payback('W-6'), { label: 'Payback period', value: '12.0 months', note: null, negative: false });
});

test('AC-26: W-8 trap: cost is above benefit, yet "Does not pay back" gets no note (the warning covers it)', () => {
  const s = calculateWith(byId('W-8').typed);
  assert.equal(s.results.rows[4].value, 'Does not pay back');
  assert.equal(s.results.rows[4].note, null);
  assert.equal(s.results.warning, 'This program costs more than it returns in Year 1');
});

test('AC-26: only the payback row ever has a note', () => {
  for (const w of WITH_RESULTS) {
    assert.deepEqual(calculateWith(w.typed).results.rows.slice(0, 4).map((r) => r.note), [null, null, null, null], w.id);
  }
});

test('D-25: a negative net benefit or ROI is marked negative; a figure that shows as zero is not', () => {
  const negatives = (id) => calculateWith(byId(id).typed).results.rows.map((r) => r.negative);
  assert.deepEqual(negatives('W-7'), [false, false, true, true, false]);
  assert.deepEqual(negatives('W-12'), [false, false, true, false, false]); // ROI shows 0.0%
  assert.deepEqual(negatives('W-1'), [false, false, false, false, false]);
  assert.deepEqual(negatives('W-6'), [false, false, false, false, false]);
});

const marks = (screen) => screen.results.rows.map((r) => [r.value, r.negative]);

test('AC-64: a result is marked negative only when its figure shows a minus sign: W-7, W-12 and the AC-25 example', () => {
  assert.deepEqual(marks(calculateWith(byId('W-7').typed)), [['50,000.00', false], ['48,000.00', false], ['-2,000.00', true], ['-4.0%', true], ['12.5 months', false]]);
  // W-12's ROI is -0.00104…%, which shows as 0.0%, so it isn't marked.
  assert.deepEqual(marks(calculateWith(byId('W-12').typed)), [['48,000.50', false], ['48,000.00', false], ['-0.50', true], ['0.0%', false], ['12.0 months', false]]);
  // AC-25's example, 1 · 0.12 · 0.4 · 0.01 · 1: total cost 0.12 + 0.4 × 0.01 = 0.124, annual benefit 1 × 12 × 0.01 = 0.12,
  // net benefit -0.004 (shows 0.00), ROI -0.004 ÷ 0.124 × 100 = -3.2258…% (shows -3.2%), payback 0.124 ÷ 0.01 = 12.4.
  const ac25 = calculateWith({ learners: '1', licenseCost: '0.12', trainingHours: '0.4', hourlyCost: '0.01', hoursSaved: '1' });
  assert.deepEqual(marks(ac25), [['0.12', false], ['0.12', false], ['0.00', false], ['-3.2%', true], ['12.4 months', false]]);
  for (const screen of [calculateWith(byId('W-7').typed), calculateWith(byId('W-12').typed), ac25]) {
    assert.equal(screen.results.warning, 'This program costs more than it returns in Year 1');
  }
});

test('AC-64: total cost, annual benefit and payback are never marked, and no figure without a minus sign is, in any worked example', () => {
  for (const w of WITH_RESULTS) {
    const rows = calculateWith(w.typed).results.rows;
    assert.deepEqual([rows[0], rows[1], rows[4]].map((r) => r.negative), [false, false, false], w.id);
    for (const r of rows) assert.equal(r.negative, r.value.startsWith('-'), `${w.id} ${r.label}`);
  }
});

// ---------- S-4 Working and assumptions ----------

test('AC-28: the W-1 working reads exactly as in the spec', () => {
  const s = calculateWith(W1);
  assert.equal(s.results.working.heading, 'How this was calculated');
  assert.deepEqual(blocks(s), groups(codeBlockAfter('**AC-28 The working**')));
});

test('AC-29: the W-3 working shows exact amounts where rounding hides digits, and later steps use them', () => {
  const numberLines = blocks(calculateWith(byId('W-3').typed)).map((b) => b.slice(2));
  assert.deepEqual(numberLines, groups(codeBlockAfter('**AC-29 Numbers in the working**')));
});

test('AC-29: entered values appear as the app read them: money to 2 places, the rest without trailing zeros', () => {
  // Accepted values from AC-09, AC-19 and AC-21: "007" → 7, license "0" → 0.00,
  // "5." → 5, "12.340" → 12.34, hours saved "2.5" → 2.5.
  const a = blocks(calculateWith({ learners: '007', licenseCost: '0', trainingHours: '5.', hourlyCost: '12.340', hoursSaved: '2.5' }));
  assert.equal(a[0][2], '= (0.00 + 5 × 12.34) × 7');
  assert.equal(a[1][2], '= 2.5 × 12 × 12.34 × 7');
  // AC-13: "1,500" learners → 1,500. AC-19: hourly cost "2.5" → 2.50.
  // Total cost = (400 + 10 × 2.50) × 1,500 = 425 × 1,500 = 637,500.
  const b = blocks(calculateWith({ ...W1, learners: '1,500', hourlyCost: '2.5' }));
  assert.equal(b[0][2], '= (400.00 + 10 × 2.50) × 1,500');
  assert.equal(b[0][3], '= 637,500.00');
});

test('AC-29: an amount with 4 decimal places shows exactly, never more, followed by "(shown as …)"', () => {
  // 1 learner, license 0, 0.75 training hours, 0.33 per hour, 0.01 hours saved:
  //   total cost     = (0 + 0.75 × 0.33) × 1  = 0.2475, shown as 0.25
  //   annual benefit = 0.01 × 12 × 0.33 × 1   = 0.0396, shown as 0.04
  //   net benefit    = 0.0396 − 0.2475        = -0.2079, shown as -0.21
  //   ROI            = -0.2079 ÷ 0.2475 × 100 = -84.0%
  //   payback        = 0.2475 ÷ (0.0396 ÷ 12) = 0.2475 ÷ 0.0033 = 75.0 months
  // (Until the phase 4 review this test used 1 · 0 · 0.01 · 0.01 · 0.01, which is now W-14 and blocked.)
  const s = calculateWith({ learners: '1', licenseCost: '0', trainingHours: '0.75', hourlyCost: '0.33', hoursSaved: '0.01' });
  assert.deepEqual(blocks(s).map((b) => b.slice(2)), [
    ['= (0.00 + 0.75 × 0.33) × 1', '= 0.2475 (shown as 0.25)'],
    ['= 0.01 × 12 × 0.33 × 1', '= 0.0396 (shown as 0.04)'],
    ['= 0.0396 − 0.2475', '= -0.2079 (shown as -0.21)'],
    ['= -0.2079 ÷ 0.2475 × 100', '= -84.0%'],
    ['= 0.2475 ÷ (0.0396 ÷ 12)', '= 75.0 months'],
  ]);
  assert.deepEqual(rowValues(s), ['0.25', '0.04', '-0.21', '-84.0%', '75.0 months']);
});

test('AC-30: the rounding note N-12 shows under the working', () => {
  assert.equal(calculateWith(W1).results.working.note, DOC_TEXT['N-12']);
});

test('AC-31: the assumptions show under "Assumptions", A-1 to A-6 exactly and in order', () => {
  const { assumptions } = calculateWith(W1).results;
  assert.equal(assumptions.heading, 'Assumptions');
  assert.deepEqual(assumptions.items, DOC_ASSUMPTIONS);
});

// ---------- S-5 Zero cost and zero benefit ----------

test('AC-32: license cost 0 and training hours 0 show M-11 under License cost and in the summary, with no results', () => {
  const m11 = 'Total cost must be more than 0. Enter a license cost or training hours.';
  const s = calculateWith({ ...W1, licenseCost: '0', trainingHours: '0' });
  assert.deepEqual(s.fields.map((f) => f.error), [null, m11, null, null, null]);
  assert.deepEqual(s.errorSummary.items, [{ field: 'licenseCost', text: m11 }]);
  assert.equal(s.results, null);
});

test('AC-32: W-14, whose total cost of exactly 0.0001 would show as 0.00, shows M-11 and no results', () => {
  const m11 = 'Total cost must be more than 0. Enter a license cost or training hours.';
  const s = calculateWith(byId('W-14').typed);
  assert.deepEqual(s.fields.map((f) => f.error), [null, m11, null, null, null]);
  assert.deepEqual(s.errorSummary.items, [{ field: 'licenseCost', text: m11 }]);
  assert.equal(s.results, null);
  assert.equal(s.focus, 'errorSummary');
  assert.equal(s.announce, null);
});

test('AC-32: W-13, at exactly 0.005, is the smallest total cost that gets results, shown as 0.01', () => {
  assert.deepEqual(rowValues(calculateWith(byId('W-13').typed)), shownRow(byId('W-13')));
  assert.equal(calculateWith({ ...byId('W-13').typed, trainingHours: '0.49' }).results, null);
});

test('AC-32: training hours 0 on its own is fine and gives a total cost of 20,000.00', () => {
  assert.equal(rowValues(calculateWith({ learners: '50', licenseCost: '400', trainingHours: '0', hourlyCost: '40', hoursSaved: '2' }))[0], '20,000.00');
});

test('AC-33: W-8 shows 0.00, -40,000.00, -100.0% and "Does not pay back", with the payback working as specified', () => {
  const s = calculateWith(byId('W-8').typed);
  assert.deepEqual(rowValues(s).slice(1), ['0.00', '-40,000.00', '-100.0%', 'Does not pay back']);
  assert.deepEqual(blocks(s)[4], groups(codeBlockAfter('**AC-33 Zero benefit**'))[0]);
});

test('AC-34: W-11 shows "Less than 0.1 months", and the payback working ends "= Less than 0.1 months"', () => {
  const s = calculateWith(byId('W-11').typed);
  assert.equal(rowValues(s)[4], 'Less than 0.1 months');
  assert.equal(blocks(s)[4].at(-1), '= Less than 0.1 months');
});

// ---------- S-6 Change and start again ----------

test('AC-35: changing any input after results clears them and shows N-09, whether typed, deleted or pasted', () => {
  for (const key of FIELD_ORDER) {
    for (const text of ['7', '', '1,500']) {
      const s = screenAfter([...enter(W1), CALCULATE, type(key, text)]);
      assert.equal(s.results, null, `${key} → "${text}"`);
      assert.equal(s.notice, N09, `${key} → "${text}"`);
    }
  }
});

test('AC-35: changing a value and changing it back still clears the results', () => {
  const s = screenAfter([...enter(W1), CALCULATE, type('learners', '51'), type('learners', '50')]);
  assert.equal(s.results, null);
  assert.equal(s.notice, N09);
  assert.equal(s.fields[0].value, '50');
});

test('AC-62: changing an input before the first Calculate shows no N-09 and announces nothing; N-30 stays', () => {
  const s = screenAfter([type('learners', '5'), type('learners', '50')]);
  assert.equal(s.notice, null);
  assert.equal(s.announce, null);
  assert.equal(s.results, null);
  assert.equal(s.resultsPlaceholder, N30);
});

test('AC-62: changing an input after Clear all, or while error messages show, shows no N-09 and announces nothing', () => {
  const states = {
    'after Clear all': run([...enter(W1), CALCULATE, CLEAR]),
    'while errors show': run([...enter({ ...W1, learners: '' }), CALCULATE]),
  };
  for (const [when, state] of Object.entries(states)) {
    const s = view(run([type('learners', '5'), type('learners', '50')], state));
    assert.equal(s.notice, null, when);
    assert.equal(s.announce, null, when);
    assert.equal(s.results, null, when);
    assert.equal(s.resultsPlaceholder, N30, when);
  }
});

test('AC-36: error messages stay when an input changes, until Calculate checks every field again', () => {
  const withError = run([...enter({ ...W1, learners: '' }), CALCULATE]);
  const typedAfter = view(run([type('learners', '50')], withError));
  assert.equal(typedAfter.fields[0].error, 'Enter the number of learners');
  assert.deepEqual(typedAfter.errorSummary.items, [{ field: 'learners', text: 'Enter the number of learners' }]);
  assert.equal(typedAfter.notice, null);
  const recalculated = view(run([type('learners', '50'), CALCULATE], withError));
  assert.equal(recalculated.fields[0].error, null);
  assert.equal(recalculated.errorSummary, null);
  assert.deepEqual(rowValues(recalculated), shownRow(byId('W-1')));
});

test('AC-60: the error summary stays exactly as it was while inputs change, even to values that would pass, until Calculate', () => {
  const withErrors = run([...enter({ ...W1, learners: '', licenseCost: '12,5' }), CALCULATE]);
  const summary = view(withErrors).errorSummary;
  assert.deepEqual(summary, {
    heading: 'There is a problem',
    items: [
      { field: 'learners', text: 'Enter the number of learners' },
      { field: 'licenseCost', text: 'License cost per learner: Use a dot for decimals, e.g. 12.5' },
    ],
  });
  const fixed = run([type('learners', '5'), type('learners', '50'), type('licenseCost', '12.5')], withErrors);
  assert.deepEqual(view(fixed).errorSummary, summary);
  const recalculated = view(update(fixed, CALCULATE));
  assert.equal(recalculated.errorSummary, null);
  // 50 · 12.5 · 10 · 40 · 2: total cost (12.5 + 10 × 40) × 50 = 20,625. Annual benefit 48,000 as in W-1.
  // Net benefit 27,375. ROI 27,375 ÷ 20,625 × 100 = 132.7272…%. Payback 20,625 ÷ 4,000 = 5.15625 months.
  assert.deepEqual(rowValues(recalculated), ['20,625.00', '48,000.00', '27,375.00', '132.7%', '5.2 months']);
});

test('AC-37: Calculate after N-09 shows the results for the inputs as they are now', () => {
  // W-1 with a license cost of 600 is W-7.
  const s = screenAfter([...enter(W1), CALCULATE, type('licenseCost', '600'), CALCULATE]);
  assert.equal(s.notice, null);
  assert.deepEqual(rowValues(s), shownRow(byId('W-7')));
});

test('AC-37: Calculate shows errors for the inputs as they are now, and keeps what was typed', () => {
  const s = screenAfter([...enter(W1), CALCULATE, type('hoursSaved', '200'), type('learners', ' 50 '), CALCULATE]);
  assert.equal(s.results, null);
  assert.equal(s.notice, null);
  assert.deepEqual(s.fields.map((f) => f.error), [null, null, null, null, 'Hours saved per learner per month must be 160 or less']);
  assert.deepEqual(s.fields.map((f) => f.value), [' 50 ', '400', '10', '40', '200']);
});

test('AC-61: Calculate with an invalid input while N-09 shows replaces N-09 with the errors, focuses the summary and shows N-30', () => {
  const s = screenAfter([...enter(W1), CALCULATE, type('learners', ''), CALCULATE]);
  assert.equal(s.notice, null);
  assert.equal(s.results, null);
  assert.equal(s.resultsPlaceholder, N30);
  assert.deepEqual(s.fields.map((f) => f.error), ['Enter the number of learners', null, null, null, null]);
  assert.deepEqual(s.errorSummary.items, [{ field: 'learners', text: 'Enter the number of learners' }]);
  assert.equal(s.focus, 'errorSummary');
  assert.equal(s.announce, null);
});

test('AC-63: Calculate again with nothing changed shows the same results and announces "Results updated." again', () => {
  const once = run([...enter(W1), CALCULATE]);
  const twice = update(once, CALCULATE);
  assert.deepEqual(view(twice).results, view(once).results);
  assert.deepEqual(rowValues(view(twice)), shownRow(byId('W-1')));
  assert.equal(view(once).announce, 'Results updated.');
  assert.equal(view(twice).announce, 'Results updated.');
});

test('AC-63: with the warning, N-23 is announced again on every Calculate with nothing changed', () => {
  let state = run([...enter(byId('W-7').typed), CALCULATE]);
  for (let i = 0; i < 3; i++) {
    assert.equal(view(state).announce, 'Results updated. This program costs more than it returns in Year 1.', `Calculate ${i + 1}`);
    state = update(state, CALCULATE);
  }
});

test('AC-63: with errors, Calculate again shows the same messages, moves focus to the summary again and announces nothing', () => {
  const once = run([CALCULATE]);
  const twice = update(once, CALCULATE);
  assert.deepEqual(view(twice).fields.map((f) => f.error), M01_ALL);
  assert.deepEqual(view(twice).errorSummary, view(once).errorSummary);
  assert.equal(view(once).focus, 'errorSummary');
  assert.equal(view(twice).focus, 'errorSummary');
  assert.equal(view(twice).announce, null);
});

test('AC-40: Clear all empties every field and removes everything else, from any state', () => {
  const states = {
    results: run([...enter(W1), CALCULATE]),
    errors: run([...enter({ ...W1, learners: '', hoursSaved: 'abc' }), CALCULATE]),
    notice: run([...enter(W1), CALCULATE, type('learners', '9')]),
    typing: run(enter(W1)),
  };
  for (const [name, state] of Object.entries(states)) {
    const s = view(run([CLEAR], state));
    assert.deepEqual(s.fields.map((f) => f.value), ['', '', '', '', ''], name);
    assert.deepEqual(s.fields.map((f) => f.error), [null, null, null, null, null], name);
    assert.equal(s.errorSummary, null, name);
    assert.equal(s.notice, null, name);
    assert.equal(s.results, null, name);
    assert.equal(s.resultsPlaceholder, N30, name);
    assert.equal(s.focus, 'learners', name);
  }
});

test('AC-40: Calculate straight after Clear all shows the five M-01 messages', () => {
  const s = screenAfter([...enter(W1), CALCULATE, CLEAR, CALCULATE]);
  assert.deepEqual(s.fields.map((f) => f.error), M01_ALL);
  assert.deepEqual(s.errorSummary.items.map((i) => i.text), M01_ALL);
});

// ---------- Announcements and focus (D-31) ----------

test('AC-44: "Results updated." is announced when results appear', () => {
  assert.equal(calculateWith(W1).announce, 'Results updated.');
});

test('AC-44: with the warning, the announcement is "Results updated. This program costs more than it returns in Year 1."', () => {
  for (const id of ['W-7', 'W-8', 'W-12']) {
    assert.equal(calculateWith(byId(id).typed).announce, 'Results updated. This program costs more than it returns in Year 1.', id);
  }
});

test('AC-44: N-09 is announced on the first change only, not on every keystroke', () => {
  const afterResults = run([...enter(W1), CALCULATE]);
  const first = run([type('learners', '5')], afterResults);
  assert.equal(view(first).announce, N09);
  const second = run([type('learners', '51')], first);
  assert.equal(view(second).announce, null);
  assert.equal(view(second).notice, N09);
});

test('AC-44: Clear all announces "All fields cleared."', () => {
  assert.equal(screenAfter([...enter(W1), CALCULATE, CLEAR]).announce, 'All fields cleared.');
});

test('AC-44: nothing is announced when Calculate finds errors; focus moves to the error summary instead', () => {
  const s = calculateWith({ ...W1, learners: '' });
  assert.equal(s.announce, null);
  assert.equal(s.focus, 'errorSummary');
});

test('AC-44: typing before any results announces nothing', () => {
  assert.equal(screenAfter(enter(W1)).announce, null);
  assert.equal(screenAfter([...enter({ ...W1, learners: '' }), CALCULATE, type('learners', '5')]).announce, null);
});

test('D-23: focus and announcements happen once, then clear on the next event', () => {
  const cleared = run([...enter(W1), CALCULATE, CLEAR]);
  const next = view(run([type('learners', '5')], cleared));
  assert.equal(next.focus, null);
  assert.equal(next.announce, null);
  assert.equal(calculateWith(W1).focus, null);
});

test('D-23: update rejects a field name that every object inherits, such as "toString", like any unknown field', () => {
  for (const field of ['toString', 'constructor', '__proto__', 'hasOwnProperty', 'nope']) {
    assert.throws(() => update(initialState(), { type: 'input', field, text: '5' }), { name: 'TypeError', message: `Unknown field: ${field}` }, field);
  }
});

test('D-23: update returns a new state and never changes the one it was given', () => {
  const before = run(enter(W1));
  const copy = structuredClone(before);
  update(before, CALCULATE);
  update(before, CLEAR);
  update(before, type('learners', '9'));
  assert.deepEqual(before, copy);
});

test('D-23: update rejects an event it does not know', () => {
  assert.throws(() => update(initialState(), { type: 'submit' }), TypeError);
  assert.throws(() => update(initialState(), type('salary', '5')), TypeError);
});
