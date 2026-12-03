/* global process, console, fetch, AbortSignal, setTimeout, URL */
// Usage: node screenshots.mjs <base> <path> [path...]
// Takes before (base) and after (HEAD) screenshots, each from a temporary git worktree.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [base, ...paths] = process.argv.slice(2);
if (!base || !paths.length || paths.some((p) => !p.startsWith('/'))) {
  console.error('Usage: node screenshots.mjs <base> <path> [path...]');
  process.exit(1);
}

const PUBLIC = ['/login', '/register'];
const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
};

const run = (cmd, args, cwd) =>
  execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const root = run('git', ['rev-parse', '--show-toplevel']);

const credsFile = join(root, '.env.screenshots');
if (existsSync(credsFile)) process.loadEnvFile(credsFile);
const { SCREENSHOT_EMAIL: email, SCREENSHOT_PASSWORD: password } = process.env;
const needsLogin = paths.some((p) => !PUBLIC.includes(p));
if (needsLogin && (!email || !password)) {
  console.error('Missing SCREENSHOT_EMAIL / SCREENSHOT_PASSWORD in .env.screenshots');
  process.exit(1);
}

const mergeBase = run('git', ['merge-base', base, 'HEAD'], root);
const head = run('git', ['rev-parse', 'HEAD'], root);
// Both versions use the same database, so they must share a schema.
if (run('git', ['diff', '--name-only', mergeBase, head, '--', 'prisma/schema.prisma'], root)) {
  console.error('prisma/schema.prisma changed: before and after cannot share a database');
  process.exit(1);
}

const temp = mkdtempSync(join(tmpdir(), 'pr-worktrees-'));
const out = mkdtempSync(join(tmpdir(), 'pr-screenshots-'));
const worktrees = [];
const servers = [];
let browser;

const freePort = () =>
  new Promise((resolve, reject) => {
    const s = createServer().on('error', reject);
    s.listen(0, () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });

async function startApp(label, commit) {
  const dir = join(temp, label);
  run('git', ['worktree', 'add', '--detach', dir, commit], root);
  worktrees.push(dir);
  // --ignore-scripts keeps husky from touching the git config
  run('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], dir);
  run('npx', ['prisma', 'generate'], dir);
  symlinkSync(join(root, '.env'), join(dir, '.env'));

  const port = await freePort();
  const url = `http://localhost:${port}`;
  let log = '';
  const server = spawn('npx', ['next', 'dev', '-p', String(port)], {
    cwd: dir,
    detached: true,
    env: { ...process.env, AUTH_URL: url },
  });
  servers.push(server);
  server.stdout.on('data', (d) => (log += d));
  server.stderr.on('data', (d) => (log += d));

  for (let i = 0; i < 90; i++) {
    if (server.exitCode !== null) break;
    const ready = await fetch(`${url}/login`, { signal: AbortSignal.timeout(30_000) }).then(
      (r) => r.ok,
      () => false
    );
    if (ready) return url;
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`${label}: app did not start\n${log.slice(-1500)}`);
}

async function capture(label, url) {
  for (const [size, viewport] of Object.entries(VIEWPORTS)) {
    const context = await browser.newContext({
      viewport,
      reducedMotion: 'reduce',
      locale: 'es-AR',
    });
    const page = await context.newPage();

    // Public pages first: once logged in, they redirect to the dashboard
    const ordered = [...paths].sort((a, b) => PUBLIC.includes(b) - PUBLIC.includes(a));
    let loggedIn = false;
    for (const path of ordered) {
      if (!PUBLIC.includes(path) && !loggedIn) {
        await page.goto(`${url}/login`, { waitUntil: 'networkidle' });
        await page.fill('#email', email);
        await page.fill('#password', password);
        await page.click('button[type=submit]');
        await page.waitForURL((u) => u.pathname !== '/login', { timeout: 60_000 });
        loggedIn = true;
      }
      const response = await page.goto(url + path, { waitUntil: 'networkidle', timeout: 90_000 });
      const landed = new URL(page.url()).pathname;
      if (!response?.ok() || landed !== new URL(url + path).pathname) {
        console.log(`SKIPPED ${label} ${path}: status ${response?.status()}, landed on ${landed}`);
        continue;
      }
      await page.addStyleTag({ content: 'nextjs-portal { display: none }' });
      await page.waitForTimeout(1500);
      const name = path.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'home';
      const file = join(out, `${name}-${size}-${label}.png`);
      await page.screenshot({ path: file, fullPage: true });
      console.log(file);
    }
    await context.close();
  }
}

async function cleanup() {
  await browser?.close().catch(() => {});
  for (const s of servers) {
    try {
      process.kill(-s.pid, 'SIGKILL');
    } catch {
      // already stopped
    }
  }
  for (const dir of worktrees) {
    try {
      run('git', ['worktree', 'remove', '--force', dir], root);
    } catch (e) {
      console.error(`Could not remove worktree ${dir}: ${e.message}`);
    }
  }
  rmSync(temp, { recursive: true, force: true });
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => cleanup().finally(() => process.exit(1)));
}

try {
  // Installed in a temp folder so it is not a project dependency. Uses the installed Chrome.
  const tools = join(temp, 'tools');
  mkdirSync(tools);
  run('npm', ['install', '--prefix', tools, '--no-audit', '--no-fund', 'playwright-core'], tools);
  const { chromium } = createRequire(join(tools, 'index.js'))('playwright-core');
  browser = await chromium.launch({ channel: 'chrome' });

  for (const [label, commit] of [
    ['before', mergeBase],
    ['after', head],
  ]) {
    await capture(label, await startApp(label, commit));
  }
  console.log(`Done: ${out}`);
} catch (e) {
  console.error(e.message, e.stderr ?? '');
  process.exitCode = 1;
} finally {
  await cleanup();
}
