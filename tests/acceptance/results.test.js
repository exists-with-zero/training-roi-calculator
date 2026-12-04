// Acceptance tests for the results: S-1 (AC-01 to AC-05), S-3 (AC-25, AC-26) and S-5 (AC-33, AC-34).
// Written by the independent QA tester from docs/ and CLAUDE.md only, never from src/.
// Expected values come from the worked examples in docs/user-stories.md, or from the hand
// calculations written in the comments next to the assertions.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, update, view } from '../../src/view.js';

const KEYS = ['learners', 'licenseCost', 'trainingHours', 'hourlyCost', 'hoursSaved'];
const W1 = ['50', '400', '10', '40', '2'];

const N03 = 'Year 1 results';
const N04 = ['Total cost', 'Annual benefit', 'Net benefit', 'ROI', 'Payback period'];
const N05 = 'This program costs more than it returns in Year 1';
const N06 = 'Does not pay back';
const N07 = 'Longer than the 12-month period this calculation covers';
const N08 = 'Less than 0.1 months';
const N30 = 'Your Year 1 results will appear here.';

function typeAll(state, texts) {
  return KEYS.reduce((s, field, i) => update(s, { type: 'input', field, text: texts[i] }), state);
}

function calculate(texts, state = initialState()) {
  const next = update(typeAll(state, texts), { type: 'calculate' });
  return { state: next, screen: view(next) };
}

function results(texts) {
  const { screen } = calculate(texts);
  assert.ok(screen.results, `expected results for ${texts.join(' · ')}`);
  return screen.results;
}

function shown(texts) {
  return results(texts).rows.map((row) => row.value);
}

// Worked examples W-1 to W-13, typed from docs/user-stories.md ("Shown" column and "Also shown").
const EXAMPLES = [
  { id: 'W-1', inputs: ['50', '400', '10', '40', '2'], shown: ['40,000.00', '48,000.00', '8,000.00', '20.0%', '10.0 months'], warning: false, note: false },
  { id: 'W-2', inputs: ['100', '200', '10', '30', '2'], shown: ['50,000.00', '72,000.00', '22,000.00', '44.0%', '8.3 months'], warning: false, note: false },
  { id: 'W-3', inputs: ['2', '29.45', '0.75', '32.99', '0.75'], shown: ['108.39', '593.82', '485.44', '447.9%', '2.2 months'], warning: false, note: false },
  { id: 'W-4', inputs: ['5', '27.27', '0.5', '3.06', '1.5'], shown: ['144.00', '275.40', '131.40', '91.3%', '6.3 months'], warning: false, note: false },
  { id: 'W-5', inputs: ['2', '8.37', '0.25', '14.88', '1.25'], shown: ['24.18', '446.40', '422.22', '1,746.2%', '0.7 months'], warning: false, note: false },
  { id: 'W-6', inputs: ['50', '560', '10', '40', '2'], shown: ['48,000.00', '48,000.00', '0.00', '0.0%', '12.0 months'], warning: false, note: false },
  { id: 'W-7', inputs: ['50', '600', '10', '40', '2'], shown: ['50,000.00', '48,000.00', '-2,000.00', '-4.0%', '12.5 months'], warning: true, note: true },
  { id: 'W-8', inputs: ['50', '400', '10', '40', '0'], shown: ['40,000.00', '0.00', '-40,000.00', '-100.0%', 'Does not pay back'], warning: true, note: false },
  { id: 'W-9', inputs: ['50', '0', '10', '40', '2'], shown: ['20,000.00', '48,000.00', '28,000.00', '140.0%', '5.0 months'], warning: false, note: false },
  { id: 'W-10', inputs: ['100,000', '100,000', '1,000', '1,000', '160'], shown: ['110,000,000,000.00', '192,000,000,000.00', '82,000,000,000.00', '74.5%', '6.9 months'], warning: false, note: false },
  { id: 'W-11', inputs: ['1', '0', '0.01', '1', '160'], shown: ['0.01', '1,920.00', '1,919.99', '19,199,900.0%', 'Less than 0.1 months'], warning: false, note: false },
  { id: 'W-12', inputs: ['50', '560.01', '10', '40', '2'], shown: ['48,000.50', '48,000.00', '-0.50', '0.0%', '12.0 months'], warning: true, note: true },
  { id: 'W-13', inputs: ['1', '0', '0.5', '0.01', '1'], shown: ['0.01', '0.12', '0.12', '2,300.0%', '0.5 months'], warning: false, note: false },
];
const byId = (id) => EXAMPLES.find((ex) => ex.id === id);

// AC-25's example where net benefit shows as 0.00 but is exactly -0.004 (D-34).
const D34_EXAMPLE = ['1', '0.12', '0.4', '0.01', '1'];

// ---------- AC-01 Worked examples ----------

for (const ex of EXAMPLES) {
  test(`AC-01: ${ex.id} (${ex.inputs.join(' · ')}) shows ${ex.shown.join(' · ')}`, () => {
    assert.deepEqual(shown(ex.inputs), ex.shown);
  });
}

// ---------- AC-02 Results layout ----------

test('AC-02: before the first Calculate the results area shows N-30 and no results or N-09', () => {
  const screen = view(initialState());
  assert.equal(screen.results, null);
  assert.equal(screen.notice, null);
  assert.equal(screen.resultsPlaceholder, N30);
});

test('AC-02: valid inputs show a section headed "Year 1 results" with the five results labeled in N-04 order', () => {
  const { screen } = calculate(W1);
  assert.ok(screen.results);
  assert.equal(screen.results.heading, N03);
  assert.deepEqual(screen.results.rows.map((row) => row.label), N04);
  assert.equal(screen.resultsPlaceholder, null, 'N-30 must not show alongside results');
  assert.equal(screen.notice, null, 'N-09 must not show alongside results');
});

test('AC-02: after Calculate finds errors with no results showing, the results area shows N-30', () => {
  const { screen } = calculate(['', '400', '10', '40', '2']);
  assert.equal(screen.results, null);
  assert.equal(screen.notice, null);
  assert.equal(screen.resultsPlaceholder, N30);
});

test('AC-02: after Clear all the results area shows N-30 again', () => {
  const { state } = calculate(W1);
  const cleared = view(update(state, { type: 'clear' }));
  assert.equal(cleared.results, null);
  assert.equal(cleared.notice, null);
  assert.equal(cleared.resultsPlaceholder, N30);
});

// ---------- AC-03 Number format ----------

const AMOUNT = /^-?\d{1,3}(?:,\d{3})*\.\d{2}$/;
const PERCENT = /^-?\d{1,3}(?:,\d{3})*\.\d%$/;
const MONTHS = /^\d{1,3}(?:,\d{3})*\.\d months$/;

test('AC-03: amounts have commas between thousands, exactly 2 decimal places and no currency symbol', () => {
  // The three amounts named in AC-03: 40,000.00 (W-1), 0.01 (W-11), 110,000,000,000.00 (W-10).
  assert.equal(shown(byId('W-1').inputs)[0], '40,000.00');
  assert.equal(shown(byId('W-11').inputs)[0], '0.01');
  assert.equal(shown(byId('W-10').inputs)[0], '110,000,000,000.00');
  for (const ex of EXAMPLES) {
    for (const value of shown(ex.inputs).slice(0, 3)) {
      assert.match(value, AMOUNT, `${ex.id} amount "${value}"`);
    }
  }
});

test('AC-03: ROI has 1 decimal place and a percent sign (N-19)', () => {
  // AC-03's examples: 20.0% (W-1), 1,746.2% (W-5), 19,199,900.0% (W-11).
  assert.equal(shown(byId('W-1').inputs)[3], '20.0%');
  assert.equal(shown(byId('W-5').inputs)[3], '1,746.2%');
  assert.equal(shown(byId('W-11').inputs)[3], '19,199,900.0%');
  for (const ex of EXAMPLES) {
    assert.match(shown(ex.inputs)[3], PERCENT, `${ex.id} ROI`);
  }
});

test('AC-03: payback has 1 decimal place and the word "months" (N-20)', () => {
  // AC-03's examples: 10.0 months (W-1), 12.5 months (W-7).
  assert.equal(shown(byId('W-1').inputs)[4], '10.0 months');
  assert.equal(shown(byId('W-7').inputs)[4], '12.5 months');
  for (const ex of EXAMPLES) {
    const payback = shown(ex.inputs)[4];
    if (payback === N06 || payback === N08) continue;
    assert.match(payback, MONTHS, `${ex.id} payback`);
  }
});

test('AC-03: negative values start with a hyphen-minus and never use brackets', () => {
  const values = shown(byId('W-7').inputs);
  assert.equal(values[2], '-2,000.00');
  assert.equal(values[3], '-4.0%');
  assert.equal(values[2].charCodeAt(0), 0x2d, 'net benefit must start with U+002D HYPHEN-MINUS');
  assert.equal(values[3].charCodeAt(0), 0x2d, 'ROI must start with U+002D HYPHEN-MINUS');
  for (const ex of EXAMPLES) {
    for (const value of shown(ex.inputs)) {
      assert.ok(!/[()−$£€¥₹]/.test(value), `${ex.id} value "${value}" has a bracket, a true minus sign or a currency symbol`);
    }
  }
});

test('AC-03: a value that rounds to zero has no minus sign (W-12 ROI 0.0%, AC-25 net benefit 0.00)', () => {
  // W-12: ROI is -0.00104…%, which shows 0.0%, not -0.0%.
  assert.equal(shown(byId('W-12').inputs)[3], '0.0%');
  // AC-25: 1 · 0.12 · 0.4 · 0.01 · 1 has an exact net benefit of -0.004, shown 0.00.
  assert.equal(shown(D34_EXAMPLE)[2], '0.00');
});

// ---------- AC-05 Rounding ----------

test('AC-05: W-3 total cost of exactly 108.385 shows as 108.39', () => {
  assert.equal(shown(byId('W-3').inputs)[0], '108.39');
});

test('AC-05: W-4 ROI of exactly 91.25% shows as 91.3%', () => {
  assert.equal(shown(byId('W-4').inputs)[3], '91.3%');
});

test('AC-05: W-5 payback of exactly 0.65 months shows as 0.7 months', () => {
  assert.equal(shown(byId('W-5').inputs)[4], '0.7 months');
});

test('AC-05: D-16 example, a net benefit of exactly -0.125 shows as -0.13 (1 · 0.24 · 0.5 · 0.01 · 1)', () => {
  // By hand:
  // total   = (0.24 + 0.5 × 0.01) × 1 = 0.245                 -> 0.25 (half away from zero)
  // benefit = 1 × 12 × 0.01 × 1 = 0.12                        -> 0.12
  // net     = 0.12 − 0.245 = -0.125                           -> -0.13 (half away from zero)
  // ROI     = -0.125 ÷ 0.245 × 100 = -51.0204…                -> -51.0%
  // payback = 0.245 ÷ (0.12 ÷ 12) = 0.245 ÷ 0.01 = 24.5       -> 24.5 months
  assert.deepEqual(shown(['1', '0.24', '0.5', '0.01', '1']), ['0.25', '0.12', '-0.13', '-51.0%', '24.5 months']);
});

test('AC-05: a negative half cent rounds away from zero, -272.175 shows as -272.18 (1 · 1,234.5 · 0.75 · 32.9 · 2.5)', () => {
  // By hand:
  // total   = (1,234.50 + 0.75 × 32.90) × 1 = 1,234.50 + 24.675 = 1,259.175   -> 1,259.18
  // benefit = 2.5 × 12 × 32.90 × 1 = 30 × 32.90 = 987.00                      -> 987.00
  // net     = 987.00 − 1,259.175 = -272.175                                   -> -272.18
  // ROI     = -272.175 ÷ 1,259.175 × 100 = -21.615…                           -> -21.6%
  // payback = 1,259.175 ÷ (987 ÷ 12) = 1,259.175 ÷ 82.25 = 15.309…            -> 15.3 months
  assert.deepEqual(shown(['1', '1,234.5', '0.75', '32.9', '2.5']), ['1,259.18', '987.00', '-272.18', '-21.6%', '15.3 months']);
});

test('AC-05: a negative ROI exactly on a half rounds away from zero, -12.25% shows as -12.3% (1 · 400 · 0 · 29.25 · 1)', () => {
  // By hand:
  // total   = (400 + 0 × 29.25) × 1 = 400                     -> 400.00
  // benefit = 1 × 12 × 29.25 × 1 = 351                        -> 351.00
  // net     = 351 − 400 = -49                                 -> -49.00
  // ROI     = -49 ÷ 400 × 100 = -12.25                        -> -12.3%
  // payback = 400 ÷ (351 ÷ 12) = 400 ÷ 29.25 = 13.675…        -> 13.7 months
  assert.deepEqual(shown(['1', '400', '0', '29.25', '1']), ['400.00', '351.00', '-49.00', '-12.3%', '13.7 months']);
});

test('AC-05: halves at the smallest scale round up (2 · 0 · 0.25 · 0.01 · 1)', () => {
  // By hand:
  // total   = (0 + 0.25 × 0.01) × 2 = 0.005                   -> 0.01
  // benefit = 1 × 12 × 0.01 × 2 = 0.24                        -> 0.24
  // net     = 0.24 − 0.005 = 0.235                            -> 0.24
  // ROI     = 0.235 ÷ 0.005 × 100 = 4,700                     -> 4,700.0%
  // payback = 0.005 ÷ (0.24 ÷ 12) = 0.005 ÷ 0.02 = 0.25       -> 0.3 months
  assert.deepEqual(shown(['2', '0', '0.25', '0.01', '1']), ['0.01', '0.24', '0.24', '4,700.0%', '0.3 months']);
});

// ---------- AC-25 Warning ----------

for (const ex of EXAMPLES) {
  test(`AC-25: ${ex.id} ${ex.warning ? 'shows' : 'does not show'} the warning`, () => {
    const res = results(ex.inputs);
    if (ex.warning) {
      assert.equal(res.warning, N05);
    } else {
      assert.ok(!res.warning, `${ex.id} must not show the warning, got ${JSON.stringify(res.warning)}`);
    }
  });
}

test('AC-25: the warning shows when net benefit displays as 0.00 but is exactly -0.004 (D-34)', () => {
  // By hand, 1 · 0.12 · 0.4 · 0.01 · 1:
  // total   = (0.12 + 0.4 × 0.01) × 1 = 0.124                 -> 0.12
  // benefit = 1 × 12 × 0.01 × 1 = 0.12                        -> 0.12
  // net     = 0.12 − 0.124 = -0.004                           -> 0.00 (no minus sign)
  // ROI     = -0.004 ÷ 0.124 × 100 = -3.2258…                 -> -3.2%
  // payback = 0.124 ÷ (0.12 ÷ 12) = 12.4                      -> 12.4 months, with the note
  const res = results(D34_EXAMPLE);
  assert.deepEqual(res.rows.map((row) => row.value), ['0.12', '0.12', '0.00', '-3.2%', '12.4 months']);
  assert.equal(res.warning, N05);
  assert.equal(res.rows[4].note, N07);
});

test('AC-25: just under break-even with a positive net benefit of 0.50 shows no warning (50 · 559.99 · 10 · 40 · 2)', () => {
  // By hand: total = (559.99 + 400) × 50 = 47,999.50; benefit = 48,000.00; net = 0.50.
  const res = results(['50', '559.99', '10', '40', '2']);
  assert.equal(res.rows[2].value, '0.50');
  assert.ok(!res.warning);
});

// ---------- AC-26 Payback note ----------

for (const ex of EXAMPLES) {
  test(`AC-26: ${ex.id} ${ex.note ? 'shows' : 'does not show'} the payback note`, () => {
    const res = results(ex.inputs);
    if (ex.note) {
      assert.equal(res.rows[4].note, N07);
    } else {
      assert.ok(!res.rows[4].note, `${ex.id} must not show the note, got ${JSON.stringify(res.rows[4].note)}`);
    }
  });
}

test('AC-26: W-7 shows "12.5 months" with the note', () => {
  const res = results(byId('W-7').inputs);
  assert.equal(res.rows[4].value, '12.5 months');
  assert.equal(res.rows[4].note, N07);
});

test('AC-26: W-12 shows "12.0 months" with the note, because its exact payback is 12.000125 (D-20)', () => {
  const res = results(byId('W-12').inputs);
  assert.equal(res.rows[4].value, '12.0 months');
  assert.equal(res.rows[4].note, N07);
});

test('AC-26: W-6 shows "12.0 months" without the note, because its payback is exactly 12', () => {
  const res = results(byId('W-6').inputs);
  assert.equal(res.rows[4].value, '12.0 months');
  assert.ok(!res.rows[4].note);
});

test('AC-26: the W-8 trap, "Does not pay back" has the warning but no note', () => {
  const res = results(byId('W-8').inputs);
  assert.equal(res.rows[4].value, N06);
  assert.equal(res.warning, N05);
  assert.ok(!res.rows[4].note, 'W-8 must not show the over-12-months note');
});

test('AC-26: a payback just under 12 months that shows as "12.0 months" has no note (50 · 559.99 · 10 · 40 · 2)', () => {
  // By hand: payback = 47,999.50 ÷ (48,000 ÷ 12) = 47,999.50 ÷ 4,000 = 11.999875 -> 12.0 months.
  const res = results(['50', '559.99', '10', '40', '2']);
  assert.equal(res.rows[4].value, '12.0 months');
  assert.ok(!res.rows[4].note);
});

test('AC-26: the note appears only under the payback figure', () => {
  for (const inputs of [byId('W-7').inputs, byId('W-12').inputs, D34_EXAMPLE]) {
    const res = results(inputs);
    for (const row of res.rows.slice(0, 4)) {
      assert.ok(!row.note, `${row.label} must not carry a note`);
    }
  }
});

// ---------- AC-33 Zero benefit ----------

test('AC-33: W-8 shows annual benefit 0.00, net benefit -40,000.00, ROI -100.0% and "Does not pay back"', () => {
  const values = shown(byId('W-8').inputs);
  assert.deepEqual(values.slice(1), ['0.00', '-40,000.00', '-100.0%', N06]);
});

test('AC-33: with hours saved 0, payback never shows as 0.0 months, Infinity or a blank', () => {
  for (const inputs of [byId('W-8').inputs, ['1', '0.01', '0', '1', '0'], ['100,000', '100,000', '1,000', '1,000', '0']]) {
    const payback = shown(inputs)[4];
    assert.equal(payback, N06, `payback for ${inputs.join(' · ')}`);
  }
});

// ---------- AC-34 Payback too short to show ----------

test('AC-34: W-11 (exactly 0.0000625 months) shows "Less than 0.1 months"', () => {
  assert.equal(shown(byId('W-11').inputs)[4], N08);
});

test('AC-34: a payback of exactly 0.05 months rounds to 0.1 and shows "0.1 months" (1 · 0 · 0.01 · 1 · 0.2)', () => {
  // By hand: total = 0.01; benefit = 0.2 × 12 × 1 × 1 = 2.40; net = 2.39;
  // ROI = 2.39 ÷ 0.01 × 100 = 23,900.0%; payback = 0.01 ÷ (2.40 ÷ 12) = 0.01 ÷ 0.2 = 0.05 -> 0.1 months.
  assert.deepEqual(shown(['1', '0', '0.01', '1', '0.2']), ['0.01', '2.40', '2.39', '23,900.0%', '0.1 months']);
});

test('AC-34: a payback of 0.0476… months would show as 0.0, so it shows "Less than 0.1 months" (1 · 0 · 0.01 · 1 · 0.21)', () => {
  // By hand: total = 0.01; benefit = 0.21 × 12 = 2.52; net = 2.51; ROI = 25,100.0%;
  // payback = 0.01 ÷ (2.52 ÷ 12) = 0.01 ÷ 0.21 = 0.047619… -> 0.0 -> N-08.
  assert.deepEqual(shown(['1', '0', '0.01', '1', '0.21']), ['0.01', '2.52', '2.51', '25,100.0%', N08]);
});

// ---------- Decisions with no criterion of their own ----------

test('D-10: typing valid inputs shows no results until Calculate is selected', () => {
  const typed = typeAll(initialState(), W1);
  const before = view(typed);
  assert.equal(before.results, null);
  assert.equal(before.resultsPlaceholder, N30);
  const after = view(update(typed, { type: 'calculate' }));
  assert.ok(after.results);
});

test('D-19: a payback of 1,000 months or more uses a comma for thousands (1 · 1,000 · 0 · 1 · 0.01)', () => {
  // By hand: total = 1,000.00; benefit = 0.01 × 12 × 1 × 1 = 0.12; net = -999.88;
  // ROI = -999.88 ÷ 1,000 × 100 = -99.988 -> -100.0%;
  // payback = 1,000 ÷ (0.12 ÷ 12) = 1,000 ÷ 0.01 = 100,000 -> 100,000.0 months.
  assert.deepEqual(shown(['1', '1,000', '0', '1', '0.01']), ['1,000.00', '0.12', '-999.88', '-100.0%', '100,000.0 months']);
});

test('D-25: W-7 flags its negative net benefit and negative ROI, and nothing else', () => {
  const flags = results(byId('W-7').inputs).rows.map((row) => Boolean(row.negative));
  assert.deepEqual(flags, [false, false, true, true, false]);
});

test('D-25: W-8 flags net benefit -40,000.00 and ROI -100.0% as negative', () => {
  const flags = results(byId('W-8').inputs).rows.map((row) => Boolean(row.negative));
  assert.deepEqual(flags, [false, false, true, true, false]);
});

test('D-25: W-1 has no figure flagged as negative', () => {
  const flags = results(byId('W-1').inputs).rows.map((row) => Boolean(row.negative));
  assert.deepEqual(flags, [false, false, false, false, false]);
});
