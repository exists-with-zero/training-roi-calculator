// Tests for src/validate.js, row by row from the tables in AC-07 to AC-22 and
// AC-32 in docs/user-stories.md. "Accepted (x)" rows expect the plain decimal
// string the app reads x as: "Accepted (1,500.00)" → '1500'. How x is then
// displayed in the working is tested in view.test.js (AC-29).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIELDS, validateField, validateAll } from '../src/validate.js';
import { message } from '../src/text.js';
import { formatNumber } from '../src/format.js';
import { byId } from './fixtures/worked-examples.js';

const L = 'learners';
const LC = 'licenseCost';
const TH = 'trainingHours';
const HC = 'hourlyCost';
const HS = 'hoursSaved';
const ALL = [L, LC, TH, HC, HS];
const FIELDS_2_TO_5 = [LC, TH, HC, HS];

// What the user sees for one field: the full message, or the accepted value.
function outcome(key, typed) {
  const result = validateField(key, typed);
  if ('error' in result) {
    const max = FIELDS.find((f) => f.key === key).max;
    return message(result.error, key, formatNumber(max, 0));
  }
  return { value: result.value };
}

function checkRows(rows) {
  for (const [key, typed, expected] of rows) {
    assert.deepEqual(outcome(key, typed), expected, `${key} typed ${JSON.stringify(typed)}`);
  }
}

const accepted = (value) => ({ value });

test('D-05: FIELDS lists the five fields in order, with their maximums and whether they must be whole', () => {
  assert.deepEqual(
    FIELDS.map((f) => [f.key, f.max, f.whole]),
    [[L, '100000', true], [LC, '100000', false], [TH, '1000', false], [HC, '1000', false], [HS, '160', false]],
  );
});

test('AC-07: a blank field asks for that field', () => {
  checkRows([
    [L, '', 'Enter the number of learners'],
    [LC, '', 'Enter the license cost per learner'],
    [TH, '', 'Enter the training hours per learner'],
    [HC, '', 'Enter the average employee cost per hour'],
    [HS, '', 'Enter the hours saved per learner per month'],
  ]);
});

test('AC-08: a field with only spaces gets the same message as a blank one, never 0', () => {
  checkRows([
    [L, '   ', 'Enter the number of learners'],
    [LC, '   ', 'Enter the license cost per learner'],
    [TH, '   ', 'Enter the training hours per learner'],
    [HC, '   ', 'Enter the average employee cost per hour'],
    [HS, '   ', 'Enter the hours saved per learner per month'],
  ]);
});

test('AC-09: the minimum of each field is accepted', () => {
  checkRows([
    [L, '1', accepted('1')],
    [LC, '0', accepted('0')],
    [TH, '0', accepted('0')],
    [HC, '0.01', accepted('0.01')],
    [HS, '0', accepted('0')],
  ]);
});

test('AC-10: below the minimum', () => {
  checkRows([
    [L, '0', 'Number of learners must be at least 1'],
    [HC, '0', 'Average employee cost per hour must be more than 0'],
  ]);
});

test('AC-11: the maximum of each field is accepted', () => {
  checkRows([
    [L, '100000', accepted('100000')],
    [LC, '100000', accepted('100000')],
    [TH, '1000', accepted('1000')],
    [HC, '1000', accepted('1000')],
    [HS, '160', accepted('160')],
  ]);
});

test('AC-12: one step over the maximum', () => {
  checkRows([
    [L, '100001', 'Number of learners must be 100,000 or less'],
    [LC, '100000.01', 'License cost per learner must be 100,000 or less'],
    [TH, '1000.01', 'Training hours per learner must be 1,000 or less'],
    [HC, '1000.01', 'Average employee cost per hour must be 1,000 or less'],
    [HS, '160.01', 'Hours saved per learner per month must be 160 or less'],
  ]);
});

test('AC-13: "1,500" is read as one thousand five hundred, then checked against the limits', () => {
  checkRows([
    [L, '1,500', accepted('1500')],
    [LC, '1,500', accepted('1500')],
    [TH, '1,500', 'Training hours per learner must be 1,000 or less'],
    [HC, '1,500', 'Average employee cost per hour must be 1,000 or less'],
    [HS, '1,500', 'Hours saved per learner per month must be 160 or less'],
  ]);
});

test('AC-14: "12,5" gets the decimal-dot message, or the whole-number message in learners', () => {
  checkRows([
    [L, '12,5', 'Number of learners must be a whole number, e.g. 50'],
    [LC, '12,5', 'Use a dot for decimals, e.g. 12.5'],
    [TH, '12,5', 'Use a dot for decimals, e.g. 12.5'],
    [HC, '12,5', 'Use a dot for decimals, e.g. 12.5'],
    [HS, '12,5', 'Use a dot for decimals, e.g. 12.5'],
  ]);
});

test('AC-14: any other comma that is not a thousands separator gets the same messages', () => {
  for (const typed of ['0,5', ',5', '1,50', '1,5000', '1.500,00', '12,34,567']) {
    checkRows([
      [L, typed, 'Number of learners must be a whole number, e.g. 50'],
      ...FIELDS_2_TO_5.map((key) => [key, typed, 'Use a dot for decimals, e.g. 12.5']),
    ]);
  }
});

test('AC-14: a first group with a leading zero, as in "0,750" or "00,450", isn\'t a thousands separator either', () => {
  for (const typed of ['0,750', '00,450', '012,345', '0,000']) {
    checkRows([
      [L, typed, 'Number of learners must be a whole number, e.g. 50'],
      ...FIELDS_2_TO_5.map((key) => [key, typed, 'Use a dot for decimals, e.g. 12.5']),
    ]);
  }
});

test('AC-14: "Use a dot for decimals" only when the text would be a number without its commas (D-35)', () => {
  // "1.2,3.4" without its comma is "1.23.4", which isn't a number.
  checkRows([
    [L, '1.2,3.4', 'Number of learners must be a whole number, e.g. 50'],
    [LC, '1.2,3.4', 'License cost per learner must be a number, e.g. 40 or 12.5'],
    [TH, '1.2,3.4', 'Training hours per learner must be a number, e.g. 40 or 12.5'],
    [HC, '1.2,3.4', 'Average employee cost per hour must be a number, e.g. 40 or 12.5'],
    [HS, '1.2,3.4', 'Hours saved per learner per month must be a number, e.g. 40 or 12.5'],
  ]);
});

test('D-35: a comma in text that is not a number at all never gets M-04', () => {
  // Without their commas: "" (no digits), "15e3", "a5", "123x". None is a number.
  for (const typed of [',', '1,5e3', 'a,5', '1,2,3x']) {
    assert.equal(validateField(L, typed).error, 'M-06', `learners typed ${typed}`);
    for (const key of FIELDS_2_TO_5) assert.equal(validateField(key, typed).error, 'M-05', `${key} typed ${typed}`);
  }
});

test('AC-15: "1e3" is not read as 1000', () => {
  checkRows([
    [L, '1e3', 'Number of learners must be a whole number, e.g. 50'],
    [LC, '1e3', 'License cost per learner must be a number, e.g. 40 or 12.5'],
    [TH, '1e3', 'Training hours per learner must be a number, e.g. 40 or 12.5'],
    [HC, '1e3', 'Average employee cost per hour must be a number, e.g. 40 or 12.5'],
    [HS, '1e3', 'Hours saved per learner per month must be a number, e.g. 40 or 12.5'],
  ]);
});

test('AC-16: "£400" asks for the value without a currency symbol', () => {
  checkRows([
    [L, '£400', 'Enter the number of learners without a currency symbol'],
    [LC, '£400', 'Enter the license cost per learner without a currency symbol'],
    [TH, '£400', 'Enter the training hours per learner without a currency symbol'],
    [HC, '£400', 'Enter the average employee cost per hour without a currency symbol'],
    [HS, '£400', 'Enter the hours saved per learner per month without a currency symbol'],
  ]);
});

test('AC-16: any other currency symbol, in any position, gets the same message', () => {
  for (const typed of ['$400', '€400', '400€', '¥400', '₹400']) {
    for (const key of ALL) {
      assert.equal(validateField(key, typed).error, 'M-02', `${key} typed ${typed}`);
    }
  }
});

test('AC-17: a negative number is rejected, whichever minus sign is used', () => {
  checkRows([
    [L, '-5', 'Number of learners cannot be negative'],
    [LC, '-5', 'License cost per learner cannot be negative'],
    [TH, '-5', 'Training hours per learner cannot be negative'],
    [HC, '-5', 'Average employee cost per hour cannot be negative'],
    [HS, '-5', 'Hours saved per learner per month cannot be negative'],
  ]);
  for (const typed of ['−5', '-0']) {
    for (const key of ALL) {
      assert.equal(validateField(key, typed).error, 'M-03', `${key} typed ${typed}`);
    }
  }
});

test('AC-18: more than 2 decimal places', () => {
  checkRows([
    [L, '12.345', 'Number of learners must be a whole number, e.g. 50'],
    [LC, '12.345', 'License cost per learner can have up to 2 decimal places'],
    [TH, '12.345', 'Training hours per learner can have up to 2 decimal places'],
    [HC, '12.345', 'Average employee cost per hour can have up to 2 decimal places'],
    [HS, '12.345', 'Hours saved per learner per month can have up to 2 decimal places'],
  ]);
});

test('AC-19: "2.5" is rejected only in Number of learners', () => {
  checkRows([
    [L, '2.5', 'Number of learners must be a whole number, e.g. 50'],
    [LC, '2.5', accepted('2.5')],
    [TH, '2.5', accepted('2.5')],
    [HC, '2.5', accepted('2.5')],
    [HS, '2.5', accepted('2.5')],
  ]);
});

test('AC-20: other text that is not a number is rejected, including what JavaScript would accept', () => {
  for (const typed of ['abc', '12a', 'Infinity', 'NaN', '0x10', '1 500', '1.2.3', '+5', '(400)', 'abc,def', '12a,5']) {
    checkRows([
      [L, typed, 'Number of learners must be a whole number, e.g. 50'],
      [LC, typed, 'License cost per learner must be a number, e.g. 40 or 12.5'],
      [TH, typed, 'Training hours per learner must be a number, e.g. 40 or 12.5'],
      [HC, typed, 'Average employee cost per hour must be a number, e.g. 40 or 12.5'],
      [HS, typed, 'Hours saved per learner per month must be a number, e.g. 40 or 12.5'],
    ]);
  }
});

test('AC-21: other accepted formats', () => {
  checkRows([
    [L, ' 50 ', accepted('50')],
    [LC, '1,234.56', accepted('1234.56')],
    [L, '100,000', accepted('100000')],
    [TH, '0.5', accepted('0.5')],
    [TH, '.5', accepted('0.5')],
    [TH, '5.', accepted('5')],
    [L, '007', accepted('7')],
    [HC, '12.340', accepted('12.34')],
    [L, '50.0', accepted('50')],
  ]);
});

test('AC-22: a 20-digit number of learners is over the maximum, not Infinity', () => {
  checkRows([[L, '99999999999999999999', 'Number of learners must be 100,000 or less']]);
});

test('AC-22: a 1 followed by 999 zeros gets the maximum message in every field, with no delay', () => {
  const huge = '1' + '0'.repeat(999);
  const start = process.hrtime.bigint();
  checkRows([
    [L, huge, 'Number of learners must be 100,000 or less'],
    [LC, huge, 'License cost per learner must be 100,000 or less'],
    [TH, huge, 'Training hours per learner must be 1,000 or less'],
    [HC, huge, 'Average employee cost per hour must be 1,000 or less'],
    [HS, huge, 'Hours saved per learner per month must be 160 or less'],
  ]);
  const ms = Number(process.hrtime.bigint() - start) / 1e6;
  assert.ok(ms < 100, `took ${ms} ms`);
});

test('AC-23: validateAll reports every field with a problem at once', () => {
  const texts = { ...byId('W-1').typed, learners: '', hourlyCost: '12,5', hoursSaved: '200' };
  assert.deepEqual(validateAll(texts), {
    errors: { learners: 'M-01', hourlyCost: 'M-04', hoursSaved: 'M-10' },
  });
});

test('AC-01: validateAll reads the worked-example inputs as plain decimal strings', () => {
  assert.deepEqual(validateAll(byId('W-10').typed), { values: byId('W-10').values });
  assert.deepEqual(validateAll(byId('W-3').typed), { values: byId('W-3').values });
});

test('AC-32: license cost 0 and training hours 0 together give M-11 on License cost per learner', () => {
  const texts = { ...byId('W-1').typed, licenseCost: '0', trainingHours: '0' };
  assert.deepEqual(validateAll(texts), { errors: { licenseCost: 'M-11' } });
  assert.equal(message('M-11', LC), 'Total cost must be more than 0. Enter a license cost or training hours.');
});

test('AC-32: M-11 is checked only when all five fields have passed', () => {
  const texts = { ...byId('W-1').typed, licenseCost: '0', trainingHours: '0', learners: '' };
  assert.deepEqual(validateAll(texts), { errors: { learners: 'M-01' } });
});

test('AC-32: W-14, whose total cost of exactly 0.0001 would show as 0.00, gives M-11 on License cost per learner', () => {
  assert.deepEqual(validateAll(byId('W-14').typed), { errors: { licenseCost: 'M-11' } });
});

test('AC-32: a total cost of exactly 0.0049 is blocked, and W-13 at exactly 0.005 is the smallest allowed', () => {
  assert.deepEqual(validateAll({ ...byId('W-13').typed, trainingHours: '0.49' }), { errors: { licenseCost: 'M-11' } });
  assert.deepEqual(validateAll(byId('W-13').typed), { values: byId('W-13').values });
});

test('AC-32: license cost 0 alone (W-9) or training hours 0 alone is fine', () => {
  assert.ok('values' in validateAll(byId('W-9').typed));
  assert.ok('values' in validateAll({ ...byId('W-1').typed, trainingHours: '0' }));
  assert.ok('values' in validateAll({ ...byId('W-1').typed, licenseCost: '0.00', trainingHours: '0.01' }));
});

test('AC-24: validateField never throws, whatever it is given', () => {
  for (const typed of [undefined, null, 5, {}, ' ', '\t', '0.', '.', ',', '-', '1,', ',000', '1,000,', '٣']) {
    for (const key of ALL) {
      const result = validateField(key, typed);
      assert.ok('error' in result || 'value' in result, `${key} typed ${String(typed)}`);
    }
  }
});
