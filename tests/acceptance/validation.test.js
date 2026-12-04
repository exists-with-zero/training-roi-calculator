// Acceptance tests for S-2 (AC-07 to AC-24) and the zero-cost block of S-5 (AC-32).
// Written by the independent QA tester from docs/ and CLAUDE.md only, never from src/.
// Every expected message is typed from the tables in docs/user-stories.md or built from the
// message catalog's templates. Fields not named in a case hold W-1's values: 50 · 400 · 10 · 40 · 2.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, update, view } from '../../src/view.js';

const KEYS = ['learners', 'licenseCost', 'trainingHours', 'hourlyCost', 'hoursSaved'];
const W1 = ['50', '400', '10', '40', '2'];

// How W-1's values appear in the working (AC-29): 2 decimal places for license and hourly cost.
const W1_SHOWN = { learners: '50', licenseCost: '400.00', trainingHours: '10', hourlyCost: '40.00', hoursSaved: '2' };

const LABEL = {
  learners: 'Number of learners',
  licenseCost: 'License cost per learner',
  trainingHours: 'Training hours per learner',
  hourlyCost: 'Average employee cost per hour',
  hoursSaved: 'Hours saved per learner per month',
};
const NAME = {
  learners: 'number of learners',
  licenseCost: 'license cost per learner',
  trainingHours: 'training hours per learner',
  hourlyCost: 'average employee cost per hour',
  hoursSaved: 'hours saved per learner per month',
};
const MAXIMUM = { learners: '100,000', licenseCost: '100,000', trainingHours: '1,000', hourlyCost: '1,000', hoursSaved: '160' };

// Catalog templates (docs/user-stories.md, "Error messages").
const M01 = (k) => `Enter the ${NAME[k]}`;
const M02 = (k) => `Enter the ${NAME[k]} without a currency symbol`;
const M03 = (k) => `${LABEL[k]} cannot be negative`;
const M04 = 'Use a dot for decimals, e.g. 12.5';
const M05 = (k) => `${LABEL[k]} must be a number, e.g. 40 or 12.5`;
const M06 = 'Number of learners must be a whole number, e.g. 50';
const M07 = (k) => `${LABEL[k]} can have up to 2 decimal places`;
const M08 = 'Number of learners must be at least 1';
const M09 = 'Average employee cost per hour must be more than 0';
const M10 = (k) => `${LABEL[k]} must be ${MAXIMUM[k]} or less`;
const M11 = 'Total cost must be more than 0. Enter a license cost or training hours.';
const M12 = 'There is a problem';

// What a non-number gets: M-06 in Number of learners, M-05 elsewhere (AC-20).
const notANumber = (k) => (k === 'learners' ? M06 : M05(k));
// What a decimal comma gets: M-06 in Number of learners, M-04 elsewhere (AC-14).
const decimalComma = (k) => (k === 'learners' ? M06 : M04);

function typeAll(state, texts) {
  return KEYS.reduce((s, field, i) => update(s, { type: 'input', field, text: texts[i] }), state);
}

function calculate(texts, state = initialState()) {
  const next = update(typeAll(state, texts), { type: 'calculate' });
  return { state: next, screen: view(next) };
}

function withField(key, text, base = W1) {
  const texts = [...base];
  texts[KEYS.indexOf(key)] = text;
  return texts;
}

const fieldOf = (screen, key) => screen.fields.find((f) => f.key === key);

// One field has a problem: it shows the message, no other field does, the summary lists
// just that message (with the N-22 prefix for M-04), and nothing else shows (AC-24).
function expectOnlyError(texts, key, message) {
  const { screen } = calculate(texts);
  const where = `${LABEL[key]} typed as ${JSON.stringify(texts[KEYS.indexOf(key)])}`;
  assert.equal(fieldOf(screen, key).error, message, where);
  for (const other of KEYS) {
    if (other !== key) assert.ok(!fieldOf(screen, other).error, `${LABEL[other]} must show no message (${where})`);
  }
  assert.equal(screen.results, null, `no results may show (${where})`);
  assert.ok(screen.errorSummary, `the error summary must show (${where})`);
  assert.equal(screen.errorSummary.heading, M12);
  assert.equal(screen.errorSummary.items.length, 1, where);
  assert.equal(screen.errorSummary.items[0].field, key, where);
  assert.equal(screen.errorSummary.items[0].text, message === M04 ? `${LABEL[key]}: ${M04}` : message, where);
}

// "Accepted (x)": the field shows no message, and x is the value as the working shows it.
function expectAccepted(key, typed, shownAs) {
  const { screen } = calculate(withField(key, typed));
  const where = `${LABEL[key]} typed as ${JSON.stringify(typed)}`;
  assert.ok(!fieldOf(screen, key).error, `${where} must be accepted, got ${JSON.stringify(fieldOf(screen, key).error)}`);
  assert.equal(screen.errorSummary, null, where);
  assert.ok(screen.results, `${where} must give results`);
  const d = { ...W1_SHOWN, [key]: shownAs };
  const [total, benefit] = screen.results.working.blocks;
  assert.equal(total.lines[1], `= (${d.licenseCost} + ${d.trainingHours} × ${d.hourlyCost}) × ${d.learners}`, where);
  assert.equal(benefit.lines[1], `= ${d.hoursSaved} × 12 × ${d.hourlyCost} × ${d.learners}`, where);
}

// ---------- AC-07 Blank field ----------

const AC07 = [
  ['learners', 'Enter the number of learners'],
  ['licenseCost', 'Enter the license cost per learner'],
  ['trainingHours', 'Enter the training hours per learner'],
  ['hourlyCost', 'Enter the average employee cost per hour'],
  ['hoursSaved', 'Enter the hours saved per learner per month'],
];
for (const [key, message] of AC07) {
  test(`AC-07: ${LABEL[key]} left empty shows "${message}"`, () => {
    expectOnlyError(withField(key, ''), key, message);
  });
}

// ---------- AC-08 Only spaces ----------

for (const [key, message] of AC07) {
  test(`AC-08: ${LABEL[key]} holding only spaces shows "${message}", never read as 0`, () => {
    expectOnlyError(withField(key, '   '), key, message);
    expectOnlyError(withField(key, ' '), key, message);
  });
}

// ---------- AC-09 Minimum ----------

const AC09 = [
  ['learners', '1', '1'],
  ['licenseCost', '0', '0.00'],
  ['trainingHours', '0', '0'],
  ['hourlyCost', '0.01', '0.01'],
  ['hoursSaved', '0', '0'],
];
for (const [key, typed, shownAs] of AC09) {
  test(`AC-09: ${LABEL[key]} at its minimum "${typed}" is accepted (${shownAs})`, () => {
    expectAccepted(key, typed, shownAs);
  });
}

// ---------- AC-10 Below the minimum ----------

test('AC-10: Number of learners "0" shows "Number of learners must be at least 1"', () => {
  expectOnlyError(withField('learners', '0'), 'learners', M08);
});

test('AC-10: Average employee cost per hour "0" shows "Average employee cost per hour must be more than 0"', () => {
  expectOnlyError(withField('hourlyCost', '0'), 'hourlyCost', M09);
});

test('AC-10: Average employee cost per hour "0.00" is still 0 and shows M-09', () => {
  expectOnlyError(withField('hourlyCost', '0.00'), 'hourlyCost', M09);
});

test('AC-10: one step above each minimum is accepted (learners 2, hourly cost 0.02)', () => {
  expectAccepted('learners', '2', '2');
  expectAccepted('hourlyCost', '0.02', '0.02');
});

// ---------- AC-11 Maximum ----------

const AC11 = [
  ['learners', '100000', '100,000'],
  ['licenseCost', '100000', '100,000.00'],
  ['trainingHours', '1000', '1,000'],
  ['hourlyCost', '1000', '1,000.00'],
  ['hoursSaved', '160', '160'],
];
for (const [key, typed, shownAs] of AC11) {
  test(`AC-11: ${LABEL[key]} at its maximum "${typed}" is accepted (${shownAs})`, () => {
    expectAccepted(key, typed, shownAs);
  });
}

const AC11_BELOW = [
  ['learners', '99999', '99,999'],
  ['licenseCost', '99999.99', '99,999.99'],
  ['trainingHours', '999.99', '999.99'],
  ['hourlyCost', '999.99', '999.99'],
  ['hoursSaved', '159.99', '159.99'],
];
for (const [key, typed, shownAs] of AC11_BELOW) {
  test(`AC-11: ${LABEL[key]} one step under its maximum "${typed}" is accepted (${shownAs})`, () => {
    expectAccepted(key, typed, shownAs);
  });
}

test('AC-11: maximums written with trailing zeros are accepted (100000.00 · 1000.00 · 160.0)', () => {
  // Trailing zeros don't count as decimal places (M-07, AC-21).
  expectAccepted('licenseCost', '100000.00', '100,000.00');
  expectAccepted('trainingHours', '1000.00', '1,000');
  expectAccepted('hoursSaved', '160.0', '160');
});

// ---------- AC-12 One over the maximum ----------

const AC12 = [
  ['learners', '100001', 'Number of learners must be 100,000 or less'],
  ['licenseCost', '100000.01', 'License cost per learner must be 100,000 or less'],
  ['trainingHours', '1000.01', 'Training hours per learner must be 1,000 or less'],
  ['hourlyCost', '1000.01', 'Average employee cost per hour must be 1,000 or less'],
  ['hoursSaved', '160.01', 'Hours saved per learner per month must be 160 or less'],
];
for (const [key, typed, message] of AC12) {
  test(`AC-12: ${LABEL[key]} one step over its maximum "${typed}" shows "${message}"`, () => {
    expectOnlyError(withField(key, typed), key, message);
  });
}

// ---------- AC-13 "1,500" ----------

test('AC-13: "1,500" in Number of learners is accepted (1,500)', () => {
  expectAccepted('learners', '1,500', '1,500');
});

test('AC-13: "1,500" in License cost per learner is accepted (1,500.00)', () => {
  expectAccepted('licenseCost', '1,500', '1,500.00');
});

const AC13_OVER = [
  ['trainingHours', 'Training hours per learner must be 1,000 or less'],
  ['hourlyCost', 'Average employee cost per hour must be 1,000 or less'],
  ['hoursSaved', 'Hours saved per learner per month must be 160 or less'],
];
for (const [key, message] of AC13_OVER) {
  test(`AC-13: "1,500" in ${LABEL[key]} is read as 1500 and shows "${message}"`, () => {
    expectOnlyError(withField(key, '1,500'), key, message);
  });
}

test('AC-13: "12,345.67" in License cost per learner is accepted (12,345.67) (D-06)', () => {
  expectAccepted('licenseCost', '12,345.67', '12,345.67');
});

// ---------- AC-14 "12,5" ----------

const AC14 = [
  ['learners', 'Number of learners must be a whole number, e.g. 50'],
  ['licenseCost', 'Use a dot for decimals, e.g. 12.5'],
  ['trainingHours', 'Use a dot for decimals, e.g. 12.5'],
  ['hourlyCost', 'Use a dot for decimals, e.g. 12.5'],
  ['hoursSaved', 'Use a dot for decimals, e.g. 12.5'],
];
for (const [key, message] of AC14) {
  test(`AC-14: "12,5" in ${LABEL[key]} shows "${message}"`, () => {
    expectOnlyError(withField(key, '12,5'), key, message);
  });
}

const OTHER_DECIMAL_COMMAS = ['0,5', ',5', '1,50', '1,5000', '1.500,00', '12,34,567'];
for (const key of KEYS) {
  test(`AC-14: other commas that aren't thousands separators in ${LABEL[key]} get ${key === 'learners' ? 'M-06' : 'M-04'}`, () => {
    for (const typed of OTHER_DECIMAL_COMMAS) {
      expectOnlyError(withField(key, typed), key, decimalComma(key));
    }
  });
}

for (const key of KEYS) {
  test(`AC-14: "abc,def" and "1.2,3.4" in ${LABEL[key]} aren't numbers, so they get ${key === 'learners' ? 'M-06' : 'M-05'}, not M-04 (D-35)`, () => {
    for (const typed of ['abc,def', '1.2,3.4']) {
      expectOnlyError(withField(key, typed), key, notANumber(key));
    }
  });
}

// ---------- AC-15 "1e3" ----------

const AC15 = [
  ['learners', 'Number of learners must be a whole number, e.g. 50'],
  ['licenseCost', 'License cost per learner must be a number, e.g. 40 or 12.5'],
  ['trainingHours', 'Training hours per learner must be a number, e.g. 40 or 12.5'],
  ['hourlyCost', 'Average employee cost per hour must be a number, e.g. 40 or 12.5'],
  ['hoursSaved', 'Hours saved per learner per month must be a number, e.g. 40 or 12.5'],
];
for (const [key, message] of AC15) {
  test(`AC-15: "1e3" in ${LABEL[key]} shows "${message}"`, () => {
    expectOnlyError(withField(key, '1e3'), key, message);
  });
}

for (const [key, message] of AC15) {
  test(`AC-15: "1E3" (capital E) in ${LABEL[key]} is scientific notation too and shows the same message`, () => {
    expectOnlyError(withField(key, '1E3'), key, message);
  });
}

// ---------- AC-16 "£400" ----------

const AC16 = [
  ['learners', 'Enter the number of learners without a currency symbol'],
  ['licenseCost', 'Enter the license cost per learner without a currency symbol'],
  ['trainingHours', 'Enter the training hours per learner without a currency symbol'],
  ['hourlyCost', 'Enter the average employee cost per hour without a currency symbol'],
  ['hoursSaved', 'Enter the hours saved per learner per month without a currency symbol'],
];
for (const [key, message] of AC16) {
  test(`AC-16: "£400" in ${LABEL[key]} shows "${message}"`, () => {
    expectOnlyError(withField(key, '£400'), key, message);
  });
}

for (const [key, message] of AC16) {
  test(`AC-16: "$400", "€400", "400€", "¥400" and "₹400" in ${LABEL[key]} get the same message`, () => {
    for (const typed of ['$400', '€400', '400€', '¥400', '₹400']) {
      expectOnlyError(withField(key, typed), key, message);
    }
  });
}

test('AC-16: any other currency symbol, such as "₩400" or "₽400", gets M-02', () => {
  for (const key of KEYS) {
    for (const typed of ['₩400', '₽400']) {
      expectOnlyError(withField(key, typed), key, M02(key));
    }
  }
});

test('AC-16: a currency symbol wins over a minus sign, because M-02 comes before M-03 ("-$5")', () => {
  for (const key of KEYS) {
    expectOnlyError(withField(key, '-$5'), key, M02(key));
  }
});

// ---------- AC-17 Negative number ----------

const AC17 = [
  ['learners', 'Number of learners cannot be negative'],
  ['licenseCost', 'License cost per learner cannot be negative'],
  ['trainingHours', 'Training hours per learner cannot be negative'],
  ['hourlyCost', 'Average employee cost per hour cannot be negative'],
  ['hoursSaved', 'Hours saved per learner per month cannot be negative'],
];
for (const [key, message] of AC17) {
  test(`AC-17: "-5" in ${LABEL[key]} shows "${message}"`, () => {
    expectOnlyError(withField(key, '-5'), key, message);
  });
}

for (const [key, message] of AC17) {
  test(`AC-17: "−5" (true minus sign) and "-0" in ${LABEL[key]} get the same message`, () => {
    expectOnlyError(withField(key, '−' + '5'), key, message);
    expectOnlyError(withField(key, '-0'), key, message);
  });
}

test('AC-17: a leading minus sign wins over later problems, because M-03 comes before M-04 to M-10', () => {
  for (const key of KEYS) {
    for (const typed of ['-abc', '-12,5', '-12.345', '-999999']) {
      expectOnlyError(withField(key, typed), key, M03(key));
    }
  }
});

// ---------- AC-18 More than 2 decimal places ----------

const AC18 = [
  ['learners', 'Number of learners must be a whole number, e.g. 50'],
  ['licenseCost', 'License cost per learner can have up to 2 decimal places'],
  ['trainingHours', 'Training hours per learner can have up to 2 decimal places'],
  ['hourlyCost', 'Average employee cost per hour can have up to 2 decimal places'],
  ['hoursSaved', 'Hours saved per learner per month can have up to 2 decimal places'],
];
for (const [key, message] of AC18) {
  test(`AC-18: "12.345" in ${LABEL[key]} shows "${message}"`, () => {
    expectOnlyError(withField(key, '12.345'), key, message);
  });
}

test('AC-18: "12.3450" still has 3 decimal places once its trailing zero is dropped, so it gets M-07', () => {
  for (const key of ['licenseCost', 'trainingHours', 'hourlyCost', 'hoursSaved']) {
    expectOnlyError(withField(key, '12.3450'), key, M07(key));
  }
});

test('AC-18: "12.34" (exactly 2 decimal places) is accepted in fields 2 to 5', () => {
  expectAccepted('licenseCost', '12.34', '12.34');
  expectAccepted('trainingHours', '12.34', '12.34');
  expectAccepted('hourlyCost', '12.34', '12.34');
  expectAccepted('hoursSaved', '12.34', '12.34');
});

test('AC-18: M-07 comes before M-09 and M-10 ("0.001" hourly cost, "1000.001" training hours)', () => {
  expectOnlyError(withField('hourlyCost', '0.001'), 'hourlyCost', M07('hourlyCost'));
  expectOnlyError(withField('trainingHours', '1000.001'), 'trainingHours', M07('trainingHours'));
});

test('AC-18: a very small number, "0." followed by 998 zeros and a 1, gets M-07', () => {
  const tiny = '0.' + '0'.repeat(998) + '1';
  for (const key of ['licenseCost', 'trainingHours', 'hourlyCost', 'hoursSaved']) {
    expectOnlyError(withField(key, tiny), key, M07(key));
  }
});

// ---------- AC-19 "2.5" ----------

test('AC-19: "2.5" in Number of learners shows "Number of learners must be a whole number, e.g. 50"', () => {
  expectOnlyError(withField('learners', '2.5'), 'learners', M06);
});

const AC19 = [
  ['licenseCost', '2.50'],
  ['trainingHours', '2.5'],
  ['hourlyCost', '2.50'],
  ['hoursSaved', '2.5'],
];
for (const [key, shownAs] of AC19) {
  test(`AC-19: "2.5" in ${LABEL[key]} is accepted (${shownAs})`, () => {
    expectAccepted(key, '2.5', shownAs);
  });
}

// ---------- AC-20 Other text that isn't a number ----------

const AC20 = ['abc', '12a', 'Infinity', 'NaN', '0x10', '1 500', '1.2.3', '+5', '(400)', 'abc,def', '12a,5'];
for (const key of KEYS) {
  test(`AC-20: text that isn't a number in ${LABEL[key]} shows "${notANumber(key)}"`, () => {
    for (const typed of AC20) {
      expectOnlyError(withField(key, typed), key, notANumber(key));
    }
  });
}

// ---------- AC-21 Other accepted formats ----------

const AC21 = [
  ['learners', ' 50 ', '50'],
  ['licenseCost', '1,234.56', '1,234.56'],
  ['learners', '100,000', '100,000'],
  ['trainingHours', '0.5', '0.5'],
  ['trainingHours', '.5', '0.5'],
  ['trainingHours', '5.', '5'],
  ['learners', '007', '7'],
  ['hourlyCost', '12.340', '12.34'],
  ['learners', '50.0', '50'],
];
for (const [key, typed, shownAs] of AC21) {
  test(`AC-21: ${JSON.stringify(typed)} in ${LABEL[key]} is accepted (${shownAs})`, () => {
    expectAccepted(key, typed, shownAs);
  });
}

// ---------- AC-22 Very long numbers ----------

test('AC-22: "99999999999999999999" in Number of learners shows "Number of learners must be 100,000 or less"', () => {
  expectOnlyError(withField('learners', '99999999999999999999'), 'learners', 'Number of learners must be 100,000 or less');
});

for (const key of KEYS) {
  test(`AC-22: a 1 followed by 999 zeros in ${LABEL[key]} shows its M-10 message with no noticeable delay`, () => {
    const huge = '1' + '0'.repeat(999);
    const started = performance.now();
    const { screen } = calculate(withField(key, huge));
    const elapsed = performance.now() - started;
    assert.equal(fieldOf(screen, key).error, M10(key));
    assert.equal(screen.results, null);
    assert.ok(elapsed < 1000, `took ${elapsed.toFixed(0)} ms`);
    const shownText = JSON.stringify({ ...screen, fields: screen.fields.map((f) => ({ ...f, value: '' })) });
    assert.ok(!shownText.includes('Infinity'), 'nothing on screen may read Infinity');
  });
}

test('AC-22: a long number written with thousands separators is read in full and gets M-10', () => {
  expectOnlyError(withField('licenseCost', '1,000,000,000,000,000,000,000'), 'licenseCost', M10('licenseCost'));
  expectOnlyError(withField('learners', '1,000,000,000,000,000,000,000'), 'learners', M10('learners'));
});

// ---------- AC-23 Several problems at once ----------

test('AC-23: the example in AC-23 shows all three messages at once and lists them in field order', () => {
  const { screen } = calculate(['', '400', '10', '12,5', '200']);
  assert.equal(fieldOf(screen, 'learners').error, 'Enter the number of learners');
  assert.equal(fieldOf(screen, 'hourlyCost').error, 'Use a dot for decimals, e.g. 12.5');
  assert.equal(fieldOf(screen, 'hoursSaved').error, 'Hours saved per learner per month must be 160 or less');
  assert.ok(!fieldOf(screen, 'licenseCost').error);
  assert.ok(!fieldOf(screen, 'trainingHours').error);
  assert.equal(screen.errorSummary.heading, 'There is a problem');
  assert.deepEqual(
    screen.errorSummary.items.map((item) => [item.field, item.text]),
    [
      ['learners', 'Enter the number of learners'],
      ['hourlyCost', 'Average employee cost per hour: Use a dot for decimals, e.g. 12.5'],
      ['hoursSaved', 'Hours saved per learner per month must be 160 or less'],
    ],
  );
  assert.equal(screen.results, null);
});

test('AC-23: a problem in every field shows five messages, listed in field order', () => {
  const { screen } = calculate(['abc', '£400', '-5', '0', '12,5']);
  const expected = [
    ['learners', 'Number of learners must be a whole number, e.g. 50', 'Number of learners must be a whole number, e.g. 50'],
    ['licenseCost', 'Enter the license cost per learner without a currency symbol', 'Enter the license cost per learner without a currency symbol'],
    ['trainingHours', 'Training hours per learner cannot be negative', 'Training hours per learner cannot be negative'],
    ['hourlyCost', 'Average employee cost per hour must be more than 0', 'Average employee cost per hour must be more than 0'],
    ['hoursSaved', 'Use a dot for decimals, e.g. 12.5', 'Hours saved per learner per month: Use a dot for decimals, e.g. 12.5'],
  ];
  for (const [key, fieldText] of expected) assert.equal(fieldOf(screen, key).error, fieldText);
  assert.deepEqual(
    screen.errorSummary.items.map((item) => [item.field, item.text]),
    expected.map(([key, , summaryText]) => [key, summaryText]),
  );
});

test('AC-23: the summary follows field order, not the order the fields were typed in', () => {
  let state = initialState();
  const typed = [['hoursSaved', '12,5'], ['hourlyCost', '40'], ['trainingHours', '1,5'], ['licenseCost', '400'], ['learners', '']];
  for (const [field, text] of typed) state = update(state, { type: 'input', field, text });
  const screen = view(update(state, { type: 'calculate' }));
  assert.deepEqual(
    screen.errorSummary.items.map((item) => [item.field, item.text]),
    [
      ['learners', 'Enter the number of learners'],
      ['trainingHours', 'Training hours per learner: Use a dot for decimals, e.g. 12.5'],
      ['hoursSaved', 'Hours saved per learner per month: Use a dot for decimals, e.g. 12.5'],
    ],
  );
});

// ---------- AC-24 Nothing broken, ever ----------

test('AC-24: an invalid input after results shows no results, warning, working or assumptions', () => {
  const first = calculate(['50', '600', '10', '40', '2']); // W-7: results with the warning
  assert.ok(first.screen.results);
  const { screen } = calculate(withField('learners', 'abc', ['50', '600', '10', '40', '2']), first.state);
  assert.equal(screen.results, null);
  assert.equal(fieldOf(screen, 'learners').error, M06);
});

test('AC-24: an invalid input shows no result values anywhere on screen', () => {
  for (const texts of [withField('licenseCost', 'NaN'), withField('hoursSaved', 'Infinity'), ['', '', '', '', '']]) {
    const { screen } = calculate(texts);
    assert.equal(screen.results, null, texts.join(' · '));
    const shownText = JSON.stringify({ ...screen, fields: screen.fields.map((f) => ({ ...f, value: '' })) });
    for (const bad of ['NaN', 'Infinity', 'undefined']) {
      assert.ok(!shownText.includes(bad), `"${bad}" must not appear for ${texts.join(' · ')}`);
    }
  }
});

// ---------- AC-32 Total cost of 0.00 ----------

function expectM11(texts) {
  expectOnlyError(texts, 'licenseCost', M11);
}

test('AC-32: license cost 0 and training hours 0 (W-1 otherwise) shows M-11 under License cost per learner and in the summary', () => {
  expectM11(['50', '0', '0', '40', '2']);
});

test('AC-32: "0.00" license cost and "0.00" training hours are still both 0 and get M-11', () => {
  expectM11(['50', '0.00', '0.00', '40', '2']);
});

test('AC-32: W-14 (exact total cost 0.0001) is blocked with M-11 and shows no results', () => {
  expectM11(['1', '0', '0.01', '0.01', '0.01']);
});

test('AC-32: 1 · 0 · 0.49 · 0.01 · 1 (exact total cost 0.0049) is blocked with M-11', () => {
  expectM11(['1', '0', '0.49', '0.01', '1']);
});

test('AC-32: 3 · 0 · 0.16 · 0.01 · 1 (exact total cost 0.0048) is blocked with M-11', () => {
  // By hand: (0 + 0.16 × 0.01) × 3 = 0.0016 × 3 = 0.0048, below 0.005.
  expectM11(['3', '0', '0.16', '0.01', '1']);
});

test('AC-32: W-13 (exact total cost 0.005) is the smallest total cost that gets results, shown as 0.01', () => {
  const { screen } = calculate(['1', '0', '0.5', '0.01', '1']);
  assert.ok(screen.results);
  assert.equal(screen.results.rows[0].value, '0.01');
  assert.ok(!fieldOf(screen, 'licenseCost').error);
});

test('AC-32: 2 · 0 · 0.25 · 0.01 · 1 (exactly 0.005 over two learners) gets results', () => {
  // By hand: (0 + 0.25 × 0.01) × 2 = 0.0025 × 2 = 0.005 -> 0.01.
  const { screen } = calculate(['2', '0', '0.25', '0.01', '1']);
  assert.ok(screen.results);
  assert.equal(screen.results.rows[0].value, '0.01');
});

test('AC-32: a license cost of 0.01 with no training hours gets results (total cost 0.01)', () => {
  // By hand: (0.01 + 0 × 1) × 1 = 0.01; benefit 0, so net -0.01, ROI -100.0%, "Does not pay back".
  const { screen } = calculate(['1', '0.01', '0', '1', '0']);
  assert.ok(screen.results);
  assert.deepEqual(screen.results.rows.map((row) => row.value), ['0.01', '0.00', '-0.01', '-100.0%', 'Does not pay back']);
});

test('AC-32: license cost 0 on its own (W-9) is fine', () => {
  const { screen } = calculate(['50', '0', '10', '40', '2']);
  assert.ok(screen.results);
  assert.equal(screen.results.rows[0].value, '20,000.00');
});

test('AC-32: training hours 0 on its own is fine (50 · 400 · 0 · 40 · 2 gives 20,000.00)', () => {
  const { screen } = calculate(['50', '400', '0', '40', '2']);
  assert.ok(screen.results);
  assert.equal(screen.results.rows[0].value, '20,000.00');
});

test('AC-32: M-11 is checked only when all five fields pass', () => {
  // License cost and training hours are both 0, but Number of learners is empty.
  expectOnlyError(['', '0', '0', '40', '2'], 'learners', 'Enter the number of learners');
});
