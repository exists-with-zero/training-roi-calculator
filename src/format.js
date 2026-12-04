// Thousands separators and decimal padding for display (D-19).
//
// No rounding happens here: exact.js has already rounded the results, and the
// working must show exact amounts digit for digit (D-26). Intl and
// toLocaleString aren't used, so the output is the same whatever the
// browser's language setting (AC-04): comma for thousands, dot for decimals,
// hyphen-minus for negatives.

const PLAIN_DECIMAL = /^(-?)(\d+)(?:\.(\d+))?$/;

// formatNumber('40000', 2) → '40,000.00'; formatNumber('108.385', 2) → '108.385'
export function formatNumber(decimal, minDecimals = 0) {
  const match = typeof decimal === 'string' ? PLAIN_DECIMAL.exec(decimal) : null;
  if (!match) throw new TypeError(`Not a plain decimal string: ${String(decimal)}`);
  const [, sign, whole, fraction = ''] = match;

  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, ',');
  const decimals = fraction.padEnd(minDecimals, '0');
  // A value of zero never shows a minus sign (AC-03).
  const isZero = /^0+$/.test(whole + fraction);

  return `${isZero ? '' : sign}${grouped}${decimals ? `.${decimals}` : ''}`;
}
