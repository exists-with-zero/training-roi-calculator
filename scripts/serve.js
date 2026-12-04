// Serves the calculator locally: `npm start` (D-12).
//
// - Node's built-in modules only, so there's nothing to install.
// - Listens on 127.0.0.1 only, so nothing else on the network can reach it.
// - Starts at port 8080, or at PORT if that's set. If the port is busy it
//   tries the next one up, for up to 20 ports, so a reviewer's first
//   `npm start` doesn't fail because something else is using 8080.
// - Serves only .html, .css and .js files inside src/, and answers GET and
//   HEAD only. Anything else is 404 (or 405 for other methods).
// - Sends a Content-Security-Policy that stops the page making any network
//   request beyond its own files (AC-50). index.html repeats it in a meta tag,
//   minus frame-ancestors, for hosts that can't send headers (D-40).

import { createServer } from 'node:http';
import { realpathSync } from 'node:fs';
import { readFile, realpath, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = resolve(fileURLToPath(new URL('../src/', import.meta.url)));
const HOST = '127.0.0.1';
const FIRST_PORT = 8080;
const PORTS_TO_TRY = 20;

// Browsers refuse to run an ES module sent with any other type than text/javascript.
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

// When DevTools is open on a local page, Chrome asks the page's server for
// this one file. Blocking it would put two red errors in the console, so
// connect-src allows exactly this file, and only on this computer. Anything
// else, here or on another machine, stays blocked. We have no such file, so
// the request gets a 404, which Chrome doesn't report (D-41).
const DEVTOOLS_FILE = '/.well-known/appspecific/com.chrome.devtools.json';

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `connect-src http://127.0.0.1:*${DEVTOOLS_FILE} http://localhost:*${DEVTOOLS_FILE}`,
  "img-src 'self' data:",
  "form-action 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join('; ');

const HEADERS = {
  'Content-Security-Policy': CONTENT_SECURITY_POLICY,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
};

// The file a request asks for, or null if it isn't one we serve.
async function fileFor(url) {
  let path;
  try {
    path = decodeURIComponent(new URL(url, `http://${HOST}`).pathname);
  } catch {
    return null; // malformed percent-encoding
  }
  if (path.includes('\0')) return null;
  if (path.endsWith('/')) path += 'index.html';

  const file = resolve(join(SRC, path));
  if (!file.startsWith(SRC + sep) || !(extname(file) in TYPES)) return null;
  try {
    // realpath follows any link, so a link inside src/ can't lead outside it.
    // src/ itself is resolved the same way, in case the project sits behind one.
    const [real, root] = await Promise.all([realpath(file), realpath(SRC)]);
    if (!real.startsWith(root + sep) || !(await stat(real)).isFile()) return null;
    return real;
  } catch {
    return null; // no such file
  }
}

async function handle(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { ...HEADERS, Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Method not allowed\n');
    return;
  }
  const file = await fileFor(request.url);
  if (file === null) {
    response.writeHead(404, { ...HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Not found\n');
    return;
  }
  const body = await readFile(file);
  response.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[extname(file)], 'Content-Length': body.length });
  response.end(request.method === 'HEAD' ? undefined : body);
}

function listen(server, port) {
  return new Promise((resolveListen, rejectListen) => {
    const onError = (error) => { server.off('listening', onListening); rejectListen(error); };
    const onListening = () => { server.off('error', onError); resolveListen(); };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, HOST);
  });
}

// Starts the server at the first free port from `port` up, trying up to 20.
// Resolves to { server, port, url }. Used by `npm start` and the smoke test.
export async function startServer(port = FIRST_PORT) {
  const server = createServer((request, response) => {
    handle(request, response).catch(() => {
      if (!response.headersSent) response.writeHead(500, { ...HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Server error\n');
    });
  });
  for (let candidate = port; candidate < port + PORTS_TO_TRY; candidate++) {
    try {
      await listen(server, candidate);
      return { server, port: candidate, url: `http://${HOST}:${candidate}` };
    } catch (error) {
      if (error.code !== 'EADDRINUSE') throw error;
    }
  }
  throw Object.assign(new Error(`Ports ${port} to ${port + PORTS_TO_TRY - 1} are all in use.`), { code: 'ALL_PORTS_BUSY' });
}

function portFromEnvironment() {
  const text = process.env.PORT;
  if (text === undefined || text === '') return FIRST_PORT;
  const port = /^\d+$/.test(text) ? Number(text) : NaN;
  if (!(port >= 1 && port + PORTS_TO_TRY - 1 <= 65535)) {
    throw Object.assign(new Error(`PORT must be a whole number from 1 to ${65535 - PORTS_TO_TRY + 1}, not "${text}".`), { code: 'BAD_PORT' });
  }
  return port;
}

// True when this file is the one Node was asked to run, rather than imported
// by a test. Both paths go through realpath: Node resolves links in
// import.meta.url but not in process.argv[1], so a path through a symlink
// would otherwise never match, and the server would exit without a word.
function runDirectly() {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false; // no script path, such as node -e
  }
}

// Run directly (`npm start`), not imported by a test.
if (runDirectly()) {
  try {
    const { url } = await startServer(portFromEnvironment());
    console.log(`Training ROI Calculator: ${url}`);
    console.log('Press Ctrl+C to stop.');
  } catch (error) {
    if (error.code === 'ALL_PORTS_BUSY') {
      console.error(`${error.message} Set PORT to a free port, for example: PORT=3000 npm start`);
    } else if (error.code === 'BAD_PORT') {
      console.error(error.message);
    } else {
      console.error(`Could not start the server: ${error.message}`);
    }
    process.exitCode = 1;
  }
}
