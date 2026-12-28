const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');
const { spawnSync } = require('node:child_process');
const C = require('../extension/core.js');

const ROOT = path.resolve(__dirname, '..');
const KEY_A = 'a'.repeat(64);
const KEY_B = 'b'.repeat(64);

function makeSnap(remaining, now, plan = 'self_serve_business', hasFiveHour = false) {
  const windows = [{ kind: 'weekly', seconds: 604800, remaining, resetAt: now + 86400000 }];
  if (hasFiveHour) windows.push({ kind: 'fiveHour', seconds: 18000, remaining: Math.max(0, remaining - 10), resetAt: now + 7200000 });
  return { status: 'current', updatedAt: now, usage: { plan, windows, additional: [] } };
}

test('bridge round trip retains zero rates, tier context and full and partial reset advice without private fields', async () => {
  const host = await import('../companion/host.mjs');
  const now = Date.now();
  for (const [title, scope] of [['Full reset', 'full'], ['Weekly reset', 'weekly'], ['5-hour reset', 'fiveHour']]) {
    const state = makeSnap(14, now, 'plus', true);
    state.interval = 120;
    Object.assign(state.usage, {
      model: C.ASTRA, speed: 'fast', effort: 'high',
      resets: { available: 2, detailsKnown: true, details: [
        { title, full: scope === 'full', expiresAt: now + 3600000, id: 'private' },
        { title: 'private', expiresAt: null },
      ] },
    });
    for (const w of state.usage.windows) Object.assign(w, {
      recentRate: 0, tierRates: { high: 48, medium: 0, ultra: -1, private: 5 },
      tierContext: { model: C.ASTRA, speed: 'fast', private: 'private' },
    });
    const clean = host.sanitizeState(host.sanitizeState(state, now), now);
    assert.doesNotMatch(JSON.stringify(clean), /private/);
    const remote = C.publicSnapshot(clean);
    assert.equal(remote.interval, 120);
    assert.deepEqual(remote.usage.windows, C.publicSnapshot(state).usage.windows);
    assert.equal(C.redemption(remote, now)?.scope, scope);
    assert.deepEqual(C.redemption(remote, now), C.redemption(state, now));
    state.usage.model = 'private';
    state.usage.resets.detailsKnown = false;
    const unknown = host.sanitizeState(state, now);
    assert.equal(unknown.usage.model, undefined);
    assert.equal(unknown.usage.resets.detailsKnown, false);
  }
});

test('first auto push respects the configured slot, a manual slot still wins, and concurrent syncs merge', async () => {
  const host = await import('../companion/host.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-sync-'));
  try {
    const now = Date.now(), opts = { dataDir: dir, callerExtId: 'ext', now };
    fs.writeFileSync(path.join(dir, 'bridge-config.json'), JSON.stringify({ extSlotMap: { ext: 'personal' } }));
    const profile = { key: KEY_A, state: makeSnap(80, now), slot: 'work' };
    assert.equal(host.handleMessage({ op: 'sync', autoSlot: true, profile }, opts).profiles[0].slot, 'personal');
    assert.equal(host.handleMessage({ op: 'sync', profile }, opts).profiles[0].slot, 'work');

    // Hold the first writer between its read and rename while a second host starts.
    const { spawn } = require('node:child_process');
    const file = path.join(dir, 'profiles-sync.json');
    const script = `
      import fs from 'node:fs';
      import {handleMessage} from './companion/host.mjs';
      const read = fs.readFileSync;
      fs.readFileSync = function (p, ...args) {
        const data = read(p, ...args);
        if (p === process.argv[1]) {
          process.stdout.write('reading');
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,180);
        }
        return data;
      };
      handleMessage(JSON.parse(process.argv[2]),JSON.parse(process.argv[3]));
    `;
    const child = spawn(process.execPath, ['--input-type=module', '-e', script, file,
      JSON.stringify({ op: 'sync', profile: { ...profile, state: makeSnap(75, now + 1) } }), JSON.stringify(opts)],
      { cwd: ROOT, windowsHide: true });
    const { once } = require('node:events');
    const done = once(child, 'close');
    await Promise.race([once(child.stdout, 'data'), done.then(() => assert.fail('writer exited before reading'))]);
    host.handleMessage({ op: 'sync', profile: { ...profile, key: KEY_B } }, opts);
    assert.equal((await done)[0], 0);
    const rows = host.handleMessage({ op: 'sync' }, opts).profiles;
    assert.deepEqual(rows.map(p => p.state.usage.windows[0].remaining), [75, 80]);
    // A crashed host must not lock both browser profiles out indefinitely.
    const lock = file + '.lock';
    fs.writeFileSync(lock, '', { flag: 'wx' });
    const stale = new Date(Date.now() - 60000);
    fs.utimesSync(lock, stale, stale);
    assert.equal(host.handleMessage({ op: 'sync' }, opts).profiles.length, 2);
    assert.equal(fs.existsSync(lock), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('companion host sanitizes profiles, syncs personal/work across profiles, evicts expired, and clears', async () => {
  const host = await import(pathToFileURL(path.join(ROOT, 'companion', 'host.mjs')).href);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-bridge-'));
  try {
    const now = Date.now();
    fs.writeFileSync(path.join(dir, 'bridge-config.json'), JSON.stringify({
      version: 1,
      targets: {
        personal: { browser: 'chrome', exe: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', profileDirectory: 'Default', appMode: false, url: 'https://chatgpt.com' },
        work: { browser: 'chrome', exe: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', profileDirectory: 'Profile 3', appMode: true, url: 'https://chatgpt.com' },
      },
      extSlotMap: {
        hngeklanggjpaioabohijdkdinkphgag: 'personal',
        jgpobmahmgjbbkgeppgpjkmijbmbbnda: 'work',
      },
    }), 'utf8');

    // Push personal snapshot containing forbidden extra fields (email/token) -> must be stripped
    const badState = makeSnap(88, now, 'self_serve_business', true);
    badState.email = 'secret@example.com';
    badState.usage.token = 'bearer-secret';
    const r1 = host.handleMessage(
      { op: 'sync', profile: { key: KEY_A, state: badState } },
      { dataDir: dir, callerExtId: 'hngeklanggjpaioabohijdkdinkphgag', now }
    );
    assert.equal(r1.ok, true);
    assert.equal(r1.defaultSlot, 'personal');
    assert.deepEqual(r1.targets.sort(), ['personal', 'work']);
    assert.equal(r1.profiles.length, 1);
    assert.equal(r1.profiles[0].slot, 'personal');
    assert.equal(JSON.stringify(r1.profiles[0]).includes('secret@example.com'), false);
    assert.equal(JSON.stringify(r1.profiles[0]).includes('bearer-secret'), false);

    // Push work snapshot from second profile -> both returned together
    const r2 = host.handleMessage(
      { op: 'sync', profile: { key: KEY_B, state: makeSnap(64, now + 500, 'self_serve_business_prolite', false) } },
      { dataDir: dir, callerExtId: 'jgpobmahmgjbbkgeppgpjkmijbmbbnda', now: now + 500 }
    );
    assert.equal(r2.ok, true);
    assert.equal(r2.defaultSlot, 'work');
    assert.equal(r2.profiles.length, 2);
    assert.equal(r2.profiles.find(p => p.key === KEY_A).slot, 'personal');
    assert.equal(r2.profiles.find(p => p.key === KEY_B).slot, 'work');

    // Expired entries (>48h) are evicted automatically
    const rExpired = host.handleMessage({ op: 'sync' }, { dataDir: dir, now: now + 49 * 3600 * 1000 });
    assert.equal(rExpired.profiles.length, 0);

    // Clear removes stored profiles
    host.handleMessage({ op: 'sync', profile: { key: KEY_A, slot: 'personal', state: makeSnap(50, now) } }, { dataDir: dir, now });
    const rClear = host.handleMessage({ op: 'clear' }, { dataDir: dir, now });
    assert.equal(rClear.ok, true);
    assert.equal(rClear.profiles.length, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('companion host open action strictly allowlists target, browser binary, and chatgpt.com URL', async () => {
  const host = await import(pathToFileURL(path.join(ROOT, 'companion', 'host.mjs')).href);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-open-'));
  try {
    fs.writeFileSync(path.join(dir, 'bridge-config.json'), JSON.stringify({
      version: 1,
      targets: {
        work: { browser: 'chrome', exe: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', profileDirectory: 'Profile 3', appMode: true, url: 'https://chatgpt.com' },
      },
    }), 'utf8');

    const spawned = [];
    const ok = host.handleMessage(
      { op: 'open', target: 'work' },
      { dataDir: dir, spawnFn: (exe, args) => { spawned.push({ exe, args }); return { ok: true }; } }
    );
    assert.equal(ok.ok, true);
    assert.equal(spawned.length, 1);
    assert.deepEqual(spawned[0].args, ['--profile-directory=Profile 3', '--app=https://chatgpt.com']);

    // Unknown target rejected
    assert.equal(host.handleMessage({ op: 'open', target: 'admin' }, { dataDir: dir }).ok, false);
    // Arbitrary binary or URL in config rejected
    assert.equal(host.validateLaunchSpec({ exe: 'C:\\Windows\\System32\\cmd.exe', url: 'https://chatgpt.com' }).ok, false);
    assert.equal(host.validateLaunchSpec({ exe: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', url: 'https://evil.example' }).ok, false);
    assert.equal(host.validateLaunchSpec({ exe: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', profileDirectory: '../evil', url: 'https://chatgpt.com' }).ok, false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('companion host stdio native-messaging framing round-trip works end-to-end', async () => {
  const host = await import(pathToFileURL(path.join(ROOT, 'companion', 'host.mjs')).href);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-stdio-'));
  try {
    const reqFrame = host.encodeNativeFrame({ op: 'sync' });
    const run = spawnSync(
      process.execPath,
      [path.join(ROOT, 'companion', 'host.mjs'), 'chrome-extension://hngeklanggjpaioabohijdkdinkphgag/'],
      { input: reqFrame, env: { ...process.env, LIMIT_LIVE_BRIDGE_DIR: dir }, timeout: 5000 }
    );
    assert.equal(run.status, 0, run.stderr?.toString());
    const out = run.stdout;
    assert.ok(out.length > 4);
    const len = out.readUInt32LE(0);
    const resp = JSON.parse(out.subarray(4, 4 + len).toString('utf8'));
    assert.equal(resp.ok, true);
    assert.deepEqual(resp.profiles, []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('setup-bridge deterministic Chrome unpacked extension ID matches verified Windows hash', async () => {
  const setup = await import(pathToFileURL(path.join(ROOT, 'companion', 'setup-bridge.mjs')).href);
  assert.equal(
    setup.chromeUnpackedExtensionId('D:\\YandexDisk\\GitHub\\ChatGPT-Limit-Live\\extension'),
    'hngeklanggjpaioabohijdkdinkphgag'
  );
  assert.equal(
    setup.chromeUnpackedExtensionId('C:\\Tools\\ChromeExtensions\\ChatGPT-Limit-Live'),
    'jgpobmahmgjbbkgeppgpjkmijbmbbnda'
  );
});

test('setup-bridge prefers isolated Edge ChatGPT Work app over legacy Chrome work profile when present', async () => {
  const setup = await import(pathToFileURL(path.join(ROOT, 'companion', 'setup-bridge.mjs')).href);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-edge-work-'));
  try {
    const edgeTarget = setup.resolveWorkTarget({
      chromeExe: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      edgeExe: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      workProfile: 'Profile 3',
      edgeWorkUserData: dir,
    });
    assert.equal(edgeTarget.browser, 'edge');
    assert.equal(edgeTarget.userDataDir, dir);
    assert.equal(edgeTarget.appMode, true);
    assert.equal(edgeTarget.noFirstRun, true);

    const chromeFallback = setup.resolveWorkTarget({
      chromeExe: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      edgeExe: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      workProfile: 'Profile 3',
      edgeWorkUserData: path.join(dir, 'missing'),
    });
    assert.equal(chromeFallback.browser, 'chrome');
    assert.equal(chromeFallback.profileDirectory, 'Profile 3');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('background merges peer profile from native bridge and blocks untrusted open-profile calls', async () => {
  const now = Date.now();
  const session = {}, local = {};
  const nativeCalls = [];
  let message;
  const peerWork = { key: KEY_B, slot: 'work', seenAt: now, state: makeSnap(61, now, 'self_serve_business_prolite', false) };
  const event = () => ({ addListener() {} });
  const ctx = vm.createContext({
    console, Date, URL, Promise, structuredClone, setTimeout, clearTimeout, importScripts: () => {},
    chrome: {
      runtime: {
        id: 'ext',
        getURL: p => 'chrome-extension://ext/' + p,
        onMessage: { addListener: f => { message = f; } },
        onInstalled: event(), onStartup: event(),
        sendNativeMessage: (hostName, msg, cb) => {
          nativeCalls.push({ hostName, msg });
          if (msg.op === 'sync') {
            const profiles = [peerWork];
            if (msg.profile) profiles.push(msg.profile);
            cb({ ok: true, profiles, targets: ['personal', 'work'], defaultSlot: 'personal' });
          } else if (msg.op === 'open') {
            cb({ ok: true, target: msg.target, launched: true });
          } else if (msg.op === 'clear') {
            cb({ ok: true, profiles: [] });
          }
        },
      },
      i18n: { getUILanguage: () => 'ru' },
      storage: {
        session: { get: async k => ({ [k]: session[k] }), set: async v => Object.assign(session, structuredClone(v)) },
        local: {
          get: async keys => {
            if (Array.isArray(keys)) return Object.fromEntries(keys.map(k => [k, local[k]]));
            return { [keys]: local[keys] };
          },
          set: async v => Object.assign(local, structuredClone(v)),
        },
        onChanged: event(),
      },
      action: { setBadgeText: async () => {}, setBadgeBackgroundColor: async () => {}, setBadgeTextColor: async () => {}, setTitle: async () => {} },
      alarms: { get: async () => ({ name: 'limit-live-freshness' }), create: async () => {}, onAlarm: event() },
      tabs: { onActivated: event(), onRemoved: event(), onUpdated: event() },
    },
  });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'extension', 'core.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'extension', 'background.js'), 'utf8'), ctx);
  const send = (msg, fromPopup = false) => new Promise(resolve => {
    const sender = fromPopup
      ? { id: 'ext', url: 'chrome-extension://ext/popup.html' }
      : { id: 'ext', frameId: 0, tab: { id: 1, active: true, url: 'https://chatgpt.com/' }, url: 'https://chatgpt.com/' };
    const asyncRet = message(msg, sender, resolve);
    if (!asyncRet) resolve(null);
  });

  await send({ type: 'limit-live-snapshot', profileKey: KEY_A, state: makeSnap(84, now, 'self_serve_business', true), foreground: true }, false);
  const ov = await send({ type: 'limit-live-overview', activeTabId: 1 }, true);
  assert.equal(ov.ok, true);
  assert.equal(ov.bridge.ready, true);
  assert.equal(ov.profiles.length, 2);
  const personalRow = ov.profiles.find(p => p.kind === 'personal');
  const workRow = ov.profiles.find(p => p.kind === 'work');
  assert.ok(personalRow && personalRow.active === true && personalRow.openTarget === null);
  assert.ok(workRow && workRow.active === false && workRow.openTarget === 'work' && workRow.connected === true);

  // Content script MUST NOT be able to open another profile window
  const denied = await send({ type: 'limit-live-open-profile', target: 'work' }, false);
  assert.equal(denied, null);
  // Trusted popup CAN open Work window
  const opened = await send({ type: 'limit-live-open-profile', target: 'work' }, true);
  assert.equal(opened.ok, true);
  assert.ok(nativeCalls.some(c => c.msg.op === 'open' && c.msg.target === 'work'));
});

test('ui.profilesHTML renders Open button on inactive peer card and quick-switch bar when peer has no snapshot yet', () => {
  const now = Date.now();
  const ctx = vm.createContext({ navigator: { language: 'ru' }, Intl, Date });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'extension', 'core.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'extension', 'ui.js'), 'utf8'), ctx);
  const UI = ctx.LimitLiveUI;
  UI.setLanguage('ru');

  // Case 1: Only personal snapshot so far, bridge knows 'work' target -> quick switch button appears
  const htmlSingle = UI.profilesHTML(
    [{ kind: 'personal', number: 1, active: true, connected: true, openTarget: null, state: makeSnap(85, now, 'self_serve_business', true) }],
    ctx.LimitLiveCore.settings(),
    true,
    now,
    { ready: true, targets: ['personal', 'work'], activeKind: 'personal' }
  );
  assert.match(htmlSingle, /class="profile-switch-btn"/);
  assert.match(htmlSingle, /data-open-target="work"/);
  assert.match(htmlSingle, /Открыть рабочий ChatGPT/);

  // Case 2: Both personal and work cards present -> Open button inside Work card, no duplicate switch bar
  const htmlDual = UI.profilesHTML(
    [
      { kind: 'personal', number: 1, active: true, connected: true, openTarget: null, state: makeSnap(85, now, 'self_serve_business', true) },
      { kind: 'work', number: 1, active: false, connected: true, openTarget: 'work', state: makeSnap(62, now, 'self_serve_business_prolite', false) },
    ],
    ctx.LimitLiveCore.settings(),
    true,
    now,
    { ready: true, targets: ['personal', 'work'], activeKind: 'personal' }
  );
  assert.match(htmlDual, /class="profile-open"[^>]*data-open-target="work"/);
  assert.doesNotMatch(htmlDual, /class="profile-switch-bar"/);

  // CLL-1: footer wraps cleanly, timestamp truncates instead of crushing, Open button meets 24px min target
  assert.match(UI.styles, /\.profile-foot\{[^}]*flex-wrap:wrap/);
  assert.match(UI.styles, /\.profile-checked\{[^}]*white-space:nowrap[^}]*text-overflow:ellipsis/);
  assert.match(UI.styles, /\.profile-open\{[^}]*min-height:24px/);

  // CLL-2: openProfileWindow exposes busy/disabled feedback across popup rerenders
  const popupSrc = fs.readFileSync(path.join(ROOT, 'extension', 'popup.js'), 'utf8');
  assert.match(popupSrc, /function syncOpenBusy\(/);
  assert.match(popupSrc, /aria-busy','true'/);
  assert.match(popupSrc, /if\(!closed\)syncOpenBusy\(\);/);
});
