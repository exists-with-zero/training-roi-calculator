// AC-06 "Exact for every valid input": seeded random valid inputs across the full limits,
// compared with an independent exact calculation written here from the Formulas table in CLAUDE.md.
// Written by the independent QA tester from docs/ and CLAUDE.md only, never from src/.
//
// The reference shares no code with the app. It uses exact fractions (numerator and denominator),
// follows the formulas literally (including "÷ 12" and "× 100"), and rounds half away from zero (D-16).
// It is checked against the worked examples first, so a mistake in the reference shows up there.
// A failure prints the seed and the typed inputs, so it can be reproduced.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, update, view } from '../../src/view.js';

const SEED = 20261204;
const RANDOM_CASES = 10000;
const KEYS = ['learners', 'licenseCost', 'trainingHours', 'hourlyCost', 'hoursSaved'];

const N05 = 'This program costs more than it returns in Year 1';
const N06 = 'Does not pay back';
const N07 = 'Longer than the 12-month period this calculation covers';
const N08 = 'Less than 0.1 months';
const M11 = 'Total cost must be more than 0. Enter a license cost or training hours.';

// ---------- Exact fractions ----------

function gcd(a, b) {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) [x, y] = [y, x % y];
  return x;
}
function frac(n, d = 1n) {
  if (d === 0n) throw new Error('reference: division by zero');
  if (d < 0n) { n = -n; d = -d; }
  const g = gcd(n, d);
  return g > 1n ? { n: n / g, d: d / g } : { n, d };
}
const plus = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
const minus = (a, b) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
const times = (a, b) => frac(a.n * b.n, a.d * b.d);
const over = (a, b) => frac(a.n * b.d, a.d * b.n);
const isBelow = (a, b) => a.n * b.d < b.n * a.d;
const isAbove = (a, b) => a.n * b.d > b.n * a.d;

// Round half away from zero to `places` decimals. Returns the value × 10^places as a BigInt.
function roundHalfAway(q, places) {
  const scaled = q.n * 10n ** BigInt(places);
  const negative = scaled < 0n;
  const size = negative ? -scaled : scaled;
  const rounded = (2n * size + q.d) / (2n * q.d); // floor(size / d + 1/2), d > 0
  return negative ? -rounded : rounded;
}

const group = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// Show a scaled BigInt with `places` decimals, commas between thousands and a hyphen-minus
// only when the shown value isn't zero.
function show(scaled, places) {
  const negative = scaled < 0n;
  const digits = (negative ? -scaled : scaled).toString().padStart(places + 1, '0');
  const whole = digits.slice(0, digits.length - places);
  const part = digits.slice(digits.length - places);
  return `${negative ? '-' : ''}${group(whole)}.${part}`;
}

function dropTrailingZeros(text) {
  const [whole, part] = text.split('.');
  const kept = part.replace(/0+$/, '');
  return kept ? `${whole}.${kept}` : whole;
}

// ---------- The reference calculation ----------

// h holds each input as a BigInt number of hundredths (learners too, for one rule for all).
function reference(h) {
  const learners = frac(h.learners, 100n);
  const license = frac(h.licenseCost, 100n);
  const training = frac(h.trainingHours, 100n);
  const hourly = frac(h.hourlyCost, 100n);
  const saved = frac(h.hoursSaved, 100n);
  const twelve = frac(12n);
  const hundred = frac(100n);

  // Formulas table in CLAUDE.md, word for word.
  const total = times(plus(license, times(training, hourly)), learners);
  if (isBelow(total, frac(5n, 1000n))) return { blocked: true, total };
  const benefit = times(times(times(saved, twelve), hourly), learners);
  const net = minus(benefit, total);
  const roi = times(over(net, total), hundred);

  let paybackText;
  let note = false;
  if (benefit.n === 0n) {
    paybackText = N06;
  } else {
    const payback = over(total, over(benefit, twelve));
    const rounded = roundHalfAway(payback, 1);
    paybackText = rounded === 0n ? N08 : `${show(rounded, 1)} months`;
    note = isAbove(payback, twelve);
  }

  return {
    blocked: false,
    total,
    benefit,
    net,
    values: [
      show(roundHalfAway(total, 2), 2),
      show(roundHalfAway(benefit, 2), 2),
      show(roundHalfAway(net, 2), 2),
      `${show(roundHalfAway(roi, 1), 1)}%`,
      paybackText,
    ],
    warning: net.n < 0n,
    note,
  };
}

// How a calculated amount appears in the working (AC-29): 2 places, or the exact value
// (at most 4 places) followed by "(shown as …)" when rounding hides digits.
function workingAmount(q) {
  const scaled = q.n * 10000n;
  if (scaled % q.d !== 0n) throw new Error('reference: amount is not a whole number of ten-thousandths');
  const tenThousandths = scaled / q.d;
  const rounded = show(roundHalfAway(q, 2), 2);
  if (tenThousandths % 100n === 0n) return rounded;
  return `${show(tenThousandths, 4).replace(/0+$/, '')} (shown as ${rounded})`;
}

// How an entered value appears in the working (AC-29).
function enteredValues(h) {
  return {
    learners: group((h.learners / 100n).toString()),
    licenseCost: show(h.licenseCost, 2),
    trainingHours: dropTrailingZeros(show(h.trainingHours, 2)),
    hourlyCost: show(h.hourlyCost, 2),
    hoursSaved: dropTrailingZeros(show(h.hoursSaved, 2)),
  };
}

// Typed text with at most 2 decimal places, as hundredths. Only used on this file's own valid texts.
function hundredths(text) {
  const [whole, part = ''] = text.replaceAll(',', '').trim().split('.');
  return BigInt(whole || '0') * 100n + BigInt((part + '00').slice(0, 2));
}
const fromTexts = (texts) => Object.fromEntries(KEYS.map((key, i) => [key, hundredths(texts[i])]));

// ---------- Random valid inputs ----------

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
const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));

// Values in hundredths (learners as a count), weighted toward edge cases:
// 0 or the minimum, the maximum, whole numbers, quarter hours, any cent, and small values.
const MAKERS = {
  learners: [() => 1, () => 100000, (r) => int(r, 1, 10), (r) => int(r, 1, 1000), (r) => int(r, 1, 100000)],
  licenseCost: [() => 0, () => 10000000, (r) => int(r, 0, 100000) * 100, (r) => int(r, 0, 10000000), (r) => int(r, 0, 50000), (r) => int(r, 0, 1000)],
  trainingHours: [() => 0, () => 100000, (r) => int(r, 0, 1000) * 100, (r) => int(r, 0, 4000) * 25, (r) => int(r, 0, 100000), (r) => int(r, 0, 100)],
  hourlyCost: [() => 1, () => 100000, (r) => int(r, 1, 1000) * 100, (r) => int(r, 1, 100000), (r) => int(r, 1, 20000), (r) => int(r, 1, 100)],
  hoursSaved: [() => 0, () => 16000, (r) => int(r, 0, 160) * 100, (r) => int(r, 0, 640) * 25, (r) => int(r, 0, 16000), (r) => int(r, 0, 100)],
};

// Typed text for a value in hundredths, in any of the accepted formats (AC-13, AC-21):
// shortest form or 2 places, with or without thousands separators.
function typedDecimal(rng, h) {
  const whole = Math.floor(h / 100);
  const cents = h % 100;
  const wholeText = whole >= 1000 && rng() < 0.3 ? group(String(whole)) : String(whole);
  if (rng() < 0.5) {
    if (cents === 0) return wholeText;
    const two = String(cents).padStart(2, '0');
    return `${wholeText}.${two.endsWith('0') ? two[0] : two}`;
  }
  return `${wholeText}.${String(cents).padStart(2, '0')}`;
}

function randomCase(rng) {
  const choose = (key) => MAKERS[key][Math.floor(rng() * MAKERS[key].length)](rng);
  const count = choose('learners');
  const values = { licenseCost: choose('licenseCost'), trainingHours: choose('trainingHours'), hourlyCost: choose('hourlyCost'), hoursSaved: choose('hoursSaved') };
  const texts = [
    count >= 1000 && rng() < 0.3 ? group(String(count)) : String(count),
    typedDecimal(rng, values.licenseCost),
    typedDecimal(rng, values.trainingHours),
    typedDecimal(rng, values.hourlyCost),
    typedDecimal(rng, values.hoursSaved),
  ];
  const h = {
    learners: BigInt(count) * 100n,
    licenseCost: BigInt(values.licenseCost),
    trainingHours: BigInt(values.trainingHours),
    hourlyCost: BigInt(values.hourlyCost),
    hoursSaved: BigInt(values.hoursSaved),
  };
  return { texts, h };
}

// Hand-picked edge cases, run before the random ones: W-1 to W-14 and the other cases in the docs.
const FIXED = [
  ['50', '400', '10', '40', '2'], ['100', '200', '10', '30', '2'], ['2', '29.45', '0.75', '32.99', '0.75'],
  ['5', '27.27', '0.5', '3.06', '1.5'], ['2', '8.37', '0.25', '14.88', '1.25'], ['50', '560', '10', '40', '2'],
  ['50', '600', '10', '40', '2'], ['50', '400', '10', '40', '0'], ['50', '0', '10', '40', '2'],
  ['100,000', '100,000', '1,000', '1,000', '160'], ['1', '0', '0.01', '1', '160'], ['50', '560.01', '10', '40', '2'],
  ['1', '0', '0.5', '0.01', '1'], ['1', '0', '0.01', '0.01', '0.01'], ['1', '0', '0.49', '0.01', '1'],
  ['1', '0.12', '0.4', '0.01', '1'], ['50', '0', '0', '40', '2'], ['50', '400', '0', '40', '2'],
  ['1', '0.24', '0.5', '0.01', '1'], ['1', '1,234.5', '0.75', '32.9', '2.5'], ['1', '400', '0', '29.25', '1'],
  ['2', '0', '0.25', '0.01', '1'], ['3', '0', '0.16', '0.01', '1'], ['1', '1,000', '0', '1', '0.01'],
  ['50', '559.99', '10', '40', '2'], ['1', '0', '0.01', '1', '0.2'], ['1', '0', '0.01', '1', '0.21'],
  ['100,000', '0', '0.01', '0.01', '0'], ['1', '100,000', '1,000', '1,000', '160'], ['100,000', '0', '0', '0.01', '160'],
];

function allCases() {
  const rng = mulberry32(SEED);
  const cases = FIXED.map((texts) => ({ texts, h: fromTexts(texts) }));
  for (let i = 0; i < RANDOM_CASES; i++) cases.push(randomCase(rng));
  return cases;
}

function screenFor(texts) {
  let state = initialState();
  for (const [i, field] of KEYS.entries()) state = update(state, { type: 'input', field, text: texts[i] });
  return view(update(state, { type: 'calculate' }));
}

// ---------- The reference against the worked examples ----------

test('AC-06: the reference calculation reproduces the "Shown" figures of W-1 to W-13 and blocks W-14', () => {
  const examples = [
    [['50', '400', '10', '40', '2'], ['40,000.00', '48,000.00', '8,000.00', '20.0%', '10.0 months'], false, false],
    [['100', '200', '10', '30', '2'], ['50,000.00', '72,000.00', '22,000.00', '44.0%', '8.3 months'], false, false],
    [['2', '29.45', '0.75', '32.99', '0.75'], ['108.39', '593.82', '485.44', '447.9%', '2.2 months'], false, false],
    [['5', '27.27', '0.5', '3.06', '1.5'], ['144.00', '275.40', '131.40', '91.3%', '6.3 months'], false, false],
    [['2', '8.37', '0.25', '14.88', '1.25'], ['24.18', '446.40', '422.22', '1,746.2%', '0.7 months'], false, false],
    [['50', '560', '10', '40', '2'], ['48,000.00', '48,000.00', '0.00', '0.0%', '12.0 months'], false, false],
    [['50', '600', '10', '40', '2'], ['50,000.00', '48,000.00', '-2,000.00', '-4.0%', '12.5 months'], true, true],
    [['50', '400', '10', '40', '0'], ['40,000.00', '0.00', '-40,000.00', '-100.0%', 'Does not pay back'], true, false],
    [['50', '0', '10', '40', '2'], ['20,000.00', '48,000.00', '28,000.00', '140.0%', '5.0 months'], false, false],
    [['100,000', '100,000', '1,000', '1,000', '160'], ['110,000,000,000.00', '192,000,000,000.00', '82,000,000,000.00', '74.5%', '6.9 months'], false, false],
    [['1', '0', '0.01', '1', '160'], ['0.01', '1,920.00', '1,919.99', '19,199,900.0%', 'Less than 0.1 months'], false, false],
    [['50', '560.01', '10', '40', '2'], ['48,000.50', '48,000.00', '-0.50', '0.0%', '12.0 months'], true, true],
    [['1', '0', '0.5', '0.01', '1'], ['0.01', '0.12', '0.12', '2,300.0%', '0.5 months'], false, false],
  ];
  for (const [texts, shownValues, warning, note] of examples) {
    const expected = reference(fromTexts(texts));
    assert.equal(expected.blocked, false, texts.join(' · '));
    assert.deepEqual(expected.values, shownValues, texts.join(' · '));
    assert.equal(expected.warning, warning, `warning for ${texts.join(' · ')}`);
    assert.equal(expected.note, note, `note for ${texts.join(' · ')}`);
  }
  assert.equal(reference(fromTexts(['1', '0', '0.01', '0.01', '0.01'])).blocked, true, 'W-14');
  assert.equal(reference(fromTexts(['1', '0', '0.49', '0.01', '1'])).blocked, true, 'exactly 0.0049');
});

test('AC-06: the reference working amounts reproduce W-3, W-13 and AC-25 (D-26)', () => {
  const w3 = reference(fromTexts(['2', '29.45', '0.75', '32.99', '0.75']));
  assert.equal(workingAmount(w3.total), '108.385 (shown as 108.39)');
  assert.equal(workingAmount(w3.benefit), '593.82');
  assert.equal(workingAmount(w3.net), '485.435 (shown as 485.44)');
  const w13 = reference(fromTexts(['1', '0', '0.5', '0.01', '1']));
  assert.equal(workingAmount(w13.total), '0.005 (shown as 0.01)');
  assert.equal(workingAmount(w13.net), '0.115 (shown as 0.12)');
  const ac25 = reference(fromTexts(['1', '0.12', '0.4', '0.01', '1']));
  assert.equal(workingAmount(ac25.net), '-0.004 (shown as 0.00)');
});

// ---------- The app against the reference ----------

test(`AC-06: ${RANDOM_CASES} seeded random valid inputs and ${FIXED.length} edge cases match the independent exact calculation (seed ${SEED})`, () => {
  const failures = [];
  const seen = { blocked: 0, results: 0, warning: 0, note: 0, doesNotPayBack: 0, lessThan: 0 };
  for (const [index, { texts, h }] of allCases().entries()) {
    const label = `case ${index} (seed ${SEED}) typed ${JSON.stringify(texts)}`;
    const expected = reference(h);
    let screen;
    try {
      screen = screenFor(texts);
    } catch (error) {
      failures.push(`${label}: threw ${error && error.message}`);
      continue;
    }
    const fieldErrors = Object.fromEntries(KEYS.map((key) => [key, screen.fields.find((f) => f.key === key).error || null]));

    if (expected.blocked) {
      seen.blocked++;
      const others = KEYS.filter((key) => key !== 'licenseCost' && fieldErrors[key]);
      if (screen.results !== null) failures.push(`${label}: expected M-11 and no results, got results`);
      else if (fieldErrors.licenseCost !== M11 || others.length > 0) failures.push(`${label}: expected only M-11 under License cost per learner, got ${JSON.stringify(fieldErrors)}`);
      continue;
    }

    seen.results++;
    if (screen.results === null) {
      failures.push(`${label}: expected results, got messages ${JSON.stringify(fieldErrors)}`);
      continue;
    }
    const got = screen.results.rows.map((row) => row.value);
    // Payback compared without its thousands separators here: whether a payback of 1,000 months
    // or more has a comma is checked on its own in results.test.js (D-19).
    const comparable = (values) => [...values.slice(0, 4), values[4].replaceAll(',', '')];
    if (JSON.stringify(comparable(got)) !== JSON.stringify(comparable(expected.values))) {
      failures.push(`${label}: expected ${JSON.stringify(expected.values)}, got ${JSON.stringify(got)}`);
    }
    const warning = screen.results.warning;
    if (expected.warning ? warning !== N05 : Boolean(warning)) {
      failures.push(`${label}: warning should ${expected.warning ? '' : 'not '}show, got ${JSON.stringify(warning)}`);
    }
    const notes = screen.results.rows.map((row) => row.note || null);
    const expectedNotes = [null, null, null, null, expected.note ? N07 : null];
    if (JSON.stringify(notes) !== JSON.stringify(expectedNotes)) {
      failures.push(`${label}: notes should be ${JSON.stringify(expectedNotes)}, got ${JSON.stringify(notes)}`);
    }
    if (expected.warning) seen.warning++;
    if (expected.note) seen.note++;
    if (expected.values[4] === N06) seen.doesNotPayBack++;
    if (expected.values[4] === N08) seen.lessThan++;
  }
  for (const [kind, count] of Object.entries(seen)) {
    assert.ok(count > 0, `the inputs must include at least one case of kind "${kind}"`);
  }
  assert.equal(failures.length, 0, `${failures.length} mismatches. First ones:\n${failures.slice(0, 10).join('\n')}`);
});

test(`AC-29: for the same ${RANDOM_CASES} inputs, the working shows the entered values as read and each amount exactly (seed ${SEED})`, () => {
  const failures = [];
  for (const [index, { texts, h }] of allCases().entries()) {
    const expected = reference(h);
    if (expected.blocked) continue;
    const screen = screenFor(texts);
    if (!screen.results) continue; // reported by the AC-06 test
    const label = `case ${index} (seed ${SEED}) typed ${JSON.stringify(texts)}`;
    const [total, benefit, net] = screen.results.working.blocks;
    const e = enteredValues(h);
    const expectedLines = [
      [total.lines[1], `= (${e.licenseCost} + ${e.trainingHours} × ${e.hourlyCost}) × ${e.learners}`],
      [benefit.lines[1], `= ${e.hoursSaved} × 12 × ${e.hourlyCost} × ${e.learners}`],
    ];
    // Thousands separators in exact amounts such as "1,259.175" are checked on their own in
    // working.test.js; here the digits, the exact value and "(shown as …)" are compared.
    const plain = (text) => text.replaceAll(',', '');
    const amountLines = [
      [total.lines[2], `= ${workingAmount(expected.total)}`],
      [benefit.lines[2], `= ${workingAmount(expected.benefit)}`],
      [net.lines[2], `= ${workingAmount(expected.net)}`],
    ];
    for (const [got, want] of expectedLines) {
      if (got !== want) failures.push(`${label}: expected "${want}", got "${got}"`);
    }
    for (const [got, want] of amountLines) {
      if (plain(got) !== plain(want)) failures.push(`${label}: expected "${want}", got "${got}"`);
    }
    if (failures.length > 50) break;
  }
  assert.equal(failures.length, 0, `${failures.length}+ mismatches. First ones:\n${failures.slice(0, 10).join('\n')}`);
});
