// Turns a Claude Code session log (.jsonl) into a readable Markdown transcript (D-46).
// Every typed prompt and every reply is copied exactly, in order: nothing is
// summarized, reworded or edited. Node built-ins only.
//
// Usage: node scripts/transcript-to-md.js <session.jsonl> <transcript.md>

import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

// Characters of each text value shown in a tool call's input. Tool calls are
// shown briefly; prompts and replies are never cut. The raw log has the rest.
const MAX_INPUT = 600;

const USAGE = 'Usage: node scripts/transcript-to-md.js <session.jsonl> <transcript.md>';

export function transcriptToMarkdown(jsonlText, { source = 'the session log', maxInput = MAX_INPUT } = {}) {
  const out = [header(source, maxInput)];
  let speaker = null; // who the last heading was for, so one turn's blocks share it

  jsonlText.split('\n').forEach((line, index) => {
    if (line.trim() === '') return;
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      throw new Error(`Line ${index + 1} isn't valid JSON`);
    }

    if (entry.type === 'user') {
      const blocks = asBlocks(entry.message?.content);
      if (entry.isCompactSummary) {
        out.push('', '---', '', `**Session condensed** · ${time(entry.timestamp)}. Claude Code replaced the conversation so far with this summary, and Claude worked from it afterwards.`, '');
        out.push("<details><summary>Claude Code's summary</summary>", '', fenced(texts(blocks).join('\n\n')), '', '</details>', '');
        speaker = null;
      } else if (entry.isMeta) {
        // Added by the app, such as skill instructions or a subagent's message: not typed.
      } else if (entry.origin?.kind === 'human') {
        // A system reminder is a block the app adds to a prompt; the person didn't type it.
        const typed = blocks.filter((block) => block.type !== 'text' || !isSystemReminder(block.text));
        if (typed.length === 0) return;
        out.push(`### User · ${time(entry.timestamp)}`, '');
        for (const block of typed) out.push(block.type === 'text' ? fenced(block.text) : `*[${block.type}]*`, '');
        speaker = 'user';
      } else if (entry.rowSource === 'harness') {
        // The app's own note in the conversation, such as "[Request interrupted by user]".
        for (const text of texts(blocks)) out.push(`*${text}*`, '');
        speaker = null;
      }
      // Anything else from the user side is a tool result: not shown.
    } else if (entry.type === 'assistant') {
      for (const block of asBlocks(entry.message?.content)) {
        const shown = (block.type === 'text' && block.text.trim() !== '') || block.type === 'tool_use';
        if (!shown) continue; // Claude's internal reasoning isn't shown
        if (speaker !== 'claude') out.push(`### Claude · ${time(entry.timestamp)}`, '');
        speaker = 'claude';
        out.push(block.type === 'text' ? block.text : toolCall(block, maxInput), '');
      }
    }
    // Other records (attachments, system events, bookkeeping) aren't part of the conversation.
  });

  return out.join('\n');
}

function header(source, maxInput) {
  return [
    '# Session transcript',
    '',
    `Generated from \`${source}\` by \`scripts/transcript-to-md.js\`. Every typed prompt and every reply is copied from the log exactly, in order: nothing is summarized, reworded or edited. Times are UTC.`,
    '',
    '- Prompts are in code blocks, so they show exactly as typed.',
    "- Claude's replies are Markdown, shown as written.",
    `- Tool calls show the tool's name and input, collapsed. Text in an input longer than ${maxInput} characters is cut, and the cut says how much is left out.`,
    "- Where the session was condensed, Claude Code's summary is included, collapsed, because Claude worked from it afterwards.",
    "- Not shown: tool results, Claude's internal reasoning, and text the app added on its own, such as system reminders, skill instructions and messages from subagents. The raw log has all of it.",
    '',
  ].join('\n');
}

const asBlocks = (content) => (typeof content === 'string' ? [{ type: 'text', text: content }] : Array.isArray(content) ? content : []);

const texts = (blocks) => blocks.filter((block) => block.type === 'text').map((block) => block.text);

const isSystemReminder = (text) => /^\s*<system-reminder>[\s\S]*<\/system-reminder>\s*$/.test(text);

function time(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return 'time not recorded';
  return `${date.toISOString().slice(0, 19).replace('T', ' ')} UTC`;
}

// A code block whose fence is longer than any run of backticks inside it, so
// nothing in the text can close it early.
function fenced(text, language = 'text') {
  const longest = (text.match(/`+/g) ?? []).reduce((max, run) => Math.max(max, run.length), 2);
  const fence = '`'.repeat(longest + 1);
  return `${fence}${language}\n${text}\n${fence}`;
}

function toolCall(block, maxInput) {
  const description = typeof block.input?.description === 'string' ? ` · ${escapeHtml(block.input.description)}` : '';
  const input = JSON.stringify(block.input ?? {}, (key, value) => (typeof value === 'string' ? cut(value, maxInput) : value), 2);
  return [`<details><summary>Tool call: ${escapeHtml(String(block.name))}${description}</summary>`, '', fenced(input, 'json'), '', '</details>'].join('\n');
}

// Counts characters, not UTF-16 units, so a cut never splits an emoji.
function cut(text, max) {
  const characters = Array.from(text);
  if (characters.length <= max) return text;
  return `${characters.slice(0, max).join('')}… [${characters.length - max} more characters in the raw log]`;
}

const escapeHtml = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function runDirectly() {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false; // no script path, such as node -e
  }
}

// Run directly, not imported by a test.
if (runDirectly()) {
  const [input, output] = process.argv.slice(2);
  // Writing only to a .md file means swapped arguments can't overwrite the raw log.
  if (!input || !output || !output.endsWith('.md')) {
    console.error(USAGE);
    process.exit(1);
  }
  try {
    writeFileSync(output, transcriptToMarkdown(readFileSync(input, 'utf8'), { source: basename(input) }));
    console.log(`Wrote ${output}`);
  } catch (error) {
    console.error(`Couldn't make the transcript: ${error.message}`);
    process.exit(1);
  }
}
