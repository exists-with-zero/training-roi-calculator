// Tests for src/format.js. Expected values come from AC-03, AC-04 and AC-29
// in docs/user-stories.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { formatNumber } from '../src/format.js';

test('AC-03: amounts have commas between thousands and exactly 2 decimal places', () => {
  assert.equal(formatNumber('40000.00', 2), '40,000.00');
  assert.equal(formatNumber('0.01', 2), '0.01');
  assert.equal(formatNumber('110000000000.00', 2), '110,000,000,000.00');
  assert.equal(formatNumber('999.99', 2), '999.99');
  assert.equal(formatNumber('1000.00', 2), '1,000.00');
});

test('AC-03: a whole amount is padded to 2 decimal places', () => {
  assert.equal(formatNumber('40000', 2), '40,000.00');
  assert.equal(formatNumber('144', 2), '144.00');
  assert.equal(formatNumber('0', 2), '0.00');
  assert.equal(formatNumber('275.4', 2), '275.40');
});

test('AC-03: ROI and payback have 1 decimal place and commas between thousands', () => {
  assert.equal(formatNumber('20.0', 1), '20.0');
  assert.equal(formatNumber('1746.2', 1), '1,746.2');
  assert.equal(formatNumber('19199900.0', 1), '19,199,900.0');
  assert.equal(formatNumber('12.5', 1), '12.5');
});

test('AC-03: negative values start with a hyphen-minus and never use brackets', () => {
  const net = formatNumber('-2000.00', 2);
  assert.equal(net, '-2,000.00');
  assert.equal(net.charCodeAt(0), 0x2d, 'hyphen-minus, not U+2212');
  assert.equal(formatNumber('-4.0', 1), '-4.0');
  assert.equal(formatNumber('-110000000000.00', 2), '-110,000,000,000.00');
  assert.equal(formatNumber('-0.50', 2), '-0.50');
});

test('AC-03: zero never shows a minus sign', () => {
  assert.equal(formatNumber('-0.0', 1), '0.0');
  assert.equal(formatNumber('-0.00', 2), '0.00');
  assert.equal(formatNumber('-0', 2), '0.00');
});

test('AC-29: exact amounts keep every digit and are never rounded here', () => {
  assert.equal(formatNumber('108.385', 2), '108.385');
  assert.equal(formatNumber('1234.5678', 2), '1,234.5678');
  assert.equal(formatNumber('-485.435', 2), '-485.435');
});

test('AC-29: entered values without trailing zeros get commas only', () => {
  assert.equal(formatNumber('50', 0), '50');
  assert.equal(formatNumber('0.75', 0), '0.75');
  assert.equal(formatNumber('1500', 0), '1,500');
  assert.equal(formatNumber('100000', 0), '100,000');
  assert.equal(formatNumber('1000', 0), '1,000');
  assert.equal(formatNumber('999', 0), '999');
});

test('AC-04: the output is the same when the default locale is German', () => {
  // Node takes its default locale from the environment when it starts, so the
  // check runs in a separate process started with a German locale.
  const moduleUrl = new URL('../src/format.js', import.meta.url).href;
  const script = `
    const { formatNumber } = await import(${JSON.stringify(moduleUrl)});
    console.log(JSON.stringify({
      localeCheck: (40000.5).toLocaleString(),
      amount: formatNumber('40000.00', 2),
      negative: formatNumber('-2000.00', 2),
      roi: formatNumber('1746.2', 1),
    }));`;
  const output = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    env: { ...process.env, LANG: 'de_DE.UTF-8', LC_ALL: 'de_DE.UTF-8' },
    encoding: 'utf8',
  });
  const result = JSON.parse(output);
  // If this first check fails, the child didn't switch to German, and the
  // rest of the test would prove nothing.
  assert.equal(result.localeCheck, '40.000,5', 'the child process is really using a German locale');
  assert.equal(result.amount, '40,000.00');
  assert.equal(result.negative, '-2,000.00');
  assert.equal(result.roi, '1,746.2');
});

test('D-19: formatNumber rejects anything that is not a plain decimal string, with a TypeError', () => {
  for (const bad of ['', 'abc', '1e3', '1,000', '12,5', 'NaN', 'Infinity', ' 5', null, undefined, 5]) {
    assert.throws(() => formatNumber(bad, 2), TypeError, `formatNumber(${String(bad)})`);
  }
});
