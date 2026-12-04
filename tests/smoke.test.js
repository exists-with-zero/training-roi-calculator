// Smoke test: starts the real server (scripts/serve.js) and checks what a
// browser and a reviewer would meet (phase 6).
//
// - Every file the page uses loads, with the right type (AC-48).
// - Nothing outside src/ is served, and only GET and HEAD are answered (AC-49).
// - The server listens on 127.0.0.1 only (AC-49).
// - A busy port moves it to the next one, for up to 20 ports (D-12).
// - `npm start` prints the address, and package.json needs nothing installed (AC-47).
//
// Ports: this file uses 18700 to 18849. tests/acceptance/ uses 18600 to 18659.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { createServer, connect } from 'node:net';
import { networkInterfaces, tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmdirSync, symlinkSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer, CONTENT_SECURITY_POLICY } from '../scripts/serve.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const SRC = new URL('../src/', import.meta.url);

const running = await startServer(18700);
after(() => running.server.close());

// A raw request, so paths such as "/../package.json" reach the server exactly
// as written, without the normalising that fetch() and browsers do.
function get(path, method = 'GET', port = running.port) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path, method }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    req.end();
  });
}

// Every module the page loads: app.js, then whatever each module imports.
function modulesFrom(entry) {
  const found = new Set();
  const visit = (name) => {
    if (found.has(name)) return;
    found.add(name);
    const source = readFileSync(new URL(name, SRC), 'utf8');
    for (const [, path] of source.matchAll(/^\s*import\b[^'"]*['"]\.\/([^'"]+)['"]/gm)) visit(path);
  };
  visit(entry);
  return [...found];
}

const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8' };
const typeOf = (name) => TYPES[name.split('.').pop()];

// ---------- AC-48 Every file loads ----------

test('AC-48: the page, its styles and every JavaScript module it imports load with status 200 and the right type', async () => {
  const page = await get('/');
  assert.equal(page.status, 200);
  assert.equal(page.headers['content-type'], TYPES.html);
  assert.equal(page.body, readFileSync(new URL('index.html', SRC), 'utf8'));

  const linked = [...page.body.matchAll(/\s(?:src|href)="([^":]+)"/g)].map((m) => m[1]);
  assert.deepEqual(linked.sort(), ['app.js', 'styles.css']);

  const files = ['styles.css', ...modulesFrom('app.js')];
  assert.deepEqual(modulesFrom('app.js').sort(), ['app.js', 'exact.js', 'format.js', 'text.js', 'validate.js', 'view.js']);
  for (const name of files) {
    const res = await get(`/${name}`);
    assert.equal(res.status, 200, name);
    assert.equal(res.headers['content-type'], typeOf(name), name);
    assert.equal(res.body, readFileSync(new URL(name, SRC), 'utf8'), name);
  }
});

test('AC-48: every .html, .css and .js file in src/ is served, and HEAD answers without a body', async () => {
  const names = readdirSync(SRC).filter((name) => /\.(html|css|js)$/.test(name));
  assert.ok(names.length >= 8);
  for (const name of names) {
    const res = await get(`/${name}`, 'HEAD');
    assert.equal(res.status, 200, name);
    assert.equal(res.headers['content-type'], typeOf(name), name);
    assert.equal(res.body, '', name);
  }
});

// ---------- AC-49 Server safety ----------

test('AC-49: anything outside src/, or not a page file, gets 404', async () => {
  const paths = [
    '/../package.json', '/..%2fpackage.json', '/%2e%2e/package.json', '/%2e%2e%2fpackage.json', '/src/../../package.json',
    '/package.json', '/CLAUDE.md', '/scripts/serve.js', '/tests/smoke.test.js', '/docs/user-stories.md', '/src/index.html',
    '/fixtures/worked-examples.js', '/..\\package.json', '//etc/passwd', '/%00', '/index.html%00.js', '/%E0%A4%A',
    '/favicon.ico', '/missing.js', '/.well-known/appspecific/com.chrome.devtools.json', '/index.html/',
  ];
  for (const path of paths) {
    const res = await get(path);
    assert.equal(res.status, 404, path);
    assert.equal(res.body, 'Not found\n', path);
  }
});

test('AC-49: methods other than GET and HEAD get 405, naming the two it allows', async () => {
  for (const method of ['POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']) {
    const res = await get('/', method);
    assert.equal(res.status, 405, method);
    assert.equal(res.headers.allow, 'GET, HEAD', method);
  }
});

test('AC-49: the server listens on 127.0.0.1 only, and nothing answers on this computer\'s other addresses', async () => {
  assert.deepEqual(running.server.address(), { address: '127.0.0.1', family: 'IPv4', port: running.port });
  assert.equal(running.url, `http://127.0.0.1:${running.port}`);

  const others = Object.values(networkInterfaces()).flat().filter((a) => !a.internal).map((a) => a.address);
  for (const address of ['::1', ...others]) {
    const answered = await new Promise((resolve) => {
      const socket = connect({ host: address, port: running.port, timeout: 1000 });
      socket.on('connect', () => { socket.destroy(); resolve(true); });
      socket.on('error', () => resolve(false));
      socket.on('timeout', () => { socket.destroy(); resolve(false); });
    });
    assert.equal(answered, false, `${address}:${running.port} answered`);
  }
});

// ---------- AC-50 and D-41 The privacy headers ----------

test("AC-50: every answer carries the Content-Security-Policy, which is the meta tag's policy plus frame-ancestors (D-40)", async () => {
  const meta = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(readFileSync(new URL('index.html', SRC), 'utf8'))[1];
  for (const path of ['/', '/app.js', '/missing.js']) {
    const res = await get(path);
    assert.equal(res.headers['content-security-policy'], `${meta}; frame-ancestors 'none'`, path);
    assert.equal(res.headers['content-security-policy'], CONTENT_SECURITY_POLICY, path);
    assert.equal(res.headers['x-content-type-options'], 'nosniff', path);
    assert.equal(res.headers['referrer-policy'], 'no-referrer', path);
    assert.equal(res.headers['cache-control'], 'no-store', path);
  }
});

test('D-41: the file Chrome DevTools asks for gets a plain 404, and the policy lets only that file through', async () => {
  const res = await get('/.well-known/appspecific/com.chrome.devtools.json');
  assert.equal(res.status, 404);
  const connect = res.headers['content-security-policy'].split('; ').find((d) => d.startsWith('connect-src '));
  assert.equal(
    connect,
    'connect-src http://127.0.0.1:*/.well-known/appspecific/com.chrome.devtools.json http://localhost:*/.well-known/appspecific/com.chrome.devtools.json',
  );
});

// ---------- D-12 Port fallback ----------

function occupy(port) {
  return new Promise((resolve) => {
    const blocker = createServer();
    blocker.once('error', () => resolve(null)); // already busy, which is just as good
    blocker.listen(port, '127.0.0.1', () => resolve(blocker));
  });
}

test('D-12: when the first port is busy, the server starts on a later one and says which', async () => {
  const blocker = await occupy(18720);
  try {
    const moved = await startServer(18720);
    try {
      assert.ok(moved.port > 18720 && moved.port < 18740, `started on ${moved.port}`);
      assert.equal(moved.url, `http://127.0.0.1:${moved.port}`);
      assert.equal((await get('/', 'GET', moved.port)).status, 200);
    } finally {
      moved.server.close();
    }
  } finally {
    blocker?.close();
  }
});

test('D-12: when all 20 ports are busy, it stops with a message naming them', async () => {
  const blockers = await Promise.all(Array.from({ length: 20 }, (_, i) => occupy(18750 + i)));
  try {
    await assert.rejects(startServer(18750), { code: 'ALL_PORTS_BUSY', message: 'Ports 18750 to 18769 are all in use.' });
  } finally {
    for (const blocker of blockers) blocker?.close();
  }
});

// ---------- AC-47 Runs locally ----------

// Runs `node scripts/serve.js` the way `npm start` does, with PORT set.
function serve(port) {
  const child = spawn(process.execPath, ['scripts/serve.js'], { cwd: ROOT, env: { ...process.env, PORT: port } });
  let out = '';
  let err = '';
  child.stdout.on('data', (d) => { out += d; });
  child.stderr.on('data', (d) => { err += d; });
  const exited = new Promise((resolve) => child.on('exit', (code) => resolve(code)));
  return { child, exited, output: () => ({ out, err }) };
}

test('AC-47: npm start prints the address on 127.0.0.1 it serves the app at, and the app loads from it', async () => {
  const run = serve('18780');
  try {
    const deadline = Date.now() + 10000;
    let match;
    while (!(match = /Training ROI Calculator: (http:\/\/127\.0\.0\.1:(\d+))\n/.exec(run.output().out)) && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    assert.ok(match, `no address printed: ${JSON.stringify(run.output())}`);
    assert.match(run.output().out, /Press Ctrl\+C to stop\./);
    const res = await get('/', 'GET', Number(match[2]));
    assert.equal(res.status, 200);
  } finally {
    run.child.kill();
    await run.exited;
  }
});

test('AC-47: a PORT that isn\'t a usable port number stops npm start with a message, not a crash', async () => {
  for (const port of ['abc', '0', '65530', '80.5']) {
    const run = serve(port);
    const code = await run.exited;
    assert.equal(code, 1, `PORT=${port}`);
    assert.equal(run.output().err, `PORT must be a whole number from 1 to 65516, not "${port}".\n`, `PORT=${port}`);
  }
});

test('D-12: when all 20 ports are busy, npm start names them, says how to choose another, and exits with code 1', async () => {
  const blockers = await Promise.all(Array.from({ length: 20 }, (_, i) => occupy(18800 + i)));
  try {
    const run = serve('18800');
    assert.equal(await run.exited, 1);
    assert.equal(run.output().err, 'Ports 18800 to 18819 are all in use. Set PORT to a free port, for example: PORT=3000 npm start\n');
    assert.equal(run.output().out, '');
  } finally {
    for (const blocker of blockers) blocker?.close();
  }
});

test('D-12: started through a path that goes through a symlink, the server still starts and prints its address', async () => {
  // A folder link to the project, outside it. On Windows a junction needs no
  // special rights; elsewhere the type is ignored.
  const dir = mkdtempSync(join(tmpdir(), 'roi-link-'));
  const link = join(dir, 'project');
  symlinkSync(ROOT, link, 'junction');
  const child = spawn(process.execPath, [join(link, 'scripts', 'serve.js')], { cwd: dir, env: { ...process.env, PORT: '18830' } });
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  let exitCode = null;
  const exited = new Promise((resolve) => child.on('exit', (code) => { exitCode = code; resolve(); }));
  try {
    const deadline = Date.now() + 10000;
    let match;
    while (!(match = /Training ROI Calculator: http:\/\/127\.0\.0\.1:(\d+)\n/.exec(out)) && exitCode === null && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    assert.ok(match, `no address printed; exit code ${exitCode}, output ${JSON.stringify(out)}`);
    assert.equal((await get('/', 'GET', Number(match[1]))).status, 200);
  } finally {
    if (exitCode === null) child.kill();
    await exited;
    // Remove the link itself, never what it points to, then the empty folder.
    unlinkSync(link);
    rmdirSync(dir);
  }
});

test('AC-47: package.json needs nothing installed, requires Node 22 or later, and has the two scripts', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
  assert.equal(pkg.optionalDependencies, undefined);
  assert.equal(pkg.peerDependencies, undefined);
  assert.deepEqual(pkg.engines, { node: '>=22' });
  assert.equal(pkg.type, 'module');
  assert.deepEqual(pkg.scripts, { start: 'node scripts/serve.js', test: 'node --test' });
});
