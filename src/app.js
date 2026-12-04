// Connects the page to the screen model (D-23).
//
// Everything the screen shows comes from view(state) in view.js, which is
// pure and tested in Node. This file only:
// - passes events to update(),
// - copies the screen model into the page, always with textContent,
// - moves focus where the model says,
// - and scrolls new results into view on a narrow screen (D-39).
// It holds no rules and no wording: tests/source-rules.test.js checks both.

import { initialState, update, view } from './view.js';

// An element from index.html. A missing id is a bug, so it fails loudly,
// naming the id.
function element(id) {
  const found = document.getElementById(id);
  if (!found) throw new ReferenceError(id);
  return found;
}

const page = {
  app: element('app'),
  startHint: element('start-hint'),
  heading: element('heading'),
  intro: element('intro'),
  form: element('form'),
  calculate: element('calculate'),
  clear: element('clear'),
  summary: element('error-summary'),
  summaryHeading: element('error-summary-heading'),
  summaryList: element('error-summary-list'),
  placeholder: element('results-placeholder'),
  notice: element('notice'),
  results: element('results'),
  resultsSummary: element('results-summary'),
  resultsHeading: element('results-heading'),
  warning: element('warning'),
  resultRows: element('result-rows'),
  workingHeading: element('working-heading'),
  workingBlocks: element('working-blocks'),
  workingNote: element('working-note'),
  assumptionsHeading: element('assumptions-heading'),
  assumptionItems: element('assumption-items'),
  announcer: element('announcer'),
};

let state = initialState();

function dispatch(event) {
  state = update(state, event);
  const model = view(state);
  render(model);
  return model;
}

// ---------- Writing the screen model into the page ----------

// Sets an element's text, and hides it when the model has none (null).
function setText(node, text) {
  node.textContent = text ?? '';
  node.hidden = text === null;
}

// A new element holding text. Text never goes in as HTML.
function make(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className !== undefined) node.className = className;
  return node;
}

function render(model) {
  setText(page.heading, model.page.heading);
  setText(page.intro, model.page.intro);
  setText(page.calculate, model.page.calculate);
  setText(page.clear, model.page.clear);

  model.fields.forEach(renderField);
  renderErrorSummary(model.errorSummary);

  setText(page.placeholder, model.resultsPlaceholder);
  setText(page.notice, model.notice);
  renderResults(model.results);

  if (model.focus === 'errorSummary') page.summary.focus();
  else if (model.focus !== null) element(model.focus).focus();
  if (model.announce !== null) announce(model.announce);
}

function renderField({ key, label, hint, value, error, inputMode }) {
  const input = element(key);
  setText(element(`${key}-label`), label);
  setText(element(`${key}-hint`), hint);
  setText(element(`${key}-error`), error);
  // Writing the value only when it differs keeps the cursor still while typing.
  if (input.value !== value) input.value = value;
  input.setAttribute('inputmode', inputMode);

  // A screen reader reads the hint and the message with the field (AC-43).
  // styles.css draws the error state from aria-invalid.
  const describedBy = [hint === null ? null : `${key}-hint`, error === null ? null : `${key}-error`];
  const ids = describedBy.filter((id) => id !== null).join(' ');
  if (ids === '') input.removeAttribute('aria-describedby');
  else input.setAttribute('aria-describedby', ids);
  if (error === null) input.removeAttribute('aria-invalid');
  else input.setAttribute('aria-invalid', 'true');
}

function renderErrorSummary(summary) {
  page.summary.hidden = summary === null;
  if (summary === null) return;
  page.summaryHeading.textContent = summary.heading;
  page.summaryList.replaceChildren(...summary.items.map(({ field, text }) => {
    const link = make('a', text);
    link.href = `#${field}`;
    const item = make('li');
    item.append(link);
    return item;
  }));
}

function renderResults(results) {
  page.results.hidden = results === null;
  if (results === null) return;
  page.resultsHeading.textContent = results.heading;
  setText(page.warning, results.warning);
  page.resultRows.replaceChildren(...results.rows.map(resultRow));
  page.workingHeading.textContent = results.working.heading;
  page.workingBlocks.replaceChildren(...results.working.blocks.map(workingBlock));
  page.workingNote.textContent = results.working.note;
  page.assumptionsHeading.textContent = results.assumptions.heading;
  page.assumptionItems.replaceChildren(...results.assumptions.items.map((item) => make('li', item)));
}

function resultRow({ label, value, note, negative }) {
  const row = make('div', undefined, 'result-row');
  row.classList.toggle('is-negative', negative);
  const definition = make('dd');
  definition.append(make('span', value, 'result-value'));
  if (note !== null) definition.append(make('span', note, 'result-note'));
  row.append(make('dt', label), definition);
  return row;
}

function workingBlock({ title, lines }) {
  const block = make('div', undefined, 'working-block');
  block.append(make('h3', title), ...lines.map((line) => make('p', line)));
  return block;
}

// Emptying the live region first means the same text is announced again,
// such as "Results updated." after a second Calculate (D-31).
let pendingAnnouncement;
function announce(text) {
  clearTimeout(pendingAnnouncement);
  page.announcer.textContent = '';
  pendingAnnouncement = setTimeout(() => { page.announcer.textContent = text; }, 100);
}

// ---------- Events ----------

// Typing, deleting and pasting all fire "input" (AC-35).
page.form.addEventListener('input', (event) => {
  dispatch({ type: 'input', field: event.target.id, text: event.target.value });
});

// Enter in any field submits the form, so it does the same as Calculate (AC-39).
page.form.addEventListener('submit', (event) => {
  event.preventDefault();
  const model = dispatch({ type: 'calculate' });
  // On a phone the results would land below the screen edge. Focus stays on
  // Calculate (D-37), and on a laptop, where they're already in view, nothing moves.
  if (model.results !== null) page.resultsSummary.scrollIntoView({ block: 'nearest' });
});

// Clear all is a plain button, so Enter in a field never triggers it (D-27).
page.clear.addEventListener('click', () => dispatch({ type: 'clear' }));

// Selecting an item in the error summary moves focus to its field (AC-43),
// with the field's label and message scrolled into view.
page.summaryList.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (link === null) return;
  event.preventDefault();
  const key = link.hash.slice(1);
  element(`${key}-field`).scrollIntoView();
  element(key).focus({ preventScroll: true });
});

// ---------- Start ----------

render(view(state));
page.startHint.hidden = true;
page.app.hidden = false;
