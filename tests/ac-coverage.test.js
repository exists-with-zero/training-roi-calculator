// AC coverage check (D-43, D-38).
//
// Reads the criteria and story statuses from docs/user-stories.md, the
// decisions from CLAUDE.md, every test name in tests/ (tests/acceptance/
// included) and the checks in tests/manual-checks.md. Then it fails if:
//
// - a criterion of an Implemented story lacks what its Check type asks for:
//   a test whose name starts with its ID (Automated), a check headed with its
//   ID (Manual), or both (Both);
// - a test or check names a criterion of a story that isn't implemented, a
//   retired criterion, an AC ID that doesn't exist or a D- ID that isn't in
//   CLAUDE.md;
// - a test name doesn't start with an AC ID, a D- ID or "Catalog:", or is
//   built in a way this check can't read.
//
// Test names are read from the source, not from the runner's output, which
// differs between Node 22 and 24 (D-13).
//
// Like source-rules.test.js, each rule is first tried on a small bad sample,
// so a rule that passes everything can't hide here.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), 'utf8');

const CHECK_TYPES = ['Automated', 'Manual', 'Both', 'Not implemented'];
const STATUSES = ['Implemented', 'Not implemented'];

// ---------- Reading the specification ----------

// Criteria are written "- **AC-01 Title** (Automated)" in most stories and
// "**AC-07 Title** (Automated)" as a paragraph in S-2. Each belongs to the
// story heading above it. Those under "Criteria for every story" apply to
// every story, so they count as implemented (D-29).
function readCriteria(stories) {
  const criteria = new Map();
  const duplicates = [];
  let story = null;
  for (const line of stories.split('\n')) {
    let m;
    if ((m = /^### (S-\d+)\b/.exec(line))) {
      story = { id: m[1], status: null };
    } else if (/^## /.test(line)) {
      story = /^## Criteria for every story\b/.test(line) ? { id: 'Criteria for every story', status: 'Implemented' } : null;
    } else if ((m = /^\*\*Status:\*\* (.+?)\s*$/.exec(line)) && story) {
      story.status = m[1];
    } else if ((m = /^(?:- )?\*\*(AC-\d\d) [^*]+\*\* \(([^)]+)\)/.exec(line))) {
      if (criteria.has(m[1])) duplicates.push(m[1]);
      criteria.set(m[1], { id: m[1], check: m[2], story });
    }
  }
  const retired = new Set([...stories.matchAll(/\b(AC-\d\d) is retired\b/g)].map((m) => m[1]));
  return { criteria, duplicates, retired };
}

// Every AC ID written in bold anywhere, so the check notices a criterion
// whose line the parser above failed to read.
const boldCriteria = (stories) => new Set([...stories.matchAll(/\*\*(AC-\d\d) /g)].map((m) => m[1]));

// Decisions are written "- **D-01 Zero total cost.**" in CLAUDE.md.
const readDecisions = (claude) => new Set([...claude.matchAll(/\*\*(D-\d\d) /g)].map((m) => m[1]));

// ---------- Reading the tests and checks ----------

// A call that names a test or a group of tests: test(), it(), describe(),
// suite() and t.test(), with .skip, .only or .todo. Not the regex method
// /…/.test(), which has a dot before it.
const CALL = String.raw`(?<![.\w])(?:t\.test|test|it|describe|suite)(?:\.(?:skip|only|todo))?\(\s*`;

// Whole-line comments are left out, so a comment that mentions a call isn't
// read as one.
const code = (source) => source.replace(/^\s*\/\/.*$/gm, '');

// The names in a test file. Parts of a template literal written as ${…} are
// replaced by "…", so only the literal text is checked.
function readNames(source) {
  const literal = new RegExp(CALL + String.raw`(['"\x60])((?:\\.|(?!\1)[^\\])*)\1`, 'g');
  return [...code(source).matchAll(literal)].map((m) => m[2].replace(/\$\{[^}]*\}/g, '…'));
}

// Calls whose first argument isn't written out as a string, such as
// test(name, …). Their names can't be read, so they can't be checked.
function unreadableCalls(source) {
  return [...code(source).matchAll(new RegExp(CALL + String.raw`(?!['"\x60])(\S{0,20})`, 'g'))].map((m) => m[1]);
}

// A manual check is a heading that starts with its ID: "### AC-41 Labels".
const readChecks = (manual) => new Set([...manual.matchAll(/^#{2,4} ((?:AC|D)-\d\d)\b/gm)].map((m) => m[1]));

const mentions = (text) => [...text.matchAll(/\b(?:AC|D)-\d\d\b/g)].map((m) => m[0]);

// ---------- The rules ----------

function structureProblems({ criteria, duplicates }, inBold) {
  const out = duplicates.map((id) => `${id} is defined more than once`);
  for (const id of inBold) if (!criteria.has(id)) out.push(`${id} is in bold but its line can't be read as a criterion`);
  for (const { id, check, story } of criteria.values()) {
    if (!story) out.push(`${id} isn't under a story or "Criteria for every story"`);
    else if (!STATUSES.includes(story.status)) out.push(`${story.id} has no "**Status:** Implemented" or "**Status:** Not implemented" line`);
    else if (!CHECK_TYPES.includes(check)) out.push(`${id} has the unknown Check type "${check}"`);
    else if ((check === 'Not implemented') !== (story.status === 'Not implemented')) {
      out.push(`${id} has the Check type "${check}" but ${story.id} is ${story.status}`);
    }
  }
  return [...new Set(out)];
}

// What's wrong with an ID that a test or check names, or null if nothing is.
function idProblem(id, { criteria, retired }, decisions) {
  if (id.startsWith('D-')) return decisions.has(id) ? null : `${id} isn't a decision in CLAUDE.md`;
  if (retired.has(id)) return `${id} is retired (D-43)`;
  if (!criteria.has(id)) return `${id} isn't a criterion in docs/user-stories.md`;
  if (criteria.get(id).story?.status === 'Not implemented') return `${id} belongs to ${criteria.get(id).story.id}, which isn't implemented`;
  return null;
}

function nameProblems(files, spec, decisions) {
  const out = [];
  for (const { file, source } of files) {
    for (const call of unreadableCalls(source)) out.push(`${file}: a test name that isn't written as a string can't be checked: (${call}`);
    for (const name of readNames(source)) {
      if (!/^(?:AC-\d\d|D-\d\d|Catalog:)/.test(name)) out.push(`${file}: "${name}" doesn't start with an AC ID, a D- ID or "Catalog:"`);
      for (const id of new Set(mentions(name))) {
        const problem = idProblem(id, spec, decisions);
        if (problem) out.push(`${file}: "${name}" names ${problem}`);
      }
    }
  }
  return out;
}

function checkProblems(manual, spec, decisions) {
  const out = [];
  for (const id of new Set(mentions(manual))) {
    const problem = idProblem(id, spec, decisions);
    if (problem) out.push(`tests/manual-checks.md names ${problem}`);
  }
  return out;
}

function coverageProblems({ criteria }, files, checks) {
  const tested = new Set(files.flatMap(({ source }) => readNames(source)).map((name) => /^AC-\d\d/.exec(name)?.[0]).filter(Boolean));
  const out = [];
  for (const { id, check, story } of criteria.values()) {
    if (story?.status !== 'Implemented') continue;
    if ((check === 'Automated' || check === 'Both') && !tested.has(id)) out.push(`${id} (${check}) has no test whose name starts with ${id}`);
    if ((check === 'Manual' || check === 'Both') && !checks.has(id)) out.push(`${id} (${check}) has no check headed ${id} in tests/manual-checks.md`);
  }
  return out;
}

// ---------- The rules on bad samples ----------

// Sample test files spell the call with T, not the word itself, so this
// file's own scan doesn't read the samples as its tests.
const T = ['te', 'st'].join('');
const sampleFile = (...names) => ({ file: 'sample.test.js', source: names.map((n) => `${T}(${JSON.stringify(n)}, () => {});`).join('\n') });

const SAMPLE_STORIES = `
- **IDs.** AC-08 is retired.

### S-1 Built

**Status:** Implemented

- **AC-01 Needs a test** (Automated). Given …
- **AC-02 Needs a check** (Manual). Given …
- **AC-03 Needs both** (Both). Given …

### S-2 Not built

**Status:** Not implemented

- **AC-04 Planned** (Not implemented). Given …
- **AC-05 Claims a test** (Automated). Given …

### S-3 No status

- **AC-06 Orphan** (Automated). Given …

## Criteria for every story

**AC-07 Written as a paragraph** (Automated). Given …

- **AC-09 Typo in the Check type** (Automatic). Given …
- **AC-10 Not on its own line**, mentioned in passing in **AC-10 text** (Both)
`;

const SAMPLE_CLAUDE = '- **D-01 A decision.** Text.\n- **D-02 Another.** Text.';

test('D-43: the rules catch a criterion that the parser misses or whose Check type contradicts its story, in a bad sample', () => {
  const spec = readCriteria(SAMPLE_STORIES);
  assert.deepEqual([...spec.criteria.keys()], ['AC-01', 'AC-02', 'AC-03', 'AC-04', 'AC-05', 'AC-06', 'AC-07', 'AC-09']);
  assert.deepEqual([...spec.retired], ['AC-08']);
  assert.deepEqual(structureProblems(spec, boldCriteria(SAMPLE_STORIES)), [
    'AC-10 is in bold but its line can\'t be read as a criterion',
    'AC-05 has the Check type "Automated" but S-2 is Not implemented',
    'S-3 has no "**Status:** Implemented" or "**Status:** Not implemented" line',
    'AC-09 has the unknown Check type "Automatic"',
  ]);
  assert.deepEqual(structureProblems(readCriteria(SAMPLE_STORIES + '\n- **AC-01 Again** (Automated)'), new Set()), [
    'AC-01 is defined more than once',
    'AC-05 has the Check type "Automated" but S-2 is Not implemented',
    'S-3 has no "**Status:** Implemented" or "**Status:** Not implemented" line',
    'AC-09 has the unknown Check type "Automatic"',
  ]);
});

test('D-43: the rules catch a criterion without the test or check its Check type asks for, in a bad sample', () => {
  const spec = readCriteria(SAMPLE_STORIES);
  const files = [sampleFile('AC-03: has a test', 'Catalog: AC-02 in passing is not a test of it')];
  assert.deepEqual(coverageProblems(spec, files, readChecks('## AC-01 Not a test\n### Steps for AC-02')), [
    'AC-01 (Automated) has no test whose name starts with AC-01',
    'AC-02 (Manual) has no check headed AC-02 in tests/manual-checks.md',
    'AC-03 (Both) has no check headed AC-03 in tests/manual-checks.md',
    'AC-07 (Automated) has no test whose name starts with AC-07',
  ]);
  const covered = [sampleFile('AC-01: a', 'AC-03: b', 'AC-07: c', 'AC-09: d')];
  assert.deepEqual(coverageProblems(spec, covered, readChecks('### AC-02 Check\n#### AC-03 Check')), []);
});

test('D-43: the rules catch a test or check that names an unbuilt, retired or unknown criterion or decision, in a bad sample', () => {
  const spec = readCriteria(SAMPLE_STORIES);
  const decisions = readDecisions(SAMPLE_CLAUDE);
  const files = [sampleFile(
    'AC-04: tests a story that isn\'t built',
    'AC-08: tests a retired criterion',
    'AC-99: tests a criterion that doesn\'t exist',
    'D-03: tests a decision that doesn\'t exist',
    'AC-01: mentions AC-04 in passing',
    'D-02: a known decision, AC-01 and Catalog: all fine',
  )];
  assert.deepEqual(nameProblems(files, spec, decisions), [
    'sample.test.js: "AC-04: tests a story that isn\'t built" names AC-04 belongs to S-2, which isn\'t implemented',
    'sample.test.js: "AC-08: tests a retired criterion" names AC-08 is retired (D-43)',
    'sample.test.js: "AC-99: tests a criterion that doesn\'t exist" names AC-99 isn\'t a criterion in docs/user-stories.md',
    'sample.test.js: "D-03: tests a decision that doesn\'t exist" names D-03 isn\'t a decision in CLAUDE.md',
    'sample.test.js: "AC-01: mentions AC-04 in passing" names AC-04 belongs to S-2, which isn\'t implemented',
  ]);
  assert.deepEqual(checkProblems('### AC-01 Fine\n### AC-05 Planned\nSee D-01 and D-09, and AC-08.', spec, decisions), [
    'tests/manual-checks.md names AC-05 belongs to S-2, which isn\'t implemented',
    'tests/manual-checks.md names D-09 isn\'t a decision in CLAUDE.md',
    'tests/manual-checks.md names AC-08 is retired (D-43)',
  ]);
});

test('D-38: the rules catch a test name that starts with no ID, or that can\'t be read, in a bad sample', () => {
  const spec = readCriteria(SAMPLE_STORIES);
  const decisions = readDecisions(SAMPLE_CLAUDE);
  const files = [
    sampleFile('works out the total cost', 'catalog: lower case', ' AC-01: a space first', 'AC-1: one digit'),
    { file: 'loop.test.js', source: `for (const name of names) ${T}(name, () => {});\nconst ok = /x/.${T}('y');\n  // ${T}('a comment');\n${T}.skip(\`AC-01: \${w.id} and \${n}\`, () => {});` },
  ];
  assert.deepEqual(nameProblems(files, spec, decisions), [
    'sample.test.js: "works out the total cost" doesn\'t start with an AC ID, a D- ID or "Catalog:"',
    'sample.test.js: "catalog: lower case" doesn\'t start with an AC ID, a D- ID or "Catalog:"',
    'sample.test.js: " AC-01: a space first" doesn\'t start with an AC ID, a D- ID or "Catalog:"',
    'sample.test.js: "AC-1: one digit" doesn\'t start with an AC ID, a D- ID or "Catalog:"',
    'loop.test.js: a test name that isn\'t written as a string can\'t be checked: (name,',
  ]);
  assert.deepEqual(readNames(files[1].source), ['AC-01: … and …']);
});

// ---------- The rules on the real docs, tests and checks ----------

const STORIES = read('docs/user-stories.md');
const SPEC = readCriteria(STORIES);
const DECISIONS = readDecisions(read('CLAUDE.md'));
const MANUAL = read('tests/manual-checks.md');
const CHECKS = readChecks(MANUAL);
const FILES = readdirSync(new URL('tests/', ROOT), { recursive: true })
  .filter((path) => path.endsWith('.test.js'))
  .sort()
  .map((path) => ({ file: `tests/${path}`, source: read(`tests/${path}`) }));

test('D-43: every criterion in docs/user-stories.md is read, numbered without gaps apart from retired ones, and each Check type matches its story\'s Status', () => {
  assert.deepEqual(structureProblems(SPEC, boldCriteria(STORIES)), []);
  const numbers = [...SPEC.criteria.keys(), ...SPEC.retired].map((id) => Number(id.slice(3))).sort((a, b) => a - b);
  assert.deepEqual(numbers, Array.from({ length: numbers.length }, (_, i) => i + 1));
  assert.ok(SPEC.criteria.size >= 50, `only ${SPEC.criteria.size} criteria read`);
  assert.ok(DECISIONS.size >= 40, `only ${DECISIONS.size} decisions read`);
});

test('D-38: every test name in tests/ starts with an AC ID, a D- ID or "Catalog:", and is written so it can be read', () => {
  const problems = nameProblems(FILES, SPEC, DECISIONS).filter((p) => !/ names /.test(p));
  assert.deepEqual(problems, []);
});

test('D-43: no test or manual check names a criterion of a story that isn\'t implemented, a retired or unknown criterion, or a decision that isn\'t in CLAUDE.md', () => {
  const problems = [...nameProblems(FILES, SPEC, DECISIONS).filter((p) => / names /.test(p)), ...checkProblems(MANUAL, SPEC, DECISIONS)];
  assert.deepEqual(problems, []);
});

test('D-43: every criterion of an Implemented story has the test, manual check or both that its Check type asks for', (t) => {
  assert.deepEqual(coverageProblems(SPEC, FILES, CHECKS), []);
  const implemented = [...SPEC.criteria.values()].filter((c) => c.story.status === 'Implemented');
  const count = (type) => implemented.filter((c) => c.check === type).length;
  const names = FILES.flatMap(({ source }) => readNames(source)).length;
  t.diagnostic(`${implemented.length} criteria of Implemented stories: ${count('Automated')} Automated, ${count('Manual')} Manual, ${count('Both')} Both`);
  t.diagnostic(`${SPEC.criteria.size - implemented.length} criteria of stories not implemented, untested; retired: ${[...SPEC.retired].join(', ')}`);
  t.diagnostic(`${names} named tests in ${FILES.length} files; ${CHECKS.size} manual checks`);
});
