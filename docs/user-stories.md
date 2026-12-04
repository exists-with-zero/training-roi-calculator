# User stories and acceptance criteria

This file specifies what the app must do. It's written so that someone who never sees the code can test against it.

## How to read this file

- **IDs.**
  - `S-n`: stories.
  - `AC-nn`: acceptance criteria, numbered across the whole file and never reused. AC-51 is retired: it became a testing rule (D-43), because it described the tests rather than the app. A criterion added later takes the next free number and sits with the criteria it belongs to, so AC-60 to AC-65 appear among older ones.
  - `W-n`: worked examples.
  - `M-nn`: error messages.
  - `N-nn`: other screen text.
  - `A-n`: assumptions shown on screen.
  - `J-n`: jobs, defined in `jobs-to-be-done.md`.
- **Exact wording.** Catalog text is exact. Code uses it character for character, and tests check it. All wording the app shows is in the catalog, including small templates such as "{value} months" (D-36). The app fills in the parts in braces.
- **Check** says how a criterion is verified:
  - **Automated:** a `node --test` test whose name starts with the AC ID.
  - **Manual:** a check with the AC ID in `tests/manual-checks.md`, for things only a person in a real browser can judge (D-22).
  - **Both:** an automated test and a manual check.
  - **Not implemented:** the criterion belongs to a story marked Not implemented. It describes the planned behavior and has no test or check until the story is built (D-43).
- **"Accepted (x)"** means the field shows no message, and x is the value as the app read it and as the working shows it.
- **Other fields.** Unless an example says otherwise, every field it doesn't mention holds W-1's value: 50 · 400 · 10 · 40 · 2.
- **Selecting Calculate** means clicking the Calculate button or pressing Enter in any field.
- **Status** says whether a story is built in this version: Implemented or Not implemented.

## Fields

| # | Label on screen ({Label}) | Hint under the label | {name} in messages | Minimum | Maximum | Decimal places |
|---|---|---|---|---|---|---|
| 1 | Number of learners | — | number of learners | 1 | 100,000 | None (whole number) |
| 2 | License cost per learner | — | license cost per learner | 0 | 100,000 | Up to 2 |
| 3 | Training hours per learner | — | training hours per learner | 0 | 1,000 | Up to 2 |
| 4 | Average employee cost per hour | Salary plus overheads | average employee cost per hour | More than 0 | 1,000 | Up to 2 |
| 5 | Hours saved per learner per month | After training | hours saved per learner per month | 0 | 160 | Up to 2 |

## Message catalog

### Error messages

A field shows at most one message: the first in this table that applies, top to bottom. M-11 is checked only when all five fields have passed.

| ID | When | Text |
|---|---|---|
| M-01 | The field is empty or holds only spaces of any kind, including tabs and non-breaking spaces (AC-65) | Enter the {name} |
| M-02 | The text contains a currency symbol ($, £, €, ¥, ₹ or any other) | Enter the {name} without a currency symbol |
| M-03 | The text starts with a minus sign (- or −), after any spaces (AC-65) | {Label} cannot be negative |
| M-04 | Fields 2–5: the text has a comma that isn't a thousands separator, and would be a number (digits with at most one dot) if its commas were taken out. Other text with a comma, such as "abc,def", gets M-05 (D-35) | Use a dot for decimals, e.g. 12.5 |
| M-05 | Fields 2–5: the text isn't a number | {Label} must be a number, e.g. 40 or 12.5 |
| M-06 | Field 1: the text isn't a whole number. This includes a comma that isn't a thousands separator, because telling someone to use a dot would only lead them to this message next. | Number of learners must be a whole number, e.g. 50 |
| M-07 | Fields 2–5: more than 2 decimal places (trailing zeros don't count) | {Label} can have up to 2 decimal places |
| M-08 | Field 1 is below 1 | Number of learners must be at least 1 |
| M-09 | Field 4 is 0 | Average employee cost per hour must be more than 0 |
| M-10 | The value is over the maximum | {Label} must be {maximum} or less |
| M-11 | All five fields pass, but total cost would show as 0.00: license cost and training hours are both 0, or the exact total cost is below 0.005 (D-33) | Total cost must be more than 0. Enter a license cost or training hours. |
| M-12 | Heading of the error summary | There is a problem |

{maximum} is written with commas between thousands: 100,000 · 1,000 · 160.

### Other screen text

| ID | Where | Text |
|---|---|---|
| N-01 | Main button | Calculate |
| N-02 | Button that empties the form | Clear all |
| N-03 | Heading above the results | Year 1 results |
| N-04 | Result labels, in this order | Total cost · Annual benefit · Net benefit · ROI · Payback period |
| N-05 | Warning at the top of the results when net benefit is negative | This program costs more than it returns in Year 1 |
| N-06 | Payback value when annual benefit is 0 | Does not pay back |
| N-07 | Note under the payback figure when payback is over 12 months | Longer than the 12-month period this calculation covers |
| N-08 | Payback value when it would display as 0.0 | Less than 0.1 months |
| N-09 | Shown where the results were, after an input changes | Inputs changed. Select Calculate to see updated results. |
| N-10 | Heading of the working | How this was calculated |
| N-11 | Last line of the payback working when annual benefit is 0 | Annual benefit is 0, so the cost is never paid back. |
| N-12 | Note under the working | Results are rounded: amounts to 2 decimal places, ROI and payback to 1. Where rounding hides digits, the working shows the exact amount used, so every step can be checked on a calculator. |
| N-13 | Heading of the assumptions | Assumptions |
| N-14 | Page title and main heading | Training ROI Calculator |
| N-15 | Introduction under the heading | Enter five figures about a training program to see its Year 1 return. |
| N-16 | Shown instead of the calculator when JavaScript is off | This calculator needs JavaScript to work. |
| N-17 | Screen-reader announcement when results appear without the warning (AC-44). With the warning, N-23 is announced instead | Results updated. |
| N-18 | Screen-reader announcement after Clear all | All fields cleared. |
| N-19 | ROI value. {value} is the ROI to 1 decimal place (AC-03) | {value}% |
| N-20 | Payback value. {value} is the payback to 1 decimal place (AC-03) | {value} months |
| N-21 | Result line in the working when rounding to 2 decimal places hides digits (AC-29) | {exact} (shown as {rounded}) |
| N-22 | Error summary item for M-04, which doesn't name its field (AC-23) | {Label}: {message} |
| N-23 | Screen-reader announcement when results appear with the warning. {announcement} is N-17 and {warning} is N-05 (AC-44) | {announcement} {warning}. |
| N-24 | Formula in words for total cost, in the working (AC-28) | (License cost per learner + Training hours per learner × Average employee cost per hour) × Number of learners |
| N-25 | Formula in words for annual benefit, in the working (AC-28) | Hours saved per learner per month × 12 × Average employee cost per hour × Number of learners |
| N-26 | Formula in words for net benefit, in the working (AC-28) | Annual benefit − Total cost |
| N-27 | Formula in words for ROI, in the working (AC-28) | Net benefit ÷ Total cost × 100 |
| N-28 | Formula in words for payback period, in the working (AC-28) | Total cost ÷ (Annual benefit ÷ 12) |
| N-29 | Shown until the calculator starts, for example when `src/index.html` is opened straight from the file system, where browsers block its JavaScript. Hidden when JavaScript is off, where N-16 shows instead (D-30) | To open this calculator, run npm start in the project folder, then go to the address it prints. |
| N-30 | In the results area whenever neither the results nor N-09 show, including before the first Calculate (AC-02, D-30) | Your Year 1 results will appear here. |

### Assumptions

Shown under N-13, in this order:

- **A-1** Learners start saving time at the start of the year and keep saving it for all 12 months. Time spent training doesn't delay the benefit.
- **A-2** Every learner completes the training and saves the stated hours.
- **A-3** Each hour saved is worth the full average employee cost per hour.
- **A-4** Training time and time saved are valued at the same hourly cost.
- **A-5** The only costs are the license and the time spent training. Setup, administration and other costs aren't included.
- **A-6** The figures cover one year only. Later years and the time value of money aren't included.

## Worked examples

Every figure below was computed exactly by two separate implementations: JavaScript BigInt and Python fractions. You checked W-1 and W-2 by hand. Rounding is half away from zero (D-16). Inputs are always listed in this order: learners · license cost · training hours · hourly cost · hours saved.

### W-1 A typical program

Inputs: 50 · 400 · 10 · 40 · 2

| Result | Working | Exact | Shown |
|---|---|---|---|
| Total cost | (400 + 10 × 40) × 50 = (400 + 400) × 50 = 800 × 50 | 40,000 | 40,000.00 |
| Annual benefit | 2 × 12 × 40 × 50 = 24 × 40 × 50 = 960 × 50 | 48,000 | 48,000.00 |
| Net benefit | 48,000 − 40,000 | 8,000 | 8,000.00 |
| ROI | 8,000 ÷ 40,000 × 100 | 20 | 20.0% |
| Payback period | 40,000 ÷ (48,000 ÷ 12) = 40,000 ÷ 4,000 | 10 | 10.0 months |

### W-2 A typical program where payback rounds down

Inputs: 100 · 200 · 10 · 30 · 2

| Result | Working | Exact | Shown |
|---|---|---|---|
| Total cost | (200 + 10 × 30) × 100 = (200 + 300) × 100 = 500 × 100 | 50,000 | 50,000.00 |
| Annual benefit | 2 × 12 × 30 × 100 = 24 × 30 × 100 = 720 × 100 | 72,000 | 72,000.00 |
| Net benefit | 72,000 − 50,000 | 22,000 | 22,000.00 |
| ROI | 22,000 ÷ 50,000 × 100 | 44 | 44.0% |
| Payback period | 50,000 ÷ (72,000 ÷ 12) = 50,000 ÷ 6,000 | 8.3333… | 8.3 months |

### W-3 Total cost lands exactly on a half cent

Inputs: 2 · 29.45 · 0.75 · 32.99 · 0.75

| Result | Working | Exact | Shown |
|---|---|---|---|
| Total cost | (29.45 + 0.75 × 32.99) × 2 = (29.45 + 24.7425) × 2 = 54.1925 × 2 | 108.385 | 108.39 |
| Annual benefit | 0.75 × 12 × 32.99 × 2 = 9 × 32.99 × 2 = 296.91 × 2 | 593.82 | 593.82 |
| Net benefit | 593.82 − 108.385 | 485.435 | 485.44 |
| ROI | 485.435 ÷ 108.385 × 100 | 447.8802… | 447.9% |
| Payback period | 108.385 ÷ (593.82 ÷ 12) = 108.385 ÷ 49.485 | 2.1903… | 2.2 months |

Floating-point maths shows total cost as 108.38 here.

### W-4 ROI lands exactly on a half

Inputs: 5 · 27.27 · 0.5 · 3.06 · 1.5

| Result | Working | Exact | Shown |
|---|---|---|---|
| Total cost | (27.27 + 0.5 × 3.06) × 5 = (27.27 + 1.53) × 5 = 28.80 × 5 | 144 | 144.00 |
| Annual benefit | 1.5 × 12 × 3.06 × 5 = 18 × 3.06 × 5 = 55.08 × 5 | 275.40 | 275.40 |
| Net benefit | 275.40 − 144.00 | 131.40 | 131.40 |
| ROI | 131.40 ÷ 144.00 × 100 | 91.25 | 91.3% |
| Payback period | 144.00 ÷ (275.40 ÷ 12) = 144.00 ÷ 22.95 | 6.2745… | 6.3 months |

Floating-point maths shows ROI as 91.2% here.

### W-5 Payback lands exactly on a half

Inputs: 2 · 8.37 · 0.25 · 14.88 · 1.25

| Result | Working | Exact | Shown |
|---|---|---|---|
| Total cost | (8.37 + 0.25 × 14.88) × 2 = (8.37 + 3.72) × 2 = 12.09 × 2 | 24.18 | 24.18 |
| Annual benefit | 1.25 × 12 × 14.88 × 2 = 15 × 14.88 × 2 = 223.20 × 2 | 446.40 | 446.40 |
| Net benefit | 446.40 − 24.18 | 422.22 | 422.22 |
| ROI | 422.22 ÷ 24.18 × 100 | 1,746.1538… | 1,746.2% |
| Payback period | 24.18 ÷ (446.40 ÷ 12) = 24.18 ÷ 37.20 | 0.65 | 0.7 months |

Floating-point maths shows payback as 0.6 months here.

### W-6 to W-13 Edge cases

| ID | What it tests | Inputs | Total cost | Annual benefit | Net benefit | ROI | Payback period | Also shown |
|---|---|---|---|---|---|---|---|---|
| W-6 | Break-even | 50 · 560 · 10 · 40 · 2 | 48,000.00 | 48,000.00 | 0.00 | 0.0% | 12.0 months | No warning, no note |
| W-7 | Payback over 12 months | 50 · 600 · 10 · 40 · 2 | 50,000.00 | 48,000.00 | -2,000.00 | -4.0% | 12.5 months | N-05 warning, N-07 note |
| W-8 | No hours saved | 50 · 400 · 10 · 40 · 0 | 40,000.00 | 0.00 | -40,000.00 | -100.0% | Does not pay back | N-05 warning |
| W-9 | Free license | 50 · 0 · 10 · 40 · 2 | 20,000.00 | 48,000.00 | 28,000.00 | 140.0% | 5.0 months | — |
| W-10 | Every input at its maximum | 100,000 · 100,000 · 1,000 · 1,000 · 160 | 110,000,000,000.00 | 192,000,000,000.00 | 82,000,000,000.00 | 74.5% | 6.9 months | — |
| W-11 | Payback too short to show | 1 · 0 · 0.01 · 1 · 160 | 0.01 | 1,920.00 | 1,919.99 | 19,199,900.0% | Less than 0.1 months | — |
| W-12 | Just over break-even | 50 · 560.01 · 10 · 40 · 2 | 48,000.50 | 48,000.00 | -0.50 | 0.0% | 12.0 months | N-05 warning, N-07 note |
| W-13 | Smallest total cost that shows | 1 · 0 · 0.5 · 0.01 · 1 | 0.01 | 0.12 | 0.12 | 2,300.0% | 0.5 months | — |

Key working:

- **W-6:** (560 + 400) × 50 = 48,000, so payback is 48,000 ÷ 4,000 = exactly 12.
- **W-7:** (600 + 400) × 50 = 50,000. Payback is 50,000 ÷ 4,000 = 12.5.
- **W-10:** ROI is 82,000,000,000 ÷ 110,000,000,000 × 100 = 74.5454…%. Payback is 110,000,000,000 ÷ 16,000,000,000 = 6.875, which rounds half away from zero to 6.9.
- **W-11:** Payback is 0.01 ÷ (1,920 ÷ 12) = 0.01 ÷ 160 = 0.0000625 months.
- **W-12:** (560.01 + 400) × 50 = 48,000.50. ROI is -0.50 ÷ 48,000.50 × 100 = -0.00104…%, which rounds to zero and shows without a minus sign. Payback is 48,000.50 ÷ 4,000 = 12.000125 months.
- **W-13:** (0 + 0.5 × 0.01) × 1 = exactly 0.005, which rounds half away from zero to 0.01: the smallest total cost that doesn't show as 0.00. Annual benefit is 1 × 12 × 0.01 × 1 = 0.12. Net benefit is 0.12 − 0.005 = 0.115, which shows as 0.12. ROI is 0.115 ÷ 0.005 × 100 = 2,300. Payback is 0.005 ÷ (0.12 ÷ 12) = 0.005 ÷ 0.01 = 0.5 months.

### W-14 Total cost too small to show (blocked)

Inputs: 1 · 0 · 0.01 · 0.01 · 0.01

Total cost is (0 + 0.01 × 0.01) × 1 = exactly 0.0001, which would show as 0.00. Beside it, an ROI of 1,100.0% would look impossible, so Calculate shows M-11 under License cost per learner and in the error summary, and no results (AC-32, D-33). The same happens for any exact total cost below 0.005, such as 1 · 0 · 0.49 · 0.01 · 1 (exactly 0.0049).

## Stories

### S-1 Calculate the Year 1 return

**Job:** J-1 · **Role:** L&D Manager

**Status:** Implemented

As an L&D Manager, I want to enter five figures about a training program and get its total cost, annual benefit, net benefit, ROI and payback period, so that I can show finance what it returns against what it costs.

- **AC-01 Worked examples** (Automated). Given the inputs of any worked example W-1 to W-13, when I select Calculate, then the five results show exactly as in that example's "Shown" figures.
- **AC-02 Results layout** (Automated). Given valid inputs, when I select Calculate, then a section headed "Year 1 results" (N-03) shows the five results, labeled as in N-04 and in that order.
  - Before the first Calculate, and whenever neither the results nor N-09 show, the results area shows "Your Year 1 results will appear here." (N-30) instead. That includes after Clear all, and after Calculate finds errors when no results are showing.
- **AC-03 Number format** (Automated). Results are formatted like this:
  - **Amounts** have commas between thousands, exactly 2 decimal places and no currency symbol: 40,000.00 · 0.01 · 110,000,000,000.00.
  - **ROI** has 1 decimal place and a percent sign (N-19): 20.0% · 1,746.2% · 19,199,900.0%.
  - **Payback** has 1 decimal place and the word "months" (N-20): 10.0 months · 12.5 months.
  - **Negative values** start with a hyphen-minus and never use brackets: -2,000.00 · -4.0%.
  - **A value that rounds to zero** has no minus sign: W-12's ROI shows 0.0%, not -0.0%.
- **AC-04 Same everywhere** (Both). Given the same inputs, the results are identical every time, in every supported browser, whatever the browser's language setting. For example, with the browser set to German, W-1's total cost still shows 40,000.00, not 40.000,00.
- **AC-05 Rounding** (Automated). Results are rounded half away from zero from the exact value, as Excel's ROUND does:
  - W-3's total cost of 108.385 shows as 108.39.
  - W-4's ROI of 91.25% shows as 91.3%.
  - W-5's payback of 0.65 months shows as 0.7 months.
- **AC-06 Exact for every valid input** (Automated). Given at least 10,000 valid input sets, generated from a fixed seed across the full limits, every result, warning and note matches an independent exact calculation of the formulas. See "Random comparison test" in `CLAUDE.md`.

### S-2 Clear messages for blank, wrongly formatted or out-of-range inputs

**Job:** J-1 · **Role:** L&D Manager

**Status:** Implemented

As an L&D Manager, I want a clear message when an input is blank, in the wrong format or out of range, so that I fix it rather than take a wrong number to finance.

Each criterion is checked in all five fields. In every one, the outcome shown is what appears after I select Calculate.

**AC-07 Blank field** (Automated). Given a field is empty:

| Field | Typed | Result |
|---|---|---|
| Number of learners | (nothing) | Enter the number of learners |
| License cost per learner | (nothing) | Enter the license cost per learner |
| Training hours per learner | (nothing) | Enter the training hours per learner |
| Average employee cost per hour | (nothing) | Enter the average employee cost per hour |
| Hours saved per learner per month | (nothing) | Enter the hours saved per learner per month |

**AC-08 Only spaces** (Automated). Given a field holds only spaces (for example, three spaces), it shows exactly the same message as in AC-07 for that field. Spaces are never read as 0.

**AC-09 Minimum** (Automated).

| Field | Typed | Result |
|---|---|---|
| Number of learners | 1 | Accepted (1) |
| License cost per learner | 0 | Accepted (0.00) |
| Training hours per learner | 0 | Accepted (0) |
| Average employee cost per hour | 0.01 | Accepted (0.01) |
| Hours saved per learner per month | 0 | Accepted (0) |

License cost and training hours can't both be 0 at once, and total cost can't be so small that it shows as 0.00 (see AC-32).

**AC-10 Below the minimum** (Automated).

| Field | Typed | Result |
|---|---|---|
| Number of learners | 0 | Number of learners must be at least 1 |
| Average employee cost per hour | 0 | Average employee cost per hour must be more than 0 |

For the other three fields the minimum is 0, so anything lower is negative (see AC-17).

**AC-11 Maximum** (Automated).

| Field | Typed | Result |
|---|---|---|
| Number of learners | 100000 | Accepted (100,000) |
| License cost per learner | 100000 | Accepted (100,000.00) |
| Training hours per learner | 1000 | Accepted (1,000) |
| Average employee cost per hour | 1000 | Accepted (1,000.00) |
| Hours saved per learner per month | 160 | Accepted (160) |

**AC-12 One over the maximum** (Automated). "One over" means the smallest step over: 1 for learners, 0.01 for the other fields.

| Field | Typed | Result |
|---|---|---|
| Number of learners | 100001 | Number of learners must be 100,000 or less |
| License cost per learner | 100000.01 | License cost per learner must be 100,000 or less |
| Training hours per learner | 1000.01 | Training hours per learner must be 1,000 or less |
| Average employee cost per hour | 1000.01 | Average employee cost per hour must be 1,000 or less |
| Hours saved per learner per month | 160.01 | Hours saved per learner per month must be 160 or less |

**AC-13 "1,500"** (Automated). The comma is read as a thousands separator, then the value is checked against the field's limits.

| Field | Typed | Result |
|---|---|---|
| Number of learners | 1,500 | Accepted (1,500) |
| License cost per learner | 1,500 | Accepted (1,500.00) |
| Training hours per learner | 1,500 | Training hours per learner must be 1,000 or less |
| Average employee cost per hour | 1,500 | Average employee cost per hour must be 1,000 or less |
| Hours saved per learner per month | 1,500 | Hours saved per learner per month must be 160 or less |

**AC-14 "12,5"** (Automated).

| Field | Typed | Result |
|---|---|---|
| Number of learners | 12,5 | Number of learners must be a whole number, e.g. 50 |
| License cost per learner | 12,5 | Use a dot for decimals, e.g. 12.5 |
| Training hours per learner | 12,5 | Use a dot for decimals, e.g. 12.5 |
| Average employee cost per hour | 12,5 | Use a dot for decimals, e.g. 12.5 |
| Hours saved per learner per month | 12,5 | Use a dot for decimals, e.g. 12.5 |
| Training hours per learner | 0,750 | Use a dot for decimals, e.g. 12.5 |
| License cost per learner | 00,450 | Use a dot for decimals, e.g. 12.5 |

A first group with a leading zero, as in "0,750" or "00,450", isn't a thousands separator, so these aren't read as 750 or 450.

Any other comma that isn't a thousands separator gets the same message: "0,5" · ",5" · "1,50" · "1,5000" · "1.500,00" · "12,34,567". That applies in fields 2–5, and only when the text would be a number if its commas were taken out (D-35). Text that wouldn't, such as "abc,def" or "1.2,3.4", isn't a number written with a decimal comma, so it gets the not-a-number message instead (AC-20). In Number of learners, these show "Number of learners must be a whole number, e.g. 50" instead. Learners can't have decimals, so "use a dot" would only lead to the whole-number message next.

**AC-15 "1e3"** (Automated). Scientific notation isn't accepted, even though JavaScript would read it as 1000.

| Field | Typed | Result |
|---|---|---|
| Number of learners | 1e3 | Number of learners must be a whole number, e.g. 50 |
| License cost per learner | 1e3 | License cost per learner must be a number, e.g. 40 or 12.5 |
| Training hours per learner | 1e3 | Training hours per learner must be a number, e.g. 40 or 12.5 |
| Average employee cost per hour | 1e3 | Average employee cost per hour must be a number, e.g. 40 or 12.5 |
| Hours saved per learner per month | 1e3 | Hours saved per learner per month must be a number, e.g. 40 or 12.5 |

**AC-16 "£400"** (Automated).

| Field | Typed | Result |
|---|---|---|
| Number of learners | £400 | Enter the number of learners without a currency symbol |
| License cost per learner | £400 | Enter the license cost per learner without a currency symbol |
| Training hours per learner | £400 | Enter the training hours per learner without a currency symbol |
| Average employee cost per hour | £400 | Enter the average employee cost per hour without a currency symbol |
| Hours saved per learner per month | £400 | Enter the hours saved per learner per month without a currency symbol |

Any other currency symbol, in any position, gets the same message: "$400" · "€400" · "400€" · "¥400" · "₹400".

**AC-17 Negative number** (Automated).

| Field | Typed | Result |
|---|---|---|
| Number of learners | -5 | Number of learners cannot be negative |
| License cost per learner | -5 | License cost per learner cannot be negative |
| Training hours per learner | -5 | Training hours per learner cannot be negative |
| Average employee cost per hour | -5 | Average employee cost per hour cannot be negative |
| Hours saved per learner per month | -5 | Hours saved per learner per month cannot be negative |

"−5" (typed with the true minus sign) and "-0" get the same message.

**AC-18 More than 2 decimal places** (Automated).

| Field | Typed | Result |
|---|---|---|
| Number of learners | 12.345 | Number of learners must be a whole number, e.g. 50 |
| License cost per learner | 12.345 | License cost per learner can have up to 2 decimal places |
| Training hours per learner | 12.345 | Training hours per learner can have up to 2 decimal places |
| Average employee cost per hour | 12.345 | Average employee cost per hour can have up to 2 decimal places |
| Hours saved per learner per month | 12.345 | Hours saved per learner per month can have up to 2 decimal places |

**AC-19 "2.5"** (Automated). Only learners must be a whole number.

| Field | Typed | Result |
|---|---|---|
| Number of learners | 2.5 | Number of learners must be a whole number, e.g. 50 |
| License cost per learner | 2.5 | Accepted (2.50) |
| Training hours per learner | 2.5 | Accepted (2.5) |
| Average employee cost per hour | 2.5 | Accepted (2.50) |
| Hours saved per learner per month | 2.5 | Accepted (2.5) |

**AC-20 Other text that isn't a number** (Automated). Each of these typed values is rejected:

- "abc"
- "12a"
- "Infinity"
- "NaN"
- "0x10"
- "1 500"
- "1.2.3"
- "+5"
- "(400)"
- "abc,def"
- "12a,5"

Number of learners shows "Number of learners must be a whole number, e.g. 50". Fields 2–5 show "{Label} must be a number, e.g. 40 or 12.5", for example "License cost per learner must be a number, e.g. 40 or 12.5". JavaScript would quietly read "Infinity" as infinity and "0x10" as 16. The app must not. A comma doesn't change the message: "abc,def" and "12a,5" aren't numbers written with a decimal comma, so "Use a dot for decimals" would be the wrong advice (D-35).

**AC-21 Other accepted formats** (Automated).

| Typed | Field | Result |
|---|---|---|
| " 50 " (spaces before and after) | Number of learners | Accepted (50) |
| 1,234.56 | License cost per learner | Accepted (1,234.56) |
| 100,000 | Number of learners | Accepted (100,000) |
| 0.5 | Training hours per learner | Accepted (0.5) |
| .5 | Training hours per learner | Accepted (0.5) |
| 5. | Training hours per learner | Accepted (5) |
| 007 | Number of learners | Accepted (7) |
| 12.340 | Average employee cost per hour | Accepted (12.34). Trailing zeros don't count as decimal places. |
| 50.0 | Number of learners | Accepted (50). A whole number written with a decimal point. |

**AC-65 Tabs, other spaces and other digits** (Automated). Text pasted from another document can hold characters that look like spaces or digits but aren't the ones typed on a keyboard.

- Any kind of space counts as a space: a tab, a non-breaking space, or another Unicode space such as a thin or ideographic space. In every field:
  - Spaces of any kind before or after a number are ignored, as in AC-21.
  - A field holding only spaces of any kind shows M-01, as in AC-08.
  - Spaces before a minus sign don't hide it: the field shows M-03.
  - A space of any kind inside a number means the text isn't a number, as for "1 500" in AC-20: M-06 in Number of learners, M-05 in fields 2–5.
- Only the digits 0 to 9 are read as digits.

| Typed | Field | Result |
|---|---|---|
| A tab, then 50, then a tab | Number of learners | Accepted (50) |
| A non-breaking space, then 50, then a non-breaking space | Number of learners | Accepted (50) |
| " -5" (a space, then -5) | Any field | "{Label} cannot be negative", for example "License cost per learner cannot be negative" |
| Only a tab, or only non-breaking spaces | Any field | "Enter the {name}" |
| 1, a tab, 500 | Number of learners | Number of learners must be a whole number, e.g. 50 |
| 1, a non-breaking space, 500 | License cost per learner | License cost per learner must be a number, e.g. 40 or 12.5 |
| "٥٠" (50 in Arabic-Indic digits) or "５０" (50 in full-width digits) | Number of learners | Number of learners must be a whole number, e.g. 50 |
| "٥٠" or "５０" | Fields 2–5 | "{Label} must be a number, e.g. 40 or 12.5" |

**AC-22 Very long numbers** (Automated).

- "99999999999999999999" in Number of learners shows "Number of learners must be 100,000 or less".
- A 1 followed by 999 zeros, in any field, shows that field's M-10 message, with no noticeable delay.
- Neither ever becomes Infinity.

**AC-23 Several problems at once** (Automated). Every field with a problem shows its message at the same time, not one at a time. An error summary headed "There is a problem" (M-12) lists every message in field order, and each item links to its field.

Example: Number of learners is empty, Average employee cost per hour is "12,5", and Hours saved per learner per month is "200".

- The fields show:
  - Number of learners: "Enter the number of learners"
  - Average employee cost per hour: "Use a dot for decimals, e.g. 12.5"
  - Hours saved per learner per month: "Hours saved per learner per month must be 160 or less"
- The summary lists:
  1. Enter the number of learners
  2. Average employee cost per hour: Use a dot for decimals, e.g. 12.5
  3. Hours saved per learner per month must be 160 or less

In the summary, M-04 is prefixed with the field label and a colon (N-22), because its text doesn't name the field. Every other message appears exactly as in the catalog.

**AC-24 Nothing broken, ever** (Automated). Given any input is invalid, when I select Calculate, then no results, warning, working or assumptions show. For any input at all, valid or not, the screen never shows NaN, Infinity, undefined, null or an empty result value.

### S-3 Make a loss or a long payback stand out

**Job:** J-2 · **Role:** L&D Manager

**Status:** Implemented

As an L&D Manager, I want a negative ROI and a payback beyond 12 months to stand out, so that I see a weak case before I take it to finance.

- **AC-25 Warning** (Automated). Given the exact net benefit is below 0, when results show, then "This program costs more than it returns in Year 1" (N-05) appears at the top of the results.
  - It shows for W-7, W-8 and W-12. W-12's net benefit is -0.50, even though its ROI rounds to 0.0%.
  - It doesn't show for W-6 (break-even) or for any example with a positive net benefit.
  - It shows even when the net benefit displays as 0.00 (D-34). For 1 · 0.12 · 0.4 · 0.01 · 1, total cost is exactly 0.124 (shown as 0.12) and annual benefit is 0.12, so the exact net benefit is -0.004. Net benefit shows 0.00 with no minus sign, ROI shows -3.2%, payback shows 12.4 months with the note, and the warning shows. The working shows the exact amount: "= -0.004 (shown as 0.00)".
- **AC-26 Payback note** (Automated). Given the exact payback is over 12 months, then "Longer than the 12-month period this calculation covers" (N-07) shows under the payback figure.
  - W-7 shows "12.5 months" with the note.
  - W-12 shows "12.0 months" with the note, because its exact payback is 12.000125 (D-20).
  - W-6 shows "12.0 months" without the note, because its payback is exactly 12.
  - W-8's "Does not pay back" has no note. The warning already covers it.
- **AC-64 Only figures shown below zero are marked** (Automated). Given results show, then a result is marked as negative (AC-27) when, and only when, its figure shows a minus sign. In the screen model, the mark is the row's `negative` flag (`docs/architecture.md`). A negative exact value that shows as 0.00 or 0.0% has no minus sign, so it isn't marked. Total cost, annual benefit and payback period are never marked.
  - W-7: net benefit -2,000.00 and ROI -4.0% are both marked.
  - W-12: net benefit -0.50 is marked. ROI shows 0.0% and isn't.
  - The AC-25 example, 1 · 0.12 · 0.4 · 0.01 · 1: ROI -3.2% is marked. Net benefit shows 0.00 and isn't.
  - The warning (AC-25) shows in all three, because each exact net benefit is below 0.
- **AC-27 Visible without relying on color** (Manual). The warning, a negative net benefit and a negative ROI look different from ordinary results. Their meaning never depends on color alone: the warning's text and the minus signs carry it.

### S-4 See how each result was worked out, and what it assumes

**Job:** J-3 · **Role:** Finance Approver

**Status:** Implemented

As a Finance Approver, I want to see each formula with the numbers that were entered, plus the assumptions behind them, so that I can check the working and push back on specific steps.

- **AC-28 The working** (Automated). Given results show, then a section headed "How this was calculated" (N-10) shows, for each result in N-04 order, three things: the formula in words (N-24 to N-28), the same formula with the numbers in it, and the result. The operators are × ÷ − (multiplication, division and minus signs). Negative values still use a hyphen-minus (D-19). For W-1 it reads exactly:

  ```
  Total cost
  = (License cost per learner + Training hours per learner × Average employee cost per hour) × Number of learners
  = (400.00 + 10 × 40.00) × 50
  = 40,000.00

  Annual benefit
  = Hours saved per learner per month × 12 × Average employee cost per hour × Number of learners
  = 2 × 12 × 40.00 × 50
  = 48,000.00

  Net benefit
  = Annual benefit − Total cost
  = 48,000.00 − 40,000.00
  = 8,000.00

  ROI
  = Net benefit ÷ Total cost × 100
  = 8,000.00 ÷ 40,000.00 × 100
  = 20.0%

  Payback period
  = Total cost ÷ (Annual benefit ÷ 12)
  = 40,000.00 ÷ (48,000.00 ÷ 12)
  = 10.0 months
  ```

- **AC-29 Numbers in the working** (Automated).
  - **Entered values** appear as the app read them, with commas between thousands. License cost and hourly cost have 2 decimal places (400.00, 32.99). Learners, training hours and hours saved have no trailing zeros (50, 0.75, 1,500).
  - **Calculated amounts** show 2 decimal places. If rounding to 2 places would hide digits, the amount shows its exact value (never more than 4 decimal places) followed by "(shown as …)" (N-21), and later steps use the exact value.
  - **ROI and payback** show as they do in the results.

  For W-3, the lines with numbers read:

  ```
  = (29.45 + 0.75 × 32.99) × 2
  = 108.385 (shown as 108.39)

  = 0.75 × 12 × 32.99 × 2
  = 593.82

  = 593.82 − 108.385
  = 485.435 (shown as 485.44)

  = 485.435 ÷ 108.385 × 100
  = 447.9%

  = 108.385 ÷ (593.82 ÷ 12)
  = 2.2 months
  ```

  Every step can be redone on a calculator: 593.82 − 108.385 = 485.435.
- **AC-30 Rounding note** (Automated). N-12 shows under the working whenever the working shows.
- **AC-31 Assumptions** (Automated). Given results show, then a section headed "Assumptions" (N-13) lists A-1 to A-6, exactly and in order.

### S-5 Zero cost or zero benefit gets a proper message

**Job:** J-3 · **Role:** Finance Approver

**Status:** Implemented

As a Finance Approver, I want a zero cost or a zero benefit to produce a plain statement instead of a meaningless number, so that I'm never asked to check a figure like Infinity% or 0.0 months.

- **AC-32 Total cost of 0.00** (Automated). Given all five fields pass but total cost would show as 0.00, when I select Calculate:
  - "Total cost must be more than 0. Enter a license cost or training hours." (M-11) shows under License cost per learner, and the same text shows in the error summary.
  - No results show.

  This covers two cases (D-33):
  - **License cost and training hours are both 0**, for example W-1 with license cost 0 and training hours 0.
  - **The exact total cost is above 0 but below 0.005**, so it rounds to 0.00. W-14 (exactly 0.0001) and 1 · 0 · 0.49 · 0.01 · 1 (exactly 0.0049) are both blocked. W-13 (exactly 0.005, shown as 0.01) is the smallest total cost that gets results.

  License cost 0 on its own (W-9) is fine, and so is training hours 0 on its own (50 · 400 · 0 · 40 · 2 gives a total cost of 20,000.00).
- **AC-33 Zero benefit** (Automated). Given hours saved is 0 (W-8):
  - Annual benefit shows 0.00, net benefit -40,000.00, ROI -100.0%, and payback "Does not pay back" (N-06). Payback never shows as 0.0 months, Infinity or a blank.
  - The payback working reads:

    ```
    Payback period
    = Total cost ÷ (Annual benefit ÷ 12)
    = 40,000.00 ÷ (0.00 ÷ 12)
    = Does not pay back
    Annual benefit is 0, so the cost is never paid back.
    ```
- **AC-34 Payback too short to show** (Automated). Given the payback would display as 0.0 (W-11, which is exactly 0.0000625 months), then it shows "Less than 0.1 months" (N-08). The last line of the payback working reads "= Less than 0.1 months".

A zero hourly cost is stopped earlier by M-09 (see AC-10).

### S-6 Change inputs and start again

**Job:** J-1 · **Role:** L&D Manager

**Status:** Implemented

As an L&D Manager trying different values, I want old results to clear as soon as I change an input, and a way to start again, so that the figures I see always match the inputs on screen.

- **AC-35 Changing an input clears the results** (Both).
  - Given results show, when I change any input (by typing, deleting or pasting), then the results, warning, working and assumptions disappear.
  - "Inputs changed. Select Calculate to see updated results." (N-09) shows where they were.
  - This happens even if I change a value and then change it back.
- **AC-62 Changing an input when no results show** (Automated). Given neither results nor N-09 show (before the first Calculate, after Clear all, or while error messages show), when I change an input, then N-09 doesn't show and nothing is announced. The results area keeps showing N-30. N-09 only ever takes the place of results (AC-35).
- **AC-36 Error messages stay until Calculate** (Automated). Given error messages show, when I change an input, then the messages stay as they are until I select Calculate, which checks every field again.
- **AC-60 The error summary stays until Calculate** (Automated). Given the error summary shows, when I change an input, even to a value that would pass, then the summary stays exactly as it was, with the same items and links, until I select Calculate or Clear all. Like the field messages (AC-36), it describes the last Calculate. For example, with Number of learners empty and License cost per learner "12,5", typing 50 and 12.5 leaves both items in the summary until Calculate.
- **AC-37 Calculate again** (Automated). Given N-09 or error messages show, when I select Calculate, then the screen shows the results or errors for the inputs as they are now.
- **AC-61 Errors where "Inputs changed" was** (Automated). Given N-09 shows, when I select Calculate and an input is invalid, then N-09 goes, the error messages and the error summary show, focus moves to the summary (AC-43), and the results area shows N-30. For example: calculate W-1, clear Number of learners, then select Calculate.
- **AC-63 Calculate again with nothing changed** (Both).
  - Given results show, when I select Calculate again without changing anything, then the same results show and the announcement is made again: "Results updated." (N-17), or N-23 when the warning shows.
  - Given error messages show, when I select Calculate again without changing anything, then the same messages show, focus moves to the error summary again, and nothing is announced.
  - The automated test checks the screen and the announcement text. The manual check confirms that a screen reader reads the repeated announcement out.
- **AC-38 What I typed is kept** (Manual). Selecting Calculate never changes or clears what I typed, whether or not there are errors.
- **AC-39 Enter key** (Manual). Pressing Enter in any field does the same as selecting Calculate. It never triggers Clear all.
- **AC-40 Clear all** (Both). Given any state, when I select Clear all (N-02):
  - All five fields are empty.
  - No results, warning, working, assumptions, error messages, error summary or N-09 show.
  - The results area shows N-30 again.
  - Focus moves to Number of learners.
  - There's no confirmation step, because there are only five figures to retype.
  - Selecting Calculate straight afterwards shows the five M-01 messages from AC-07.

### S-7 Share or export a summary (backlog, not built)

**Job:** J-1 · **Role:** L&D Manager

**Status:** Not implemented

As an L&D Manager, I want to share or export a summary of the inputs, results and working, so that finance can check it without retyping my figures.

This story isn't built in this version. Its criteria describe the planned behavior and have no tests yet (D-43). Wording in quotes is proposed, and joins the message catalog when the story is built. The criteria settle the story's open questions with these assumptions, to confirm before it's built:

- **A plain-text summary, copied to the clipboard.** It pastes into an email, a chat or a document. A PDF would need a print layout (D-09), and nobody has asked for a spreadsheet file.
- **No link.** A link would carry salary-based figures in its address, where browser history and anything the link passes through can keep them.
- **Everything finance needs to check the case:** the inputs, the results, the working and the assumptions.

- **AC-52 Copy summary** (Not implemented). Given results show, when I select "Copy summary", then my clipboard holds a plain-text summary with, in this order: the five inputs with their labels, the five Year 1 results as shown, the warning and the payback note if they show, the working, and the assumptions A-1 to A-6. Numbers are in the same format as on screen (D-19), so they paste into a spreadsheet as numbers.
- **AC-53 Copy confirmed or refused** (Not implemented). Given results show, when I select "Copy summary" and the copy works, then a short confirmation shows next to the button and a screen reader announces it. If the browser refuses the copy, then a message says so, and the summary shows in a box where I can select and copy it myself.
- **AC-54 Only current results** (Not implemented). Given no results show, for example before the first Calculate, after Calculate finds errors, or while N-09 shows after an input change, then "Copy summary" isn't offered. I can never copy figures that don't match the inputs on screen.
- **AC-55 Stays private** (Not implemented). Given I copy a summary, then nothing is sent over the network and nothing is stored in the browser. AC-50 still holds.

### S-8 Compare two programs (backlog, not built)

**Job:** J-1 · **Role:** L&D Manager

**Status:** Not implemented

As an L&D Manager, I want to compare two programs side by side, so that I can recommend the better one.

This story isn't built in this version. Its criteria describe the planned behavior and have no tests yet (D-43). Wording in quotes is proposed, and joins the message catalog when the story is built. The criteria settle the story's open questions with these assumptions, to confirm before it's built:

- **Two programs only.** That covers the usual choice between two vendors, or between a current program and a new one. More would crowd a phone screen.
- **Every input can differ.** Two programs can be for different groups of people, so learners and hourly cost aren't shared.
- **No recommendation.** The app shows both sets of figures and the differences. Which program is better also depends on things it can't know, such as content quality and fit.

- **AC-56 Side by side** (Not implemented). Given valid inputs for Program A and Program B, when I select Calculate, then each program's five Year 1 results show side by side, with its own working. Each program's results are exactly what S-1 shows for its inputs alone (AC-01 to AC-06).
- **AC-57 Differences** (Not implemented). Given results show for both programs, then a third column shows B minus A for each result: total cost, annual benefit and net benefit to 2 decimal places, ROI in percentage points to 1 decimal place, and payback in months to 1 decimal place. Each difference is worked out from the exact values and rounded only for display (D-08). If either program doesn't pay back, the payback difference shows "Not comparable" instead of a number.
- **AC-58 Errors in either program** (Not implemented). Given an invalid input in either program, when I select Calculate, then each invalid field shows its message as in S-2, each item in the error summary names its program, for example "Program B: Enter the number of learners", and no results show for either program.
- **AC-59 Changing either program** (Not implemented). Given results show for both programs, when I change any input in either program, then the results for both clear and N-09 shows, because the differences depend on both.

## Criteria for every story

These criteria don't belong to any single story: every story has to meet them. They serve all three jobs.

### Accessibility (WCAG 2.1 AA)

- **AC-41 Labels** (Manual). Every field has its visible label from the Fields table, and the hints for fields 4 and 5 show under their labels. On a phone, Number of learners brings up a digits-only keypad, and the other fields bring up a keypad with a decimal point.
- **AC-42 Keyboard** (Manual). Everything can be done with the keyboard alone, in a logical order. The focused element is always visibly marked.
- **AC-43 Error summary** (Manual). When Calculate finds errors, focus moves to the error summary. Selecting an item in it moves focus to that field. A screen reader reads each field's message together with the field.
- **AC-44 Announcements** (Both). A screen reader announces each of these once:
  - When results appear: "Results updated." (N-17).
  - When results appear with the warning: "Results updated. This program costs more than it returns in Year 1." (N-23, which joins N-17 and N-05).
  - When an input change replaces the results: "Inputs changed. Select Calculate to see updated results." (N-09), on the first change only, not on every keystroke.
  - When Clear all empties the form: "All fields cleared." (N-18).
  - When Calculate finds errors, nothing is announced. Focus moves to the error summary instead (AC-43).

  The automated test checks the text the app gives for each announcement. The manual check confirms that a screen reader reads it out.
- **AC-45 Contrast and color** (Manual). All text meets WCAG 2.1 AA contrast (4.5:1 for normal text). No information is given by color alone.

### Delivery

- **AC-46 Browsers** (Manual). The brief says: "It runs in a current version of Chrome, Edge, Firefox or Safari." One browser is enough.
  - The checks in `tests/manual-checks.md` pass in a current version of Chrome.
  - Ahmad ran them in Chrome 158.0.8127.38 (arm64, macOS) only. Safari and Firefox weren't tested.
  - Edge isn't tested separately: it uses the same engine as Chrome.
  - `tests/manual-checks.md` has a results column for each of Chrome, Safari and Firefox.
- **AC-47 Runs locally** (Both). With only Node 22 or later installed and no internet connection, from a fresh copy:
  - `npm start` serves the app at an address on 127.0.0.1.
  - `npm test` runs every test.
  - No `npm install`, accounts or keys are needed.
  - `package.json` has no dependencies and requires Node 22 or later.
- **AC-48 Every file loads** (Automated). Given the app is started with `npm start`, when a browser opens the address it prints, then the page and every file it uses (the styles and every JavaScript module) load with status 200 and the right content type.
- **AC-49 Server safety** (Automated). The server listens only on 127.0.0.1 and serves only files in `src/`. It returns 404 for anything else, including paths that try to leave `src/`, such as `/../package.json`.
- **AC-50 Private** (Both). The app makes no network requests beyond loading its own files, and stores nothing in the browser: no cookies, localStorage or sessionStorage.

## Traceability

| Role | Job | Story | Acceptance criteria |
|---|---|---|---|
| L&D Manager | J-1 Get the training budget approved | S-1 Calculate the Year 1 return | AC-01 to AC-06 |
| L&D Manager | J-1 | S-2 Clear messages for bad inputs | AC-07 to AC-24, AC-65 |
| L&D Manager | J-1 | S-6 Change inputs and start again | AC-35 to AC-40, AC-60 to AC-63 |
| L&D Manager | J-1 | S-7 Share or export a summary (Not implemented) | AC-52 to AC-55, not tested |
| L&D Manager | J-1 | S-8 Compare two programs (Not implemented) | AC-56 to AC-59, not tested |
| L&D Manager | J-2 Find out early when a program won't pay off | S-3 Make a loss or a long payback stand out | AC-25 to AC-27, AC-64 |
| Finance Approver | J-3 Check how the return was worked out | S-4 See the working and the assumptions | AC-28 to AC-31 |
| Finance Approver | J-3 | S-5 Zero cost or zero benefit gets a proper message | AC-32 to AC-34 |
| Both | All | Every story: accessibility and delivery | AC-41 to AC-50 |

64 criteria in total. AC-51 is retired (D-43).

- 56 for the stories marked Implemented (S-1 to S-6) and for every story:
  - 41 automated only.
  - 8 manual only: AC-27, AC-38, AC-39, AC-41 to AC-43, AC-45, AC-46.
  - 7 both automated and manual: AC-04, AC-35, AC-40, AC-44, AC-47, AC-50, AC-63.
- 8 for the stories marked Not implemented (S-7 and S-8): AC-52 to AC-59. They describe planned behavior and aren't tested.

## Known limitations

- **"1,500" always means one thousand five hundred** (D-06). Someone used to a decimal comma who means 1.5 gets 1,500 without a message, in the fields where 1,500 is allowed (learners and license cost). The working shows the value as the app read it (1,500.00), which makes the mistake visible.
- **Indian-style grouping**, such as "12,34,567", gets M-04 ("Use a dot for decimals") in fields 2–5, which doesn't describe the problem well. In Number of learners it gets M-06. Other number formats are in the backlog.
- **Decimal-comma iPhones.** On an iPhone set to a region that writes decimals with a comma, such as Germany, the decimal keypad may show a comma instead of a dot. The app expects a dot (D-06), because the company is US-based (D-07), so that user may have no dot key to type. This wasn't tested on a device.
- **A tiny negative result can show as zero.** W-12's ROI is -0.001% and shows as 0.0%. The warning (N-05), the negative net benefit (-0.50) and the payback note still show that the program doesn't quite pay back.
