// Tests for scripts/transcript-to-md.js, which turns the raw session log into
// a readable Markdown transcript (D-46). The log entries below are written by
// hand in the shape Claude Code records them, and every expected string is
// typed by hand.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transcriptToMarkdown } from '../scripts/transcript-to-md.js';

const SCRIPT = fileURLToPath(new URL('../scripts/transcript-to-md.js', import.meta.url));

const T1 = '2026-12-04T13:57:12.504Z'; // shown as 2026-12-04 13:57:12 UTC
const T2 = '2026-12-04T14:04:04.358Z'; // shown as 2026-12-04 14:04:04 UTC

const log = (...entries) => entries.map((entry) => JSON.stringify(entry)).join('\n') + '\n';
const prompt = (content, timestamp = T1) => ({ type: 'user', origin: { kind: 'human' }, timestamp, message: { role: 'user', content } });
const reply = (content, timestamp = T1) => ({ type: 'assistant', timestamp, message: { role: 'assistant', content } });
const toolResult = (text) => ({ type: 'user', timestamp: T1, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_1', content: text }] } });
const count = (text, part) => text.split(part).length - 1;

test('D-46: a typed prompt is copied exactly, in a code block, under its time in UTC', () => {
  const typed = 'Line one\n\n  indented *not bold* <tag> & "quotes"\nlast line';
  const md = transcriptToMarkdown(log(prompt(typed)));
  assert.ok(md.includes('### User · 2026-12-04 13:57:12 UTC\n\n```text\nLine one\n\n  indented *not bold* <tag> & "quotes"\nlast line\n```\n'));
});

test('D-46: a prompt that contains a code fence gets a longer fence, so it still shows exactly', () => {
  const typed = 'Run:\n```bash\nnpm test\n```';
  const md = transcriptToMarkdown(log(prompt(typed)));
  assert.ok(md.includes('````text\nRun:\n```bash\nnpm test\n```\n````\n'));
});

test('D-46: a long prompt or reply is never cut', () => {
  const md = transcriptToMarkdown(log(prompt('p'.repeat(5000)), reply([{ type: 'text', text: 'r'.repeat(5000) }])));
  assert.ok(md.includes('p'.repeat(5000)));
  assert.ok(md.includes('r'.repeat(5000)));
});

test('D-46: Claude\'s reply is copied exactly as Markdown, and one turn\'s blocks share one heading', () => {
  const md = transcriptToMarkdown(log(
    prompt('Go'),
    reply([{ type: 'thinking', thinking: 'internal reasoning here' }, { type: 'text', text: '**Done.** Here it is.' }]),
    reply([{ type: 'tool_use', id: 'toolu_1', name: 'Bash', input: { command: 'npm test', description: 'Run the tests' } }]),
    toolResult('tool output here'),
    reply([{ type: 'text', text: 'All pass.' }], T2),
  ));
  assert.equal(count(md, '### Claude · '), 1);
  assert.ok(md.includes('### Claude · 2026-12-04 13:57:12 UTC\n\n**Done.** Here it is.\n'));
  assert.ok(md.includes('\nAll pass.\n'));
  assert.ok(!md.includes('internal reasoning here'));
  assert.ok(!md.includes('tool output here'));
});

test('D-46: a tool call shows its name, its description and its input', () => {
  const md = transcriptToMarkdown(log(reply([{ type: 'tool_use', id: 'toolu_1', name: 'Bash', input: { command: 'npm test', description: 'Run the <unit> tests & more' } }])));
  assert.ok(md.includes('<details><summary>Tool call: Bash · Run the &lt;unit&gt; tests &amp; more</summary>\n\n```json\n{\n  "command": "npm test",\n  "description": "Run the <unit> tests & more"\n}\n```\n\n</details>\n'));
});

test('D-46: text in a tool call\'s input over 600 characters is cut, and the cut says how much is left out', () => {
  const md = transcriptToMarkdown(log(reply([{ type: 'tool_use', id: 'toolu_1', name: 'Write', input: { file_path: 'a.txt', content: 'x'.repeat(700) } }])));
  assert.ok(md.includes(`"content": "${'x'.repeat(600)}… [100 more characters in the raw log]"`));
  assert.ok(!md.includes('x'.repeat(601)));
});

test('D-46: what the app adds on its own is left out: system reminders, meta messages, messages from subagents, tool results and other records', () => {
  const md = transcriptToMarkdown(log(
    prompt([{ type: 'text', text: '<system-reminder>\nprivate folder list\n</system-reminder>' }, { type: 'text', text: 'My real prompt' }]),
    { type: 'user', isMeta: true, timestamp: T1, message: { role: 'user', content: 'skill instructions here' } },
    { type: 'user', isMeta: true, origin: { kind: 'peer' }, timestamp: T1, message: { role: 'user', content: 'hand-back from a subagent' } },
    toolResult('tool output here'),
    { type: 'attachment', timestamp: T1, attachment: { type: 'queued_command', prompt: 'task notification here', origin: { kind: 'task-notification' } } },
    { type: 'system', subtype: 'stop_hook_summary', timestamp: T1, content: 'hook summary here' },
    { type: 'custom-title', customTitle: 'title record here' },
  ));
  assert.ok(md.includes('```text\nMy real prompt\n```'));
  for (const hidden of ['private folder list', 'system-reminder', 'skill instructions here', 'hand-back from a subagent', 'tool output here', 'task notification here', 'hook summary here', 'title record here']) {
    assert.ok(!md.includes(hidden), hidden);
  }
});

test('D-46: prompts and replies stay in the order of the log', () => {
  const md = transcriptToMarkdown(log(prompt('first prompt'), reply([{ type: 'text', text: 'first reply' }]), prompt('second prompt', T2), reply([{ type: 'text', text: 'second reply' }], T2)));
  const at = ['first prompt', 'first reply', 'second prompt', 'second reply'].map((part) => md.indexOf(part));
  assert.ok(at.every((position) => position > 0));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
  assert.equal(count(md, '### User · '), 2);
  assert.equal(count(md, '### Claude · '), 2);
  assert.ok(md.includes('### User · 2026-12-04 14:04:04 UTC'));
});

test('D-46: where the session was condensed, Claude Code\'s summary is included, collapsed and labeled', () => {
  const md = transcriptToMarkdown(log({ type: 'user', isCompactSummary: true, isVisibleInTranscriptOnly: true, timestamp: T2, message: { role: 'user', content: 'Summary of the work so far' } }));
  assert.ok(md.includes('\n---\n\n**Session condensed** · 2026-12-04 14:04:04 UTC.'));
  assert.ok(md.includes('<details><summary>Claude Code\'s summary</summary>\n\n```text\nSummary of the work so far\n```\n\n</details>\n'));
  assert.ok(!md.includes('### User · '));
});

test('D-46: an interruption is shown as the log records it', () => {
  const md = transcriptToMarkdown(log({ type: 'user', rowSource: 'harness', timestamp: T1, message: { role: 'user', content: [{ type: 'text', text: '[Request interrupted by user]' }] } }));
  assert.ok(md.includes('\n*[Request interrupted by user]*\n'));
});

test('D-46: the header says where the transcript came from and what it leaves out', () => {
  const md = transcriptToMarkdown(log(prompt('Hi')), { source: 'session-01.jsonl' });
  assert.ok(md.startsWith('# Session transcript\n'));
  assert.ok(md.includes('Generated from `session-01.jsonl` by `scripts/transcript-to-md.js`.'));
  assert.ok(md.includes('Not shown: tool results, Claude\'s internal reasoning'));
});

test('D-46: a line that isn\'t valid JSON stops the conversion and names the line', () => {
  assert.throws(() => transcriptToMarkdown(JSON.stringify(prompt('ok')) + '\n{"type": "user", "message"\n'), { message: 'Line 2 isn\'t valid JSON' });
});

test('D-46: from the command line, it writes the Markdown file and leaves the log unchanged', () => {
  const dir = mkdtempSync(join(tmpdir(), 'roi-transcript-'));
  const logPath = join(dir, 'session.jsonl');
  const mdPath = join(dir, 'session.md');
  const text = log(prompt('Typed prompt'), reply([{ type: 'text', text: 'A reply.' }]));
  writeFileSync(logPath, text);
  try {
    const run = spawnSync(process.execPath, [SCRIPT, logPath, mdPath], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    const md = readFileSync(mdPath, 'utf8');
    assert.ok(md.includes('Generated from `session.jsonl`'));
    assert.ok(md.includes('```text\nTyped prompt\n```'));
    assert.ok(md.includes('\nA reply.\n'));
    assert.equal(readFileSync(logPath, 'utf8'), text);
  } finally {
    for (const file of [mdPath, logPath]) try { unlinkSync(file); } catch {}
    rmdirSync(dir);
  }
});

test('D-46: from the command line, it writes only to a .md file, so a mix-up can\'t overwrite the raw log', () => {
  const dir = mkdtempSync(join(tmpdir(), 'roi-transcript-'));
  const logPath = join(dir, 'session.jsonl');
  const text = log(prompt('Typed prompt'));
  writeFileSync(logPath, text);
  try {
    for (const args of [[logPath, logPath], [logPath], []]) {
      const run = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
      assert.equal(run.status, 1);
      assert.match(run.stderr, /Usage: node scripts\/transcript-to-md\.js <session\.jsonl> <transcript\.md>/);
    }
    assert.equal(readFileSync(logPath, 'utf8'), text);
  } finally {
    unlinkSync(logPath);
    rmdirSync(dir);
  }
});

test('D-46: the transcript script uses only Node\'s built-in modules', () => {
  const source = readFileSync(SCRIPT, 'utf8');
  const imports = [...source.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]);
  assert.ok(imports.length > 0);
  assert.deepEqual(imports.filter((name) => !name.startsWith('node:')), []);
});
