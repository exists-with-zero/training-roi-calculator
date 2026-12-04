# Delivery notes

## What was built and why

A Training ROI Calculator for L&D managers and the finance approvers who check their case. The manager enters five figures about an online training program and gets its Year 1 total cost, annual benefit, net benefit, ROI and payback period. Every result comes with its working and the assumptions behind it, so finance can redo each step on a calculator.

KnowledgeCity's customers are L&D managers, and the hard part of their job is usually getting finance to approve the spend, not choosing a program. So the calculator puts the case in finance's terms and makes it checkable.

It's plain HTML, CSS and JavaScript with no dependencies. It runs on Node 22 or later with `npm start`, needs no internet connection, and sends nothing anywhere. It's also live at https://exists-with-zero.github.io/training-roi-calculator/, published from `src/` with GitHub Pages. Stories S-1 to S-6 are implemented. S-7 (share or export) and S-8 (compare programs) have acceptance criteria but aren't built.

I directed the work and reviewed everything. Claude Code (Claude Opus 5.5) wrote all the code, tests and documents. I also used Claude on claude.ai (Claude Opus 5.5) to talk through options and review the output. Every decision is recorded, with its reason, in `CLAUDE.md`.

Time spent: about 5 hours in the Claude Code session, plus planning time beforehand.

## Key decisions

- **The formulas exactly as given.** No ramp-up, completion rate or discounting. Instead the six assumptions behind them are listed next to the results, and the results are labeled "Year 1" (D-04).
- **Exact arithmetic.** Results are right to the last digit shown for every valid input, using whole-number (BigInt) arithmetic. Halves round away from zero, like Excel's ROUND, so a finance spreadsheet agrees with the app (D-16, D-17). See the evidence below.
- **The working shows exact amounts.** Where rounding would hide digits it shows, for example, "108.385 (shown as 108.39)", and later lines use the exact amount, so every line adds up on a calculator (D-26).
- **Division by zero is blocked, with a fix.** A total cost of 0, or one too small to show as more than 0.00, gets "Total cost must be more than 0. Enter a license cost or training hours." (D-01, D-33). A program with no benefit is allowed: ROI -100.0% and "Does not pay back" (D-02).
- **Losses stand out.** A program that loses money gets a warning, and a payback over 12 months gets a note. Neither relies on color alone (D-03, D-20, D-25).
- **Results only on Calculate.** Changing any input clears them, so the results on screen always match the inputs on screen (D-10).
- **One number format everywhere.** A comma between thousands and a dot for decimals, whatever the browser's language, and no currency symbol, because the company sells globally (D-07, D-19).
- **Everything on screen comes from a pure function** that is tested without a browser. `app.js` only copies it into the page (D-23).
- **Private by design.** No network requests, cookies, storage, analytics or web fonts, backed by a Content-Security-Policy (AC-50).
- **Node 22 or later,** because Node 20 reached end of life on 30 April 2026 (D-13).

## Testing evidence

All 691 automated tests pass on Node 22.23.5 and Node 24.2.0. A GitHub Actions workflow runs them on Node 22 and 24 on every push.

**Why exact maths.** I asked for evidence rather than an assertion. A throwaway script compared ordinary JavaScript floating-point maths with exact maths over 300,000 random inputs of each kind:

| Inputs | Cases with at least one wrong figure |
|---|---|
| Amounts and hours to the cent | 4,855 of 299,971 (1.6%) |
| Whole numbers only | 6 of 299,988 |
| Quarter hours, whole-number rates | 10 of 299,997 |

The clearest case is W-3: total cost is exactly 108.385, which should show as 108.39. Floating-point maths computes 108.38499999999999 and shows 108.38, a cent short. The other options didn't solve this:
- Integer cents would mean rounding partway through the calculation (0.75 hours × 32.99 = 24.7425).
- Floating-point workarounds fix most cases, but can't be proven to fix all of them.
- Plain integers run out of exact range at the input limits.

**Random comparison.** 20,000 random inputs from a fixed seed, weighted toward the edge cases, are run through the whole app. Each one is checked against a separate reference calculation that uses exact fractions and shares no code with the app. The reference is itself checked against the hand-verified worked examples. Result: 0 mismatches.

**Planted bugs.** To show the tests catch real mistakes, single-line bugs were planted in a throwaway copy of the final code, one at a time, and the full suite was run (2026-12-05):

| Planted bug | Tests that failed | Random comparison (20,000 cases) |
|---|---|---|
| None (the delivered code) | 0 of 691 | 0 mismatches |
| A: negative values rounded the wrong way (halves toward zero, and some small negatives to -1) | 32 of 691 | 1,603 mismatches |
| B: the payback note shown for a program with no benefit at all (W-8) | 9 of 691 | 2,995 mismatches |

In phase 6, ten more bugs were planted for the six criteria added after QA (AC-60 to AC-65) and for the server. Every one was caught. Five of them failed only the new tests, which shows the new criteria were worth adding. Earlier, in phase 4, the unit tests were run against stub modules before the code was written, and all failed apart from three that check only the reference calculation.

**Independent QA.** A separate Claude agent wrote acceptance tests from the specification alone: `docs/` and `CLAUDE.md`. Its logs show it never opened `src/`.
- It wrote 434 tests over two runs (324, then 110 for the criteria added later). All passed the first time, and no code had to change.
- The first run used a general-purpose agent that was limited by its instructions. The second used a dedicated QA agent whose tools couldn't run commands.
- Where QA found the docs silent or unclear, the app's existing behavior was written into six new criteria (AC-60 to AC-65), and five passages were reworded.

**Other automated checks.**
- Integration tests run from text typed into the fields to what the screen shows.
- A smoke test starts the server and checks that every file loads and nothing outside `src/` is served.
- Static checks on the source cover BigInt only in `exact.js`, no `innerHTML`, and no network or storage calls.
- A coverage check confirms that every acceptance criterion of an implemented story has its test or manual check.

**Manual checks.** I ran `tests/manual-checks.md` in Chrome 158.0.8127.38 (arm64, macOS):
- Passed: keyboard use, labels, Enter, Clear all, the error summary, typed text kept, results clearing on any change (paste and cut-then-undo included), and layout from phone width to maximum zoom.
- Passed: no console errors, and no requests beyond the app's 8 files. Storage was 0 B.
- Passed: losses still stand out with Chrome's no-color (achromatopsia) emulation.
- Passed: a fresh clone from GitHub ran `npm test` and `npm start`.
- Passed on my iPhone, on the live URL: a digits-only keypad for Number of learners and a decimal keypad for the other four (AC-41).
- Lighthouse scored accessibility 100 on the start page.
- Claude also ran the checklist in headless Chrome through the DevTools protocol: 46 of 46 of its checks passed, including one with Chrome's language set to German.

**User acceptance testing.** I ran all seven scenarios in `docs/uat.md` in Chrome, acting as the L&D Manager and as the Finance Approver. All passed, and I signed them off on 2026-12-04.
- UAT-1, entering a program from a note, took 27.88 seconds against a target of under 2 minutes.
- In UAT-5 I checked 593.82 − 108.385 = 485.435 on a calculator.
- Because I directed the build, this shows that the flows work as specified. It doesn't show that first-time users find the app easy.

**Bugs found in manual testing:** one, the console errors caused by the security policy when DevTools is open. It was fixed in phase 5 (D-41). None were found in the final round.

## Final code review

At the end, Claude Code's `/code-review` went over everything that ships: `src/`, the server, `package.json`, the workflows and the README. It reported 10 issues, 4 of them important.

Fixed, with the tests written first where there was code to test:
- **"0,750" was read as 750.** A first group with a leading zero, as in "0,750" or "00,450", passed as a thousands separator, so 0.75 training hours became 750 with no message. It now gets "Use a dot for decimals" (AC-14).
- **The server could exit without a word.** Started directly through a path that goes through a symlink, `scripts/serve.js` didn't recognize that it was being run, and quit silently. `npm start` wasn't affected. It now compares real paths.
- **Inherited names were accepted as field names.** `update()` and `message()` accepted names such as "toString" that every JavaScript object has. The page never sends them. Both now accept only their own keys.
- **README:** the Download ZIP route now uses the right folder name, `training-roi-calculator-main`, and a new line shows how to set `PORT` on Windows.
- **`CLAUDE.md`:** D-12 now lists every case in which the server stops.

Left as they are:
- **Decimal-comma iPhones:** listed under Known limitations below. Not tested on a device.
- **The start hint can flash on the live site** while the scripts load. A CSS-only fix would need a delayed animation, which the design rules out (D-40), so it stays.
- **Two README lines beyond the brief's list,** about GitHub Actions and these notes: kept, by my choice.
- **`transcripts/.gitkeep`:** Claude created this empty file in phase 1, against the rule that Claude never writes in `transcripts/`. It's harmless and stays.

The planted-bug check above was repeated after these fixes. The same tests failed, and the mismatch counts didn't change.

## What I did not test

- **Safari and Firefox.** Edge wasn't tested separately, because it uses the same engine as Chrome. The brief asks for one browser.
- **A screen reader.** VoiceOver wasn't used, so no person has listened to the announcements (AC-44, AC-63) or to how fields read with their errors (AC-43).
- **The German language setting by hand** (AC-04). It's covered by automated tests and Claude's scripted Chrome run only.
- **Wi-Fi off** (AC-47). The fresh clone ran with Wi-Fi on. The Network panel showed no requests beyond the app's own files.
- **JavaScript off** (D-30) and the **form on a short window** (D-42) weren't checked by hand.
- **Real users.** No L&D managers or finance approvers have tried it.

## Known limitations

- **The formulas are optimistic.** They assume every learner finishes, savings start on day one, and every saved hour is worth the full hourly cost. The app states these assumptions but doesn't model them.
- **Year 1 only,** one program at a time, no currency, and nothing is saved, shared or exported.
- **"1,500" always means one thousand five hundred.** Someone who uses a decimal comma and means 1.5 gets 1,500 without a message, though the working shows the value as read. Indian-style grouping ("12,34,567") gets a message that doesn't describe the problem well.
- **Decimal-comma iPhones.** On an iPhone set to a region that writes decimals with a comma, such as Germany, the decimal keypad may show a comma instead of a dot. The app expects a dot (D-06), because the company is US-based (D-07), so that user may have no dot key to type. This wasn't tested on a device.
- **A tiny loss can show as zero.** W-12's ROI is -0.001% and shows as 0.0%. The warning, the -0.50 net benefit and the payback note still show the loss.
- **On GitHub Pages, the security policy is weaker.** The local server sends the full policy as a header. Pages can't send custom headers, so there the policy comes from the page's own meta tag. A meta tag can't include the rule that stops other sites from showing the page in a frame.

## Transcript

`/export` wasn't available in the Claude Code desktop app for this session, so the transcript is made from the raw session log that Claude Code keeps in `~/.claude/projects/`.

- `transcripts/session-01.md` is generated from it by `scripts/transcript-to-md.js`, with no edits: every prompt exactly as typed and every reply, in order, with times in UTC, and each tool call by name and input. Tool results and Claude's internal reasoning are only in the raw log.
- Only `transcripts/session-01.md` is in the repository. The raw session log and the logs of the two QA agents contain local folder names, including a client's name, so they aren't. I'm sharing them privately, through a Google Drive link in my email.

## What I'd build next

1. Test with a few real L&D managers and finance approvers.
2. Finish the checks not done: Safari, Firefox and VoiceOver.
3. A completion-rate input, the first answer to the optimistic formulas.
4. Then the rest of the backlog, in order: ramp-up time, a multi-year view with discounting, sharing or export (S-7), comparing programs (S-8), choosing a currency, other number formats, and saving inputs.
