# CLAUDE.md: Training ROI Calculator

Read this before doing any work here. It records what the user has already decided. Don't reopen a decision unless the user asks. If something here looks wrong, raise it rather than working around it.

## The product

A small web app for Learning and Development (L&D) managers. They enter five figures about an online training program and get its first-year cost, benefit, ROI and payback period, so they can justify buying it to their finance team. A Finance Approver then checks those numbers.

The user is a Program Delivery Manager completing this as a take-home assignment. They direct the work and review everything. Claude builds.

## How we work

- Work in phases. At the end of each phase, summarize what was done and stop until the user says to continue.
- Commit on `feat/training-roi-calculator` at the end of each phase, and again for changes made after a review. From phase 7, `main` is kept level with the feature branch, with Ahmad's go-ahead, so reviewers see the finished work.
- Push every commit to `origin` straight after making it: the private GitHub repo `exists-with-zero/training-roi-calculator`, over SSH. Push the feature branch, and from phase 7 `main` too. The working folder is temporary, so the remote is the backup. (The user's rule since the phase 4 review. Until phase 7 it was the feature branch only.)
- Never write anything in `transcripts/`. Ahmad puts the session transcript there (D-46).
- Keep the app small. Anything not covered in this file is out of scope: add it to the backlog below and mention it, but don't build it.

### Phases

1. **Decisions and constraints:** this file.
2. **Product docs:**
   - `docs/product-brief.md`: one page covering the problem, success measures, priorities and non-goals.
   - `docs/app-roles.md`
   - `docs/jobs-to-be-done.md`
   - `docs/user-stories.md`, with acceptance criteria.
3. **Architecture:** `docs/architecture.md`, including the exact split of files in `src/` (see D-23).
4. **Pure modules and unit tests.**
5. **User interface.**
6. **Verification:**
   - Full unit test run.
   - **Independent QA:** a QA subagent writes acceptance tests from the specs only. It reads `docs/` and this file, never `src/`.
   - **Integration tests:** from raw input text to what the screen shows, through the real modules with nothing faked.
   - **Smoke test:** starts the local server and checks that every file the page needs loads.
   - **AC coverage check:** every AC ID has a test or a manual check.
   - **Full test run on actual Node 22** (D-13). This is a delivery gate.
   - **Browser checks:** the brief needs one browser (see Constraints). The checklist was run in Chrome 158.0.8127.38 (arm64, macOS) only (AC-46). Safari and Firefox weren't tested.
     - Claude runs it in Chrome with its browser tools, with DevTools open (D-41).
     - Ahmad ran it in Chrome 158.0.8127.38 (arm64, macOS). (Phase 6: the plan was Chrome and Safari, and Firefox if there was time.)
     - Edge isn't tested separately: it uses the same engine as Chrome.
     - `tests/manual-checks.md` has a results column for each of Chrome, Safari and Firefox.
     - In every browser, checklist items that need a person, such as screen reader announcements, are Ahmad's.
   - **`docs/uat.md`:** user acceptance test scenarios that Ahmad runs and signs off. Claude writes the scenarios and leaves the results columns empty. Each scenario names who runs it, e.g. "Ahmad, acting as Finance Approver". Ahmad directed the build and knows the app. UAT shows that the flows work as specified, not that first-time users find them easy, and the docs must not claim more than that.
   - **README**, covering exactly what the brief lists, in this order (phase 5 review, checked against the brief in phase 6). The brief: "what the app is and who it is for; the prerequisites (for example, Node.js 20); the exact commands to install and start the app; how to run the tests, if you wrote any; which AI tool and model you used; any code you changed by hand; and any assumptions you made". It also asks for the choice of calculator and the reasons.
     - What it is and who it's for.
     - Why Ahmad chose this calculator: Ahmad's reasons, given in the phase 6 brief check, with the grammar tidied and the meaning kept.
     - Prerequisites: Node 22 or later, and where to get it. Reviewers use "a clean computer".
     - The exact commands to install and start it. There's nothing to install with npm (AC-47), so installing means getting a copy of the repo.
     - How to run the tests.
     - The AI tool and model: the Claude Code desktop app, with Claude Opus 5.5.
     - Code changed by hand: none. Ahmad hasn't edited any code.
     - Assumptions: the calculation's (A-1 to A-6), and how open questions in the brief were settled. The brief: "make a reasonable assumption and write it down in the README".
     - One line saying the repository root is the `ahmad-mujtaba-calculator` package the brief describes, so the layout matches even though the repo's name differs.
     - The live URL, added in phase 7.
     - The transcript: how `transcripts/session-01.md` was made, and where the raw logs are (D-46), added at Ahmad's request after the final code review.
7. **Delivery:** `docs/delivery-notes.md` and a final review pack. The brief's packaging rules (phase 6 brief check):
   - The package is `firstname-lastname-calculator/`, with `README.md`, `src/`, `docs/app-roles.md`, `docs/jobs-to-be-done.md`, `docs/user-stories.md` and `transcripts/session-01.md`. The repository root is that package. The repo keeps its name, `training-roi-calculator`. Ahmad decided not to rename it, and the README says so in one line.
   - The brief wants a link "open to anyone who has the link", so the repo goes public. Reviewers see its default branch, so merging into `main` comes up here, and only with Ahmad's go-ahead.
   - `transcripts/session-01.md` is this session's transcript, made from the raw log (D-46). Claude never writes there. The brief's rules:
     - Send the export "as it is", "from the first message to the last".
     - "Remove any passwords, API keys or tokens, and change nothing else."
     - A summary "does not count as the transcript".
     - "Send the transcript of every session."
   - This session was condensed several times. The raw log under `~/.claude/projects/` still starts at the first message, and the brief names that place, so the transcript is made from it (D-46).
   - The email is Ahmad's. It includes the link, the live URL if there is one, the AI tools and models, roughly how long it took, and the Google Drive link to the raw logs (D-46).

## Constraints

From the brief, word for word. The brief itself isn't kept in the repo: it's KnowledgeCity's assignment text, and the repo will be public.

- "It runs in a current version of Chrome, Edge, Firefox or Safari." One browser is enough. It was tested in Chrome 158.0.8127.38 (arm64, macOS) only. Safari and Firefox weren't tested. Edge isn't tested separately, because it uses the same engine as Chrome (AC-46). (Corrected in the phase 5 review: this line used to say all four, from the summary of the brief at the start of the session. Corrected again at the end of phase 6 to say what Ahmad actually tested.)
- "A reviewer can start it on their own computer by following your README, with no paid accounts, API keys or cloud services. A public URL where the app is already running is welcome in addition to this, not instead of it."
- "Any programming language, framework or library is fine."
- "Every user story you mark as Implemented works in the running app exactly as its acceptance criteria describe."
- "Invalid input and error cases, such as division by zero, produce a clear message, never a crash or a wrong result."

Ahmad's choices at the start of the session, stricter than the brief:

- No internet connection needed either.
- Plain HTML, CSS and JavaScript ES modules. No frameworks. No npm dependencies or devDependencies.
- Calculation and validation live in pure modules (no DOM, no globals, no side effects), unit tested with Node's built-in test runner (`node --test`).
- Invalid input never produces NaN or Infinity either.

Added since:

- Node 22 or later (D-13).
- Results must be right to the last displayed digit for every valid input, not only for the worked examples.
  - Plain JavaScript floating-point maths fails this for about 1 in 60 inputs that include cents (see "Notes for the delivery write-up"). So the calculation uses exact integer arithmetic (D-17).
  - Worked examples W-3 to W-5 are cases where floating-point maths gives the wrong answer. They stay as regression tests, but they don't prove the maths is right. The random comparison test does that (see "Testing rules").
- Everything the screen shows comes from a pure function that can be tested without a browser (D-23).
- No network requests, cookies, localStorage, analytics, web fonts or CDNs. Figures based on salaries never leave the browser.
- Put user-visible text into the page with `textContent`, never `innerHTML`.
- Meet WCAG 2.1 AA.

## Formulas

Implement these exactly as written. Don't add ramp-up, completion rates or discounting.

| Output | Formula |
|---|---|
| Total cost | (license cost per learner + training hours per learner × hourly cost) × learners |
| Annual benefit | hours saved per learner per month × 12 × hourly cost × learners |
| Net benefit | annual benefit − total cost |
| ROI % | net benefit ÷ total cost × 100 |
| Payback period (months) | total cost ÷ (annual benefit ÷ 12) |

## Decisions confirmed by the user

- **D-01 Zero total cost.** If license cost and training hours are both 0, block the calculation with "Total cost must be more than 0. Enter a license cost or training hours." (M-11 in `docs/user-stories.md`). The message shows under License cost per learner, the first of the two fields that can fix it. It says how to fix the problem, because the product brief's second priority is that every rejected input says what to do instead. (Wording changed after the phase 2 review. Extended by D-33 to any total cost that would show as 0.00.)
- **D-02 Zero benefit.** Allowed. ROI shows -100.0% and payback shows "Does not pay back".
- **D-03 Payback over 12 months.** Show the figure with a note that it's beyond the one-year period. Finance will want to know.
- **D-04 Assumptions.** Keep the formulas exactly as written, and list the assumptions behind them on screen. Label the results "Year 1". A completion-rate input is a later step (see the backlog).
- **D-05 Input limits.**

  | Field label | Minimum | Maximum | Format |
  |---|---|---|---|
  | Number of learners | 1 | 100,000 | Whole number |
  | License cost per learner | 0 | 100,000 | Up to 2 decimal places |
  | Training hours per learner | 0 | 1,000 | Up to 2 decimal places |
  | Average employee cost per hour | More than 0 | 1,000 | Up to 2 decimal places |
  | Hours saved per learner per month | 0 | 160 | Up to 2 decimal places |

- **D-06 Number formats.** Accept commas only as proper thousands separators ("1,500", "12,345.67"). A first group with a leading zero, as in "0,750" or "00,450", isn't one, so it gets "Use a dot for decimals" (AC-14, final code review). Reject "12,5" with "Use a dot for decimals, e.g. 12.5". In Number of learners, use the whole-number message instead (phase 2 review): "use a dot" would only lead to that message next. Reject scientific notation ("1e3"), currency symbols ("£400") and negative numbers, each with a clear message.
- **D-07 No currency.** Show plain amounts with thousands separators and no currency symbol anywhere. Field labels carry the unit ("per learner", "per hour"). The company is US-based and sells globally.
- **D-08 Display.** Amounts to 2 decimal places, ROI and payback to 1. Negative numbers with a minus sign, never brackets. Round only for display, never partway through a calculation.
- **D-09 Finance check.** A "How this was calculated" section shows each formula with the numbers the user entered. No print layout. Sharing and export are a later story, left out on purpose.
- **D-10 Calculate button.** Results appear only when the user selects Calculate. Changing any input afterwards clears them.
- **D-11 One program at a time.** Comparing programs is a later story.
- **D-12 Running locally.**
  - `package.json` has no dependencies and sets `"type": "module"`. `npm test` runs `node --test`.
  - `npm start` runs `scripts/serve.js`, a static server built only on Node's built-in modules, which listens on 127.0.0.1 and serves only `src/`.
  - It starts at port 8080, or at `PORT` if that's set. If the port is busy, it tries the next one up, for up to 20 ports, and prints the address it's serving at. It stops with a message and exit code 1 if all 20 are busy, if `PORT` isn't a usable port number, or if the port can't be opened for another reason (`docs/architecture.md`). The user asked for this in the phase 3 review: a reviewer's first `npm start` shouldn't fail because something else is using 8080.
- **D-13 Node 22 or later.**
  - Node 20 reached end-of-life on 30 April 2026, so the user chose to require 22 or later rather than support it. Don't install Node 20.
  - `package.json` sets `"engines": { "node": ">=22" }`, and the README states the requirement.
  - This machine has Node 24 (and 23) from Homebrew, but not 22.
  - **Before delivery, the full test run must pass on actual Node 22.** The user's requirement, from the phase 2 review. The method:
    - Use the official nodejs.org build: `node-v22.23.5-darwin-arm64.tar.xz` from `https://nodejs.org/dist/latest-v22.x/`, 25.9 MB.
    - Check it against the SHA-256 published in `SHASUMS256.txt`: `d0c68c321161bb2c6483efea9a343010dea8e5e7f60d73c6a7eba140016d662f`.
    - Downloaded on 2026-12-04 with the user's go-ahead. The checksum matched. Unpacked to `~/.local/opt/node-v22.23.5-darwin-arm64`, outside the repo. It isn't on PATH and isn't in the shell profile, so the default `node` is still Homebrew's 24. To remove it, delete that folder.
    - Run the tests on Node 22 with:

      ```bash
      PATH="$HOME/.local/opt/node-v22.23.5-darwin-arm64/bin:$PATH" npm test
      ```

    - From phase 4 on, run every test pass on both Node 22 and Node 24, so problems specific to 22 show up early rather than at delivery.
    - Checked on both versions with a throwaway project: `npm test` (`node --test` with no arguments) finds `tests/*.test.js`, skips other files in `tests/`, and runs ES modules that use BigInt.
    - Don't parse the test runner's output. When its output goes to a pipe, Node 22 prints TAP and Node 24 prints its "spec" format. The AC coverage check reads test names from the test files instead.
    - Not Homebrew `node@22`: installing it would also upgrade 8 shared libraries used by other tools here (openssl@3, icu4c@78, libuv and others). Not `nvm` or another version manager: they change the shell profile.
- **D-14 App roles.** `docs/app-roles.md` describes the app's users (L&D Manager and Finance Approver), not the delivery team.
  - Each role opens with one sentence in the brief's format: "A [role] is [who this person is and their situation]. They can [what they see and do in the app]. They must never [what the app must prevent]", where the last part applies. The table below it is detail. (Phase 5 review, quote corrected in the phase 6 brief check.)
  - The L&D Manager must never be shown a result that doesn't match the inputs on screen (D-10, D-17).
  - The Finance Approver must never get a different result from the same inputs than the manager did, or find a step in the working that doesn't add up on a calculator (D-17, D-19, D-26).
- **D-15 Git.**
  - One commit per phase.
  - Commits use the email mujtaba7684@gmail.com, set in this repository's own git config (`git config --local`), not the global one. The author name comes from the global config.
- **D-16 Rounding: half away from zero**, applied to the exact value.
  - This matches Excel's ROUND, so the Finance Approver's spreadsheet agrees with the app.
  - For positive numbers it's the same as rounding half up. For negative numbers, -0.125 becomes -0.13.
- **D-17 Exact maths with BigInt fixed-point integers.**
  - How it works:
    - Input text is read digit by digit into whole numbers of hundredths, never through `parseFloat` or `Number`.
    - Every input has at most 2 decimal places, so total cost, annual benefit and net benefit come out as exact whole numbers of ten-thousandths (0.0001).
    - ROI and payback are kept as exact fractions (a numerator over a denominator) and rounded with integer division (D-16).
    - Display text is built from those integers, so no floating-point number appears anywhere between the input and the screen. Checks such as "is total cost 0?" and "is payback over 12 months?" are exact.
  - Keep it contained:
    - All BigInt code lives in one small module, `src/exact.js`, with its own tests in `tests/exact.test.js`. No other module does arithmetic on BigInt values.
    - Readable code, with a short comment on *why* wherever it isn't obvious.
    - No cleverness beyond what the five formulas, rounding and display need.
  - Why not the alternatives:
    - **Integer cents** isn't exact enough. Partway through the formula there are fractions of a cent (0.75 hours × 32.99 = 24.7425), and rounding them to cents would mean rounding partway through the calculation, which D-08 rules out.
    - **Floating-point maths with a better rounding function** can't be proven right. The value is already wrong before any rounding: total cost in W-3 is exactly 108.385, but floating-point maths computes 108.38499999999999. Workarounds such as `toPrecision(15)` or adding `Number.EPSILON` fix most cases, but not every case, and they fail on large amounts.
    - **Plain integer Numbers instead of BigInt** run out of exact range. Rounding ROI at the maximum limits needs numbers of about 2 × 10^18, well above JavaScript's 9 × 10^15 safe-integer limit. BigInt has no limit and works in all four current browsers and in Node 22.
- **D-18 US English** in the UI and docs ("license", "program"), because the company is US-based. The summary of the brief at the start of the session used British spelling. The brief itself uses US spelling.
- **D-19 Same format everywhere.** Numbers look the same whatever the browser or its language setting: comma for thousands, dot for decimals, and a plain hyphen-minus for negative numbers, so figures paste into a spreadsheet as numbers.
- **D-20 Payback note uses the exact value.**
  - The over-12-months note appears only when there is a payback figure (annual benefit above 0) and its exact value is over 12 months, even if the figure displays as "12.0".
  - Total cost being more than annual benefit isn't enough. W-8 (no benefit) shows the warning and "Does not pay back", but no note (AC-26).
  - So the warning and the note each have their own flag (`docs/architecture.md`). The user caught this in the phase 3 review, where one shared flag would have shown the note for W-8.
- **D-21 Very short payback.** A payback that would display as 0.0 shows "Less than 0.1 months" instead.
- **D-22 Manual checks.** A criterion that only a person can check in a real browser (keyboard focus, screen reader behavior, cross-browser rendering) is covered by a check in `tests/manual-checks.md` with the same AC ID.
- **D-23 Thin `app.js`.**
  - Everything the screen shows comes from a pure function that can be tested in Node without a browser: result text, notes, error messages, the error summary, the working, the assumptions, and which sections are visible.
  - `app.js` only reads the inputs, calls that function, writes the text it returns into the page, moves focus, and scrolls new results into view on a narrow screen (D-39).
  - The split, settled in `docs/architecture.md` in phase 3: `text.js` (all wording), `validate.js`, `exact.js`, `format.js`, `view.js` (state changes and the screen model) and `app.js`.
- **D-24 Clear all.** A Clear all button empties all five fields and removes everything else the form shows (S-6). The user asked for it in phase 2.
- **Stories and jobs.** The user set the three jobs (J-1 to J-3) and the eight stories (S-1 to S-8) in phase 2. S-7 (share or export) and S-8 (compare programs) aren't built. Their acceptance criteria, AC-52 to AC-59, describe the planned behavior and have no tests (D-44).
  - Every story has a status line, as the brief asks: "**Status:** Implemented" for S-1 to S-6, "**Status:** Not implemented" for S-7 and S-8. (Phase 5 review.)
- **Worked examples.** W-1 and W-2, which the user checked by hand, must be in the tests. The full set, W-1 to W-14, is in `docs/user-stories.md`. W-14 is the one blocked example: it shows M-11, not results.

- **D-25 What "stand out" means (S-3).** When the exact net benefit is below 0, a warning shows at the top of the results ("This program costs more than it returns in Year 1"). Negative figures look different from ordinary ones, without relying on color alone. (Was P-08.)
- **D-26 Working shows exact amounts (S-4).** Where rounding to 2 decimal places would hide digits, the working shows the exact amount, e.g. "108.385 (shown as 108.39)", and later steps use it, so every step can be checked on a calculator. (Was P-09.) The user's view: a Finance Approver who checks 593.82 − 108.39 and gets a different answer stops trusting the tool.
- **D-27 Clear all details (S-6).** No confirmation step. Enter never triggers it. Focus moves to the first field. (Was P-10.)
- **D-28 Errors and the error summary (S-2, S-6).** Error messages stay until the next Calculate. In the error summary, "Use a dot for decimals, e.g. 12.5" is prefixed with the field label, because that message doesn't name the field. (Was P-11.)
- **D-29 Criteria for every story.** Accessibility and delivery criteria (AC-41 to AC-50) apply to every story, rather than belonging to new stories that the user didn't list. (Was P-12.)
- **D-30 Page wording.** The page title and main heading are "Training ROI Calculator" (N-14), followed by a one-line introduction (N-15). With JavaScript off, the page shows N-16. Before the first Calculate, and whenever neither the results nor N-09 show, the results area shows N-30 ("Your Year 1 results will appear here."). If the page is opened without its server, for example straight from the file system, N-29 says how to start it, and `app.js` hides it once it runs. (Phase 3 review. N-29 and N-30 added in the phase 5 plan review: a reviewer double-clicking `index.html` mustn't get a blank page, and half an empty laptop screen looked unfinished.)
- **D-31 Screen-reader announcements (AC-44).** "Results updated." alone isn't enough when there's a warning, so the warning is announced too. (Phase 3 review.)
  - Results appear: "Results updated." (N-17).
  - Results appear with the warning: "Results updated. This program costs more than it returns in Year 1." (N-23).
  - An input change clears the results: N-09, once, not on every keystroke.
  - Clear all: "All fields cleared." (N-18).
  - Calculate finds errors: nothing, because focus moves to the error summary.
- **D-32 The working is always open.** "How this was calculated" always shows with the results and can't be collapsed. Priority 3 (open to checking) beats priority 6 (visual polish), and the working is the reason the Finance Approver uses the app. (Phase 3 review.)
- **D-33 A total cost that would show as 0.00 is blocked.** M-11 applies whenever the exact total cost is below 0.005, not only when license cost and training hours are both 0. Same message, same place (D-01). "Total cost 0.00" next to an ROI of 1,100% would look broken to a Finance Approver, and priority 1 rules out an impossible-looking result. W-13 (exactly 0.005, shown as 0.01) is the smallest total cost that gets results. W-14 (exactly 0.0001) is blocked. (Phase 4 review.)
- **D-34 The warning stays when net benefit shows as 0.00.** If the exact net benefit is slightly below 0 but displays as 0.00, the warning still shows (AC-25). The warning is true, ROI shows the loss, and the working shows the exact figure. (Phase 4 review.)
- **D-35 M-04 only when the commas are the only problem.** "Use a dot for decimals" applies only when the text would be a number (digits with at most one dot) if its commas were taken out. Anything else, such as "abc,def" or "12a,5", gets M-05, or M-06 in Number of learners. Telling someone to use a dot is wrong advice for text that isn't a number at all. (Phase 4 review.)
- **D-36 All wording is in the catalog, no exceptions.** The small templates that were unnumbered in phase 4 are now N-19 to N-23 ("{value}%", "{value} months", "(shown as …)", the error summary prefix and the announcement with the warning). The formulas in words are N-24 to N-28. `text.test.js` checks every one. The working's notation (the "=" at the start of each line, the operators, brackets, 12 and 100) isn't wording: AC-28 and AC-29 fix it character for character, and `view.test.js` checks it against them. (Phase 4 review.)
- **D-37 Focus stays on Calculate when results appear.** The announcement (D-31) tells a screen reader user that results are there, so focus doesn't move. (Phase 4 review.)
- **D-38 Test names.** Every test name starts with an AC ID, a D- ID (for a decision with no criterion of its own, such as D-17) or "Catalog:" (for a wording check). The AC coverage check in phase 6 must accept all three, and must fail on a D- ID that isn't in this file. (Phase 4 review.)
- **D-39 Results scroll into view on a phone.** After Calculate shows results, `app.js` scrolls the results summary (heading, warning and five rows) just into view, instantly, with `scrollIntoView({ block: 'nearest' })`. On a phone the results would otherwise land below the screen edge. On a laptop they're already in view, so nothing moves. Focus stays on Calculate (D-37). (Phase 5 plan review.)
- **D-40 Layout and look.** Clean and professional, like a tool a finance team would trust, and nothing flashy. (Phase 5 plan review.)
  - From a 56rem (896px) wide window: the form on the left, about 22rem wide, and the results, working and assumptions down the right column. Below that, one column.
  - System fonts only. Figures use tabular numerals, and result values are right-aligned.
  - Errors, the warning and negative figures never rely on color alone: text, minus signs, thicker borders and left-edge bars carry the meaning.
  - Light theme only. No animations or transitions.
  - The Content-Security-Policy is sent by the server and repeated in a meta tag in `index.html`, minus `frame-ancestors`, so it also holds where the server can't send headers, such as GitHub Pages. Its `connect-src` follows D-41.
  - On a wide, tall window the form stays in view (D-42).
- **D-41 Chrome DevTools' own request gets through, and nothing else.** (Phase 5 review.)
  - The problem: with DevTools open on a local page, Chrome asks the page's server for `/.well-known/appspecific/com.chrome.devtools.json`. `connect-src 'none'` blocked it, so the console showed two red CSP errors, one per policy. A reviewer who opens DevTools would take that for a broken app.
  - The fix: `connect-src` allows exactly that file at `http://127.0.0.1:*` and `http://localhost:*`, in the header and the meta tag. The server has no such file and answers 404, which Chrome doesn't report. Checked on 2026-12-04 in Chrome 158 through its debugging protocol: two CSP errors before, no console entries after.
  - What it allows: that one file name, at any port, on this computer only. The page still can't reach anything on another machine, or any other file on this one. Chrome doesn't make the request on hosts that aren't local, such as GitHub Pages (checked the same day with a non-local host name), so there's nothing to block there.
  - It's Chrome's request, not the app's, so AC-50 still holds. In the Network panel it shows as a request from DevTools.
  - Rejected: `connect-src 'self'`, which would let a script send anything to the page's own server; and leaving the errors, which look broken.
  - The phase 5 self-check ran without DevTools open, so it never saw the request. Phase 6 browser checks run with DevTools open.
- **D-42 The form stays in view on wide screens.** In the two-column layout the form is sticky, 1rem from the top of the window, so a Finance Approver reading the working can check each line against the inputs without scrolling back up. (Phase 5 review.)
  - Only when the window is at least 39rem (624px) tall. The form is 37.2rem tall when results show, and on a shorter window a sticky form would cut off its own buttons, so there it scrolls with the page.
  - Never in the one-column layout, where it would cover the results.
  - Errors never show alongside results, so the taller form with errors never needs to stick.
- **D-43 Every criterion is covered (was AC-51).** (Phase 6 brief check.)
  - Every AC of a story marked Implemented has what its Check type asks for. Automated needs a test whose name starts with its ID, Manual a check with its ID in `tests/manual-checks.md`, and Both needs one of each.
  - ACs of stories marked Not implemented need neither. No test or check may name one, because it would claim to test something that isn't built.
  - No test or check may name an AC ID that isn't in `docs/user-stories.md`, or a D- ID that isn't in this file.
  - Every test name starts with an AC ID, a D- ID or "Catalog:" (D-38).
  - `tests/ac-coverage.test.js` enforces it.
  - Why it moved: the brief defines acceptance criteria as statements of how the app behaves, and this is a rule about the docs and tests. AC-51 is retired, and the ID isn't reused.
- **D-44 S-7 and S-8 have acceptance criteria.** The brief says each story "has acceptance criteria and a status". (Phase 6 brief check.)
  - S-7 is AC-52 to AC-55, and S-8 is AC-56 to AC-59. Both stories are marked Not implemented, and their criteria describe the planned behavior.
  - Their open questions are settled with assumptions stated in `docs/user-stories.md`, for Ahmad to review. Proposed wording joins the catalog only when a story is built.
  - Not tested (D-43).
- **D-45 Automated test runs and the live site.** (Phase 7.)
  - `.github/workflows/test.yml` runs `npm test` on Node 22 and Node 24 on every push, to any branch.
  - `.github/workflows/pages.yml` runs the tests and then publishes `src/`, and nothing else, to GitHub Pages whenever `main` changes. It can also be started by hand. It's skipped while the repository is private, because Pages needs a public repository on GitHub's free plan.
  - Both use only GitHub's own actions, not npm packages, so the no-dependencies rule still holds.
  - The live URL is https://exists-with-zero.github.io/training-roi-calculator/. Ahmad made the repository public, set `main` as the default branch and turned on Pages, and W-1 works there (2026-12-05).
  - On Pages the Content-Security-Policy comes only from the meta tag, so `frame-ancestors` doesn't apply there (D-40). The delivery notes say so.
- **D-46 The transcript is made from the raw session log, and only the Markdown version is in the repository.** (Phase 7, after the final code review.)
  - `/export` wasn't available in the Claude Code desktop app for this session, so:
    - `transcripts/session-01.md` is made from the raw log in `~/.claude/projects/` by `scripts/transcript-to-md.js`, with no edits. It has every typed prompt exactly as typed and every reply, in order, with times in UTC. Tool calls show their name and input, collapsed, and input text over 600 characters is cut, with the cut marked. Where the session was condensed, Claude Code's summary is included, collapsed. Tool results, Claude's reasoning and text the app added on its own (system reminders, skill instructions, subagents' messages) are only in the raw log.
    - Only `transcripts/session-01.md` goes in the repository. The raw session log and the two QA agents' logs contain local folder names, including a client's name, so Ahmad shares them privately, through a Google Drive link in the email. (Ahmad's decision. The first plan was to put them in `transcripts/` too.)
  - As the very last step, after the session's last message, Ahmad copies the raw logs to `~/Desktop/ahmad-mujtaba-raw-logs/`, outside the repository, and makes the transcript from there. Claude never writes in `transcripts/`.
  - The script uses only Node's built-in modules. It writes only to a `.md` file, so swapped arguments can't overwrite the raw log. `tests/transcript.test.js` covers it.
  - Tried on the real log on 2026-12-05, with the output kept outside the repo: all 33 typed prompts and 136 replies appeared word for word, the log was unchanged, and none of the other projects' folder names appeared.

There are no open proposals.

## Folder layout

```
README.md                         Exactly what the brief lists (see phase 6)
CLAUDE.md                         This file
package.json                      Scripts only (start, test) and engines >=22. No dependencies.
scripts/serve.js                  Local static server, Node built-ins only
scripts/transcript-to-md.js       The raw session log to a Markdown transcript, Node built-ins only (D-46)
src/index.html                    Structure only. Its only text is <title> (N-14), <noscript> (N-16) and the start hint (N-29)
src/styles.css
src/app.js                        Thin: passes events to view.js, writes the screen model into the page, moves focus (D-23)
src/view.js                       Pure: state changes and the screen model
src/validate.js                   Pure: raw text to decimal strings or message IDs (D-05, D-06)
src/exact.js                      Pure: the formulas and rounding; the only module that uses BigInt (D-17)
src/format.js                     Pure: thousands separators and decimal padding
src/text.js                       Pure: all user-facing wording, matching the catalog in docs/user-stories.md
tests/exact.test.js               Unit tests, one file per module
tests/validate.test.js
tests/format.test.js
tests/text.test.js
tests/view.test.js
tests/random-comparison.test.js   Random inputs checked against an independent exact calculation
tests/fixtures/worked-examples.js W-1 to W-14, typed by hand from docs/user-stories.md (not a test file)
tests/fixtures/catalog.js         Reads wording and working from docs/user-stories.md for the tests (not a test file)
tests/source-rules.test.js        Static checks on src/: BigInt only in exact.js; no innerHTML, Intl, network or storage
tests/integration.test.js         Raw text to screen model through the real modules (phase 6)
tests/smoke.test.js               Starts the server and checks every file loads (phase 6)
tests/ac-coverage.test.js         Every criterion of an Implemented story has a test or a manual check (D-43, phase 6)
tests/transcript.test.js          The transcript script (D-46)
tests/acceptance/*.test.js        Acceptance tests written by the independent QA subagent (phase 6)
tests/manual-checks.md            Checks that need a real browser, by AC ID (D-22)
.claude/agents/qa-tester.md       The independent QA subagent: reads docs/ and CLAUDE.md only (phase 6)
docs/product-brief.md             One page: problem, success measures, priorities, non-goals
docs/app-roles.md
docs/jobs-to-be-done.md
docs/user-stories.md              Stories, acceptance criteria, worked examples, exact message wording
docs/architecture.md              Files in src/, public functions, data flow, which tests cover which ACs
docs/uat.md                       UAT scenarios; the user fills in results and signs off
docs/delivery-notes.md            Phase 7: what was built, the evidence, what wasn't tested, limitations, next steps
.github/workflows/test.yml        npm test on Node 22 and 24 on every push (D-45)
.github/workflows/pages.yml       Publishes src/ to GitHub Pages when main changes (D-45)
transcripts/                      session-01.md, made from the raw session log, which isn't in the repo (D-46). Claude doesn't write here.
```

The split of `src/` and the test files was settled in `docs/architecture.md`, approved in phase 3.

## Testing rules

- Every acceptance criterion of a story marked Implemented has at least one test whose name starts with its ID, for example `test('AC-10: rejects "12,5" with the decimal-dot message', ...)`, or a manual check, as its Check type says. An automated coverage check enforces this, and also fails if a test names an AC ID that doesn't exist (D-43).
- A test that checks a decision rather than a criterion starts with its D- ID, and a wording check starts with "Catalog:" (D-38). Every test name starts with one of the three.
- The one exception (D-22): a criterion that can only be checked in a real browser gets a check with the same ID in `tests/manual-checks.md`.
- Write the tests for a criterion before the code that makes them pass.
- Name test files `*.test.js`. Run with no arguments, `node --test` finds files by name pattern, and it looks for a folder called `test/`, not `tests/`.
- User-facing wording is defined once, in the message catalog in `docs/user-stories.md`. Code uses that wording exactly and tests check it.
- Expected values in tests come from the worked examples or from hand calculation, never from running the code.
- **Random comparison test** (`tests/random-comparison.test.js`):
  - Generates at least 10,000 valid input sets from a fixed seed, so every run is the same and any failure can be reproduced. A failure prints the seed and the inputs.
  - Covers the full input limits, weighted toward edge cases: 0, the maximums, whole numbers, cents, and results that land exactly on a half cent or half a tenth.
  - Checks every displayed result, the payback note and "Does not pay back" against a reference calculation written separately in the test file.
  - The reference must not share code with the app. It uses exact fractions rather than fixed-point integers, follows the formulas literally as written in the Formulas table above (including the "÷ 12" and "× 100" steps), and uses its own rounding routine.
  - The reference is first checked against the hand-verified worked examples, so a mistake shared by both implementations would show up there.
- **Independent QA tests** (`tests/acceptance/`):
  - The QA subagent works only from `docs/` and this file, and never reads `src/`.
  - If one of its tests fails, fix the code. If the spec itself is wrong, change it only with the user's agreement. Never edit a QA test to make it pass.
  - The subagent is defined in `.claude/agents/qa-tester.md`. Its tools can read and write files but not run commands, so every file it reads shows in its own log.

## Notes for the delivery write-up

Use these in `docs/delivery-notes.md` (phase 7). The README sticks to the brief's list (phase 6).

### Why exact maths (D-17)

- **Method (2026-12-04).** A throwaway script, which the user chose not to keep in the repo:
  - It generated 300,000 random valid input sets of each kind from a fixed seed.
  - It calculated the five results two ways: plain JavaScript numbers rounded with `Intl.NumberFormat`, and exact BigInt maths rounded half away from zero.
  - It compared the text each would display.
  - Cases where total cost or annual benefit was 0 were skipped.
- **Results:**

  | Inputs | Cases with at least one wrong figure | Which figures |
  |---|---|---|
  | Amounts and hours to the cent: learners 1–500, license 0–499.99, training hours 0–39.99, hourly cost 0–119.99, hours saved 0.01–10.00 | 4,855 of 299,971 (1.6%) | 1,979 total cost, 3,351 net benefit, 3 ROI, 3 payback |
  | Whole numbers only | 6 of 299,988 | All ROI |
  | Quarter hours, whole-number rates | 10 of 299,997 | All ROI |

- **The clearest example (W-3):** 2 learners, license 29.45, 0.75 training hours, 32.99 per hour.
  - Total cost is exactly 108.385, which should display as 108.39.
  - Floating-point maths computes 108.38499999999999 and displays 108.38, a cent short, before any rounding choice comes into it.
- **Other cases:**
  - W-4 has an exact ROI of 91.25%, which floating-point maths displays as 91.2% instead of 91.3%.
  - W-5 has an exact payback of 0.65 months, which floating-point maths displays as 0.6 instead of 0.7.
- **Cross-check.** The worked examples' expected values were confirmed by two separate exact implementations: JavaScript BigInt and Python's `fractions` module.

### Evidence that the tests catch real bugs (phase 4)

The user's view, from the phase 4 review: this is the best proof that the tests mean something.

- **Tests failed before the code existed.** Each test file was first run against a stub module whose functions throw. Every test failed, apart from three in `random-comparison.test.js` that check only the reference calculation and the input generator.
- **Planted bugs (2026-12-04).**
  - Method: `src/`, `tests/`, `docs/` and `package.json` were copied to a throwaway folder outside the repo. One line of `src/exact.js` was changed per bug, and the full suite was run. The copy was then deleted.
  - Results:

    | Planted bug | Tests that failed | Random comparison (20,000 cases) |
    |---|---|---|
    | None (the real code) | 0 of 145 | 0 mismatches |
    | A: wrong rounding of negative values. Halves went toward zero instead of away from it, and some small negative values were also misrounded | 9 of 145, including the AC-05 tests for a negative half cent and a negative ROI of exactly -0.05%, and W-12 | 1,492 mismatches |
    | B: the W-8 trap. The payback note was driven by "cost is more than benefit" alone, so a program with no benefit got the note | 4 of 145, including both tests named for the W-8 trap | 3,314 mismatches, exactly the cases with 0 hours saved |

  - Before writing `docs/delivery-notes.md`, repeat this check on the final code, so the numbers match what's delivered.
  - **Repeated on the final code (2026-12-05),** the same way, with the whole working tree copied. None: 0 of 671 failed and 0 mismatches. A: 32 of 671 failed, with 1,603 mismatches in the 20,000-case random comparison (and 136 in QA's own 10,000-case test). B: 9 of 671 failed, with 2,995 mismatches (1,653 in QA's). The numbers differ from phase 4 because the suite and the random inputs have grown since. `docs/delivery-notes.md` uses these.
  - **Repeated again after the final code review (2026-12-05):** the same 32 and 9 failures, now of 676 tests, and the same mismatch counts.
  - **Repeated once more with the transcript script's tests (D-46, 2026-12-05):** the same 32 and 9 failures, now of 691 tests, and the same mismatch counts.
- **Node versions.** The 145 tests passed on Node 22.23.5 and Node 24.2.0. The user also ran them on Node 22 from the terminal.

### Phase 6 evidence (2026-12-04)

- **Independent QA.**
  - This session didn't pick up `.claude/agents/qa-tester.md`, created mid-session, as an agent type. So a general-purpose subagent ran with the same instructions word for word, limited by instruction to Read, Grep, Glob, Write and Edit.
  - Its log shows it opened only `CLAUDE.md` and files in `docs/`, wrote only in `tests/acceptance/`, and ran no commands.
  - It wrote 10 files with 324 tests. All passed on their first run against the code, so no code changes were needed.
  - It listed gaps in the spec, where the docs didn't say what should happen. After the phase 6 review, Ahmad had the app's existing behavior written in, with no behavior change: six cases became AC-60 to AC-65 under their stories, and the server's 405 and busy-port behavior went into `docs/architecture.md`.
  - Each new criterion has tests named after it. Ten bugs were planted, one at a time, in a throwaway copy, and the new tests caught every one. Five of them failed no older test in the whole suite, QA's included: both AC-63 bugs (no repeated announcement, no repeated focus move), two AC-65 bugs (tabs not trimmed, a minus sign after a space missed) and the missing PORT hint when all 20 ports are busy.
- **Claude's Chrome run** of `tests/manual-checks.md`:
  - Setup: Chrome 158, headless, with DevTools open, driven through the DevTools protocol.
  - 46 of 46 checks passed, including a second run with Chrome's locale set to German (AC-04).
  - The results are in Claude's phase 6 summary, not in the checklist, whose results columns are Ahmad's.
  - With DevTools docked, a 1280 × 720 window gives the page 725 × 633, so it shows the one-column layout, and results scroll into view as on a phone (D-39). That's the design, not a fault.
- **QA rerun on AC-60 to AC-65.** The registered `qa-tester` agent type ran this time, so its tool limits came from its definition.
  - Its log shows it listed `docs/` and `tests/acceptance/`, and read `docs/user-stories.md`, `docs/architecture.md` and three of its own earlier test files. It wrote only `tests/acceptance/new-criteria.test.js`. `CLAUDE.md` reached it through the context Claude Code gives every agent.
  - 110 tests, all passed on their first run, so no code changes were needed.
  - It found wording problems in the new criteria: AC-62 read literally conflicts with AC-35 while N-09 shows, and AC-60 doesn't mention Clear all. Ahmad decides on them.
- **Wording fixes after the QA rerun.** Ahmad accepted the QA agent's five wording fixes (AC-60, AC-62, AC-64, AC-65, and the M-01 and M-03 "When" cells), with no behavior change. Two more AC-65 tests cover thin, en, narrow non-breaking and ideographic spaces.
- **Ahmad's manual checks and UAT (2026-12-04).**
  - Chrome 158.0.8127.38 (arm64, macOS) only. Safari and Firefox weren't tested, and Edge isn't tested separately.
  - The results are in `tests/manual-checks.md` and `docs/uat.md`, recorded as Ahmad gave them.
  - Not done: AC-04 by hand, AC-43's VoiceOver row, AC-44, AC-63's manual half, D-30 step 2 (JavaScript off) and D-42's short-window step. AC-41's phone keypad passed on Ahmad's iPhone, on the live URL, in phase 7.
  - AC-47's fresh clone ran 559 tests, before the QA rerun's 110 were pushed, with Wi-Fi left on.
  - UAT-1 to UAT-7 passed, all run in Chrome, and Ahmad signed off both roles. UAT-6 used a Chrome Incognito window instead of a second browser.
  - Bugs found: one, the DevTools console errors from the CSP, already fixed in phase 5 (D-41). None in this round.
- **Full suite:** 546 tests passed on Node 22.23.5 and Node 24.2.0 at the end of phase 6, 559 after AC-60 to AC-65 were added, 669 with the QA rerun, 671 after the wording fixes, 676 after the final code review, and 691 with the transcript script's tests (D-46).

## Backlog (agreed to be out of scope for now)

Keep this list and the non-goals marked "backlog" in `docs/product-brief.md` in step: the same items, in the same order.

- Completion-rate input, and ramp-up time before benefits start
- Multi-year view and discounting (the time value of money), see assumption A-6
- Sharing, export or a print layout (story S-7)
- Comparing programs side by side (story S-8)
- Choosing a currency
- Number formats for other countries, such as decimal commas and Indian digit grouping (see Known limitations in `docs/user-stories.md`)
- Saving inputs between visits
