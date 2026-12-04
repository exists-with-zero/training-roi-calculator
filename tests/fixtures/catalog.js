// Reads expected wording and working straight from docs/user-stories.md, so
// tests compare the app against the docs rather than against a copy.
import { readFileSync } from 'node:fs';

export const stories = readFileSync(new URL('../../docs/user-stories.md', import.meta.url), 'utf8');

export function section(heading) {
  const start = stories.indexOf(heading);
  if (start === -1) throw new Error(`"${heading}" not found in user-stories.md`);
  const rest = stories.slice(start + heading.length);
  const end = rest.search(/\n#{2,3} /);
  return end === -1 ? rest : rest.slice(0, end);
}

export const cells = (line) => line.split('|').slice(1, -1).map((c) => c.trim());

// Rows like "| M-01 | When | Text |" → { 'M-01': 'Text' }
function catalog(heading, prefix) {
  const rows = section(heading).split('\n').filter((l) => l.startsWith(`| ${prefix}-`));
  return Object.fromEntries(rows.map((l) => { const c = cells(l); return [c[0], c[c.length - 1]]; }));
}

export const DOC_MESSAGES = catalog('### Error messages', 'M');
export const DOC_TEXT = catalog('### Other screen text', 'N');
export const DOC_ASSUMPTIONS = [...section('### Assumptions').matchAll(/^- \*\*A-\d\*\* (.+)$/gm)].map((m) => m[1]);
export const DOC_FIELDS = section('## Fields').split('\n').filter((l) => /^\| [1-5] \|/.test(l)).map(cells);

// The first code block after an acceptance criterion's heading, as trimmed lines.
export function codeBlockAfter(marker) {
  const after = stories.split(marker)[1];
  if (after === undefined) throw new Error(`"${marker}" not found in user-stories.md`);
  return after.split('```')[1].split('\n').slice(1).map((l) => l.trim());
}

// Splits a code block into groups of lines separated by blank lines.
export function groups(lines) {
  const out = [[]];
  for (const line of lines) {
    if (line === '') { if (out[out.length - 1].length) out.push([]); } else out[out.length - 1].push(line);
  }
  return out.filter((g) => g.length);
}
