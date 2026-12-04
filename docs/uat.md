# User acceptance testing

These scenarios check that the calculator does the jobs in `jobs-to-be-done.md` for both roles in `app-roles.md`. Ahmad runs each one, acting as the role it names, and fills in the results and the sign-off. Claude wrote the scenarios and left every result empty.

**What this shows, and what it doesn't.** Ahmad directed the build and knows the app. So these scenarios show that the flows work as specified, from start to finish, the way each role would use them. They aren't evidence that first-time users find the app easy: that needs testing with real L&D managers and finance approvers, which is a next step (see `product-brief.md`).

## Before you start

- Start the app with `npm start` and open the address it prints, in Chrome or Safari.
- Have a stopwatch ready (a phone is fine) for UAT-1.
- For the Finance Approver scenarios, have a calculator or a spreadsheet ready.
- Inputs are written in field order: Number of learners · License cost per learner · Training hours per learner · Average employee cost per hour · Hours saved per learner per month.

Every expected figure comes from the worked examples in `user-stories.md` or, for the new figures in UAT-1 to UAT-3, from an exact calculation of the formulas written separately from the app.

## Summary

| ID | Run by | Job | Scenario | Result |
|---|---|---|---|---|
| UAT-1 | Ahmad, acting as L&D Manager | J-1 | Get a result in under 2 minutes (timed) | Pass |
| UAT-2 | Ahmad, acting as L&D Manager | J-2 | Find out early that a program won't pay off, and try other values | Pass |
| UAT-3 | Ahmad, acting as L&D Manager | J-1 | Fix figures typed the wrong way | Pass |
| UAT-4 | Ahmad, acting as L&D Manager | J-1 | A program with no cost is stopped, then start again | Pass |
| UAT-5 | Ahmad, acting as Finance Approver | J-3 | Reproduce every result from the working | Pass |
| UAT-6 | Ahmad, acting as Finance Approver | J-3 | Get the manager's result from the manager's figures, and question the assumptions | Pass |
| UAT-7 | Ahmad, acting as Finance Approver | J-3 | Check a case that only just loses money | Pass |

---

## UAT-1 Get a result in under 2 minutes (timed)

**Run by:** Ahmad, acting as L&D Manager · **Job:** J-1 Get the training budget approved · **Stories:** S-1

**Situation.** You're preparing to ask finance for a leadership program. You have its figures on a note:

> 120 learners. License 349.50 per learner. 6 hours of training each. Our average employee cost is 38.75 an hour. We expect each learner to save 1.5 hours a month.

**Steps**

1. Load the page. Put the note where you can read it.
2. Start the stopwatch.
3. Enter the five figures and select Calculate.
4. Stop the stopwatch when all five results show.

**Expected**

- The results show in under 2 minutes:

  | Total cost | Annual benefit | Net benefit | ROI | Payback period |
  |---|---|---|---|---|
  | 69,840.00 | 83,700.00 | 13,860.00 | 19.8% | 10.0 months |

- No warning and no payback note.

| Time taken | Result | Notes |
|---|---|---|
| 27.88 seconds | Pass | |

## UAT-2 Find out early that a program won't pay off, and try other values

**Run by:** Ahmad, acting as L&D Manager · **Job:** J-2 Find out early when a program won't pay off · **Stories:** S-1, S-3, S-6

**Situation.** A vendor has quoted 600 per learner for 50 learners. Before the finance meeting, you want to know whether it pays off in the first year, and what price would make it work.

**Steps**

1. Enter 50 · 600 · 10 · 40 · 2 and select Calculate (W-7).
2. Change License cost per learner to 500.
3. Select Calculate.
4. Change License cost per learner back to 400 and Hours saved per learner per month to 0, and select Calculate (W-8: 50 · 400 · 10 · 40 · 0).

**Expected**

- Step 1: the warning "This program costs more than it returns in Year 1" shows at the top of the results. Net benefit -2,000.00, ROI -4.0%, payback 12.5 months with the note "Longer than the 12-month period this calculation covers". The losses are marked by their minus signs and a bar, not only by color.
- Step 2: the old results disappear as soon as the value changes, and "Inputs changed. Select Calculate to see updated results." shows instead.
- Step 3: 45,000.00 · 48,000.00 · 3,000.00 · 6.7% · 11.3 months, with no warning and no note.
- Step 4: 40,000.00 · 0.00 · -40,000.00 · -100.0% · "Does not pay back", with the warning but no payback note.

| Result | Notes |
|---|---|
| Pass | |

## UAT-3 Fix figures typed the wrong way

**Run by:** Ahmad, acting as L&D Manager · **Job:** J-1 Get the training budget approved · **Stories:** S-2

**Situation.** You copy the figures from a colleague's email, which writes them their own way.

**Steps**

1. Enter `1,500` · `£400` · `12,5` · (leave empty) · `2.555` and select Calculate.
2. Use the links in the error summary to go to each field with a problem, and fix it: `400`, `12.5`, `40` and `2.5`.
3. Select Calculate.

**Expected**

- Step 1: no results. A box headed "There is a problem" lists the four problems, and focus moves to it. Each field shows its own message:
  - License cost per learner: "Enter the license cost per learner without a currency symbol"
  - Training hours per learner: "Use a dot for decimals, e.g. 12.5", listed in the box as "Training hours per learner: Use a dot for decimals, e.g. 12.5"
  - Average employee cost per hour: "Enter the average employee cost per hour"
  - Hours saved per learner per month: "Hours saved per learner per month can have up to 2 decimal places"
  - Number of learners has no message: "1,500" is read as 1,500.
- Every field still holds what was typed.
- Step 2: each link moves focus to its field. The messages stay until Calculate.
- Step 3: 1,350,000.00 · 1,800,000.00 · 450,000.00 · 33.3% · 9.0 months.

| Result | Notes |
|---|---|
| Pass | |

## UAT-4 A program with no cost is stopped, then start again

**Run by:** Ahmad, acting as L&D Manager · **Job:** J-1 Get the training budget approved · **Stories:** S-5, S-6

**Situation.** You try a free course that needs no training time, by mistake, then start over.

**Steps**

1. Enter 50 · 0 · 0 · 40 · 2 and select Calculate.
2. Select Clear all.
3. Enter W-1: 50 · 400 · 10 · 40 · 2, and select Calculate.

**Expected**

- Step 1: no results. "Total cost must be more than 0. Enter a license cost or training hours." shows under License cost per learner and in the error summary. Nothing shows as 0, NaN or Infinity.
- Step 2: no confirmation is asked for. All five fields are empty, every message is gone, "Your Year 1 results will appear here." shows, and focus is on Number of learners.
- Step 3: 40,000.00 · 48,000.00 · 8,000.00 · 20.0% · 10.0 months.

| Result | Notes |
|---|---|
| Pass | |

## UAT-5 Reproduce every result from the working

**Run by:** Ahmad, acting as Finance Approver · **Job:** J-3 Check how the return was worked out · **Stories:** S-4

**Situation.** A manager's case for a short compliance course says total cost 108.39 and net benefit 485.44. You want to check each figure yourself before approving.

**Steps**

1. Enter the manager's figures: 2 · 29.45 · 0.75 · 32.99 · 0.75 (W-3), and select Calculate.
2. In "How this was calculated", redo every line with numbers on your calculator or in a spreadsheet, using the numbers the line shows.
3. In a spreadsheet, type each exact amount the working shows (108.385, 593.82, 485.435) and round it with `ROUND(value, 2)`. Work out ROI and payback from those amounts and round them with `ROUND(value, 1)`.

**Expected**

- The results are 108.39 · 593.82 · 485.44 · 447.9% · 2.2 months.
- Total cost shows as "108.385 (shown as 108.39)", and net benefit as "485.435 (shown as 485.44)".
- Every line adds up on a calculator. In particular, net benefit uses the exact total cost: 593.82 − 108.385 = 485.435.
- ROI is 485.435 ÷ 108.385 × 100 = 447.88…, and payback is 108.385 ÷ (593.82 ÷ 12) = 2.19…
- The spreadsheet's ROUND gives exactly the figures on screen.
- The note under the working explains the rounding.

| Result | Notes |
|---|---|
| Pass | Checked 593.82 − 108.385 = 485.435 on a calculator. |

## UAT-6 Get the manager's result from the manager's figures, and question the assumptions

**Run by:** Ahmad, acting as Finance Approver · **Job:** J-3 Check how the return was worked out · **Stories:** S-1, S-4

**Situation.** The manager from UAT-1 sends you the five figures and their results. You check them on your own computer, in a different browser from the one used in UAT-1, and decide what to challenge.

**Steps**

1. In the other browser (Safari if UAT-1 used Chrome, or the other way round), enter 120 · 349.50 · 6 · 38.75 · 1.5 and select Calculate.
2. Compare the results with UAT-1.
3. Read the assumptions under the working.

**Expected**

- The results are exactly the same as in UAT-1: 69,840.00 · 83,700.00 · 13,860.00 · 19.8% · 10.0 months.
- The results are labeled "Year 1".
- Six assumptions are listed, numbered, and each can be challenged by its number. For example, assumption 2 says every learner completes the training, which you might question for a voluntary program.

| Result | Notes |
|---|---|
| Pass | Run in a Chrome Incognito window instead of a second browser. |

## UAT-7 Check a case that only just loses money

**Run by:** Ahmad, acting as Finance Approver · **Job:** J-3 Check how the return was worked out · **Stories:** S-3, S-4

**Situation.** A case shows ROI 0.0% and payback 12.0 months, and the manager calls it "break-even". You check whether that's true.

**Steps**

1. Enter 50 · 560.01 · 10 · 40 · 2 (W-12) and select Calculate.
2. Read the warning, the results and the working.

**Expected**

- The warning "This program costs more than it returns in Year 1" shows, even though ROI rounds to 0.0%.
- Net benefit is -0.50: annual benefit 48,000.00 − total cost 48,000.50.
- Payback shows 12.0 months with the note "Longer than the 12-month period this calculation covers", because the exact payback is 48,000.50 ÷ 4,000 = 12.000125 months.
- So the program doesn't quite break even, and the working shows why.

| Result | Notes |
|---|---|
| Pass | |

---

## Sign-off

| Name | Role acted | Scenarios | Date | Accepted |
|---|---|---|---|---|
| Ahmad Mujtaba | L&D Manager | UAT-1 to UAT-4 | 2026-12-04 | Accepted |
| Ahmad Mujtaba | Finance Approver | UAT-5 to UAT-7 | 2026-12-04 | Accepted |

All scenarios were run by Ahmad in Chrome.
