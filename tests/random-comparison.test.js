// AC-06: random valid inputs, checked against an independent exact calculation.
//
// The reference below shares no code with the app:
// - It uses exact fractions (a numerator over a denominator), not the app's
//   fixed-point integers.
// - It follows the formulas literally as written in CLAUDE.md's Formulas
//   table, including the "÷ 12" and "× 100" steps.
// - It has its own rounding and its own thousands separators.
// It's checked against the hand-verified worked examples first, so a mistake
// shared by the app and the reference would show up there.
//
// Inputs go through the whole app as typed text (validate → exact → format →
// text → view), and every displayed figure, the warning, the note and the
// numbers in the working are compared. Every field is within its limits, but
// a set whose total cost would show as 0.00 must get M-11 instead of results
// (AC-32, D-33), so the generator makes some of those on purpose.
//
// The seed is fixed, so every run is the same. A failure prints the seed, the
// case number and the inputs.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, update, view } from '../src/view.js';
import { WORKED_EXAMPLES, WITH_RESULTS, FIELD_ORDER } from './fixtures/worked-examples.js';
import { DOC_TEXT, DOC_MESSAGES } from './fixtures/catalog.js';

const SEED = 20261204;
const CASES = 20000;

// ---------- Reference: exact fractions ----------

function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}

class Fraction {
  constructor(numerator, denominator = 1n) {
    if (denominator === 0n) throw new RangeError('Division by zero');
    if (denominator < 0n) { numerator = -numerator; denominator = -denominator; }
    const g = gcd(numerator, denominator) || 1n;
    this.n = numerator / g;
    this.d = denominator / g;
  }
  static of(decimalText) {
    const [whole, fraction = ''] = decimalText.split('.');
    return new Fraction(BigInt(whole + fraction), 10n ** BigInt(fraction.length));
  }
  plus(o) { return new Fraction(this.n * o.d + o.n * this.d, this.d * o.d); }
  minus(o) { return new Fraction(this.n * o.d - o.n * this.d, this.d * o.d); }
  times(o) { return new Fraction(this.n * o.n, this.d * o.d); }
  dividedBy(o) { return new Fraction(this.n * o.d, this.d * o.n); }
  sign() { return this.n > 0n ? 1 : this.n < 0n ? -1 : 0; }
  isGreaterThan(o) { return this.minus(o).sign() > 0; }
}

const TWELVE = new Fraction(12n);
const HUNDRED = new Fraction(100n);

// The formulas exactly as CLAUDE.md's Formulas table writes them.
function referenceResults(values) {
  const learners = Fraction.of(values.learners);
  const license = Fraction.of(values.licenseCost);
  const trainingHours = Fraction.of(values.trainingHours);
  const hourly = Fraction.of(values.hourlyCost);
  const hoursSaved = Fraction.of(values.hoursSaved);

  const totalCost = license.plus(trainingHours.times(hourly)).times(learners);
  const annualBenefit = hoursSaved.times(TWELVE).times(hourly).times(learners);
  const netBenefit = annualBenefit.minus(totalCost);
  const roi = netBenefit.dividedBy(totalCost).times(HUNDRED);
  const payback = annualBenefit.sign() === 0 ? null : totalCost.dividedBy(annualBenefit.dividedBy(TWELVE));
  return { totalCost, annualBenefit, netBenefit, roi, payback };
}

// Rounds half away from zero: drop the extra digits, then add one if what was
// dropped is at least half.
function rounded(f, places) {
  const scale = 10n ** BigInt(places);
  const size = (f.n < 0n ? -f.n : f.n) * scale;
  let units = size / f.d;
  if ((size % f.d) * 2n >= f.d) units += 1n;
  const digits = units.toString().padStart(places + 1, '0');
  const text = `${digits.slice(0, digits.length - places)}.${digits.slice(digits.length - places)}`;
  return f.n < 0n && units !== 0n ? `-${text}` : text;
}

// Exact value of an amount, with at least 2 decimal places. Amounts always
// come out in whole ten-thousandths, because every input has at most 2.
function exactAmount(f) {
  const tenThousandths = f.times(new Fraction(10000n));
  if (tenThousandths.d !== 1n) throw new Error('Amount is not a whole number of ten-thousandths');
  const [whole, fraction] = rounded(f, 4).replace(/0+$/, '').split('.');
  return `${whole}.${fraction.padEnd(2, '0')}`;
}

// Thousands separators, written separately from the app's.
function withCommas(text) {
  const negative = text.startsWith('-');
  const [whole, fraction] = (negative ? text.slice(1) : text).split('.');
  let grouped = '';
  for (let i = 0; i < whole.length; i++) {
    if (i > 0 && (whole.length - i) % 3 === 0) grouped += ',';
    grouped += whole[i];
  }
  return `${negative ? '-' : ''}${grouped}${fraction === undefined ? '' : `.${fraction}`}`;
}

function referenceTotalCost(values) {
  const learners = Fraction.of(values.learners);
  return Fraction.of(values.licenseCost).plus(Fraction.of(values.trainingHours).times(Fraction.of(values.hourlyCost))).times(learners);
}

// What the screen should show, built only from the reference and the docs.
function expectedScreen(values) {
  // A total cost that would show as 0.00 gets M-11 and no results (AC-32).
  if (rounded(referenceTotalCost(values), 2) === '0.00') return { errors: [DOC_MESSAGES['M-11']] };
  const r = referenceResults(values);
  const shown = (f) => withCommas(rounded(f, 2));
  const exact = (f) => withCommas(exactAmount(f));
  const hidesDigits = (f) => exactAmount(f).split('.')[1].length > 2;
  const resultLine = (f) => `= ${hidesDigits(f) ? `${exact(f)} (shown as ${shown(f)})` : shown(f)}`;

  const roi = `${withCommas(rounded(r.roi, 1))}%`;
  let payback;
  if (r.payback === null) payback = DOC_TEXT['N-06'];
  else if (rounded(r.payback, 1) === '0.0') payback = DOC_TEXT['N-08'];
  else payback = `${withCommas(rounded(r.payback, 1))} months`;

  // Entered values as the working shows them (AC-29).
  const money = (text) => withCommas(rounded(Fraction.of(text), 2));
  const plain = (text) => withCommas(text);

  return {
    rows: [shown(r.totalCost), shown(r.annualBenefit), shown(r.netBenefit), roi, payback],
    warning: r.netBenefit.sign() < 0 ? DOC_TEXT['N-05'] : null,
    note: r.payback !== null && r.payback.isGreaterThan(TWELVE) ? DOC_TEXT['N-07'] : null,
    working: [
      [`= (${money(values.licenseCost)} + ${plain(values.trainingHours)} × ${money(values.hourlyCost)}) × ${plain(values.learners)}`, resultLine(r.totalCost)],
      [`= ${plain(values.hoursSaved)} × 12 × ${money(values.hourlyCost)} × ${plain(values.learners)}`, resultLine(r.annualBenefit)],
      [`= ${exact(r.annualBenefit)} − ${exact(r.totalCost)}`, resultLine(r.netBenefit)],
      [`= ${exact(r.netBenefit)} ÷ ${exact(r.totalCost)} × 100`, `= ${roi}`],
      [`= ${exact(r.totalCost)} ÷ (${exact(r.annualBenefit)} ÷ 12)`, `= ${payback}`, ...(r.payback === null ? [DOC_TEXT['N-11']] : [])],
    ],
  };
}

// ---------- Random inputs ----------

// mulberry32: a small, well-known seeded generator. Same seed, same sequence.
function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The limits from D-05, in whole learners and in hundredths for the rest.
const LIMITS = {
  learners: { min: 1, max: 100000, whole: true },
  licenseCost: { min: 0, max: 10000000 },
  trainingHours: { min: 0, max: 100000 },
  hourlyCost: { min: 1, max: 100000 }, // more than 0 means at least 0.01
  hoursSaved: { min: 0, max: 16000 },
};

function makeGenerator(rand) {
  const between = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
  // Spread across every order of magnitude, not just the top one.
  const anySize = (hi) => Math.floor(Math.exp(rand() * Math.log(hi + 1))) - 1; // 0 to hi - 1
  const clamp = (v, { min, max }) => Math.min(max, Math.max(min, v));

  // Weighted toward edge cases: minimum, maximum, one step from either,
  // whole numbers, quarter hours, cents and small values.
  function pick(key) {
    const limit = LIMITS[key];
    const r = rand();
    if (limit.whole) {
      if (r < 0.15) return limit.min;
      if (r < 0.27) return limit.max;
      if (r < 0.33) return rand() < 0.5 ? limit.min + 1 : limit.max - 1;
      if (r < 0.6) return between(1, 20);
      return clamp(anySize(limit.max), limit);
    }
    if (r < 0.12) return limit.min;
    if (r < 0.22) return limit.max;
    if (r < 0.28) return rand() < 0.5 ? limit.min + 1 : limit.max - 1;
    if (r < 0.46) return clamp(Math.round(anySize(limit.max) / 100) * 100, limit); // whole numbers
    if (r < 0.58) return clamp(Math.round(anySize(limit.max) / 25) * 25, limit); // quarters
    if (r < 0.88) return clamp(anySize(limit.max), limit); // cents
    return clamp(between(1, 199), limit); // 0.01 to 1.99
  }

  // Small friendly values, for searching out results that land exactly on a half.
  function pickSmall(key) {
    const limit = LIMITS[key];
    if (limit.whole) return between(1, 40);
    const r = rand();
    const top = { licenseCost: 50000, trainingHours: 4000, hourlyCost: 12000, hoursSaved: 1000 }[key];
    if (r < 0.3) return clamp(between(0, top / 100) * 100, limit);
    if (r < 0.6) return clamp(between(0, top / 25) * 25, limit);
    return clamp(between(0, top), limit);
  }

  // A total cost close to 0.005, where M-11 starts (D-33): no license, a
  // little training at a low hourly cost, one to three learners. A third of
  // the time it lands exactly on 0.005 (allowed) or 0.0049 (blocked).
  function pickTinyCost() {
    const exact = [[50, 1, 1], [25, 2, 1], [10, 5, 1], [5, 5, 2], [49, 1, 1], [7, 7, 1], [1, 49, 1]];
    let trainingHours; let hourlyCost; let learners;
    if (rand() < 1 / 3) [trainingHours, hourlyCost, learners] = exact[between(0, exact.length - 1)];
    else [trainingHours, hourlyCost, learners] = [between(1, 30), between(1, 30), between(1, 3)];
    return { learners, licenseCost: 0, trainingHours, hourlyCost, hoursSaved: pick('hoursSaved') };
  }

  return { pick, pickSmall, pickTinyCost, rand, between };
}

// Fixed-point check of where a result lands, used only to steer the generator
// toward halves. The expected values always come from the fraction reference.
function landsOnHalf(units) {
  const v = Object.fromEntries(Object.entries(units).map(([k, x]) => [k, BigInt(x)]));
  const cost = (v.licenseCost * 100n + v.trainingHours * v.hourlyCost) * v.learners; // ten-thousandths
  const benefit = v.hoursSaved * 12n * v.hourlyCost * v.learners;
  const net = benefit - cost;
  const abs = (x) => (x < 0n ? -x : x);
  // True when num ÷ den is a whole number and odd, i.e. the result is exactly halfway.
  const oddQuotient = (num, den) => den !== 0n && num % den === 0n && abs(num / den) % 2n === 1n;
  return {
    cost: cost % 100n === 50n,
    net: abs(net) % 100n === 50n,
    roi: oddQuotient(2n * 1000n * net, cost),
    payback: oddQuotient(2n * 120n * cost, benefit),
  };
}

const HALF_KINDS = ['cost', 'net', 'roi', 'payback'];

function generateCase(gen, index) {
  let units;
  // 1 case in 10 aims at the 0.00 boundary. Of the rest, 40% look for a half.
  if (index % 10 === 9) {
    units = gen.pickTinyCost();
    return { units, values: toValues(units), typed: toTyped(units, gen) };
  }
  const halfKind = index % 5 < 2 ? HALF_KINDS[(index / 5 | 0) % 4] : null;
  for (let attempt = 0; ; attempt++) {
    const choose = halfKind && attempt < 3000 ? gen.pickSmall : gen.pick;
    units = Object.fromEntries(FIELD_ORDER.map((key) => [key, choose(key)]));
    if (!halfKind || attempt >= 3000 || landsOnHalf(units)[halfKind]) break;
  }
  return { units, values: toValues(units), typed: toTyped(units, gen) };
}

const asDecimal = (hundredths) => {
  const whole = Math.floor(hundredths / 100);
  const cents = hundredths % 100;
  return cents === 0 ? `${whole}` : `${whole}.${String(cents).padStart(2, '0').replace(/0$/, '')}`;
};

function toValues(units) {
  return Object.fromEntries(FIELD_ORDER.map((key) => [key, LIMITS[key].whole ? `${units[key]}` : asDecimal(units[key])]));
}

// The same values typed in the different ways people type them.
function toTyped(units, gen) {
  return Object.fromEntries(FIELD_ORDER.map((key) => {
    const plain = LIMITS[key].whole ? `${units[key]}` : asDecimal(units[key]);
    const r = gen.rand();
    if (r < 0.55) return [key, plain];
    if (r < 0.75) return [key, withCommas(plain)];
    if (r < 0.9 && !LIMITS[key].whole) {
      const whole = Math.floor(units[key] / 100);
      return [key, `${whole}.${String(units[key] % 100).padStart(2, '0')}`]; // e.g. "12.50", "40.00"
    }
    return [key, ` ${plain} `];
  }));
}

// ---------- Running the app ----------

function appScreen(typed) {
  let state = initialState();
  for (const key of FIELD_ORDER) state = update(state, { type: 'input', field: key, text: typed[key] });
  return view(update(state, { type: 'calculate' }));
}

function actualScreen(screen) {
  if (!screen.results) return { errors: screen.errorSummary?.items.map((i) => i.text) };
  return {
    rows: screen.results.rows.map((r) => r.value),
    warning: screen.results.warning,
    note: screen.results.rows[4].note,
    working: screen.results.working.blocks.map((b) => b.lines.slice(1)),
  };
}

// Generated once and shared by the tests below.
let runCache;
function runAll() {
  if (runCache) return runCache;
  const gen = makeGenerator(seededRandom(SEED));
  const failures = [];
  const stats = {
    cases: 0, withResults: 0, blockedZeroCost: 0, blockedTinyCost: 0, costExactly0005: 0, costExactly00049: 0,
    atMinimum: 0, atMaximum: 0, zeroBenefit: 0, warning: 0, note: 0, lessThanTenth: 0,
    halfCentCost: 0, halfCentNet: 0, halfTenthRoi: 0, halfTenthPayback: 0, exactShownInWorking: 0,
  };
  for (let i = 0; i < CASES; i++) {
    const { units, values, typed } = generateCase(gen, i);
    const expected = expectedScreen(values);
    let actual;
    try {
      actual = actualScreen(appScreen(typed));
    } catch (error) {
      actual = { threw: String(error) };
    }
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      failures.push({ seed: SEED, case: i, typed, expected, actual });
    }

    stats.cases++;
    // The total cost in ten-thousandths, for counting cases around the boundary.
    const cost = (units.licenseCost * 100 + units.trainingHours * units.hourlyCost) * units.learners;
    if (cost === 50) stats.costExactly0005++;
    if (cost === 49) stats.costExactly00049++;
    if (expected.errors) {
      if (cost === 0) stats.blockedZeroCost++;
      else stats.blockedTinyCost++;
      continue;
    }
    stats.withResults++;
    const halves = landsOnHalf(units);
    if (FIELD_ORDER.some((k) => units[k] === LIMITS[k].min)) stats.atMinimum++;
    if (FIELD_ORDER.some((k) => units[k] === LIMITS[k].max)) stats.atMaximum++;
    if (units.hoursSaved === 0) stats.zeroBenefit++;
    if (expected.warning) stats.warning++;
    if (expected.note) stats.note++;
    if (expected.rows[4] === DOC_TEXT['N-08']) stats.lessThanTenth++;
    if (halves.cost) stats.halfCentCost++;
    if (halves.net) stats.halfCentNet++;
    if (halves.roi) stats.halfTenthRoi++;
    if (halves.payback) stats.halfTenthPayback++;
    if (expected.working.some((lines) => lines[1].includes('(shown as'))) stats.exactShownInWorking++;
  }
  runCache = { failures, stats };
  return runCache;
}

// ---------- Tests ----------

test('AC-06: the reference calculation gives every worked example exactly as hand-checked', () => {
  for (const w of WITH_RESULTS) {
    const e = expectedScreen(w.values);
    assert.deepEqual(e.rows, [w.shown.totalCost, w.shown.annualBenefit, w.shown.netBenefit, w.shown.roi, w.shown.payback], w.id);
    assert.equal(e.warning !== null, w.warning, `${w.id} warning`);
    assert.equal(e.note !== null, w.note, `${w.id} note`);
  }
});

test('AC-32: the reference blocks W-14 and 0.0049 with M-11, and gives W-13 at exactly 0.005 its results', () => {
  const m11 = 'Total cost must be more than 0. Enter a license cost or training hours.';
  const w14 = WORKED_EXAMPLES.find((w) => w.id === 'W-14');
  assert.deepEqual(expectedScreen(w14.values), { errors: [m11] });
  assert.deepEqual(expectedScreen({ ...w14.values, trainingHours: '0.49', hoursSaved: '1' }), { errors: [m11] });
  assert.equal(expectedScreen(WORKED_EXAMPLES.find((w) => w.id === 'W-13').values).rows[0], '0.01');
});

test('AC-06: the reference working for W-3 matches AC-29', () => {
  const e = expectedScreen(WORKED_EXAMPLES.find((w) => w.id === 'W-3').values);
  assert.deepEqual(e.working, [
    ['= (29.45 + 0.75 × 32.99) × 2', '= 108.385 (shown as 108.39)'],
    ['= 0.75 × 12 × 32.99 × 2', '= 593.82'],
    ['= 593.82 − 108.385', '= 485.435 (shown as 485.44)'],
    ['= 485.435 ÷ 108.385 × 100', '= 447.9%'],
    ['= 108.385 ÷ (593.82 ÷ 12)', '= 2.2 months'],
  ]);
});

test(`AC-06: ${CASES.toLocaleString('en-US')} random input sets (seed ${SEED}) match the reference exactly, M-11 included`, (t) => {
  const { failures, stats } = runAll();
  t.diagnostic(`seed ${SEED}: ${stats.cases} cases, ${failures.length} mismatches. ${JSON.stringify(stats)}`);
  assert.equal(
    failures.length,
    0,
    `seed ${SEED}: ${failures.length} of ${stats.cases} cases differ. First ones:\n${JSON.stringify(failures.slice(0, 3), null, 2)}`,
  );
});

test('AC-06: the random inputs really cover the edge cases, with at least 10,000 that get results', () => {
  const { stats } = runAll();
  const minimums = {
    withResults: 10000, blockedZeroCost: 50, blockedTinyCost: 200, costExactly0005: 20, costExactly00049: 20,
    atMinimum: 2000, atMaximum: 2000, zeroBenefit: 1000, warning: 2000, note: 1000, lessThanTenth: 20,
    halfCentCost: 500, halfCentNet: 500, halfTenthRoi: 100, halfTenthPayback: 100, exactShownInWorking: 2000,
  };
  for (const [key, minimum] of Object.entries(minimums)) {
    assert.ok(stats[key] >= minimum, `${key}: ${stats[key]} cases, wanted at least ${minimum}`);
  }
});
