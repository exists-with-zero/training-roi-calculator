# Training ROI Calculator

## What it is and who it's for

A small web app for working out whether an online training program pays for itself in its first year.

- **L&D Managers** enter five figures about a program: number of learners, license cost per learner, training hours per learner, average employee cost per hour, and hours saved per learner per month. They get its Year 1 total cost, annual benefit, net benefit, ROI and payback period, to make the case to their finance team.
- **Finance Approvers** check that case. Every result comes with its working ("How this was calculated") and the assumptions behind it, so each step can be redone on a calculator.

Results are exact to the last digit shown, for every valid input. Invalid input gets a message that says how to fix it. The app runs in the browser on your own computer: no account, no internet connection, and none of the figures leave the browser.

The roles, jobs and user stories are in `docs/app-roles.md`, `docs/jobs-to-be-done.md` and `docs/user-stories.md`.

**Live version:** https://exists-with-zero.github.io/training-roi-calculator/. It's the same app, published from `src/` with GitHub Pages. To run it on your own computer, follow the steps below.

## Why I chose this calculator

KnowledgeCity sells training to companies, so the people who buy it are L&D managers. The hardest part of their job usually isn't picking a program: it's getting finance to approve the spend. A generic calculator wouldn't show that I understand KnowledgeCity's customers. A training ROI calculator puts the L&D manager's case in the language finance uses (cost, return and payback), with the working shown so finance can check it. It's also small enough to build properly in the time available, but it has real edge cases, such as money rounding, zero cost and loss-making programs, that test whether the requirements are written well.

## Prerequisites

- **Node.js 22 or later.** Download it from [nodejs.org](https://nodejs.org/en/download) (the LTS version is fine). npm comes with it. Check with `node --version`.
- A current version of Chrome, the browser the app was tested in (see Browsers under Assumptions).

Nothing else: no `npm install`, accounts, API keys or internet connection.

## Install and start

Installing means getting a copy of this repository. There is nothing for npm to install: the app has no dependencies.

1. Get a copy, either with Git:

   ```bash
   git clone https://github.com/exists-with-zero/training-roi-calculator.git
   ```

   or on GitHub with Code > Download ZIP, then unzip it.

2. Go into the folder. After `git clone` it's called `training-roi-calculator`:

   ```bash
   cd training-roi-calculator
   ```

   From the ZIP it's called `training-roi-calculator-main`, in the folder you unzipped it in:

   ```bash
   cd training-roi-calculator-main
   ```

3. Start the app:

   ```bash
   npm start
   ```

4. Open the address it prints, usually `http://127.0.0.1:8080`.

If port 8080 is busy, the app tries the next port up, for up to 20 ports, and prints the one it's using. To choose the port yourself, set `PORT`:

```bash
PORT=3000 npm start
```

On Windows, use `$env:PORT=3000; npm start` in PowerShell, or `set "PORT=3000" && npm start` in Command Prompt.

Stop it with Ctrl+C. Use `npm start` rather than opening `src/index.html` directly: most browsers won't run the app's JavaScript from a file, and the page says so.

## Run the tests

```bash
npm test
```

This runs every automated test with Node's built-in test runner. They include:

- **Unit tests** for each module in `src/`.
- **A random comparison test:** 20,000 random inputs, from a fixed seed, checked against a separate exact calculation.
- **Integration tests:** from text typed into the fields to what the screen shows, through the real modules.
- **A smoke test** that starts the server and checks that every file loads, and that nothing outside `src/` is served.
- **Acceptance tests** in `tests/acceptance/`, written by an independent QA agent from the docs alone, without seeing the code.
- **A coverage check:** every acceptance criterion of a story marked Implemented has its test or manual check.

GitHub Actions also runs `npm test` on Node 22 and Node 24 on every push.

Checks that need a person in a browser, such as keyboard use and screen reader announcements, are in `tests/manual-checks.md`. User acceptance test scenarios are in `docs/uat.md`. What was tested, and what wasn't, is summed up in `docs/delivery-notes.md`.

## AI tool and model

The Claude Code desktop app, with Claude Opus 5.5. It wrote all the code, tests and documents, under my direction and review.

I used two AI tools: Claude Code to write all the code, and Claude (claude.ai) to talk through options and review the output. Both the technical and the business direction were mine: who the app is for, what it must do, the architecture, the decisions and what to fix. On claude.ai I also used Claude Opus 5.5.

The acceptance tests in `tests/acceptance/` were written by a separate Claude Code subagent on the same model, given only the docs and `CLAUDE.md`. `CLAUDE.md` records the decisions I made along the way.

Time spent: about 5 hours in the Claude Code session, plus planning time beforehand.

## Code changed by hand

None. I haven't edited any code by hand.

## Assumptions

### Behind the calculation

The formulas are used exactly as given, and the app lists these assumptions next to the results:

1. Learners start saving time at the start of the year and keep saving it for all 12 months. Time spent training doesn't delay the benefit.
2. Every learner completes the training and saves the stated hours.
3. Each hour saved is worth the full average employee cost per hour.
4. Training time and time saved are valued at the same hourly cost.
5. The only costs are the license and the time spent training. Setup, administration and other costs aren't included.
6. The figures cover one year only. Later years and the time value of money aren't included.

### How open questions were settled

- **Browsers.** The brief asks for one current browser. I tested the app in Chrome 158.0.8127.38 (arm64, macOS) only. Safari and Firefox weren't tested, and Edge wasn't tested separately, because it uses the same engine as Chrome.
- **Node version.** The brief gives Node.js 20 as an example. Node 20 reached end of life on 30 April 2026, so the app requires Node 22 or later, and the tests pass on Node 22 and Node 24.
- **Division by zero.** A total cost of zero would make ROI and payback impossible to calculate, so it's blocked with "Total cost must be more than 0. Enter a license cost or training hours." The same applies to a total cost too small to show as more than 0.00.
- **No benefit.** Allowed: ROI shows -100.0% and payback shows "Does not pay back".
- **Payback over 12 months.** Shown, with a note that it's beyond the one-year period.
- **Loss-making programs** get a warning at the top of the results. Negative figures keep their minus sign and are marked in a way that doesn't rely on color.
- **Currency.** None is shown, because the company sells globally. Field labels carry the unit ("per learner", "per hour").
- **Number format.** A dot for decimals and commas between thousands, in every browser and language setting, so figures paste into a spreadsheet as numbers. "1,500" is read as one thousand five hundred. "12,5" is rejected with "Use a dot for decimals, e.g. 12.5". Currency symbols, negative numbers and scientific notation such as "1e3" are rejected, each with its own message.
- **Input limits,** which the brief doesn't give:

  | Field | Allowed |
  |---|---|
  | Number of learners | Whole number, 1 to 100,000 |
  | License cost per learner | 0 to 100,000, up to 2 decimal places |
  | Training hours per learner | 0 to 1,000, up to 2 decimal places |
  | Average employee cost per hour | More than 0, up to 1,000, up to 2 decimal places |
  | Hours saved per learner per month | 0 to 160, up to 2 decimal places |

- **Rounding.** Only for display, never partway through the calculation. Amounts show 2 decimal places, ROI and payback 1. Halves round away from zero, like Excel's ROUND, so a spreadsheet check agrees with the app. Where rounding hides digits, the working shows the exact amount used, for example "108.385 (shown as 108.39)".
- **Exact arithmetic.** Ordinary floating-point maths in JavaScript gets the last digit wrong for about 1 in 60 inputs with cents. For example, it shows 108.38 where the exact answer, 108.385, rounds to 108.39. So the app calculates with exact whole numbers instead.
- **When results show.** Results appear only when you select Calculate, and changing any input clears them, so the results on screen always match the inputs on screen.
- **Spelling.** US English, because the company is US-based.
- **Stories not built.** Sharing or exporting a summary (S-7) and comparing two programs (S-8) are marked Not implemented. Their acceptance criteria describe the planned behavior, and the assumptions behind them are in `docs/user-stories.md`.
- **User acceptance testing.** I ran the scenarios in `docs/uat.md` myself, in Chrome, acting as each role. As I directed the build, they show that the flows work as specified, not that first-time users find the app easy.

## Transcript

`/export` wasn't available in the Claude Code desktop app for this session, so the transcript is made from the raw session log that Claude Code keeps in `~/.claude/projects/`.

- `transcripts/session-01.md` is generated from that raw log by `scripts/transcript-to-md.js`, with no edits. It has every prompt exactly as typed and every reply, in order, with times in UTC, and shows each tool call by name and input. Tool results and Claude's internal reasoning are only in the raw log.
- Only `transcripts/session-01.md` is in this repository. The raw session log and the logs of the two QA agents that wrote `tests/acceptance/` contain local folder names, including a client's name, so they aren't. I'm sharing them privately, through a Google Drive link in my email.

To generate the Markdown version from the raw log:

```bash
node scripts/transcript-to-md.js path/to/session-01.jsonl transcripts/session-01.md
```

## Repository layout

The root of this repository is the `ahmad-mujtaba-calculator` package that the brief describes, so the layout matches, although the repository's name is different.
