// After npm ci, npm run build and npm run server:build, run node scripts/smoke-desktop.cjs.
// On headless Linux run xvfb-run -a node scripts/smoke-desktop.cjs instead.
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const prefix = 'komayomi-smoke-';

function launch() {
  const binary = require('electron');
  for (const file of ['dist/index.html', 'dist-server/app.mjs', 'resources/demo-project.mnproj']) {
    fs.accessSync(path.join(root, file));
  }
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  try {
    const profile = path.join(temp, 'profile');
    const userData = path.join(profile, 'manga-memo');
    fs.mkdirSync(userData, { recursive: true });
    // Use the same app profile and demo twice, but fresh Chromium storage on every launch.
    // The old browser origin cannot supply a bookmark even if the OS reuses the same port.
    const env = { ...process.env, APPDATA: profile, XDG_CONFIG_HOME: profile };
    delete env.ELECTRON_RUN_AS_NODE;
    let expected;
    for (const round of ['save', 'resume']) {
      const args = ['--disable-gpu', '--user-data-dir=' + userData, __filename, temp, round];
      const child = spawnSync(binary, args, { cwd: temp, env, windowsHide: true, stdio: 'inherit', timeout: 90000 });
      if (child.error) throw child.error;
      assert.equal(child.status, 0, round + ' failed');
      const result = JSON.parse(fs.readFileSync(path.join(temp, round + '.json'), 'utf8'));
      if (expected) assert.deepEqual(result, expected, 'Restored a different bookmark');
      expected = result;
    }
    console.log('Desktop smoke passed: demo, panel bookmark and resume after restart on ' + process.platform);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 });
  }
}

function runElectron() {
  const { app } = require('electron');
  const [temp, round] = process.argv.slice(-2);
  assert.equal(path.dirname(temp), os.tmpdir());
  assert.ok(path.basename(temp).startsWith(prefix) && ['save', 'resume'].includes(round));
  const profile = path.join(temp, 'profile');
  const session = path.join(temp, 'session-' + round);
  const library = path.join(temp, 'library');
  fs.mkdirSync(session);
  app.setPath('appData', profile);
  app.setPath('userData', path.join(profile, 'manga-memo'));
  app.setPath('sessionData', session);
  Object.assign(process.env, {
    MANGA_DATA_DIR: library,
    MANGA_PORT: '0',
    MANGA_SMOKE: '0',
    KOMAYOMI_ALLOW_LAN: '0',
    KOMAYOMI_ALLOWED_ORIGINS: '',
  });

  const fail = (error) => {
    console.error('[desktop smoke]', round, error);
    app.exit(1);
  };
  setTimeout(() => fail('Electron startup or renderer timed out'), 70000);
  app.once('browser-window-created', (_, win) => {
    win.hide();
    const contents = win.webContents;
    contents.setBackgroundThrottling(false);
    contents.once('render-process-gone', (_, details) => fail(details.reason));
    contents.once('did-finish-load', async () => {
      try {
        assert.match(contents.getURL(), /^http:\/\/127\.0\.0\.1:\d+\/$/);
        const input = { library, raw: path.join(library, 'raw'), resume: round === 'resume' };
        const result = await contents.executeJavaScript(`(${exercise})(${JSON.stringify(input)})`);
        fs.writeFileSync(path.join(temp, round + '.json'), JSON.stringify(result));
        console.log('[desktop smoke]', round, 'passed');
        app.exit(0);
      } catch (error) {
        fail(error);
      }
    });
  });
  // Run the real main process, including its preload, HTTP server and profile IPC handlers.
  require('../electron/main.cjs');
}

// Serialized into the isolated renderer. Use the same controls in every UI language.
/* global document, window, KeyboardEvent, MouseEvent */
async function exercise({ library, raw, resume }) {
  async function waitFor(selector) {
    const until = Date.now() + 20000;
    while (Date.now() < until) {
      const element = document.querySelector(selector);
      if (element) return element;
      await new Promise((resolve) => setTimeout(resolve, 75));
    }
    throw new Error('Timed out waiting for ' + selector);
  }
  const key = (key) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  const bridge = window.mangaDesktop;
  const state = await (await fetch('/api/library')).json();
  if (state.root !== library || state.raw !== raw || state.library.root !== raw) {
    throw new Error('Unexpected library directory');
  }
  const before = await bridge.readBookmarks(raw);
  const trigger = '.tb-right .marks-trigger:not(:disabled)';
  if (resume) {
    (await waitFor('.welcome-resume')).click();
    await waitFor(trigger + '.on');
  } else {
    if (before !== null || state.library.volumes.length) throw new Error('Expected an empty test profile');
    (await waitFor('.welcome .demo-open:not(:disabled)')).click();
    await waitFor('.panels-tab');
    key('c');
    const panel = await waitFor('.panel-card:nth-of-type(2)');
    panel.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await waitFor('.pd-nav [aria-keyshortcuts="B"]');
    key('b');
    await waitFor('.pd-nav [aria-keyshortcuts="B"][aria-pressed="true"]');
    await waitFor('.marks-toast');
    key('Escape');
  }

  const selected = await waitFor('.panel-card.sel');
  const saved = await bridge.readBookmarks(raw);
  const marks = JSON.parse(saved);
  const recent = JSON.parse(await bridge.readRecent(raw))?.[0];
  if (marks?.length !== 1 || !marks[0].panelId || (resume && before !== saved)) {
    throw new Error('Expected one persistent panel bookmark');
  }
  if (
    selected.id !== 'panel-' + marks[0].panelId ||
    recent?.view !== 'compare' ||
    ['volume', 'chapter', 'pageIndex', 'panelId'].some((field) => marks[0][field] !== recent[field])
  ) {
    throw new Error('Reading position and selected panel must match the bookmark');
  }
  (await waitFor(trigger)).click();
  await waitFor('.marks-row');
  return marks[0];
}

if (process.versions.electron) runElectron();
else launch();
