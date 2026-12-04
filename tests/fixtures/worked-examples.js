// Worked examples W-1 to W-14, typed by hand from docs/user-stories.md.
// Nothing here was produced by running the app's code.
//
// typed:   the inputs as the doc writes them, i.e. what a person types.
// values:  the same inputs as plain decimal strings (what validate.js should return).
// exact:   the exact amounts, written without trailing zeros.
// rounded: the rounded figures before thousands separators are added.
// shown:   the results exactly as the screen shows them.
// blocked: for W-14 only, the message shown instead of results (D-33).

export const FIELD_ORDER = ['learners', 'licenseCost', 'trainingHours', 'hourlyCost', 'hoursSaved'];

const fields = (list) => Object.fromEntries(FIELD_ORDER.map((key, i) => [key, list[i]]));

export const WORKED_EXAMPLES = [
  {
    id: 'W-1',
    typed: fields(['50', '400', '10', '40', '2']),
    values: fields(['50', '400', '10', '40', '2']),
    exact: { totalCost: '40000', annualBenefit: '48000', netBenefit: '8000' },
    rounded: { totalCost: '40000.00', annualBenefit: '48000.00', netBenefit: '8000.00', roi: '20.0', payback: '10.0' },
    shown: { totalCost: '40,000.00', annualBenefit: '48,000.00', netBenefit: '8,000.00', roi: '20.0%', payback: '10.0 months' },
    warning: false,
    note: false,
  },
  {
    id: 'W-2',
    typed: fields(['100', '200', '10', '30', '2']),
    values: fields(['100', '200', '10', '30', '2']),
    exact: { totalCost: '50000', annualBenefit: '72000', netBenefit: '22000' },
    rounded: { totalCost: '50000.00', annualBenefit: '72000.00', netBenefit: '22000.00', roi: '44.0', payback: '8.3' },
    shown: { totalCost: '50,000.00', annualBenefit: '72,000.00', netBenefit: '22,000.00', roi: '44.0%', payback: '8.3 months' },
    warning: false,
    note: false,
  },
  {
    id: 'W-3',
    typed: fields(['2', '29.45', '0.75', '32.99', '0.75']),
    values: fields(['2', '29.45', '0.75', '32.99', '0.75']),
    exact: { totalCost: '108.385', annualBenefit: '593.82', netBenefit: '485.435' },
    rounded: { totalCost: '108.39', annualBenefit: '593.82', netBenefit: '485.44', roi: '447.9', payback: '2.2' },
    shown: { totalCost: '108.39', annualBenefit: '593.82', netBenefit: '485.44', roi: '447.9%', payback: '2.2 months' },
    warning: false,
    note: false,
  },
  {
    id: 'W-4',
    typed: fields(['5', '27.27', '0.5', '3.06', '1.5']),
    values: fields(['5', '27.27', '0.5', '3.06', '1.5']),
    exact: { totalCost: '144', annualBenefit: '275.4', netBenefit: '131.4' },
    rounded: { totalCost: '144.00', annualBenefit: '275.40', netBenefit: '131.40', roi: '91.3', payback: '6.3' },
    shown: { totalCost: '144.00', annualBenefit: '275.40', netBenefit: '131.40', roi: '91.3%', payback: '6.3 months' },
    warning: false,
    note: false,
  },
  {
    id: 'W-5',
    typed: fields(['2', '8.37', '0.25', '14.88', '1.25']),
    values: fields(['2', '8.37', '0.25', '14.88', '1.25']),
    exact: { totalCost: '24.18', annualBenefit: '446.4', netBenefit: '422.22' },
    rounded: { totalCost: '24.18', annualBenefit: '446.40', netBenefit: '422.22', roi: '1746.2', payback: '0.7' },
    shown: { totalCost: '24.18', annualBenefit: '446.40', netBenefit: '422.22', roi: '1,746.2%', payback: '0.7 months' },
    warning: false,
    note: false,
  },
  {
    id: 'W-6',
    typed: fields(['50', '560', '10', '40', '2']),
    values: fields(['50', '560', '10', '40', '2']),
    exact: { totalCost: '48000', annualBenefit: '48000', netBenefit: '0' },
    rounded: { totalCost: '48000.00', annualBenefit: '48000.00', netBenefit: '0.00', roi: '0.0', payback: '12.0' },
    shown: { totalCost: '48,000.00', annualBenefit: '48,000.00', netBenefit: '0.00', roi: '0.0%', payback: '12.0 months' },
    warning: false,
    note: false,
  },
  {
    id: 'W-7',
    typed: fields(['50', '600', '10', '40', '2']),
    values: fields(['50', '600', '10', '40', '2']),
    exact: { totalCost: '50000', annualBenefit: '48000', netBenefit: '-2000' },
    rounded: { totalCost: '50000.00', annualBenefit: '48000.00', netBenefit: '-2000.00', roi: '-4.0', payback: '12.5' },
    shown: { totalCost: '50,000.00', annualBenefit: '48,000.00', netBenefit: '-2,000.00', roi: '-4.0%', payback: '12.5 months' },
    warning: true,
    note: true,
  },
  {
    id: 'W-8',
    typed: fields(['50', '400', '10', '40', '0']),
    values: fields(['50', '400', '10', '40', '0']),
    exact: { totalCost: '40000', annualBenefit: '0', netBenefit: '-40000' },
    rounded: { totalCost: '40000.00', annualBenefit: '0.00', netBenefit: '-40000.00', roi: '-100.0', payback: null },
    shown: { totalCost: '40,000.00', annualBenefit: '0.00', netBenefit: '-40,000.00', roi: '-100.0%', payback: 'Does not pay back' },
    warning: true,
    note: false,
  },
  {
    id: 'W-9',
    typed: fields(['50', '0', '10', '40', '2']),
    values: fields(['50', '0', '10', '40', '2']),
    exact: { totalCost: '20000', annualBenefit: '48000', netBenefit: '28000' },
    rounded: { totalCost: '20000.00', annualBenefit: '48000.00', netBenefit: '28000.00', roi: '140.0', payback: '5.0' },
    shown: { totalCost: '20,000.00', annualBenefit: '48,000.00', netBenefit: '28,000.00', roi: '140.0%', payback: '5.0 months' },
    warning: false,
    note: false,
  },
  {
    id: 'W-10',
    typed: fields(['100,000', '100,000', '1,000', '1,000', '160']),
    values: fields(['100000', '100000', '1000', '1000', '160']),
    exact: { totalCost: '110000000000', annualBenefit: '192000000000', netBenefit: '82000000000' },
    rounded: { totalCost: '110000000000.00', annualBenefit: '192000000000.00', netBenefit: '82000000000.00', roi: '74.5', payback: '6.9' },
    shown: { totalCost: '110,000,000,000.00', annualBenefit: '192,000,000,000.00', netBenefit: '82,000,000,000.00', roi: '74.5%', payback: '6.9 months' },
    warning: false,
    note: false,
  },
  {
    id: 'W-11',
    typed: fields(['1', '0', '0.01', '1', '160']),
    values: fields(['1', '0', '0.01', '1', '160']),
    exact: { totalCost: '0.01', annualBenefit: '1920', netBenefit: '1919.99' },
    rounded: { totalCost: '0.01', annualBenefit: '1920.00', netBenefit: '1919.99', roi: '19199900.0', payback: '0.0' },
    shown: { totalCost: '0.01', annualBenefit: '1,920.00', netBenefit: '1,919.99', roi: '19,199,900.0%', payback: 'Less than 0.1 months' },
    warning: false,
    note: false,
  },
  {
    id: 'W-12',
    typed: fields(['50', '560.01', '10', '40', '2']),
    values: fields(['50', '560.01', '10', '40', '2']),
    exact: { totalCost: '48000.5', annualBenefit: '48000', netBenefit: '-0.5' },
    rounded: { totalCost: '48000.50', annualBenefit: '48000.00', netBenefit: '-0.50', roi: '0.0', payback: '12.0' },
    shown: { totalCost: '48,000.50', annualBenefit: '48,000.00', netBenefit: '-0.50', roi: '0.0%', payback: '12.0 months' },
    warning: true,
    note: true,
  },
  {
    id: 'W-13',
    typed: fields(['1', '0', '0.5', '0.01', '1']),
    values: fields(['1', '0', '0.5', '0.01', '1']),
    exact: { totalCost: '0.005', annualBenefit: '0.12', netBenefit: '0.115' },
    rounded: { totalCost: '0.01', annualBenefit: '0.12', netBenefit: '0.12', roi: '2300.0', payback: '0.5' },
    shown: { totalCost: '0.01', annualBenefit: '0.12', netBenefit: '0.12', roi: '2,300.0%', payback: '0.5 months' },
    warning: false,
    note: false,
  },
  {
    id: 'W-14',
    typed: fields(['1', '0', '0.01', '0.01', '0.01']),
    values: fields(['1', '0', '0.01', '0.01', '0.01']),
    exact: { totalCost: '0.0001' },
    rounded: { totalCost: '0.00' },
    blocked: 'M-11',
  },
];

export const byId = (id) => WORKED_EXAMPLES.find((w) => w.id === id);

// The examples that get results: all but W-14.
export const WITH_RESULTS = WORKED_EXAMPLES.filter((w) => !w.blocked);
