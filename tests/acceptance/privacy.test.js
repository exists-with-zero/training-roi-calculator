// AC-50 "Private": the screen logic makes no network requests and stores nothing in the browser.
// The browser half of AC-50 is a manual check; server.test.js checks the Content-Security-Policy.
// Written by the independent QA tester from docs/ and CLAUDE.md only, never from src/.
//
// Every network and storage global is replaced with a trap BEFORE the app's modules load, so
// anything the modules touch, at load time or while handling events, is recorded.
// node --test runs each test file in its own process, so the traps don't reach any other file.

import { test, after } from 'node:test';
import assert from 'node:assert/strict';

const touched = [];
const notTrapped = [];
const saved = new Map();

function trapFunction(name) {
  return function trapped() {
    touched.push(`${name}()`);
    throw new Error(`${name} must not be used`);
  };
}
function trapObject(name) {
  return new Proxy({}, {
    get(_target, prop) { touched.push(`${name}.${String(prop)}`); return undefined; },
    set(_target, prop) { touched.push(`${name}.${String(prop)} =`); return true; },
    has(_target, prop) { touched.push(`${String(prop)} in ${name}`); return false; },
  });
}

const TRAPS = {
  fetch: trapFunction('fetch'),
  XMLHttpRequest: trapFunction('XMLHttpRequest'),
  WebSocket: trapFunction('WebSocket'),
  EventSource: trapFunction('EventSource'),
  localStorage: trapObject('localStorage'),
  sessionStorage: trapObject('sessionStorage'),
  indexedDB: trapObject('indexedDB'),
  caches: trapObject('caches'),
  document: trapObject('document'),
  navigator: trapObject('navigator'),
};

for (const [name, value] of Object.entries(TRAPS)) {
  saved.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  try {
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true, enumerable: false });
  } catch {
    notTrapped.push(name);
  }
}

after(() => {
  for (const [name, descriptor] of saved) {
    try {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    } catch {
      // Nothing to restore in this process after the last test.
    }
  }
});

const loadedAt = touched.length;
const { initialState, update, view } = await import('../../src/view.js');
const touchedWhileLoading = touched.slice(loadedAt);

const KEYS = ['learners', 'licenseCost', 'trainingHours', 'hourlyCost', 'hoursSaved'];

function run(state, events) {
  let s = state;
  for (const event of events) {
    s = update(s, event);
    view(s);
  }
  return s;
}
const typing = (texts) => KEYS.map((field, i) => ({ type: 'input', field, text: texts[i] }));
const CALC = { type: 'calculate' };
const CLEAR = { type: 'clear' };

test('AC-50: loading the screen logic touches no network, cookie or storage API', (t) => {
  if (notTrapped.length > 0) t.diagnostic(`could not trap: ${notTrapped.join(', ')}`);
  assert.deepEqual(touchedWhileLoading, []);
});

test('AC-50: a whole session (results, warning, change, errors, M-11, Clear all) touches no network, cookie or storage API', (t) => {
  if (notTrapped.length > 0) t.diagnostic(`could not trap: ${notTrapped.join(', ')}`);
  const before = touched.length;
  let state = initialState();
  view(state);
  state = run(state, [...typing(['50', '400', '10', '40', '2']), CALC]);
  state = run(state, [{ type: 'input', field: 'licenseCost', text: '600' }, CALC]);
  state = run(state, [{ type: 'input', field: 'hoursSaved', text: '0' }, CALC]);
  state = run(state, [...typing(['', '£400', '-5', '0', '12,5']), CALC]);
  state = run(state, [...typing(['1', '0', '0.01', '0.01', '0.01']), CALC]);
  state = run(state, [CLEAR, CALC, CLEAR]);
  state = run(state, [...typing(['2', '29.45', '0.75', '32.99', '0.75']), CALC]);
  assert.ok(view(state).results, 'the session ends with results');
  assert.deepEqual(touched.slice(before), []);
});
