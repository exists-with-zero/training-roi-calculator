# Architecture

How the calculator is split into files, what each one does, and how each is tested. Decisions (D-xx) are in `CLAUDE.md`. Acceptance criteria (AC-xx), worked examples (W-xx) and all wording (M-xx, N-xx, A-x) are in `user-stories.md`.

## Principles

1. **Every rule lives in a pure module that Node can test without a browser.** `app.js` only connects the page to those modules (D-23).
2. **Numbers pass between modules as decimal strings** ("1500", "108.385"), never as JavaScript numbers. BigInt exists only inside `exact.js` (D-17).
3. **Every user-facing word lives in `text.js`.** Other modules pass IDs such as "M-04".
4. **One flag per decision.** Each thing the screen shows or hides depends on its own flag, never on a flag shared with something else (see "The W-8 trap" below).

## Files in src/

| File | Does | Doesn't |
|---|---|---|
| `text.js` | All wording: labels, hints, M-01 to M-12, N-01 to N-30, A-1 to A-6 | Any logic beyond filling in placeholders such as {Label} and {value} |
| `validate.js` | Checks the five raw texts against D-05 and D-06. Returns clean decimal strings, or one message ID per field, including M-11 | Wording, arithmetic (it asks `exact.js` to compare and for the total cost), the page |
| `exact.js` | The five formulas, exactly, with BigInt. Rounding half away from zero (D-16). Comparing two values | Reading user text, commas, wording, the page |
| `format.js` | Thousands separators and decimal padding: "40000.00" → "40,000.00" | Rounding, wording, `Intl` or the browser's locale |
| `view.js` | State changes (typing, Calculate, Clear all) and the screen model: every text, value, visibility flag and announcement | The page, arithmetic |
| `app.js` | Listens for events, calls `update` and `view`, writes the screen model into the page, moves focus, and scrolls new results into view on a narrow screen (D-39) | Any rule or wording |
| `index.html` | Empty structure with ids, and the Content-Security-Policy as a meta tag | Visible text, except `<title>` (N-14), `<noscript>` (N-16) and the start hint (N-29), which `text.test.js` checks against the catalog |
| `styles.css` | Layout and the visual states: error, warning, negative (D-40); the form stays in view on wide, tall windows (D-42) | Animation, web fonts |

The local server is `scripts/serve.js`, outside `src/`.

Imports go one way only:

- `app.js` imports `view.js`.
- `view.js` imports `validate.js`, `exact.js`, `format.js` and `text.js`.
- `validate.js` imports `exact.js`, but only for `compare` and `totalCost`.

Field keys: `learners`, `licenseCost`, `trainingHours`, `hourlyCost`, `hoursSaved`.

## Public functions

These are everything each module exports.

### exact.js

- `compare(a, b)` returns -1, 0 or 1. Both arguments are decimal strings.
- `totalCost(values)` returns total cost alone, as `{ exact, rounded }`. `validateAll` uses it to block a total cost that would show as 0.00 (M-11, D-33).
- `calculate(values)` takes the five decimal strings from `validateAll` (anything else throws, and so does a total cost that would show as 0.00) and returns:

  ```
  totalCost, annualBenefit, netBenefit:  { exact: '108.385', rounded: '108.39' }
  roi:            '447.9'        1 decimal place, never '-0.0'
  payback:        '2.2' | null   null when annual benefit is 0
  netIsNegative:  true | false   exact net benefit is below 0         → warning (D-25, AC-25)
  paybackOver12:  true | false   payback exists and is over 12 exactly → note (D-20, AC-26)
  ```

**The W-8 trap.** "Cost is more than benefit" isn't the same as "payback is over 12 months". W-8 (hours saved 0) has the first but no payback at all. So `paybackOver12` is false whenever `payback` is null. W-8 gets the warning and "Does not pay back", but no note. `exact.test.js` and `view.test.js` each have a test for W-8 that says so in its name.

### validate.js

- `FIELDS`: the five fields in order, each with its key, minimum, maximum, whether it must be a whole number, and the message for a value below the minimum (M-08 or M-09). This is the only place the limits live. "More than 0" is stored as a minimum of 0.01.
- `validateField(key, text)` returns `{ value: '1500' }` or `{ error: 'M-04' }`.
- `validateAll(texts)` returns `{ values }` or `{ errors }`. Errors are keyed by field. When every field passes but total cost would show as 0.00, M-11 goes on `licenseCost` (D-01, D-33).

### format.js

- `formatNumber(decimalString, minDecimals)`. For example, `('40000.00', 2)` gives `'40,000.00'` and `('108.385', 2)` gives `'108.385'`.

### text.js

- `LABELS`, `NAMES` ({name} in messages), `HINTS`, `MESSAGES` (the M- templates), `TEXT` (N-01 to N-30), `RESULT_LABELS` (N-04 split into five), `FORMULAS` (N-24 to N-28, keyed by result) and `ASSUMPTIONS`.
- N-19 to N-23 are small templates, such as "{value} months" and "{exact} (shown as {rounded})". `view.js` fills them in by ID like any other text (D-36).
- `fill(template, values)` fills in placeholders, and throws rather than leave one empty.
- `message(id, fieldKey, maximum)` returns the full sentence for an M- message.

### view.js

- `initialState()`
- `update(state, event)` returns the new state. Events are `{ type: 'input', field, text }`, `{ type: 'calculate' }` and `{ type: 'clear' }`.
- `view(state)` returns the screen model:

  ```
  page:         { heading, intro, calculate, clear }             N-14, N-15, N-01, N-02
  fields:       [{ key, label, hint, value, error, inputMode }]
  errorSummary: null | { heading, items: [{ field, text }] }
  notice:       null | N-09
  resultsPlaceholder: null | N-30                                until there are results or N-09
  results:      null | { heading, warning, rows: [{ label, value, note, negative }],
                         working: { heading, blocks: [{ title, lines }], note },
                         assumptions: { heading, items } }
  focus:        null | 'errorSummary' | a field key              one-shot
  announce:     null | N-17 | N-23 | N-09 | N-18                 one-shot (D-31)
  ```

Exactly one of `results`, `notice` and `resultsPlaceholder` fills the results area at any time. Before the first Calculate it's N-30 (D-30). The working is an ordinary section, always shown with the results, not a collapsible `<details>` (D-32).

## From keystroke to screen

```mermaid
flowchart LR
  E["Event in the page<br/>typing · Calculate · Clear all"] --> A1["app.js<br/>passes it to update()"]
  A1 --> U["view.js update()<br/>new state"]
  U -- "Calculate" --> V["validate.js<br/>raw text → decimal strings<br/>or message IDs"]
  U -- "all valid" --> X["exact.js calculate()<br/>exact and rounded strings, flags"]
  U --> W["view.js view(state)<br/>screen model"]
  W -. "words" .-> T["text.js"]
  W -. "digits" .-> F["format.js"]
  W --> A2["app.js writes it<br/>textContent · hidden · aria-* · focus"]
```

Two traces:

- **Typing after results show.** `update` stores the text and switches to "inputs changed" (AC-35). `view` returns no results and shows N-09, announcing it on the first change only. Nothing is validated until Calculate (D-10).
- **Calculate with W-3's inputs.**
  - `validateAll` returns '2', '29.45', '0.75', '32.99' and '0.75'.
  - `calculate` returns totalCost `{ exact: '108.385', rounded: '108.39' }`.
  - `view` shows "108.39" in the results and "108.385 (shown as 108.39)" in the working (D-26), and announces "Results updated."

## Where the wording lives

- **`text.js` is the only file with user-facing text.** `validate.js` returns message IDs and `view.js` looks up the words. `index.html` holds only `<title>`, `<noscript>` and the start hint (N-29), which must exist before JavaScript runs. `app.js` hides the start hint when it starts, so it shows only if the page's JavaScript can't run, for example when `index.html` is opened straight from the file system. With JavaScript off, `@media (scripting: none)` hides it and N-16 shows instead.
- **`text.test.js` keeps the docs and the code in step.** It reads the catalog in `user-stories.md` and checks every M-, N- and A- text in `text.js` character for character. It checks the three static texts in `index.html` too, and that the page has no other text.

## Testing

`npm test` runs everything, on Node 22 and on Node 24. Each test name starts with the AC ID it checks, or with a D- ID or "Catalog:". Expected values come from the docs, through `tests/fixtures/`.

| Test file | What it tests | ACs |
|---|---|---|
| `exact.test.js` | `compare`. `totalCost`, including W-13 and W-14. `calculate` on W-1 to W-13: exact and rounded values and both flags, including W-8 (`netIsNegative` true, `paybackOver12` false). Half away from zero, including negatives. Never '-0'. Rejects malformed strings | AC-01, AC-03, AC-05, AC-12, AC-22, AC-25, AC-26, AC-33, AC-34 |
| `validate.test.js` | Every field-by-case table, which message wins when several apply, when M-04 applies (D-35), M-11 including W-14 and the 0.005 boundary, never throwing | AC-01, AC-07 to AC-24, AC-32 |
| `format.test.js` | Grouping, padding, negatives, exact amounts kept whole. The same output when the default locale is German | AC-03, AC-04, AC-29 |
| `text.test.js` | `text.js` matches the catalog, N-19 to N-30 included; messages never come back half filled. The three static texts in `index.html`, and no other text or wording attributes there | AC-07, AC-12, AC-14, AC-16, AC-17, AC-24, and every wording AC through the catalog |
| `view.test.js` | State changes and the screen model. A named W-8 test: warning yes, "Does not pay back", no note. The warning with net benefit shown as 0.00 (D-34). The announcement texts, with N-09 announced only once | AC-01 to AC-03, AC-23 to AC-26, AC-28 to AC-37, AC-40, AC-44, AC-60 to AC-65 |
| `random-comparison.test.js` | At least 10,000 seeded valid inputs against an independent reference that uses exact fractions, including the warning and note flags. Inputs whose total cost would show as 0.00 must get M-11 | AC-06 |
| `source-rules.test.js` | Static checks on `src/`: BigInt only in `exact.js`; no `innerHTML`, `Intl`, `toLocaleString` or `parseFloat`; pure modules stay pure; imports go one way; no fetch, storage or cookies. `app.js` has no wording and uses only ids that `index.html` has. `index.html` loads only `styles.css` and `app.js`, and repeats the CSP in a meta tag before them. The server's CSP header is the meta tag's policy plus `frame-ancestors`, and `connect-src` reaches nothing but DevTools' file on this computer. `styles.css` has no motion, and makes the form sticky only on wide, tall windows | AC-50 (also enforces D-17, D-19, D-23, D-40, D-41 and D-42) |
| `integration.test.js` (phase 6) | Raw text typed one key at a time, through the real modules to the screen model: W-1 to W-14, the same inputs typed other ways, typos corrected, errors fixed, Clear all. Then 1,500 seeded random sessions of typing, Calculate and Clear all, checking every screen for NaN, Infinity, undefined, "null" or empty values, and that any results shown are the results for the inputs on screen | AC-01, AC-24, AC-32, AC-35, AC-37, AC-40 |
| `smoke.test.js` (phase 6) | Starts `serve.js`. The page and every module it imports load with status 200, the right type and the file's exact contents, and HEAD answers without a body. 404 for anything outside `src/` or not a page file, including encoded `..` paths. 405 for other methods. Listens on 127.0.0.1 only. Moves to the next port when the first is busy. When all 20 are busy, `startServer` rejects and `npm start` stops with its message. The CSP and other headers on every answer. `npm start` prints its address, and rejects a bad `PORT` with a message. `package.json` has no dependencies and requires Node 22 or later | AC-47, AC-48, AC-49, AC-50, D-12, D-41 |
| `ac-coverage.test.js` (phase 6) | Every criterion of an Implemented story has a test, a manual check or both, as its Check type says. No test or check names an unknown AC or D- ID, or a criterion of a story that isn't implemented. Every test name starts with an AC ID, a D- ID or "Catalog:" | D-43, D-38 |
| `acceptance/*.test.js` (phase 6) | Written by the QA subagent from the docs only | Any |
| `manual-checks.md` | What only a person can check in a browser, headed by ID, with a results column for each of Chrome, Safari and Firefox | AC-27, AC-38, AC-39, AC-41 to AC-43, AC-45, AC-46, plus the manual halves of AC-04, AC-35, AC-40, AC-44, AC-47, AC-50 and AC-63. Also D-30, D-39, D-40, D-41 and D-42 |

Phase 4 builds `exact`, `validate`, `format`, `text` and `view`, with their tests, including `random-comparison` and `source-rules`. Phase 5 builds `app.js`, `index.html`, `styles.css` and `scripts/serve.js`.

## Server (scripts/serve.js)

- Uses only Node's built-in modules.
- **Answers only GET and HEAD.** Any other method gets 405, with `Allow: GET, HEAD`. HEAD gets the same headers as GET and no body.
- Listens on 127.0.0.1, starting at port 8080, or at the `PORT` environment variable if it's set.
- **If the port is busy, it tries the next one up, for up to 20 ports** (D-12). It prints the address it's serving at, for example `Training ROI Calculator: http://127.0.0.1:8081`. It stops with a message only if all 20 are busy. A reviewer's first `npm start` shouldn't fail because something else is using 8080.
  - **All 20 ports busy:** `startServer` rejects with an error whose `code` is `ALL_PORTS_BUSY` and whose message names the ports, for example "Ports 8080 to 8099 are all in use." `npm start` prints that message followed by "Set PORT to a free port, for example: PORT=3000 npm start", and exits with code 1.
  - **A `PORT` that can't be used:** anything other than a whole number from 1 to 65516 stops `npm start` with, for example, `PORT must be a whole number from 1 to 65516, not "abc".`, and exit code 1. 65516 is the highest start that still leaves room for 20 ports.
- Serves only `.html`, `.css` and `.js` files inside `src/`, checked after following any links, and returns 404 for anything else.
- Sends `Content-Security-Policy` (`default-src 'self'; connect-src http://127.0.0.1:*/.well-known/appspecific/com.chrome.devtools.json http://localhost:*/.well-known/appspecific/com.chrome.devtools.json; img-src 'self' data:; form-action 'none'; base-uri 'none'; frame-ancestors 'none'`), so the browser itself blocks any request beyond the app's own files (AC-50). The one exception in `connect-src` is the file Chrome asks for when DevTools is open on a local page, so the console stays clear. It's allowed on this computer only, and the server answers it with 404 (D-41). It also sends `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` and `Cache-Control: no-store`. `index.html` repeats the policy in a meta tag, minus `frame-ancestors`, for hosts that can't send headers, such as GitHub Pages (D-40).
- Sends `.js` files as `text/javascript`, because browsers refuse to run ES modules sent with any other type.
- Exports `startServer(port)` for the smoke test, which resolves to `{ server, port, url }`, and `CONTENT_SECURITY_POLICY`. Runs on its own under `npm start`.

## Design decisions

- **The formulas live in `exact.js`, as D-17 implies.** That left nothing for the provisional `roi.js`, so it became `validate.js`.
- **No `maxlength` on the inputs.** Browsers silently cut pasted text, which could turn an invalid number into a different, valid one. Over-long input gets M-10 instead (AC-22).
- **Inputs are `type="text"` with an `inputmode`:** `numeric` for learners, `decimal` for the others.
- **`app.js` writes an input's value only when it differs from the screen model.** That way typing never moves the cursor, and Clear all still empties the fields.
- **Settled in the phase 3 review:** the port fallback (D-12), separate flags for the warning and the note (D-20), the page wording (D-30), the announcements (D-31), and the working always open (D-32).
- **Settled in the phase 5 plan review:** results scroll into view on a phone (D-39), the layout and look (D-40), the start hint (N-29) and the results placeholder (N-30).
- **Settled in the phase 5 review:** DevTools' own request allowed through the CSP, and nothing else (D-41), and the form stays in view on wide, tall windows (D-42).
- **Settled in the phase 4 review:** a total cost that would show as 0.00 is blocked (D-33), the warning stays when net benefit shows 0.00 (D-34), M-04 only when the commas are the only problem (D-35), every template numbered in the catalog (D-36), focus stays on Calculate (D-37), and the three kinds of test name (D-38).
