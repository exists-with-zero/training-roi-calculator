// Every word the user sees. The wording is defined in the catalog in
// docs/user-stories.md, and tests/text.test.js checks that this file matches
// it character for character. Other modules refer to text by its ID.

export const LABELS = {
  learners: 'Number of learners',
  licenseCost: 'License cost per learner',
  trainingHours: 'Training hours per learner',
  hourlyCost: 'Average employee cost per hour',
  hoursSaved: 'Hours saved per learner per month',
};

// {name} in messages: the label in lower case.
export const NAMES = {
  learners: 'number of learners',
  licenseCost: 'license cost per learner',
  trainingHours: 'training hours per learner',
  hourlyCost: 'average employee cost per hour',
  hoursSaved: 'hours saved per learner per month',
};

export const HINTS = {
  learners: null,
  licenseCost: null,
  trainingHours: null,
  hourlyCost: 'Salary plus overheads',
  hoursSaved: 'After training',
};

export const MESSAGES = {
  'M-01': 'Enter the {name}',
  'M-02': 'Enter the {name} without a currency symbol',
  'M-03': '{Label} cannot be negative',
  'M-04': 'Use a dot for decimals, e.g. 12.5',
  'M-05': '{Label} must be a number, e.g. 40 or 12.5',
  'M-06': 'Number of learners must be a whole number, e.g. 50',
  'M-07': '{Label} can have up to 2 decimal places',
  'M-08': 'Number of learners must be at least 1',
  'M-09': 'Average employee cost per hour must be more than 0',
  'M-10': '{Label} must be {maximum} or less',
  'M-11': 'Total cost must be more than 0. Enter a license cost or training hours.',
  'M-12': 'There is a problem',
};

export const TEXT = {
  'N-01': 'Calculate',
  'N-02': 'Clear all',
  'N-03': 'Year 1 results',
  'N-04': 'Total cost · Annual benefit · Net benefit · ROI · Payback period',
  'N-05': 'This program costs more than it returns in Year 1',
  'N-06': 'Does not pay back',
  'N-07': 'Longer than the 12-month period this calculation covers',
  'N-08': 'Less than 0.1 months',
  'N-09': 'Inputs changed. Select Calculate to see updated results.',
  'N-10': 'How this was calculated',
  'N-11': 'Annual benefit is 0, so the cost is never paid back.',
  'N-12': 'Results are rounded: amounts to 2 decimal places, ROI and payback to 1. Where rounding hides digits, the working shows the exact amount used, so every step can be checked on a calculator.',
  'N-13': 'Assumptions',
  'N-14': 'Training ROI Calculator',
  'N-15': 'Enter five figures about a training program to see its Year 1 return.',
  'N-16': 'This calculator needs JavaScript to work.',
  'N-17': 'Results updated.',
  'N-18': 'All fields cleared.',
  'N-19': '{value}%',
  'N-20': '{value} months',
  'N-21': '{exact} (shown as {rounded})',
  'N-22': '{Label}: {message}',
  'N-23': '{announcement} {warning}.',
  'N-24': '(License cost per learner + Training hours per learner × Average employee cost per hour) × Number of learners',
  'N-25': 'Hours saved per learner per month × 12 × Average employee cost per hour × Number of learners',
  'N-26': 'Annual benefit − Total cost',
  'N-27': 'Net benefit ÷ Total cost × 100',
  'N-28': 'Total cost ÷ (Annual benefit ÷ 12)',
  'N-29': 'To open this calculator, run npm start in the project folder, then go to the address it prints.',
  'N-30': 'Your Year 1 results will appear here.',
};

// N-04 lists the five result labels in display order.
export const RESULT_LABELS = TEXT['N-04'].split(' · ');

export const ASSUMPTIONS = [
  "Learners start saving time at the start of the year and keep saving it for all 12 months. Time spent training doesn't delay the benefit.",
  'Every learner completes the training and saves the stated hours.',
  'Each hour saved is worth the full average employee cost per hour.',
  'Training time and time saved are valued at the same hourly cost.',
  "The only costs are the license and the time spent training. Setup, administration and other costs aren't included.",
  "The figures cover one year only. Later years and the time value of money aren't included.",
];

// The formulas in words (N-24 to N-28), keyed by result, for the working (AC-28).
export const FORMULAS = {
  totalCost: TEXT['N-24'],
  annualBenefit: TEXT['N-25'],
  netBenefit: TEXT['N-26'],
  roi: TEXT['N-27'],
  payback: TEXT['N-28'],
};

// Replaces each {placeholder}. Throws rather than ever showing "undefined"
// or an empty gap (AC-24).
export function fill(template, values) {
  return template.replace(/\{(\w+)\}/g, (_, name) => {
    const value = values[name];
    if (typeof value !== 'string') throw new Error(`No value for {${name}} in "${template}"`);
    return value;
  });
}

// The full sentence for an error message, e.g. message('M-10', 'learners', '100,000').
// maximum must already be formatted with commas (see the note under the catalog).
export function message(id, fieldKey, maximum) {
  const template = MESSAGES[id];
  if (!template) throw new Error(`Unknown message: ${id}`);
  if (!Object.hasOwn(LABELS, fieldKey)) throw new Error(`Unknown field: ${fieldKey}`); // not inherited names such as "toString"
  const values = { Label: LABELS[fieldKey], name: NAMES[fieldKey] };
  if (maximum !== undefined) values.maximum = maximum;
  return fill(template, values);
}
