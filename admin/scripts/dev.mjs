import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import { getGraphqlUpstream } from '../src/lib/graphql-upstream.mjs';

const adminDir = fileURLToPath(new URL('../', import.meta.url));
const backendDir = fileURLToPath(new URL('../../backend/', import.meta.url));
const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const env = { ...process.env };
const windows = process.platform === 'win32';
const shutdown = new AbortController();
const children = [];

function launch(entry, args, cwd) {
  shutdown.signal.throwIfAborted();
  const child = spawn(process.execPath, [entry, ...args], {
    cwd,
    env,
    stdio: 'inherit',
    detached: !windows
  });
  children.push(child);
  return new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', code => resolve(code ?? 1));
  });
}

function stop() {
  shutdown.abort();
  for (const { pid } of children.reverse()) {
    if (!pid) continue;
    if (windows) {
      spawnSync('taskkill.exe', ['/pid', String(pid), '/t', '/f'], { stdio: 'ignore', windowsHide: true });
    } else {
      try {
        process.kill(-pid, 'SIGTERM');
      } catch (error) {
        if (error.code !== 'ESRCH') throw error;
      }
    }
  }
  children.length = 0;
}

process.once('SIGINT', stop);
process.once('SIGTERM', stop);

async function backendReady(url) {
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query: 'query { health }' }),
      redirect: 'error',
      signal: AbortSignal.any([shutdown.signal, AbortSignal.timeout(2_000)])
    });
  } catch (error) {
    if (error.cause?.code === 'ECONNREFUSED') return false;
    throw new Error('Could not connect to the configured local GraphQL endpoint. Check the admin backend URL.');
  }
  const health = response.ok ? await response.json().catch(() => null) : null;
  if (health?.data?.health !== 'ok') {
    throw new Error('The configured local endpoint did not return the Shiva backend health response.');
  }
  return true;
}

async function waitForBackend(url) {
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    if (await backendReady(url)) return;
    await delay(500, undefined, { signal: shutdown.signal });
  }
  throw new Error('The backend did not become ready within 120 seconds. Check the backend startup output.');
}

async function dev() {
  const next = require.resolve('next/dist/bin/next');
  if (args.includes('--help') || args.includes('-h')) return launch(next, ['dev', ...args], adminDir);

  const { loadEnvConfig } = createRequire(require.resolve('next/package.json'))('@next/env');
  loadEnvConfig(adminDir, true);
  const url = new URL(getGraphqlUpstream());
  const local = url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (!local || await backendReady(url)) return launch(next, ['dev', ...args], adminDir);

  const port = env.PORT ?? parseEnv(readFileSync(join(backendDir, '.env'), 'utf8')).PORT;
  if (Number(url.port || 80) !== Number(port)) {
    throw new Error('The admin backend URL must use the port configured in backend/.env.');
  }
  const backendRequire = createRequire(join(backendDir, 'package.json'));
  const nest = backendRequire.resolve('@nestjs/cli/bin/nest.js');
  const backendExited = launch(nest, ['start', '--watch'], backendDir).then(code => {
    throw new Error(`The backend exited (${code}). Check the backend startup output.`);
  });
  await Promise.race([waitForBackend(url), backendExited]);
  return Promise.race([launch(next, ['dev', ...args], adminDir), backendExited]);
}

try {
  process.exitCode = await dev();
} catch (error) {
  if (!shutdown.signal.aborted) {
    console.error(`Admin dev startup: ${error.message}`);
    process.exitCode = 1;
  }
} finally {
  stop();
}
