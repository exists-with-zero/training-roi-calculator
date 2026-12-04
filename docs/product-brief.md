# Product brief: Training ROI Calculator

## Problem

An L&D manager who wants to buy an online training program has to convince finance that it pays for itself. Without a shared tool, they build a spreadsheet for each case. Its assumptions are hidden inside formulas, and small slips go unnoticed: a blank cell treated as zero, a rounding difference, a decimal comma read as a thousands separator. The Finance Approver then can't tell how the figures were reached, so they rebuild them or send the case back.

## What we're building

A single-page calculator. The L&D manager enters five figures about one program:

- number of learners
- license cost per learner
- training hours per learner
- average employee cost per hour
- hours saved per learner per month

They get five Year 1 results: total cost, annual benefit, net benefit, ROI and payback period. Every result is shown with its working and the assumptions behind it, so the Finance Approver can check it. It runs locally in a browser, with nothing to sign up for and no data leaving the machine.

## Who it's for

- **L&D Manager.** Builds the case.
- **Finance Approver.** Checks it.

See `app-roles.md`.

## Success measures

We can test these before delivery:

| Measure | Target | How it's checked |
|---|---|---|
| Correct results | Every displayed result matches an exact calculation of the formulas, to the last digit shown | Worked examples, plus at least 10,000 random valid inputs compared with an independent exact calculation |
| No broken output | NaN, Infinity, blank results or results that no longer match the inputs never appear | Automated tests over valid and invalid inputs |
| Every mistake explained | Each invalid input gets a specific message that says how to fix it | Automated tests against the message catalog in `user-stories.md` |
| Finance can check the working | A Finance Approver reproduces every result from the "How this was calculated" section with a calculator or spreadsheet | UAT scenario, signed off by the user |
| Quick to use | Someone with the five figures to hand gets a result in under 2 minutes, with no instructions | UAT scenario, timed |
| Easy to run | With only Node 22 or later installed, `npm start` and `npm test` work first time from a fresh copy | Phase 6 check, then by the reviewer |

After release we'd also track one outcome measure, but this version can't: it collects no data. The measure would be the share of training business cases that finance approves without asking for the numbers to be reworked.

## Priorities

When two of these conflict, the one higher up wins.

1. **Correct numbers.** Never a wrong, impossible or out-of-date result.
2. **Clear when something's wrong.** Every rejected input says what to do instead.
3. **Open to checking.** Finance can see the working and the assumptions.
4. **Easy to run and review.** No accounts, keys, installs or internet beyond Node.
5. **Accessible and works in all four browsers** (Chrome, Edge, Firefox, Safari), meeting WCAG 2.1 AA.
6. **Visual polish.** Clean and readable, but last.

## Non-goals for this version

- Sharing, exporting or printing results (kept as backlog story S-7)
- Comparing programs side by side (kept as backlog story S-8)
- Choosing a currency, or number formats for other countries (backlog)
- Completion rates, ramp-up time, multi-year views or discounting (backlog)
- Saving inputs between visits (backlog)
- Accounts, logins or an approval workflow inside the app
- Translations

Items marked backlog are listed in `CLAUDE.md`. The rest aren't planned.

## Known risk

The formulas are optimistic. They assume that every learner finishes, that the time savings start on day one, and that every saved hour is worth the full hourly cost. We keep the formulas as written and show these assumptions next to the results, so finance can challenge them. A completion-rate input is the first candidate for the next version.
