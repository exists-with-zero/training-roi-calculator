// Acceptance tests for running locally and the server: AC-47 to AC-50 (automated halves),
// D-12 (port fallback), D-40 and D-41 (Content-Security-Policy), and the static texts in index.html.
// Written by the independent QA tester from docs/ and CLAUDE.md only, never from src/ or scripts/.
// Uses startServer(port) from scripts/serve.js as docs/architecture.md documents it, on ports from
// 18600 upward, and closes every server it starts. Requests go through node:http with the raw path,
// because fetch() would tidy "/../package.json" into "/package.json" before sending it.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const { startServer, CONTENT_SECURITY_POLICY } = await import('../../scripts/serve.js');

// docs/architecture.md, "Server (scripts/serve.js)".
const POLICY = "default-src 'self'; connect-src http://127.0.0.1:*/.well-known/appspecific/com.chrome.devtools.json http://localhost:*/.well-known/appspecific/com.chrome.devtools.json; img-src 'self' data:; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";
const DEVTOOLS_PATH = '/.well-known/appspecific/com.chrome.devtools.json';

const N14 = 'Training ROI Calculator';
const N16 = 'This calculator needs JavaScript to work.';
const N29 = 'To open this calculator, run npm start in the project folder, then go to the address it prints.';

// Directives as a sorted list, so spacing and order don't matter.
const directives = (policy) => policy.split(';').map((d) => d.trim().replace(/\s+/g, ' ')).filter(Boolean).sort();
const mediaType = (headers) => String(headers['content-type'] || '').split(';')[0].trim().toLowerCase();

function get(port, path, method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path, method, agent: false, headers: { Connection: 'close' } }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    req.setTimeout(5000, () => req.destroy(new Error(`timed out: ${method} ${path}`)));
    req.end();
  });
}

async function stop(server) {
  if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
  await new Promise((resolve) => server.close(() => resolve()));
}

const decodeEntities = (text) => text
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

// Module specifiers in import and export statements, and in import() calls.
function importSpecifiers(code) {
  const found = [];
  for (const m of code.matchAll(/^\s*(?:import|export)\b[^;]*?\bfrom\s*['"]([^'"]+)['"]/gm)) found.push(m[1]);
  for (const m of code.matchAll(/^\s*import\s*['"]([^'"]+)['"]/gm)) found.push(m[1]);
  for (const m of code.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) found.push(m[1]);
  return found;
}

// Every file the page loads: what index.html references, then every module app.js imports, and so on.
async function crawl(port) {
  const page = await get(port, '/');
  const references = [...page.body.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]);
  const queue = references.filter((ref) => !ref.startsWith('data:')).map((ref) => new URL(ref, 'http://127.0.0.1/').pathname);
  const files = new Map();
  const specifiers = [];
  while (queue.length > 0) {
    const path = queue.shift();
    if (files.has(path)) continue;
    const res = await get(port, path);
    files.set(path, res);
    if (path.endsWith('.js') && res.status === 200) {
      for (const spec of importSpecifiers(res.body)) {
        specifiers.push([path, spec]);
        queue.push(new URL(spec, `http://127.0.0.1${path}`).pathname);
      }
    }
  }
  return { page, references, files, specifiers };
}

let main;
before(async () => {
  main = await startServer(18600);
});
after(async () => {
  if (main) await stop(main.server);
});

// ---------- AC-47 Runs locally ----------

test('AC-47: package.json has no dependencies, requires Node 22 or later, and runs node --test and scripts/serve.js', async () => {
  const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));
  for (const kind of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies', 'bundledDependencies', 'bundleDependencies']) {
    const listed = pkg[kind];
    const count = Array.isArray(listed) ? listed.length : Object.keys(listed || {}).length;
    assert.equal(count, 0, `package.json must have no ${kind}`);
  }
  assert.equal(pkg.engines && pkg.engines.node, '>=22', 'engines.node (D-13)');
  assert.equal(pkg.type, 'module', '"type": "module" (D-12)');
  assert.equal(pkg.scripts && pkg.scripts.test, 'node --test', 'npm test runs node --test with no arguments (D-12, D-13)');
  assert.match(String(pkg.scripts && pkg.scripts.start), /scripts\/serve\.js/, 'npm start runs scripts/serve.js (D-12)');
});

test('AC-47: startServer serves the app at an address on 127.0.0.1', async () => {
  assert.equal(typeof main.port, 'number');
  assert.ok(main.port >= 18600 && main.port < 18620, `port ${main.port}`);
  assert.match(main.url, /^http:\/\/127\.0\.0\.1:\d+\/?$/);
  assert.equal(new URL(main.url).port, String(main.port));
  const res = await get(main.port, '/');
  assert.equal(res.status, 200);
});

test('AC-47: scripts/serve.js run on its own prints an address on 127.0.0.1 and serves the page there', async () => {
  const child = spawn(process.execPath, [join(ROOT, 'scripts', 'serve.js')], {
    cwd: ROOT,
    env: { ...process.env, PORT: '18640' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  try {
    const port = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`no address printed within 10 s. Output: ${output}`)), 10000);
      const onData = (chunk) => {
        output += chunk.toString('utf8');
        const match = output.match(/http:\/\/127\.0\.0\.1:(\d+)/);
        if (match) {
          clearTimeout(timer);
          resolve(Number(match[1]));
        }
      };
      child.stdout.on('data', onData);
      child.stderr.on('data', onData);
      child.on('exit', (code) => {
        clearTimeout(timer);
        reject(new Error(`the server exited with code ${code}. Output: ${output}`));
      });
    });
    assert.ok(port >= 18640 && port < 18660, `PORT=18640 should give a port from 18640, got ${port}`);
    const res = await get(port, '/');
    assert.equal(res.status, 200);
    assert.equal(mediaType(res.headers), 'text/html');
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const exited = new Promise((resolve) => child.once('exit', resolve));
      child.kill();
      await exited;
    }
  }
});

test('D-12: when the port is busy, the server moves to the next free one, within 20 ports', async () => {
  const first = await startServer(18620);
  let second;
  try {
    second = await startServer(first.port);
    assert.ok(second.port > first.port && second.port < first.port + 20, `first ${first.port}, second ${second.port}`);
    assert.match(second.url, new RegExp(`^http://127\\.0\\.0\\.1:${second.port}/?$`));
    const res = await get(second.port, '/');
    assert.equal(res.status, 200);
  } finally {
    if (second) await stop(second.server);
    await stop(first.server);
  }
});

// ---------- AC-48 Every file loads ----------

test('AC-48: the page at the printed address loads with status 200 as text/html', async () => {
  const res = await get(main.port, new URL(main.url).pathname || '/');
  assert.equal(res.status, 200);
  assert.equal(mediaType(res.headers), 'text/html');
});

test('AC-48: the styles and every JavaScript module the page uses load with status 200 and the right content type', async () => {
  const { files } = await crawl(main.port);
  const expectedType = { '.css': 'text/css', '.js': 'text/javascript', '.html': 'text/html' };
  assert.ok(files.size > 0, 'index.html must reference its files');
  for (const [path, res] of files) {
    assert.equal(res.status, 200, `${path} status`);
    const extension = path.slice(path.lastIndexOf('.'));
    assert.ok(expectedType[extension], `${path} is not an .html, .css or .js file`);
    assert.equal(mediaType(res.headers), expectedType[extension], `${path} content type`);
  }
  const names = new Set([...files.keys()].map((path) => path.slice(path.lastIndexOf('/') + 1)));
  for (const name of ['styles.css', 'app.js', 'view.js', 'validate.js', 'exact.js', 'format.js', 'text.js']) {
    assert.ok(names.has(name), `${name} must be among the files the page loads (docs/architecture.md)`);
  }
});

// ---------- AC-49 Server safety ----------

test('AC-49: the server listens only on 127.0.0.1', () => {
  const address = main.server.address();
  assert.equal(address.address, '127.0.0.1');
  assert.equal(address.port, main.port);
});

test('AC-49: paths that try to leave src/ get 404', async () => {
  const attempts = [
    '/../package.json',
    '/..%2fpackage.json',
    '/%2e%2e/package.json',
    '/%2e%2e%2fpackage.json',
    '/..%5cpackage.json',
    '/../scripts/serve.js',
    '/../../package.json',
    '/../../../../../../etc/passwd',
    '/./../package.json',
  ];
  for (const path of attempts) {
    const res = await get(main.port, path);
    assert.equal(res.status, 404, `${path} must get 404`);
    assert.ok(!res.body.includes('"engines"'), `${path} must not leak package.json`);
  }
});

test('AC-49: files outside src/, and files that don\'t exist, get 404', async () => {
  const outside = [
    '/package.json',
    '/scripts/serve.js',
    '/CLAUDE.md',
    '/README.md',
    '/docs/user-stories.md',
    '/tests/acceptance/server.test.js',
    '/no-such-file.js',
    '/no-such-page.html',
    '/no-such-style.css',
  ];
  for (const path of outside) {
    const res = await get(main.port, path);
    assert.equal(res.status, 404, `${path} must get 404`);
  }
});

test('AC-49: the server sends X-Content-Type-Options: nosniff', async () => {
  const res = await get(main.port, '/');
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
});

// ---------- AC-50 Private, D-40 and D-41 ----------

test('AC-50: the server sends the documented Content-Security-Policy, so the browser blocks any other request', async () => {
  const res = await get(main.port, '/');
  const header = res.headers['content-security-policy'];
  assert.ok(header, 'Content-Security-Policy header');
  assert.deepEqual(directives(header), directives(POLICY));
  assert.deepEqual(directives(CONTENT_SECURITY_POLICY), directives(header), 'the exported CONTENT_SECURITY_POLICY is the one sent');
});

test('AC-50: the server sends Referrer-Policy: no-referrer and Cache-Control: no-store', async () => {
  const res = await get(main.port, '/');
  assert.equal(res.headers['referrer-policy'], 'no-referrer');
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('AC-50: the page and its modules load nothing from another host', async () => {
  const { references, specifiers } = await crawl(main.port);
  for (const ref of references) {
    assert.ok(!/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(ref) || ref.startsWith('data:'), `index.html references ${ref}`);
  }
  for (const [from, spec] of specifiers) {
    assert.match(spec, /^\.{1,2}\//, `${from} imports "${spec}", which isn't a relative path to one of the app's own files`);
  }
});

test('D-40: index.html repeats the policy in a meta tag, minus frame-ancestors', async () => {
  const { body } = await get(main.port, '/');
  const tag = body.match(/<meta\b[^>]*http-equiv\s*=\s*["']Content-Security-Policy["'][^>]*>/i);
  assert.ok(tag, 'index.html must have a Content-Security-Policy meta tag');
  const content = tag[0].match(/\bcontent\s*=\s*"([^"]*)"/i) || tag[0].match(/\bcontent\s*=\s*'([^']*)'/i);
  assert.ok(content, 'the meta tag must have a content attribute');
  const expected = directives(POLICY).filter((d) => !d.startsWith('frame-ancestors'));
  assert.deepEqual(directives(decodeEntities(content[1])), expected);
});

test('D-41: connect-src allows only DevTools\' own file on this computer, and the server answers it with 404', async () => {
  const res = await get(main.port, '/');
  const connect = directives(res.headers['content-security-policy']).find((d) => d.startsWith('connect-src '));
  assert.equal(
    connect,
    'connect-src http://127.0.0.1:*/.well-known/appspecific/com.chrome.devtools.json http://localhost:*/.well-known/appspecific/com.chrome.devtools.json',
  );
  assert.equal((await get(main.port, DEVTOOLS_PATH)).status, 404);
});

// ---------- The static texts in index.html ----------

test('Catalog: index.html\'s <title> is N-14, its <noscript> shows N-16, and it holds the start hint N-29', async () => {
  const { body } = await get(main.port, '/');
  const title = body.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  assert.ok(title, '<title>');
  assert.equal(decodeEntities(title[1]).trim(), N14);
  const noscript = body.match(/<noscript[^>]*>([\s\S]*?)<\/noscript>/i);
  assert.ok(noscript, '<noscript>');
  const noscriptText = decodeEntities(noscript[1].replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
  assert.equal(noscriptText, N16);
  const text = decodeEntities(body.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ');
  assert.ok(text.includes(N29), 'the start hint N-29 must be in index.html');
});

test('D-30: index.html shows no text besides its title, N-16 and the start hint N-29', async () => {
  const { body } = await get(main.port, '/');
  const visible = decodeEntities(
    body
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<title[^>]*>[\s\S]*?<\/title>/gi, ' ')
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]*>/g, ' '),
  ).replace(/\s+/g, ' ');
  const rest = visible.replace(N16, ' ').replace(N29, ' ').trim();
  assert.equal(rest, '', `index.html has other text: "${rest}"`);
});
