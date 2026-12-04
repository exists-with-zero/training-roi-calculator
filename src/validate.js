// Checks the five raw input texts against the limits (D-05) and the accepted
// formats (D-06). Returns plain decimal strings ('1500', '0.5') or message
// IDs ('M-04'); the wording is in text.js.
//
// Text is read character by character, never with parseFloat or Number, so
// "Infinity", "0x10" and "1e3" are never quietly read as numbers (AC-15, AC-20).
// Values are compared by exact.js, so a 1 followed by 999 zeros is just a
// very large number, not Infinity (AC-22).

import { compare, totalCost } from './exact.js';

// The only place the limits live. Each value has at most 2 decimal places,
// so "more than 0" for the hourly cost is the same as "at least 0.01".
// belowMin is the message for a value under the minimum. The other fields
// have a minimum of 0, and anything below that is caught as negative (M-03).
export const FIELDS = [
  { key: 'learners', whole: true, min: '1', max: '100000', belowMin: 'M-08' },
  { key: 'licenseCost', whole: false, min: '0', max: '100000' },
  { key: 'trainingHours', whole: false, min: '0', max: '1000' },
  { key: 'hourlyCost', whole: false, min: '0.01', max: '1000', belowMin: 'M-09' },
  { key: 'hoursSaved', whole: false, min: '0', max: '160' },
];

const CURRENCY_SYMBOL = /\p{Sc}/u; // $ £ € ¥ ₹ and every other currency symbol
const STARTS_WITH_MINUS = /^[-−]/; // hyphen-minus or the true minus sign
const DIGITS_AND_ONE_DOT = /^(\d*)(?:\.(\d*))?$/;

// Digits with at most one dot, and at least one digit: "12", "12.5", ".5", "5.".
function plainNumber(text) {
  const match = DIGITS_AND_ONE_DOT.exec(text);
  return match && (match[1] !== '' || match[2]) ? match : null;
}

// True when every comma is a thousands separator, as in "1,500" or "12,345.67".
// The first group can't start with 0: "0,750" is a decimal comma, not 750 (AC-14).
function commasAreThousandsSeparators(text) {
  const dot = text.indexOf('.');
  const wholePart = dot === -1 ? text : text.slice(0, dot);
  const afterDot = dot === -1 ? '' : text.slice(dot);
  return !afterDot.includes(',') && /^[1-9]\d{0,2}(,\d{3})+$/.test(wholePart);
}

// Checks one field. The first message in the catalog that applies wins,
// top to bottom (M-01 to M-10).
export function validateField(key, text) {
  const field = FIELDS.find((f) => f.key === key);
  if (!field) throw new Error(`Unknown field: ${key}`);
  const notANumber = field.whole ? 'M-06' : 'M-05';
  const typed = typeof text === 'string' ? text.trim() : '';

  if (typed === '') return { error: 'M-01' };
  if (CURRENCY_SYMBOL.test(typed)) return { error: 'M-02' };
  if (STARTS_WITH_MINUS.test(typed)) return { error: 'M-03' };
  // A comma that isn't a thousands separator. "Use a dot for decimals" is the
  // right advice only when the commas are the only problem, as in "12,5".
  // Text like "abc,def" isn't a number at all, so it gets M-05 (D-35).
  // In learners, "use a dot" would only lead to the whole-number message next (D-06).
  if (typed.includes(',') && !commasAreThousandsSeparators(typed)) {
    if (field.whole) return { error: 'M-06' };
    return { error: plainNumber(typed.replaceAll(',', '')) ? 'M-04' : 'M-05' };
  }

  const match = plainNumber(typed.replaceAll(',', ''));
  if (!match) return { error: notANumber };

  // Tidy the number up: "007" → "7", ".5" → "0.5", "12.340" → "12.34", "5." → "5".
  // Trailing zeros don't count as decimal places (AC-21).
  const whole = match[1].replace(/^0+(?=\d)/, '') || '0';
  const fraction = (match[2] ?? '').replace(/0+$/, '');
  if (field.whole && fraction !== '') return { error: 'M-06' };
  if (fraction.length > 2) return { error: 'M-07' };
  const value = fraction ? `${whole}.${fraction}` : whole;

  if (field.belowMin && compare(value, field.min) < 0) return { error: field.belowMin };
  if (compare(value, field.max) > 0) return { error: 'M-10' };
  return { value };
}

// Checks all five fields. Returns { values } when every field passes, or
// { errors } with one message ID per field that failed.
export function validateAll(texts) {
  const values = {};
  const errors = {};
  for (const field of FIELDS) {
    const result = validateField(field.key, texts?.[field.key]);
    if ('error' in result) errors[field.key] = result.error;
    else values[field.key] = result.value;
  }
  if (Object.keys(errors).length > 0) return { errors };

  // Only once all five pass: a total cost that would show as 0.00 is blocked.
  // At exactly 0 there's no ROI or payback at all, and a tiny cost such as
  // 0.0001 would show "0.00" beside an ROI of 1,100% (D-33). The message goes
  // under License cost, the first field that can fix it (D-01).
  if (compare(totalCost(values).rounded, '0') === 0) {
    return { errors: { licenseCost: 'M-11' } };
  }
  return { values };
}
