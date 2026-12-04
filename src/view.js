// State changes and the screen model (D-23).
//
// update(state, event) works out what happens when the user types, selects
// Calculate or selects Clear all. view(state) returns everything the screen
// shows, as text: app.js only copies it into the page and moves focus.
// Both are pure, so all of this is tested in Node without a browser.

import { FIELDS, validateAll } from './validate.js';
import { calculate } from './exact.js';
import { formatNumber } from './format.js';
import {
  LABELS, HINTS, MESSAGES, TEXT, RESULT_LABELS, ASSUMPTIONS, FORMULAS, message, fill,
} from './text.js';

// In the working, money is shown to 2 decimal places (400.00) and the other
// inputs without trailing zeros (50, 0.75) (AC-29).
const MONEY_FIELDS = new Set(['licenseCost', 'hourlyCost']);

export function initialState() {
  return {
    texts: Object.fromEntries(FIELDS.map((f) => [f.key, ''])),
    errors: null, // { fieldKey: 'M-xx' } from the last Calculate, kept until the next one (D-28)
    calculation: null, // { values, result } while results are showing
    inputsChanged: false, // true while N-09 shows in place of the results
    focus: null, // one-shot: where focus goes after this event
    announce: null, // one-shot: what the screen reader says after this event
  };
}

export function update(state, event) {
  // Focus and announcements happen once, so every event starts without them.
  const next = { ...state, focus: null, announce: null };

  switch (event?.type) {
    case 'input': {
      // Own keys only: `in` would also accept names every object inherits, such as "toString".
      if (!Object.hasOwn(state.texts, event.field)) throw new TypeError(`Unknown field: ${event.field}`);
      next.texts = { ...state.texts, [event.field]: event.text };
      // Any change after results clears them, even changing a value back (AC-35).
      // Error messages stay until the next Calculate (AC-36).
      if (state.calculation) {
        next.calculation = null;
        next.inputsChanged = true;
        next.announce = TEXT['N-09']; // only on the first change (AC-44)
      }
      return next;
    }

    case 'calculate': {
      const checked = validateAll(state.texts);
      next.inputsChanged = false;
      if (checked.errors) {
        next.errors = checked.errors;
        next.calculation = null;
        next.focus = 'errorSummary'; // the screen reader reads the summary from there (AC-43)
        return next;
      }
      const result = calculate(checked.values);
      next.errors = null;
      next.calculation = { values: checked.values, result };
      // With the warning, N-23 joins N-17 and N-05 (D-31).
      next.announce = result.netIsNegative
        ? fill(TEXT['N-23'], { announcement: TEXT['N-17'], warning: TEXT['N-05'] })
        : TEXT['N-17'];
      return next;
    }

    case 'clear':
      return { ...initialState(), focus: FIELDS[0].key, announce: TEXT['N-18'] };

    default:
      throw new TypeError(`Unknown event: ${event?.type}`);
  }
}

export function view(state) {
  return {
    page: { heading: TEXT['N-14'], intro: TEXT['N-15'], calculate: TEXT['N-01'], clear: TEXT['N-02'] },
    fields: FIELDS.map((f) => ({
      key: f.key,
      label: LABELS[f.key],
      hint: HINTS[f.key],
      value: state.texts[f.key],
      error: state.errors?.[f.key] ? errorText(f, state.errors[f.key]) : null,
      inputMode: f.whole ? 'numeric' : 'decimal',
    })),
    errorSummary: state.errors ? errorSummary(state.errors) : null,
    notice: state.inputsChanged ? TEXT['N-09'] : null,
    results: state.calculation ? results(state.calculation) : null,
    // The results area is never empty: N-30 fills it until there are results or N-09 (D-30).
    resultsPlaceholder: state.calculation || state.inputsChanged ? null : TEXT['N-30'],
    focus: state.focus,
    announce: state.announce,
  };
}

function errorText(field, id) {
  return message(id, field.key, formatNumber(field.max, 0));
}

function errorSummary(errors) {
  return {
    heading: MESSAGES['M-12'],
    items: FIELDS.filter((f) => errors[f.key]).map((f) => {
      const text = errorText(f, errors[f.key]);
      // M-04 doesn't name its field, so the summary adds the label with N-22 (D-28).
      return {
        field: f.key,
        text: errors[f.key] === 'M-04' ? fill(TEXT['N-22'], { Label: LABELS[f.key], message: text }) : text,
      };
    }),
  };
}

function results({ values, result: r }) {
  const shown = (amount) => formatNumber(amount.rounded, 2);
  // The exact amount, used in later steps of the working so each one can be
  // redone on a calculator (D-26). N-21 adds "(shown as …)".
  const exact = (amount) => formatNumber(amount.exact, 2);
  const hidesDigits = (amount) => (amount.exact.split('.')[1] ?? '').length > 2;
  const resultLine = (amount) => `= ${hidesDigits(amount)
    ? fill(TEXT['N-21'], { exact: exact(amount), rounded: shown(amount) })
    : shown(amount)}`;

  // N-19 is "{value}%" and N-20 is "{value} months" (AC-03).
  const roi = fill(TEXT['N-19'], { value: formatNumber(r.roi, 1) });
  let payback;
  if (r.payback === null) payback = TEXT['N-06'];
  else if (r.payback === '0.0') payback = TEXT['N-08']; // would display as 0.0 (D-21)
  else payback = fill(TEXT['N-20'], { value: formatNumber(r.payback, 1) });

  const entered = Object.fromEntries(
    FIELDS.map((f) => [f.key, formatNumber(values[f.key], MONEY_FIELDS.has(f.key) ? 2 : 0)]),
  );
  const [costLabel, benefitLabel, netLabel, roiLabel, paybackLabel] = RESULT_LABELS;

  return {
    heading: TEXT['N-03'],
    warning: r.netIsNegative ? TEXT['N-05'] : null,
    rows: [
      { label: costLabel, value: shown(r.totalCost), note: null, negative: false },
      { label: benefitLabel, value: shown(r.annualBenefit), note: null, negative: false },
      { label: netLabel, value: shown(r.netBenefit), note: null, negative: shown(r.netBenefit).startsWith('-') },
      { label: roiLabel, value: roi, note: null, negative: roi.startsWith('-') },
      { label: paybackLabel, value: payback, note: r.paybackOver12 ? TEXT['N-07'] : null, negative: false },
    ],
    working: {
      heading: TEXT['N-10'],
      blocks: [
        {
          title: costLabel,
          lines: [
            `= ${FORMULAS.totalCost}`,
            `= (${entered.licenseCost} + ${entered.trainingHours} × ${entered.hourlyCost}) × ${entered.learners}`,
            resultLine(r.totalCost),
          ],
        },
        {
          title: benefitLabel,
          lines: [
            `= ${FORMULAS.annualBenefit}`,
            `= ${entered.hoursSaved} × 12 × ${entered.hourlyCost} × ${entered.learners}`,
            resultLine(r.annualBenefit),
          ],
        },
        {
          title: netLabel,
          lines: [
            `= ${FORMULAS.netBenefit}`,
            `= ${exact(r.annualBenefit)} − ${exact(r.totalCost)}`,
            resultLine(r.netBenefit),
          ],
        },
        {
          title: roiLabel,
          lines: [
            `= ${FORMULAS.roi}`,
            `= ${exact(r.netBenefit)} ÷ ${exact(r.totalCost)} × 100`,
            `= ${roi}`,
          ],
        },
        {
          title: paybackLabel,
          lines: [
            `= ${FORMULAS.payback}`,
            `= ${exact(r.totalCost)} ÷ (${exact(r.annualBenefit)} ÷ 12)`,
            `= ${payback}`,
            ...(r.payback === null ? [TEXT['N-11']] : []),
          ],
        },
      ],
      note: TEXT['N-12'],
    },
    assumptions: { heading: TEXT['N-13'], items: [...ASSUMPTIONS] },
  };
}
