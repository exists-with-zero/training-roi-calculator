# Manual checks

These checks need a person in a real browser (D-22). Each check is headed with the ID of the criterion or decision it covers, and `tests/ac-coverage.test.js` fails if a criterion whose Check type is Manual or Both has no check here (D-43).

## Who runs what

- **Ahmad** ran the checks in Chrome 158.0.8127.38 (arm64, macOS) only. Safari and Firefox weren't tested (AC-46). Ahmad fills in the results.
- **Edge** isn't tested separately: it uses the same engine as Chrome.
- **Screen reader checks** (VoiceOver) are Ahmad's in every browser.
- **Claude** runs the checks it can in Chrome with its browser tools, with DevTools open (D-41). It reports what it found in its phase summary and doesn't write in this file.

## Before you start

1. In the project folder, run `npm start` and open the address it prints, usually `http://127.0.0.1:8080`.
2. **Open the developer tools before loading the page,** and keep the Console and Network panels in view (D-41):
   - Chrome: View > Developer > Developer Tools.
   - Safari: first turn on Settings > Advanced > "Show features for web developers", then Develop > Show Web Inspector.
   - Firefox: Tools > Browser Tools > Web Developer Tools.
3. Reload the page with the developer tools open.

**Inputs** are written in field order: Number of learners · License cost per learner · Training hours per learner · Average employee cost per hour · Hours saved per learner per month. The worked examples are in `docs/user-stories.md`. The ones used here:

| Example | Inputs | Results shown |
|---|---|---|
| W-1 | 50 · 400 · 10 · 40 · 2 | 40,000.00 · 48,000.00 · 8,000.00 · 20.0% · 10.0 months |
| W-3 | 2 · 29.45 · 0.75 · 32.99 · 0.75 | 108.39 · 593.82 · 485.44 · 447.9% · 2.2 months |
| W-4 | 5 · 27.27 · 0.5 · 3.06 · 1.5 | 144.00 · 275.40 · 131.40 · 91.3% · 6.3 months |
| W-5 | 2 · 8.37 · 0.25 · 14.88 · 1.25 | 24.18 · 446.40 · 422.22 · 1,746.2% · 0.7 months |
| W-7 | 50 · 600 · 10 · 40 · 2 | 50,000.00 · 48,000.00 · -2,000.00 · -4.0% · 12.5 months, with the warning and the payback note |
| W-10 | 100,000 · 100,000 · 1,000 · 1,000 · 160 | 110,000,000,000.00 · 192,000,000,000.00 · 82,000,000,000.00 · 74.5% · 6.9 months |

**In the results tables,** write Pass or Fail, and anything worth noting. Leave a column empty if that browser wasn't checked.

---

## AC-46 Browsers

Record the versions checked (Chrome: ⋮ > Help > About Google Chrome; Safari: Safari > About Safari; Firefox: Firefox > About Firefox). This passes when every check below passes in Chrome. Safari and Firefox weren't tested.

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Version | 158.0.8127.38 (arm64, macOS) | Not tested | Not tested |
| Every check below passes | Pass, except the checks marked Not done | | |

## D-41 No console errors with the developer tools open

1. With the developer tools open, reload the page.
2. Calculate W-1, then W-7. Then select Calculate with every field empty, and then Clear all.

Expected:

- The Console shows no errors and no warnings at any point.
- In Chrome, the Network panel may list `/.well-known/appspecific/com.chrome.devtools.json` with status 404. That request comes from DevTools, not from the page, and isn't an error.

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Result | Pass | | |
| Notes | Console empty, no errors or warnings, with DevTools open. | | |

## AC-50 Private

1. With the Network panel open, reload the page, then calculate W-1 and W-7, select Calculate with every field empty, and select Clear all.
2. Open the storage view: Chrome, Application > Storage; Safari, Storage; Firefox, Storage.
3. Type W-1 again in a fresh page, reload, and click into Number of learners.

Expected:

- The Network panel lists only the page and its own files: the page itself, `styles.css`, `app.js`, `view.js`, `text.js`, `validate.js`, `exact.js` and `format.js`. Using the calculator adds no requests.
- No cookies, Local Storage, Session Storage or IndexedDB entries for the page.
- In step 3 the browser doesn't offer the figures typed before: the fields don't keep form history.

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Result | Pass | | |
| Notes | Network showed only the 8 app files, no extra requests while calculating. Storage 0 B, no cookies or local/session storage. One extra script, recordConsoleEvents.js, came from a Chrome extension, not the app. | | |

## AC-04 Same in every language setting

1. Set the browser's language to German:
   - Chrome: Settings > Languages > add Deutsch, move it to the top, and relaunch Chrome.
   - Safari: System Settings > General > Language & Region > Applications > + > Safari > Deutsch, then relaunch Safari.
   - Firefox: Settings > General > Language > Deutsch, and restart Firefox.
2. Calculate W-1, W-3, W-4, W-5 and W-10.
3. Put the language back afterwards.

Expected:

- Each example shows exactly the figures in the table above, with a comma between thousands and a dot before decimals. For example, W-1's total cost is 40,000.00, not 40.000,00.
- The figures are the same in every browser checked.

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Result | Not done manually. | | |
| Notes |  | | |

## AC-27 Visible without relying on color

1. Calculate W-7.
2. Turn on grayscale: System Settings > Accessibility > Display > Color Filters > Grayscale.
3. Look at the results again, then turn grayscale off.

Expected:

- The warning "This program costs more than it returns in Year 1" shows above the results, with a bar down its left edge.
- Net benefit shows -2,000.00 and ROI shows -4.0%, with their minus signs, and each of those two rows has a bar down its left edge.
- In grayscale, the warning and the two negative rows are still clearly different from the ordinary rows, through the text, the minus signs and the bars.

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Result | Pass | | |
| Notes | Using Chrome's achromatopsia (no colour) emulation. Warning and negative rows still stand out through the bars and minus signs. | | |

## AC-45 Contrast and color

1. Calculate W-7. Then clear Number of learners and select Calculate, so an error shows too.
2. Check the contrast of the main text, the hints, the error message, the warning, the negative figures, the links in the error summary and the focus ring. Use Chrome's inspector (select an element and look at "Contrast" in the color picker) or any WCAG contrast checker.

Expected:

- Text is at least 4.5:1 against its background.
- The input borders and the focus ring are at least 3:1.
- Errors carry their meaning in text and a thicker border, not color alone (see AC-27 for the warning and negative figures).

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Result | Pass | | |
| Notes | Lighthouse accessibility score 100 on the start page. Error and warning colours checked by eye. | | |

## AC-41 Labels

1. Look at the five fields.
2. Click each label.
3. **On a phone:** open the live URL (phase 7) on a real phone, or the printed address in Safari in Xcode's iOS Simulator. A real phone can't reach the local server, which listens on this computer only (AC-49). Chrome's device toolbar shows the phone layout but not the keypad. Tap each field.

Expected:

- The labels read, in order: Number of learners · License cost per learner · Training hours per learner · Average employee cost per hour · Hours saved per learner per month.
- "Salary plus overheads" shows under Average employee cost per hour, and "After training" under Hours saved per learner per month.
- Clicking a label puts the cursor in its field.
- On a phone, Number of learners brings up a digits-only keypad, and the other four bring up a keypad with a decimal point.

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Result | Pass | | |
| Phone keypad (say which phone or simulator) | Pass on my iPhone, digits-only keypad for Number of learners, decimal keypad for the other four. | | |

## AC-42 Keyboard

Don't use the mouse for this check. In Safari, first turn on Settings > Advanced > "Press Tab to highlight each item on a webpage", or Tab skips the buttons.

1. Reload the page and press Tab repeatedly, then Shift+Tab back.
2. Type W-1 into the fields, moving between them with Tab, and press Enter.
3. Clear Number of learners, press Tab until Calculate, and press Enter or Space.
4. In the error summary, press Tab to reach its link and Enter to follow it.
5. Press Tab until Clear all, and press Enter.

Expected:

- Tab goes through the five fields in order, then Calculate, then Clear all. Shift+Tab goes back the same way.
- The focused element always has a clearly visible blue outline.
- Every step works with the keyboard alone: results appear in step 2, the error summary in step 3, following the link moves focus to Number of learners in step 4, and the form is emptied in step 5.

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Result | Pass | | |
| Notes | Tab order and focus outline correct, W-1 entered with keyboard only. | | |

## AC-39 Enter key

1. Type W-1. Put the cursor in each field in turn and press Enter, changing a value between presses so the results clear.
2. Clear License cost per learner, put the cursor in it and press Enter.

Expected:

- Enter in any of the five fields does what Calculate does: results in step 1, the error summary in step 2.
- Enter in a field never empties the form.

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Result | Pass | | |
| Notes |  | | |

## AC-38 What I typed is kept

1. Type `1,500` · `£400` · `12,5` · `1e3` · `2.555` and select Calculate.
2. Clear all, type ` 50 ` (with a space each side) · `400` · `10` · `40.00` · `2` and select Calculate.

Expected:

- After step 1, error messages show and every field still holds exactly what was typed.
- After step 2, results show (W-1's figures), and every field still holds exactly what was typed, spaces and `40.00` included.

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Result | Pass | | |
| Notes |  | | |

## AC-35 Changing an input clears the results

Calculate W-1 before each step.

1. Type one more digit in Training hours per learner.
2. Delete a digit from Hours saved per learner per month with Backspace.
3. Select the text in License cost per learner and paste a number with Cmd+V (copy one first from anywhere).
4. Type a digit in Number of learners, then delete it with Backspace, so the value is what it was.
5. Cut the text in Average employee cost per hour with Cmd+X, then undo with Cmd+Z.

Expected, after each step:

- The results, the warning (if any), "How this was calculated" and the assumptions disappear at once.
- "Inputs changed. Select Calculate to see updated results." shows where they were.
- Selecting Calculate shows the results for the fields as they are now.

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Result | Pass | | |
| Notes | Including paste (pasting the same value still clears results) and cut then undo. | | |

## AC-40 Clear all

1. Calculate W-7 and select Clear all.
2. Type `abc` in every field, select Calculate, then select Clear all.
3. Calculate W-1, change one field, then select Clear all.
4. Select Calculate straight away.

Expected, after steps 1 to 3:

- No confirmation is asked for.
- All five fields are empty, and no results, warning, working, assumptions, error messages, error summary or "Inputs changed" notice show.
- The results area shows "Your Year 1 results will appear here."
- Focus is on Number of learners, with its visible outline.

After step 4, every field shows its "Enter the …" message, for example "Enter the number of learners".

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Result | Pass | | |
| Notes |  | | |

## AC-43 Error summary

1. Type `12,5` in License cost per learner, leave Number of learners empty, and select Calculate.
2. Select each link in the error summary.
3. **With VoiceOver** (see AC-44 for how to start it): move into Number of learners and into License cost per learner with Tab.

Expected:

- After Calculate, focus moves to the box headed "There is a problem", which gets a visible outline and scrolls into view.
- It lists "Enter the number of learners" and "License cost per learner: Use a dot for decimals, e.g. 12.5".
- Selecting a link moves focus to that field.
- VoiceOver reads each field's label, its message and (for fields 4 and 5) its hint together, and says the field is invalid.

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Result | Pass. Links move focus to the field. | | |
| VoiceOver | Not done | | |

## AC-44 Announcements

**Starting VoiceOver:** press Cmd+F5 (or hold Cmd and press Touch ID three times). Press Cmd+F5 again to stop it. "VO" means Control+Option held down together. To hear what VoiceOver says without relying on memory, turn on the caption panel: VoiceOver Utility > Visuals > "Show caption panel".

1. Type W-1 with Tab between the fields, press Tab to Calculate and press Space.
2. Change Hours saved per learner per month to `0`, then type `2` after it, then another `2`.
3. Select Calculate with W-7's inputs (50 · 600 · 10 · 40 · 2).
4. Tab to Clear all and press Space.
5. Focus is now on Number of learners and every field is empty. Tab to Calculate and press Space.

Expected, each said once:

- Step 1: "Results updated." Focus stays on Calculate.
- Step 2: "Inputs changed. Select Calculate to see updated results." on the first change only, not again for the later keystrokes.
- Step 3: "Results updated. This program costs more than it returns in Year 1."
- Step 4: "All fields cleared."
- Step 5: no announcement of its own. VoiceOver reads the error summary, because focus moves to it.

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Result | Not done | | |
| Notes | No VoiceOver. | | |

## AC-63 Calculate again with nothing changed

With VoiceOver running (see AC-44):

1. Type W-1, Tab to Calculate and press Space.
2. Press Space again, without changing anything.
3. Change License cost per learner to 600 (W-7), Tab to Calculate and press Space twice.
4. Clear Number of learners, Tab to Calculate and press Space. Then Tab back to Calculate and press Space again.

Expected:

- Step 2: the same results stay, and "Results updated." is read out again.
- Step 3: "Results updated. This program costs more than it returns in Year 1." is read out after each press.
- Step 4: after each press, focus moves to the error summary and VoiceOver reads it. Nothing else is announced.

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Result | Not done | | |
| Notes | No VoiceOver. | | |

## AC-47 Runs locally

On a computer with only Node 22 or later installed, or with this repository freshly downloaded into a new folder:

1. Turn off Wi-Fi.
2. In the new copy, run `npm test`, then `npm start`.
3. Open the address it prints.

Expected:

- Nothing asks to be installed, and no account or key is needed.
- `npm test` finishes with no failures.
- `npm start` prints an address on 127.0.0.1, and the calculator works there with Wi-Fi off.

| | Result | Notes |
|---|---|---|
| Node version (`node --version`) | v24.2.0 | Fresh clone from GitHub. |
| `npm test` | Pass | 559 passed, 0 failed. The clone was made before the QA rerun, so it ran 559 tests; the delivered code has 691. |
| `npm start` and the page | Pass | Moved to 127.0.0.1:8081 because 8080 was busy. W-1 correct. Wi-Fi was left on, so Wi-Fi off: Not done. |

## D-30 Before the calculator starts

1. Open `src/index.html` straight from the file system (double-click it in Finder).
2. Turn JavaScript off (Chrome: Settings > Privacy and security > Site settings > JavaScript; Safari: Settings > Security > uncheck "Enable JavaScript"; Firefox: about:config, `javascript.enabled` false), and load the server's address. Turn JavaScript back on afterwards.
3. Load the server's address normally.

Expected:

- Step 1: "To open this calculator, run npm start in the project folder, then go to the address it prints." No blank page.
- Step 2: only "This calculator needs JavaScript to work."
- Step 3: the calculator, with "Your Year 1 results will appear here." in the results area.

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Result | Step 1 Pass. Step 2 (JavaScript off): Not done. Step 3 Pass. | | |
| Notes | Step 1: opening index.html directly shows the npm start message. | | |

## D-40 Layout at every width

1. Calculate W-7 in a wide window (over 900 pixels).
2. Make the window narrower than about 900 pixels, then as narrow as it goes. In Chrome, use the device toolbar (Cmd+Shift+M) at 320 pixels wide.
3. In a wide window, zoom to 200% (Cmd + several times), then to 400%. Cmd+0 resets.

Expected:

- Wide: the form on the left, and the results, working and assumptions down the right.
- Narrow: one column, form first.
- At 320 pixels wide and at 400% zoom: no sideways scrolling, nothing cut off or overlapping, and long lines in the working wrap.

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Result | Pass | | |
| Notes | Two columns wide, one column in phone view, zoomed in to the maximum with no sideways scrolling. | | |

## D-42 The form stays in view on wide, tall windows

1. In a window over 900 pixels wide and over 630 pixels tall, calculate W-7 and scroll down through the working and the assumptions.
2. Make the window shorter than about 620 pixels and scroll again.
3. In a narrow, one-column window, scroll again.

Expected:

- Step 1: the form stays in view, just below the top of the window, while the results scroll past it.
- Step 2: the form scrolls with the page, and its buttons are never cut off.
- Step 3: the form scrolls away and never covers the results.

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Result | Pass on a wide window. Short-window step: Not done. | | |
| Notes |  | | |

## D-39 Results scroll into view on a phone

1. In a narrow window (Chrome's device toolbar at iPhone SE size, 375 × 667, or a real phone using the live URL), type W-7 and select Calculate.
2. In a wide window, do the same.

Expected:

- Step 1: the page jumps, without animation, so the heading "Year 1 results", the warning and all five results are in view. Focus stays on Calculate.
- Step 2: nothing moves, because the results are already in view.

| | Chrome | Safari | Firefox |
|---|---|---|---|
| Result | Pass | | |
| Notes | In Chrome's iPhone SE view. | | |

## Bugs found during testing

One, the DevTools console errors from the CSP, already fixed in phase 5. None in this round.
