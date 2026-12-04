// Static checks on every file in src/ for rules in CLAUDE.md that a unit test
// can't see: exact maths only in exact.js (D-17), one number format
// everywhere (D-19), pure modules and a thin app.js (D-23), text written
// safely, nothing leaving the browser (AC-50, D-41), and the layout rules
// for motion and the sticky form (D-40, D-42).
//
// Each rule is first run on a deliberately bad sample, to show it catches
// what it is meant to catch, and then on the real files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { FIELDS } from '../src/validate.js';
import { CONTENT_SECURITY_POLICY } from '../scripts/serve.js';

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

// Every id app.js looks up with element('…'), and every id a page has.
const idsUsedBy = (source) => [...code(source).matchAll(/\belement\(\s*'([\w-]+)'\s*\)/g)].map((m) => m[1]);
const idsIn = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));

// String literals that look like wording: a word next to a space, such as
// "Results updated." or `${value} months`. Ids, tag names and event names
// have no spaces, so they pass. Wording belongs in the catalog (D-36).
function wording(source) {
  return [...code(source).matchAll(/(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g)]
    .map((m) => m[2].replace(/\$\{[^}]*\}/g, ''))
    .filter((text) => /[A-Za-z]{2,}\s|\s[A-Za-z]{2,}/.test(text));
}

// Chrome asks for this file when DevTools is open on a local page. The policy
// lets it through, and nothing else, so the console stays clear (D-41).
const DEVTOOLS_FILE = '/.well-known/appspecific/com.chrome.devtools.json';

// The policy the server sends, minus frame-ancestors, which a meta tag can't carry (D-40).
const META_CSP = [
  "default-src 'self'",
  `connect-src http://127.0.0.1:*${DEVTOOLS_FILE} http://localhost:*${DEVTOOLS_FILE}`,
  "img-src 'self' data:",
  "form-action 'none'",
  "base-uri 'none'",
];

const directives = (policy) => policy.split(';').map((d) => d.trim()).filter(Boolean);
const metaPolicy = (html) => /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(html);

// The sources in a policy's connect-src that could reach anything other than
// DevTools' file on this computer. A source ending in a file name allows only
// that file, whatever the query string; one ending in "/" would allow a whole
// folder (D-41).
function connectBeyondDevTools(policy) {
  const connect = directives(policy).find((d) => /^connect-src\s/.test(d));
  if (!connect) return ['no connect-src, so default-src applies'];
  const devToolsFile = /^http:\/\/(127\.0\.0\.1|localhost):(\*|\d+)\/\.well-known\/appspecific\/com\.chrome\.devtools\.json$/;
  return connect.split(/\s+/).slice(1).filter((source) => source !== "'none'" && !devToolsFile.test(source));
}

// The network rule reads index.html without its policy meta tag, whose one URL
// is checked by connectBeyondDevTools instead (D-41). Nothing else is skipped.
const withoutPolicy = (html) => html.replace(/<meta http-equiv="Content-Security-Policy" content="[^"]+">/, '');

// Selectors made sticky outside a media query for windows both wide enough for
// two columns and tall enough for the whole form (D-42). Anywhere else, a
// sticky form would cover the results on a phone or cut off its own buttons.
function stickyOutsideWideScreens(css) {
  const outside = [];
  const blocks = [];
  let text = '';
  for (const char of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (char === '{') {
      blocks.push(text.trim());
      text = '';
    } else if (char === ';' || char === '}') {
      const wide = blocks.some((b) => /^@media\b/.test(b) && /min-width:\s*56rem/.test(b) && /min-height:/.test(b));
      if (/\bposition\s*:\s*sticky\b/.test(text) && !wide) outside.push(blocks.at(-1));
      if (char === '}') blocks.pop();
      text = '';
    } else {
      text += char;
    }
  }
  return outside;
}

const NO_MOTION = [['transition', /\btransition\b/], ['animation', /\banimation\b/], ['@keyframes', /@keyframes\b/], ['smooth scrolling', /\bsmooth\b/]];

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

test('D-23: the rules catch wording, unknown ids and motion in a bad sample', () => {
  const sample = "a.textContent = 'Results updated.'; b.id = 'error-summary'; c.textContent = `${n} months`; d.className = `${x} ${y}`;";
  assert.deepEqual(wording(sample), ['Results updated.', ' months']);
  assert.deepEqual(idsUsedBy("element('nope'); element('yes');"), ['nope', 'yes']);
  assert.equal(idsIn('<p id="yes"></p>').has('nope'), false);
  assert.deepEqual(find('a { transition: color 1s; } @keyframes spin {}', NO_MOTION), ['transition', '@keyframes']);
});

test("D-41: the rules catch a connect-src that reaches beyond DevTools' file on this computer in a bad sample", () => {
  const beyond = (sources) => connectBeyondDevTools(`default-src 'self'; connect-src ${sources}`);
  assert.deepEqual(beyond("'self'"), ["'self'"]);
  assert.deepEqual(beyond('*'), ['*']);
  assert.deepEqual(beyond('http://127.0.0.1:*/'), ['http://127.0.0.1:*/'], 'a folder allows every file in it');
  assert.deepEqual(beyond(`http://127.0.0.1:*${DEVTOOLS_FILE}/`), [`http://127.0.0.1:*${DEVTOOLS_FILE}/`]);
  assert.deepEqual(beyond(`https://example.com${DEVTOOLS_FILE}`), [`https://example.com${DEVTOOLS_FILE}`], 'another machine');
  assert.deepEqual(beyond(`*:*${DEVTOOLS_FILE}`), [`*:*${DEVTOOLS_FILE}`], 'any machine');
  assert.deepEqual(beyond(`http://127.0.0.1:*${DEVTOOLS_FILE} http://localhost:8080${DEVTOOLS_FILE}`), []);
  assert.deepEqual(connectBeyondDevTools("default-src 'self'"), ['no connect-src, so default-src applies']);
  // The network rule skips the policy meta tag, and only that.
  const page = `<meta http-equiv="Content-Security-Policy" content="connect-src http://127.0.0.1:*${DEVTOOLS_FILE}">`;
  assert.deepEqual(find(withoutPolicy(page), NETWORK, RAW), []);
  assert.deepEqual(find(withoutPolicy(`${page}<img src="http://example.com/x.png">`), NETWORK, RAW), ['an http(s) URL']);
});

test('D-42: the rule catches a sticky form outside the wide-screen media query in a bad sample', () => {
  assert.deepEqual(stickyOutsideWideScreens('.form { top: 0; position: sticky }'), ['.form'], 'every window');
  assert.deepEqual(stickyOutsideWideScreens('@media (min-width: 56rem) { .form { position: sticky; } }'), ['.form'], 'any height');
  assert.deepEqual(stickyOutsideWideScreens('@media (min-height: 39rem) { .form { position: sticky; } }'), ['.form'], 'any width');
  assert.deepEqual(stickyOutsideWideScreens('@media (min-width: 56rem) and (min-height: 39rem) { .form { position: sticky; top: 1rem; } }'), []);
  assert.deepEqual(stickyOutsideWideScreens('/* .form { position: sticky } */ .form { position: static; }'), [], 'comments are ignored');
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
  for (const [name, source] of Object.entries(files)) {
    const scanned = name === 'index.html' ? withoutPolicy(source) : source;
    assert.deepEqual(find(scanned, NETWORK, RAW), [], `src/${name}`);
  }
});

test('AC-50: no source file stores anything in the browser', () => {
  for (const [name, source] of Object.entries(files)) assert.deepEqual(find(source, STORAGE, RAW), [], `src/${name}`);
});

test('D-23: app.js holds no user-facing text: every word on screen comes from the screen model', () => {
  assert.deepEqual(wording(files['app.js']), []);
});

test('D-23: every element id app.js uses exists in index.html', () => {
  const ids = idsIn(files['index.html']);
  const used = idsUsedBy(files['app.js']);
  assert.ok(used.length >= 10, `app.js looks up only ${used.length} ids by name`);
  for (const id of used) assert.ok(ids.has(id), `#${id} is not in index.html`);
  for (const { key } of FIELDS) {
    for (const id of [key, `${key}-field`, `${key}-label`, `${key}-hint`, `${key}-error`]) {
      assert.ok(ids.has(id), `#${id} is not in index.html`);
    }
  }
});

test('AC-50: index.html loads only styles.css and app.js, with no inline script', () => {
  const html = files['index.html'];
  const loads = [...html.matchAll(/\s(?:src|href)="([^"]*)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(loads, ['app.js', 'data:,', 'styles.css']);
  const scriptTags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].map((m) => [m[1].trim(), m[2].trim()]);
  assert.deepEqual(scriptTags, [['type="module" src="app.js"', '']]);
});

test('AC-50: index.html repeats the Content-Security-Policy in a meta tag, before anything it loads', () => {
  const html = files['index.html'];
  const meta = metaPolicy(html);
  assert.ok(meta, 'index.html has no Content-Security-Policy meta tag');
  assert.deepEqual(directives(meta[1]), META_CSP);
  assert.ok(meta.index < html.search(/<(link|script)\b/), 'the meta tag must come before any link or script');
});

test("D-40: the server's Content-Security-Policy header is the meta tag's policy plus frame-ancestors 'none'", () => {
  assert.deepEqual(directives(CONTENT_SECURITY_POLICY), [...META_CSP, "frame-ancestors 'none'"]);
});

test("D-41: the page can connect to nothing but Chrome DevTools' own file on this computer, in the meta tag and the server's header", () => {
  assert.deepEqual(connectBeyondDevTools(metaPolicy(files['index.html'])[1]), []);
  assert.deepEqual(connectBeyondDevTools(CONTENT_SECURITY_POLICY), []);
});

test('D-40: styles.css has no animations or transitions', () => {
  assert.deepEqual(find(files['styles.css'], NO_MOTION), []);
});

test('D-42: the form stays in view on wide, tall windows only', () => {
  const css = files['styles.css'];
  assert.match(css, /\.form\s*\{[^}]*position:\s*sticky/, 'the form should be sticky in the two-column layout');
  assert.deepEqual(stickyOutsideWideScreens(css), []);
});
