// Static checks on every file in src/ for rules in CLAUDE.md that a unit test
// can't see: exact maths only in exact.js (D-17), one number format
// everywhere (D-19), pure modules and a thin app.js (D-23), text written
// safely, and nothing leaving the browser (AC-50).
//
// Each rule is first run on a deliberately bad sample, to show it catches
// what it is meant to catch, and then on the real files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const SRC = new URL('../src/', import.meta.url);
const files = Object.fromEntries(
  readdirSync(SRC).filter((name) => /\.(js|html|css)$/.test(name)).map((name) => [name, readFileSync(new URL(name, SRC), 'utf8')]),
);
const scripts = Object.entries(files).filter(([name]) => name.endsWith('.js'));

const PURE_MODULES = ['exact.js', 'validate.js', 'format.js', 'text.js', 'view.js'];

// Allowed imports, from docs/architecture.md. Anything else is a violation.
const ALLOWED_IMPORTS = {
  'exact.js': [],
  'format.js': [],
  'text.js': [],
  'validate.js': ['./exact.js'],
  'view.js': ['./validate.js', './exact.js', './format.js', './text.js'],
  'app.js': ['./view.js'],
};

// Comments are dropped so that explaining a rule in a comment doesn't break it.
// The network and storage checks keep them: stripping "//" comments would also
// strip a protocol-relative URL such as "//cdn.example.com", and for a privacy
// rule it's safer to be strict.
const code = (source) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');

function find(source, patterns, { keepComments = false } = {}) {
  const text = keepComments ? source : code(source);
  return patterns.filter(([, re]) => re.test(text)).map(([label]) => label);
}
const RAW = { keepComments: true };

const BIGINT = [['BigInt', /\bBigInt\b/], ['a BigInt literal', /\b\d+n\b/]];

const NUMBER_PARSING_AND_LOCALE = [
  ['parseFloat', /\bparseFloat\b/],
  ['parseInt', /\bparseInt\b/],
  ['Number()', /\bNumber\s*\(/],
  ['Number.parse…', /\bNumber\.parse/],
  ['toFixed', /\.toFixed\b/],
  ['toPrecision', /\.toPrecision\b/],
  ['Intl', /\bIntl\b/],
  ['toLocaleString', /\.toLocale\w*String\b/],
];

const UNSAFE_HTML = [
  ['innerHTML', /\binnerHTML\b/],
  ['outerHTML', /\bouterHTML\b/],
  ['insertAdjacentHTML', /\binsertAdjacentHTML\b/],
  ['document.write', /\bdocument\.write/],
];

const NETWORK = [
  ['fetch', /\bfetch\s*\(/],
  ['XMLHttpRequest', /\bXMLHttpRequest\b/],
  ['WebSocket', /\bWebSocket\b/],
  ['EventSource', /\bEventSource\b/],
  ['sendBeacon', /\bsendBeacon\b/],
  ['an http(s) URL', /https?:\/\//],
  ['a protocol-relative URL', /["'(]\/\/[\w.-]/],
  ['@import', /@import\b/],
  ['@font-face', /@font-face\b/],
];

const STORAGE = [
  ['localStorage', /\blocalStorage\b/],
  ['sessionStorage', /\bsessionStorage\b/],
  ['indexedDB', /\bindexedDB\b/],
  ['cookies', /\bcookie\b/i],
  ['caches', /\bcaches\b/],
];

const NOT_PURE = [
  ['document', /\bdocument\b/],
  ['window', /\bwindow\b/],
  ['globalThis', /\bglobalThis\b/],
  ['navigator', /\bnavigator\b/],
  ['console', /\bconsole\b/],
  ['Date', /\bDate\b/],
  ['Math.random', /\bMath\.random\b/],
  ['timers', /\bset(Timeout|Interval)\b/],
  ['process', /\bprocess\b/],
];

function importsOf(source) {
  return [...code(source).matchAll(/^\s*import\b[^'"]*['"]([^'"]+)['"]/gm)].map((m) => m[1]);
}

function importViolations(name, source) {
  const allowed = ALLOWED_IMPORTS[name] ?? [];
  const bad = importsOf(source).filter((path) => !allowed.includes(path));
  if (/\bimport\s*\(/.test(code(source))) bad.push('dynamic import()');
  if (/\brequire\s*\(/.test(code(source))) bad.push('require()');
  return bad;
}

// ---------- The rules catch what they should ----------

test('D-17: the rules catch BigInt, number parsing and locale formatting in a bad sample', () => {
  const sample = 'const x = 10n * BigInt(y); const z = parseFloat(t) + Number(u); n.toLocaleString(); new Intl.NumberFormat();';
  assert.deepEqual(find(sample, BIGINT), ['BigInt', 'a BigInt literal']);
  assert.deepEqual(find(sample, NUMBER_PARSING_AND_LOCALE), ['parseFloat', 'Number()', 'Intl', 'toLocaleString']);
  assert.deepEqual(find('// BigInt lives in exact.js\nconst a = 1;', BIGINT), [], 'comments are ignored');
});

test('AC-50: the rules catch network requests and browser storage in a bad sample', () => {
  const sample = "fetch('/x'); localStorage.setItem('a', 1); document.cookie = 'a'; const f = 'https://fonts.example.com';";
  assert.deepEqual(find(sample, NETWORK, RAW), ['fetch', 'an http(s) URL']);
  assert.deepEqual(find(sample, STORAGE, RAW), ['localStorage', 'cookies']);
  assert.deepEqual(find('@import url("//cdn.example.com/a.css");', NETWORK, RAW), ['a protocol-relative URL', '@import']);
  assert.deepEqual(find('const css = "//cdn.example.com/a.css";', NETWORK, RAW), ['a protocol-relative URL']);
});

test('D-23: the rules catch unsafe HTML, side effects and wrong imports in a bad sample', () => {
  assert.deepEqual(find('el.innerHTML = text;', UNSAFE_HTML), ['innerHTML']);
  assert.deepEqual(find('console.log(new Date(), window.x);', NOT_PURE), ['window', 'console', 'Date']);
  assert.deepEqual(importViolations('format.js', "import { x } from './view.js';"), ['./view.js']);
  assert.deepEqual(importViolations('view.js', "import { a } from 'https://cdn.example.com/a.js';"), ['https://cdn.example.com/a.js']);
});

// ---------- The real files ----------

test('D-23: the five pure modules exist', () => {
  for (const name of PURE_MODULES) assert.ok(name in files, `src/${name} is missing`);
});

test('D-17: BigInt appears only in exact.js', () => {
  assert.ok(find(files['exact.js'], BIGINT).length > 0, 'exact.js should use BigInt');
  for (const [name, source] of scripts) {
    if (name !== 'exact.js') assert.deepEqual(find(source, BIGINT), [], `src/${name}`);
  }
});

test('D-17: no file parses numbers with parseFloat or Number, or formats them with the browser locale (D-19)', () => {
  for (const [name, source] of scripts) assert.deepEqual(find(source, NUMBER_PARSING_AND_LOCALE), [], `src/${name}`);
});

test('D-23: text is never written into the page as HTML', () => {
  for (const [name, source] of scripts) assert.deepEqual(find(source, UNSAFE_HTML), [], `src/${name}`);
});

test('D-23: the pure modules touch no page, browser, clock or randomness', () => {
  for (const name of PURE_MODULES) assert.deepEqual(find(files[name], NOT_PURE), [], `src/${name}`);
});

test('D-23: imports go one way only, as in docs/architecture.md', () => {
  for (const [name, source] of scripts) {
    assert.ok(name in ALLOWED_IMPORTS, `src/${name} is not in docs/architecture.md`);
    assert.deepEqual(importViolations(name, source), [], `src/${name}`);
  }
  assert.match(
    code(files['validate.js']),
    /import\s*\{\s*compare\s*,\s*totalCost\s*\}\s*from\s*'\.\/exact\.js'/,
    'validate.js imports only compare and totalCost',
  );
});

test('AC-50: no source file makes a network request or loads anything from another site', () => {
  for (const [name, source] of Object.entries(files)) assert.deepEqual(find(source, NETWORK, RAW), [], `src/${name}`);
});

test('AC-50: no source file stores anything in the browser', () => {
  for (const [name, source] of Object.entries(files)) assert.deepEqual(find(source, STORAGE, RAW), [], `src/${name}`);
});
