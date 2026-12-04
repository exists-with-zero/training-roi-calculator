// Exact decimal maths for the five formulas (D-16, D-17).
//
// Why BigInt: plain JavaScript numbers can't hold most decimals exactly.
// W-3's total cost is exactly 108.385, but floating-point maths gives
// 108.38499999999999 and shows a cent short. Every input has at most two
// decimal places, so here each input becomes a whole number of hundredths,
// and the amounts come out as exact whole numbers of ten-thousandths.
//
// This is the only module that uses BigInt. Values come in and go out as
// plain decimal strings ('1500', '108.385'), never as JavaScript numbers.

const PLAIN_DECIMAL = /^(-?)(\d+)(?:\.(\d+))?$/;

// '12.5' → { units: 125n, places: 1 }
function parse(text) {
  const match = typeof text === 'string' ? PLAIN_DECIMAL.exec(text) : null;
  if (!match) throw new TypeError(`Not a plain decimal string: ${String(text)}`);
  const [, sign, whole, fraction = ''] = match;
  const units = BigInt(whole + fraction);
  return { units: sign ? -units : units, places: fraction.length };
}

// Returns -1, 0 or 1. validate.js uses this to check limits, so it has to
// work for any length of input, such as a 1 followed by 999 zeros (AC-22).
export function compare(a, b) {
  const x = parse(a);
  const y = parse(b);
  // Line both values up to the same number of decimal places before comparing.
  const places = Math.max(x.places, y.places);
  const xs = x.units * 10n ** BigInt(places - x.places);
  const ys = y.units * 10n ** BigInt(places - y.places);
  return xs < ys ? -1 : xs > ys ? 1 : 0;
}

// An input as a whole number of hundredths: '29.45' → 2945n.
// validate.js only ever passes values like these; anything else is a bug.
function hundredths(text) {
  const { units, places } = parse(text);
  if (units < 0n || places > 2) throw new TypeError(`Not a valid input: ${text}`);
  return units * 10n ** BigInt(2 - places);
}

function wholeNumber(text) {
  const { units, places } = parse(text);
  if (units < 0n || places > 0) throw new TypeError(`Not a whole number of learners: ${text}`);
  return units;
}

// numerator ÷ denominator, rounded half away from zero (D-16), as Excel's
// ROUND does. The denominator is always positive here.
function divideAndRound(numerator, denominator) {
  const negative = numerator < 0n;
  const size = negative ? -numerator : numerator;
  // Adding half the denominator before dividing rounds halves up. BigInt
  // division then drops the remainder, which for positive values is floor.
  const rounded = (2n * size + denominator) / (2n * denominator);
  return negative ? -rounded : rounded;
}

// 12345n with 2 places → '123.45'. BigInt has no -0, so a value that rounds
// to zero never gets a minus sign (AC-03).
function toDecimal(units, places) {
  const sign = units < 0n ? '-' : '';
  const digits = (units < 0n ? -units : units).toString().padStart(places + 1, '0');
  if (places === 0) return sign + digits;
  return `${sign}${digits.slice(0, -places)}.${digits.slice(-places)}`;
}

function withoutTrailingZeros(text) {
  return text.includes('.') ? text.replace(/\.?0+$/, '') : text;
}

// An amount in ten-thousandths → its exact value and its value rounded to cents.
function amount(tenThousandths) {
  return {
    exact: withoutTrailingZeros(toDecimal(tenThousandths, 4)),
    rounded: toDecimal(divideAndRound(tenThousandths, 100n), 2),
  };
}

// The five decimal strings from validate.js, as whole learners and hundredths.
function inputs(values) {
  return {
    learners: wholeNumber(values.learners),
    license: hundredths(values.licenseCost),
    training: hundredths(values.trainingHours),
    hourly: hundredths(values.hourlyCost),
    saved: hundredths(values.hoursSaved),
  };
}

// Total cost = (license cost + training hours × hourly cost) × learners, in
// ten-thousandths. Hundredths × hundredths gives ten-thousandths, so license
// is scaled up by 100 to match training × hourly before they're added.
function costOf({ learners, license, training, hourly }) {
  return (license * 100n + training * hourly) * learners;
}

// Total cost on its own. validate.js uses it to block a total cost that would
// show as 0.00 (M-11, D-33).
export function totalCost(values) {
  return amount(costOf(inputs(values)));
}

// Takes the five decimal strings from validate.js. See docs/architecture.md.
export function calculate(values) {
  const input = inputs(values);
  const { learners, hourly, saved } = input;

  const cost = costOf(input);
  // Annual benefit = hours saved × 12 × hourly cost × learners
  const benefit = saved * 12n * hourly * learners;
  // Net benefit = annual benefit − total cost
  const net = benefit - cost;

  // validate.js never passes a total cost that would show as 0.00 (D-33), so
  // through the app this can't happen. It also stops ROI dividing by 0.
  if (divideAndRound(cost, 100n) === 0n) {
    throw new RangeError('Total cost would show as 0.00, so there are no results to give (M-11)');
  }

  // ROI % = net ÷ cost × 100. Counting in tenths of a percent (× 10 more)
  // lets one integer division round it to 1 decimal place.
  const roiTenths = divideAndRound(net * 1000n, cost);

  // Payback = cost ÷ (benefit ÷ 12) = 12 × cost ÷ benefit, in tenths of a month.
  // With no benefit there is no payback (W-8).
  const paybackTenths = benefit === 0n ? null : divideAndRound(120n * cost, benefit);

  return {
    totalCost: amount(cost),
    annualBenefit: amount(benefit),
    netBenefit: amount(net),
    roi: toDecimal(roiTenths, 1),
    payback: paybackTenths === null ? null : toDecimal(paybackTenths, 1),
    // Drives the warning (D-25), even when net benefit shows as 0.00 (D-34).
    netIsNegative: net < 0n,
    // Drives the payback note (D-20). Payback is over 12 months exactly when
    // cost is more than benefit, but only if there is a payback at all:
    // W-8 has cost above benefit and no payback, and gets no note.
    paybackOver12: benefit > 0n && cost > benefit,
  };
}
