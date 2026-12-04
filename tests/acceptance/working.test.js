// Acceptance tests for "How this was calculated" and the assumptions: S-4 (AC-28 to AC-31),
// plus the working lines named in AC-33 and AC-34.
// Written by the independent QA tester from docs/ and CLAUDE.md only, never from src/.
// The working's notation is fixed character for character by AC-28 and AC-29 (D-36):
// × is U+00D7, ÷ is U+00F7, − (between amounts) is U+2212, and negative values use U+002D.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, update, view } from '../../src/view.js';

const KEYS = ['learners', 'licenseCost', 'trainingHours', 'hourlyCost', 'hoursSaved'];

const N04 = ['Total cost', 'Annual benefit', 'Net benefit', 'ROI', 'Payback period'];
const N10 = 'How this was calculated';
const N11 = 'Annual benefit is 0, so the cost is never paid back.';
const N12 = 'Results are rounded: amounts to 2 decimal places, ROI and payback to 1. Where rounding hides digits, the working shows the exact amount used, so every step can be checked on a calculator.';
const N13 = 'Assumptions';
const ASSUMPTIONS = [
  'Learners start saving time at the start of the year and keep saving it for all 12 months. Time spent training doesn\'t delay the benefit.',
  'Every learner completes the training and saves the stated hours.',
  'Each hour saved is worth the full average employee cost per hour.',
  'Training time and time saved are valued at the same hourly cost.',
  'The only costs are the license and the time spent training. Setup, administration and other costs aren\'t included.',
  'The figures cover one year only. Later years and the time value of money aren\'t included.',
];

// The formula lines: "= " followed by N-24 to N-28.
const F_TOTAL = '= (License cost per learner + Training hours per learner × Average employee cost per hour) × Number of learners';
const F_BENEFIT = '= Hours saved per learner per month × 12 × Average employee cost per hour × Number of learners';
const F_NET = '= Annual benefit − Total cost';
const F_ROI = '= Net benefit ÷ Total cost × 100';
const F_PAYBACK = '= Total cost ÷ (Annual benefit ÷ 12)';
const FORMULAS = [F_TOTAL, F_BENEFIT, F_NET, F_ROI, F_PAYBACK];

function typeAll(state, texts) {
  return KEYS.reduce((s, field, i) => update(s, { type: 'input', field, text: texts[i] }), state);
}

function results(texts) {
  const screen = view(update(typeAll(initialState(), texts), { type: 'calculate' }));
  assert.ok(screen.results, `expected results for ${texts.join(' · ')}`);
  return screen.results;
}

function blocks(texts) {
  return results(texts).working.blocks.map((block) => ({ title: block.title, lines: [...block.lines] }));
}

// The lines after the formula line of each block: the numbers line and the result line(s).
function numberLines(texts) {
  return results(texts).working.blocks.map((block) => block.lines.slice(1));
}

const INPUTS = {
  'W-1': ['50', '400', '10', '40', '2'],
  'W-2': ['100', '200', '10', '30', '2'],
  'W-3': ['2', '29.45', '0.75', '32.99', '0.75'],
  'W-4': ['5', '27.27', '0.5', '3.06', '1.5'],
  'W-5': ['2', '8.37', '0.25', '14.88', '1.25'],
  'W-6': ['50', '560', '10', '40', '2'],
  'W-7': ['50', '600', '10', '40', '2'],
  'W-8': ['50', '400', '10', '40', '0'],
  'W-9': ['50', '0', '10', '40', '2'],
  'W-10': ['100,000', '100,000', '1,000', '1,000', '160'],
  'W-11': ['1', '0', '0.01', '1', '160'],
  'W-12': ['50', '560.01', '10', '40', '2'],
  'W-13': ['1', '0', '0.5', '0.01', '1'],
};
const D34_EXAMPLE = ['1', '0.12', '0.4', '0.01', '1'];

// ---------- AC-28 The working ----------

test('AC-28: W-1\'s working reads exactly as in AC-28', () => {
  const res = results(INPUTS['W-1']);
  assert.equal(res.working.heading, N10);
  assert.deepEqual(blocks(INPUTS['W-1']), [
    { title: 'Total cost', lines: [F_TOTAL, '= (400.00 + 10 × 40.00) × 50', '= 40,000.00'] },
    { title: 'Annual benefit', lines: [F_BENEFIT, '= 2 × 12 × 40.00 × 50', '= 48,000.00'] },
    { title: 'Net benefit', lines: [F_NET, '= 48,000.00 − 40,000.00', '= 8,000.00'] },
    { title: 'ROI', lines: [F_ROI, '= 8,000.00 ÷ 40,000.00 × 100', '= 20.0%'] },
    { title: 'Payback period', lines: [F_PAYBACK, '= 40,000.00 ÷ (48,000.00 ÷ 12)', '= 10.0 months'] },
  ]);
});

test('AC-28: W-1\'s working, joined into text, matches the AC-28 block character for character', () => {
  const expected = [
    'Total cost',
    '= (License cost per learner + Training hours per learner × Average employee cost per hour) × Number of learners',
    '= (400.00 + 10 × 40.00) × 50',
    '= 40,000.00',
    '',
    'Annual benefit',
    '= Hours saved per learner per month × 12 × Average employee cost per hour × Number of learners',
    '= 2 × 12 × 40.00 × 50',
    '= 48,000.00',
    '',
    'Net benefit',
    '= Annual benefit − Total cost',
    '= 48,000.00 − 40,000.00',
    '= 8,000.00',
    '',
    'ROI',
    '= Net benefit ÷ Total cost × 100',
    '= 8,000.00 ÷ 40,000.00 × 100',
    '= 20.0%',
    '',
    'Payback period',
    '= Total cost ÷ (Annual benefit ÷ 12)',
    '= 40,000.00 ÷ (48,000.00 ÷ 12)',
    '= 10.0 months',
  ].join('\n');
  const actual = results(INPUTS['W-1']).working.blocks.map((b) => [b.title, ...b.lines].join('\n')).join('\n\n');
  assert.equal(actual, expected);
});

test('AC-28: the operators are U+00D7, U+00F7 and U+2212, and a negative value uses U+002D (W-7)', () => {
  const lines = results(INPUTS['W-7']).working.blocks.flatMap((b) => b.lines);
  const net = results(INPUTS['W-7']).working.blocks[2].lines;
  assert.ok(net[1].includes(' − '), 'the net benefit line subtracts with U+2212');
  assert.equal(net[2], '= -2,000.00', 'the negative result uses U+002D');
  assert.ok(lines.some((l) => l.includes(' × ')), 'multiplication uses U+00D7');
  assert.ok(lines.some((l) => l.includes(' ÷ ')), 'division uses U+00F7');
  for (const line of lines) {
    assert.ok(!/ \* | \/ | x /.test(line), `no ASCII operators in "${line}"`);
  }
});

test('AC-28: every block has its N-04 title and its formula in words, in N-04 order (W-1 to W-13)', () => {
  for (const [id, inputs] of Object.entries(INPUTS)) {
    const working = results(inputs).working;
    assert.equal(working.heading, N10, id);
    assert.deepEqual(working.blocks.map((b) => b.title), N04, id);
    assert.deepEqual(working.blocks.map((b) => b.lines[0]), FORMULAS, id);
  }
});

test('AC-28: W-7\'s working shows the negative net benefit and ROI with a hyphen-minus', () => {
  assert.deepEqual(numberLines(INPUTS['W-7']), [
    ['= (600.00 + 10 × 40.00) × 50', '= 50,000.00'],
    ['= 2 × 12 × 40.00 × 50', '= 48,000.00'],
    ['= 48,000.00 − 50,000.00', '= -2,000.00'],
    ['= -2,000.00 ÷ 50,000.00 × 100', '= -4.0%'],
    ['= 50,000.00 ÷ (48,000.00 ÷ 12)', '= 12.5 months'],
  ]);
});

// ---------- AC-29 Numbers in the working ----------

test('AC-29: W-3\'s lines with numbers read exactly as in AC-29', () => {
  assert.deepEqual(numberLines(INPUTS['W-3']), [
    ['= (29.45 + 0.75 × 32.99) × 2', '= 108.385 (shown as 108.39)'],
    ['= 0.75 × 12 × 32.99 × 2', '= 593.82'],
    ['= 593.82 − 108.385', '= 485.435 (shown as 485.44)'],
    ['= 485.435 ÷ 108.385 × 100', '= 447.9%'],
    ['= 108.385 ÷ (593.82 ÷ 12)', '= 2.2 months'],
  ]);
});

test('AC-29: W-13 shows the exact amounts 0.005 and 0.115 and later steps use them', () => {
  // By hand: total = 0.5 × 0.01 = 0.005 (shown 0.01); benefit = 0.12; net = 0.12 − 0.005 = 0.115 (shown 0.12).
  assert.deepEqual(numberLines(INPUTS['W-13']), [
    ['= (0.00 + 0.5 × 0.01) × 1', '= 0.005 (shown as 0.01)'],
    ['= 1 × 12 × 0.01 × 1', '= 0.12'],
    ['= 0.12 − 0.005', '= 0.115 (shown as 0.12)'],
    ['= 0.115 ÷ 0.005 × 100', '= 2,300.0%'],
    ['= 0.005 ÷ (0.12 ÷ 12)', '= 0.5 months'],
  ]);
});

test('AC-29: the AC-25 example shows "= -0.004 (shown as 0.00)" and uses -0.004 and 0.124 in later steps', () => {
  // By hand: total = 0.12 + 0.4 × 0.01 = 0.124 (shown 0.12); benefit = 0.12; net = -0.004 (shown 0.00);
  // ROI = -0.004 ÷ 0.124 × 100 = -3.2258… -> -3.2%; payback = 0.124 ÷ 0.01 = 12.4 months.
  assert.deepEqual(numberLines(D34_EXAMPLE), [
    ['= (0.12 + 0.4 × 0.01) × 1', '= 0.124 (shown as 0.12)'],
    ['= 1 × 12 × 0.01 × 1', '= 0.12'],
    ['= 0.12 − 0.124', '= -0.004 (shown as 0.00)'],
    ['= -0.004 ÷ 0.124 × 100', '= -3.2%'],
    ['= 0.124 ÷ (0.12 ÷ 12)', '= 12.4 months'],
  ]);
});

test('AC-29: entered values appear as read, with commas between thousands; license and hourly cost to 2 places, the others without trailing zeros', () => {
  // Typed: 1,500 · 1,234.5 · 1,000 · 32.9 · 2.50. Read as 1,500 · 1,234.50 · 1,000 · 32.90 · 2.5.
  // By hand:
  // total   = (1,234.50 + 1,000 × 32.90) × 1,500 = 34,134.50 × 1,500 = 51,201,750.00
  // benefit = 2.5 × 12 × 32.90 × 1,500 = 987 × 1,500 = 1,480,500.00
  // net     = 1,480,500 − 51,201,750 = -49,721,250.00
  // ROI     = -49,721,250 ÷ 51,201,750 × 100 = -97.108… -> -97.1%
  // payback = 51,201,750 ÷ (1,480,500 ÷ 12) = 51,201,750 ÷ 123,375 = 415.009… -> 415.0 months
  assert.deepEqual(numberLines(['1,500', '1,234.5', '1,000', '32.9', '2.50']), [
    ['= (1,234.50 + 1,000 × 32.90) × 1,500', '= 51,201,750.00'],
    ['= 2.5 × 12 × 32.90 × 1,500', '= 1,480,500.00'],
    ['= 1,480,500.00 − 51,201,750.00', '= -49,721,250.00'],
    ['= -49,721,250.00 ÷ 51,201,750.00 × 100', '= -97.1%'],
    ['= 51,201,750.00 ÷ (1,480,500.00 ÷ 12)', '= 415.0 months'],
  ]);
});

test('AC-29: an exact amount over 1,000 has commas between thousands, and later steps use the exact value', () => {
  // Typed: 1 · 1,234.5 · 0.75 · 32.9 · 2.5. By hand:
  // total   = 1,234.50 + 0.75 × 32.90 = 1,259.175 (shown 1,259.18)
  // benefit = 2.5 × 12 × 32.90 = 987.00
  // net     = 987.00 − 1,259.175 = -272.175 (shown -272.18)
  // ROI     = -272.175 ÷ 1,259.175 × 100 = -21.615… -> -21.6%
  // payback = 1,259.175 ÷ (987.00 ÷ 12) = 15.309… -> 15.3 months
  assert.deepEqual(numberLines(['1', '1,234.5', '0.75', '32.9', '2.5']), [
    ['= (1,234.50 + 0.75 × 32.90) × 1', '= 1,259.175 (shown as 1,259.18)'],
    ['= 2.5 × 12 × 32.90 × 1', '= 987.00'],
    ['= 987.00 − 1,259.175', '= -272.175 (shown as -272.18)'],
    ['= -272.175 ÷ 1,259.175 × 100', '= -21.6%'],
    ['= 1,259.175 ÷ (987.00 ÷ 12)', '= 15.3 months'],
  ]);
});

test('AC-29: W-4\'s working uses 2 decimal places for calculated amounts that need no more', () => {
  assert.deepEqual(numberLines(INPUTS['W-4']), [
    ['= (27.27 + 0.5 × 3.06) × 5', '= 144.00'],
    ['= 1.5 × 12 × 3.06 × 5', '= 275.40'],
    ['= 275.40 − 144.00', '= 131.40'],
    ['= 131.40 ÷ 144.00 × 100', '= 91.3%'],
    ['= 144.00 ÷ (275.40 ÷ 12)', '= 6.3 months'],
  ]);
});

test('AC-29: W-5\'s working', () => {
  assert.deepEqual(numberLines(INPUTS['W-5']), [
    ['= (8.37 + 0.25 × 14.88) × 2', '= 24.18'],
    ['= 1.25 × 12 × 14.88 × 2', '= 446.40'],
    ['= 446.40 − 24.18', '= 422.22'],
    ['= 422.22 ÷ 24.18 × 100', '= 1,746.2%'],
    ['= 24.18 ÷ (446.40 ÷ 12)', '= 0.7 months'],
  ]);
});

test('AC-29: W-10\'s working at every maximum', () => {
  assert.deepEqual(numberLines(INPUTS['W-10']), [
    ['= (100,000.00 + 1,000 × 1,000.00) × 100,000', '= 110,000,000,000.00'],
    ['= 160 × 12 × 1,000.00 × 100,000', '= 192,000,000,000.00'],
    ['= 192,000,000,000.00 − 110,000,000,000.00', '= 82,000,000,000.00'],
    ['= 82,000,000,000.00 ÷ 110,000,000,000.00 × 100', '= 74.5%'],
    ['= 110,000,000,000.00 ÷ (192,000,000,000.00 ÷ 12)', '= 6.9 months'],
  ]);
});

test('AC-29: W-11\'s working', () => {
  assert.deepEqual(numberLines(INPUTS['W-11']), [
    ['= (0.00 + 0.01 × 1.00) × 1', '= 0.01'],
    ['= 160 × 12 × 1.00 × 1', '= 1,920.00'],
    ['= 1,920.00 − 0.01', '= 1,919.99'],
    ['= 1,919.99 ÷ 0.01 × 100', '= 19,199,900.0%'],
    ['= 0.01 ÷ (1,920.00 ÷ 12)', '= Less than 0.1 months'],
  ]);
});

test('AC-29: W-12\'s working shows the ROI as it shows in the results, 0.0% with no minus sign', () => {
  assert.deepEqual(numberLines(INPUTS['W-12']), [
    ['= (560.01 + 10 × 40.00) × 50', '= 48,000.50'],
    ['= 2 × 12 × 40.00 × 50', '= 48,000.00'],
    ['= 48,000.00 − 48,000.50', '= -0.50'],
    ['= -0.50 ÷ 48,000.50 × 100', '= 0.0%'],
    ['= 48,000.50 ÷ (48,000.00 ÷ 12)', '= 12.0 months'],
  ]);
});

test('AC-29: ROI and payback show in the working as they do in the results (W-1 to W-13)', () => {
  for (const [id, inputs] of Object.entries(INPUTS)) {
    const res = results(inputs);
    assert.equal(res.working.blocks[3].lines[2], `= ${res.rows[3].value}`, `${id} ROI`);
    assert.equal(res.working.blocks[4].lines[2], `= ${res.rows[4].value}`, `${id} payback`);
  }
});

test('AC-29: an exact amount never shows more than 4 decimal places (W-1 to W-13 and the AC-25 example)', () => {
  for (const inputs of [...Object.values(INPUTS), D34_EXAMPLE]) {
    for (const block of results(inputs).working.blocks.slice(0, 3)) {
      assert.match(block.lines[2], /^= -?\d{1,3}(?:,\d{3})*\.\d{2,4}(?: \(shown as -?\d{1,3}(?:,\d{3})*\.\d{2}\))?$/, `${inputs.join(' · ')}: ${block.lines[2]}`);
    }
  }
});

// ---------- AC-30 Rounding note ----------

test('AC-30: N-12 shows under the working whenever the working shows', () => {
  for (const inputs of [...Object.values(INPUTS), D34_EXAMPLE]) {
    assert.equal(results(inputs).working.note, N12, inputs.join(' · '));
  }
});

test('AC-30: with no results there is no working, so no rounding note', () => {
  const screen = view(update(typeAll(initialState(), ['', '400', '10', '40', '2']), { type: 'calculate' }));
  assert.equal(screen.results, null);
  assert.ok(!JSON.stringify(screen).includes(N12));
});

// ---------- AC-31 Assumptions ----------

test('AC-31: results show a section headed "Assumptions" listing A-1 to A-6 exactly and in order', () => {
  for (const id of ['W-1', 'W-8', 'W-11', 'W-12']) {
    const res = results(INPUTS[id]);
    assert.equal(res.assumptions.heading, N13, id);
    assert.deepEqual([...res.assumptions.items], ASSUMPTIONS, id);
  }
});

// ---------- AC-33 and AC-34 working lines ----------

test('AC-33: W-8\'s payback working reads exactly as in AC-33', () => {
  const payback = results(INPUTS['W-8']).working.blocks[4];
  assert.equal(payback.title, 'Payback period');
  assert.deepEqual([...payback.lines], [
    '= Total cost ÷ (Annual benefit ÷ 12)',
    '= 40,000.00 ÷ (0.00 ÷ 12)',
    '= Does not pay back',
    N11,
  ]);
});

test('AC-33: W-8\'s other working blocks show the zero benefit and the loss', () => {
  assert.deepEqual(numberLines(INPUTS['W-8']).slice(0, 4), [
    ['= (400.00 + 10 × 40.00) × 50', '= 40,000.00'],
    ['= 0 × 12 × 40.00 × 50', '= 0.00'],
    ['= 0.00 − 40,000.00', '= -40,000.00'],
    ['= -40,000.00 ÷ 40,000.00 × 100', '= -100.0%'],
  ]);
});

test('AC-33: N-11 appears only when annual benefit is 0', () => {
  for (const [id, inputs] of Object.entries(INPUTS)) {
    const lines = results(inputs).working.blocks.flatMap((b) => b.lines);
    assert.equal(lines.includes(N11), id === 'W-8', id);
  }
});

test('AC-34: the last line of W-11\'s payback working reads "= Less than 0.1 months"', () => {
  const lines = results(INPUTS['W-11']).working.blocks[4].lines;
  assert.equal(lines[lines.length - 1], '= Less than 0.1 months');
});

// ---------- D-32 The working is always open ----------

test('D-32: the working and the assumptions show whenever results show (W-1 to W-13)', () => {
  for (const [id, inputs] of Object.entries(INPUTS)) {
    const res = results(inputs);
    assert.ok(res.working && res.working.blocks.length === 5, `${id} working`);
    assert.ok(res.assumptions && res.assumptions.items.length === 6, `${id} assumptions`);
  }
});
