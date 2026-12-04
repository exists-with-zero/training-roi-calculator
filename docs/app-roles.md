# App roles

The app has two kinds of user. Both use the same single screen, and there are no accounts, logins or permissions. The roles differ in what each person is trying to do, not in what they can access.

| Role | Jobs (`jobs-to-be-done.md`) | Stories (`user-stories.md`) |
|---|---|---|
| L&D Manager | J-1 Get the training budget approved; J-2 Find out early when a program won't pay off | S-1, S-2, S-3, S-6, plus backlog stories S-7 and S-8 |
| Finance Approver | J-3 Check how the return was worked out | S-4, S-5 |

## L&D Manager (primary user)

| | |
|---|---|
| **Who** | Runs learning and development for a team or company, and proposes training purchases. Knows the program details: how many learners, the license price and the training hours. Usually gets the average employee cost per hour from HR or finance. Hours saved is an estimate, and the least certain input. |
| **Goal** | Get a training purchase approved by showing that it pays for itself, and find out before the finance meeting if it doesn't. |
| **Does in the app** | Enters the five figures, selects Calculate and reads the results. Tries a few other values, such as a more cautious estimate of hours saved, to see what the case depends on. Starts again with Clear all. |
| **Does outside the app** | Sends the inputs and results to finance. Sharing from the app is story S-7, which isn't built in this version. |
| **Needs** | Plain labels that say the unit. A clear message when an input can't be used. Results they can trust and explain. A clear warning when the program doesn't pay off within the year. |
| **Cost of getting it wrong** | They present a number that's wrong, or a weak case they could have caught, and lose credibility with finance. |

## Finance Approver (secondary user)

| | |
|---|---|
| **Who** | Someone in finance who approves or rejects spending. At home in spreadsheets, and skeptical by default. |
| **Goal** | Decide whether the case is sound: the arithmetic is right and the assumptions are reasonable. |
| **Does in the app** | Enters the manager's figures and checks that the results match what they were sent. Reads "How this was calculated" to check each step. Reads the assumptions and challenges the ones that look generous. |
| **Does outside the app** | Approves the purchase, rejects it or asks questions. There's no approval workflow in the app. |
| **Needs** | Every result traceable to the inputs, with steps that can be checked on a calculator. Rounding that matches their spreadsheet (D-16). Numbers that paste into a spreadsheet as numbers (D-19). The assumptions stated plainly. |
| **Cost of getting it wrong** | They approve spending on a wrong figure, or they stop trusting the tool and redo every case by hand. |

## How the two roles work together

1. The L&D Manager enters the figures and calculates.
2. They send the inputs and results to the Finance Approver, outside the app.
3. The Finance Approver enters the same inputs and gets the same results. These must match in any supported browser and with any browser language setting (D-19).
4. The Finance Approver checks the working and the assumptions, then approves or asks questions, outside the app.

Step 3 is why identical inputs must always give identical, locale-independent results. Until sharing (S-7) exists, re-entering the inputs is how finance verifies a case.

## Not roles in this version

- **Administrator.** There's nothing to configure.
- **Workflow approver.** Approval happens outside the app.
- **Reviewer of this assignment.** Not an app user. Their needs are covered by the README and `delivery-notes.md`.
