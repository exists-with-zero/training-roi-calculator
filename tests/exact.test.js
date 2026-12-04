// Tests for src/exact.js. Expected values come from the worked examples in
// docs/user-stories.md, or from hand calculation shown in the comments.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate, compare, totalCost } from '../src/exact.js';
import { WORKED_EXAMPLES, WITH_RESULTS, FIELD_ORDER, byId } from './fixtures/worked-examples.js';

const values = (list) => Object.fromEntries(FIELD_ORDER.map((key, i) => [key, list[i]]));

for (const w of WITH_RESULTS) {
  test(`AC-01: ${w.id} gives the exact and rounded results in the worked example`, () => {
    const r = calculate(w.values);
    for (const key of ['totalCost', 'annualBenefit', 'netBenefit']) {
      assert.equal(r[key].exact, w.exact[key], `${key} exact`);
      assert.equal(r[key].rounded, w.rounded[key], `${key} rounded`);
    }
    assert.equal(r.roi, w.rounded.roi, 'roi');
    assert.equal(r.payback, w.rounded.payback, 'payback');
    assert.equal(r.netIsNegative, w.warning, 'netIsNegative');
    assert.equal(r.paybackOver12, w.note, 'paybackOver12');
  });
}

test('AC-05: W-3 total cost of exactly 108.385 rounds half away from zero to 108.39', () => {
  const r = calculate(byId('W-3').values);
  assert.equal(r.totalCost.exact, '108.385');
  assert.equal(r.totalCost.rounded, '108.39');
});

test('AC-05: W-4 ROI of exactly 91.25% rounds to 91.3', () => {
  assert.equal(calculate(byId('W-4').values).roi, '91.3');
});

test('AC-05: W-5 payback of exactly 0.65 months rounds to 0.7', () => {
  assert.equal(calculate(byId('W-5').values).payback, '0.7');
});

test('AC-05: W-10 payback of exactly 6.875 months rounds to 6.9', () => {
  assert.equal(calculate(byId('W-10').values).payback, '6.9');
});

test('AC-05: a negative half cent rounds away from zero (-108.385 becomes -108.39)', () => {
  // W-3 with no hours saved: cost 108.385 (from W-3), benefit 0, net -108.385.
  const r = calculate(values(['2', '29.45', '0.75', '32.99', '0']));
  assert.equal(r.netBenefit.exact, '-108.385');
  assert.equal(r.netBenefit.rounded, '-108.39');
});

test('AC-05: a negative ROI of exactly -0.05% rounds away from zero to -0.1', () => {
  // 1 learner, license 1,200, no training, 99.95 per hour, 1 hour saved:
  // cost = 1,200; benefit = 1 × 12 × 99.95 × 1 = 1,199.40; net = -0.60.
  // ROI = -0.60 ÷ 1,200 × 100 = -0.05 exactly.
  // Payback = 1,200 ÷ (1,199.40 ÷ 12) = 1,200 ÷ 99.95 = 12.006…, so 12.0 with the note.
  const r = calculate(values(['1', '1200', '0', '99.95', '1']));
  assert.equal(r.netBenefit.exact, '-0.6');
  assert.equal(r.roi, '-0.1');
  assert.equal(r.payback, '12.0');
  assert.equal(r.paybackOver12, true);
});

test('AC-03: W-12 ROI of -0.00104…% shows as 0.0, never -0.0', () => {
  assert.equal(calculate(byId('W-12').values).roi, '0.0');
});

test('AC-03: a net benefit of -0.004 rounds to 0.00 with no minus sign, but is still negative', () => {
  // 1 learner, license 0.12, 0.4 training hours, 0.01 per hour, 1 hour saved:
  // cost = 0.12 + 0.4 × 0.01 = 0.124; benefit = 1 × 12 × 0.01 = 0.12; net = -0.004.
  // ROI = -0.004 ÷ 0.124 × 100 = -3.2258…, so -3.2. Payback = 0.124 ÷ 0.01 = 12.4.
  const r = calculate(values(['1', '0.12', '0.4', '0.01', '1']));
  assert.equal(r.netBenefit.exact, '-0.004');
  assert.equal(r.netBenefit.rounded, '0.00');
  assert.equal(r.netIsNegative, true);
  assert.equal(r.roi, '-3.2');
  assert.equal(r.payback, '12.4');
  assert.equal(r.paybackOver12, true);
});

test('AC-25: netIsNegative is false at exact break-even (W-6) and true just below it (W-12)', () => {
  assert.equal(calculate(byId('W-6').values).netIsNegative, false);
  assert.equal(calculate(byId('W-12').values).netIsNegative, true);
});

test('AC-26: paybackOver12 is false at exactly 12 months (W-6) and true at 12.000125 (W-12)', () => {
  assert.equal(calculate(byId('W-6').values).paybackOver12, false);
  assert.equal(calculate(byId('W-12').values).paybackOver12, true);
});

test('AC-26: W-8 trap: cost is above benefit but there is no payback, so paybackOver12 is false', () => {
  const r = calculate(byId('W-8').values);
  assert.equal(r.payback, null);
  assert.equal(r.netIsNegative, true);
  assert.equal(r.paybackOver12, false);
});

test('AC-33: payback is null, never 0, Infinity or NaN, when annual benefit is 0', () => {
  const r = calculate(byId('W-8').values);
  assert.equal(r.annualBenefit.exact, '0');
  assert.equal(r.payback, null);
  assert.equal(r.roi, '-100.0');
});

test('AC-34: W-11 payback of 0.0000625 months rounds to 0.0', () => {
  assert.equal(calculate(byId('W-11').values).payback, '0.0');
});

test('D-17: every result is a string or a boolean, never a JavaScript number', () => {
  for (const w of WITH_RESULTS) {
    const r = calculate(w.values);
    for (const key of ['totalCost', 'annualBenefit', 'netBenefit']) {
      assert.equal(typeof r[key].exact, 'string');
      assert.equal(typeof r[key].rounded, 'string');
    }
    assert.equal(typeof r.roi, 'string');
    assert.ok(r.payback === null || typeof r.payback === 'string');
    assert.equal(typeof r.netIsNegative, 'boolean');
    assert.equal(typeof r.paybackOver12, 'boolean');
  }
});

test('D-17: calculate rejects values that validate.js would never pass, with a TypeError', () => {
  const good = byId('W-1').values;
  const bad = [
    ['learners', '2.5'],
    ['learners', '-1'],
    ['licenseCost', '1.234'],
    ['licenseCost', '12,5'],
    ['licenseCost', '1e3'],
    ['hourlyCost', 'abc'],
    ['hourlyCost', ''],
    ['hoursSaved', undefined],
    ['hoursSaved', 2],
  ];
  for (const [key, value] of bad) {
    assert.throws(() => calculate({ ...good, [key]: value }), TypeError, `${key} = ${String(value)}`);
  }
});

test('D-17: calculate refuses a total cost of 0 with a RangeError rather than dividing by it (M-11 stops this earlier)', () => {
  assert.throws(() => calculate(values(['50', '0', '0', '40', '2'])), RangeError);
});

test('AC-32: totalCost gives every worked example its exact and rounded total cost, W-14 included', () => {
  for (const w of WORKED_EXAMPLES) {
    assert.deepEqual(totalCost(w.values), { exact: w.exact.totalCost, rounded: w.rounded.totalCost }, w.id);
  }
});

test('AC-32: totalCost puts the 0.00 boundary at exactly 0.005 (W-13), with 0.0049 below it', () => {
  // W-13: (0 + 0.5 × 0.01) × 1 = 0.005, which rounds half away from zero to 0.01.
  assert.deepEqual(totalCost(byId('W-13').values), { exact: '0.005', rounded: '0.01' });
  // (0 + 0.49 × 0.01) × 1 = 0.0049, which rounds to 0.00.
  assert.deepEqual(totalCost(values(['1', '0', '0.49', '0.01', '1'])), { exact: '0.0049', rounded: '0.00' });
  // Both 0: exactly 0.
  assert.deepEqual(totalCost(values(['50', '0', '0', '40', '2'])), { exact: '0', rounded: '0.00' });
});

test('D-33: calculate refuses a total cost that would show as 0.00 (W-14, and 0.0049) with a RangeError', () => {
  assert.throws(() => calculate(byId('W-14').values), RangeError);
  assert.throws(() => calculate(values(['1', '0', '0.49', '0.01', '1'])), RangeError);
});

test('D-17: totalCost rejects values that validate.js would never pass, with a TypeError', () => {
  const good = byId('W-1').values;
  for (const [key, value] of [['learners', '2.5'], ['licenseCost', '1.234'], ['hourlyCost', 'abc'], ['trainingHours', undefined]]) {
    assert.throws(() => totalCost({ ...good, [key]: value }), TypeError, `${key} = ${String(value)}`);
  }
});

test('AC-12: compare orders decimal strings by value', () => {
  assert.equal(compare('100000.01', '100000'), 1);
  assert.equal(compare('1000', '1000.01'), -1);
  assert.equal(compare('160', '160'), 0);
  assert.equal(compare('0', '0.00'), 0);
  assert.equal(compare('0.5', '0.49'), 1);
  assert.equal(compare('2', '10'), -1);
  assert.equal(compare('-5', '3'), -1);
  assert.equal(compare('-5', '-6'), 1);
});

test('AC-22: compare handles a 1 followed by 999 zeros without Infinity or delay', () => {
  const huge = '1' + '0'.repeat(999);
  const start = process.hrtime.bigint();
  assert.equal(compare(huge, '100000'), 1);
  assert.equal(compare('160', huge), -1);
  assert.equal(compare('99999999999999999999', '100000'), 1);
  const ms = Number(process.hrtime.bigint() - start) / 1e6;
  assert.ok(ms < 100, `took ${ms} ms`);
});

test('D-17: compare rejects strings that are not plain decimals, with a TypeError', () => {
  for (const bad of ['', 'abc', '1e3', '1,000', ' 5', 'Infinity', '0x10', '.5', '5.']) {
    assert.throws(() => compare(bad, '1'), TypeError, `compare(${JSON.stringify(bad)})`);
  }
});
