#!/usr/bin/env node
/* Local-only Native Messaging host for ChatGPT Limit Live.
   Syncs anonymized quota snapshots between isolated Chrome/Edge profiles and
   launches/focuses allowlisted Work/Personal ChatGPT windows from bridge-config.json.
   Never stores tokens, cookies, emails, or chat content. Zero network access. */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PROFILE_TTL_MS = 48 * 3600 * 1000;
export const MAX_PROFILES = 6;
export const MAX_MESSAGE_BYTES = 65536;

const VALID_KEY_RE = /^[a-f0-9]{64}$/;
const VALID_SLOTS = new Set(["personal", "work", "profile"]);
const VALID_TARGETS = new Set(["personal", "work"]);
const VALID_PLANS = new Set([
  "free", "go", "plus", "pro", "prolite", "pro_lite", "personal", "team",
  "business", "business_standard", "business_premium", "work", "enterprise",
  "edu", "education", "self_serve_business_prolite", "self_serve_business",
]);
const VALID_WINDOW_KINDS = new Set(["weekly", "fiveHour", "other", "unknown"]);
const VALID_EFFORTS = new Set(["low", "medium", "high", "max", "ultra"]);
const VALID_SPEEDS = new Set(["standard", "fast", "ultrafast"]);
// The standalone host is installed without core.js. Only accept its public labels.
const VALID_MODELS = new Set(["GPT-6.3 Astra", "GPT-6.2 Astra", "GPT-6.2 Sol", "GPT-6 Astra", "GPT-6.1 Sol"]);
const RESET_TITLES = new Set(["Full reset", "Weekly reset", "Weekly pass", "Weekly", "5-hour reset", "Usage reset"]);
const ALLOWED_BIN_NAMES = new Set(["chrome.exe", "msedge.exe"]);
const ALLOWED_CHATGPT_ORIGIN = "https://chatgpt.com";

export function resolveBridgeDataDir(env = process.env) {
  if (env.LIMIT_LIVE_BRIDGE_DIR) return env.LIMIT_LIVE_BRIDGE_DIR;
  const base = env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
  return path.join(base, "ChatGPT-Limit-Live");
}

function finiteNum(val, min = -Infinity, max = Infinity) {
  if (typeof val !== "number" || !Number.isFinite(val)) return null;
  if (val < min || val > max) return null;
  return val;
}

function sanitizeWindow(w) {
  if (!w || typeof w !== "object") return null;
  const kind = VALID_WINDOW_KINDS.has(w.kind) ? w.kind : "unknown";
  const remaining = finiteNum(w.remaining, 0, 100);
  if (remaining === null) return null;
  const out = { kind, remaining };
  const used = finiteNum(w.used, 0, 100);
  if (used !== null) out.used = used;
  const seconds = finiteNum(w.seconds, 0, 366 * 86400);
  if (seconds !== null) out.seconds = seconds;
  const resetAt = finiteNum(w.resetAt, 0, 4102444800000);
  if (resetAt !== null) out.resetAt = resetAt;
  if (w.reached === true) out.reached = true;
  const pace = finiteNum(w.pace, 0, 10000);
  if (pace !== null) out.pace = pace;
  const observedMs = finiteNum(w.observedMs, 0, 366 * 86400000);
  if (observedMs !== null) out.observedMs = observedMs;
  const observedDelta = finiteNum(w.observedDelta, 0, 100);
  if (observedDelta !== null) out.observedDelta = observedDelta;
  const recent = finiteNum(w.recentRate, 0, 1200);
  if (recent !== null) out.recentRate = recent;
  const { model, speed } = w.tierContext || {};
  if ((model === "" || VALID_MODELS.has(model)) && (speed === "" || VALID_SPEEDS.has(speed))) {
    const rates = {};
    for (const tier of VALID_EFFORTS) {
      const rate = finiteNum(w.tierRates?.[tier], 0, 1200);
      if (rate !== null) rates[tier] = rate;
    }
    if (Object.keys(rates).length) Object.assign(out, { tierRates: rates, tierContext: { model, speed } });
  }
  return out;
}

function sanitizeResets(r) {
  if (!r || typeof r !== "object") return null;
  const available = finiteNum(r.available, 0, 100);
  if (!Number.isSafeInteger(available)) return null;
  const details = [];
  const detailsKnown = r.detailsKnown === true && Array.isArray(r.details);
  if (detailsKnown) {
    for (const d of r.details.slice(0, Math.min(20, available))) {
      if (!d || typeof d !== "object") continue;
      const item = {};
      const expiresAt = finiteNum(d.expiresAt, 0, 4102444800000);
      if (expiresAt !== null) item.expiresAt = expiresAt;
      if (d.scope === "full" || d.scope === "weekly" || d.scope === "fiveHour") item.scope = d.scope;
      if (d.full === true) item.full = true;
      if (RESET_TITLES.has(d.title)) item.title = d.title;
      details.push(item);
    }
  }
  const out = { available, detailsKnown, details };
  if (r.eligible === true || r.eligible === false) out.eligible = r.eligible;
  if (r.partial === true) out.partial = true;
  return out;
}

export function sanitizeState(raw, now = Date.now()) {
  if (!raw || typeof raw !== "object") return null;
  if (raw.status !== "current") return null;
  const updatedAt = finiteNum(raw.updatedAt, 1, now + 5000);
  if (updatedAt === null || now - updatedAt >= PROFILE_TTL_MS) return null;
  const u = raw.usage;
  if (!u || typeof u !== "object" || !Array.isArray(u.windows)) return null;
  const windows = u.windows.slice(0, 4).map(sanitizeWindow).filter(Boolean);
  if (!windows.length) return null;
  const usage = { windows, additional: [] };
  if (typeof u.plan === "string" && VALID_PLANS.has(u.plan.toLowerCase())) {
    usage.plan = u.plan.toLowerCase();
  }
  if (VALID_MODELS.has(u.model) || u.model === "Instant") {
    usage.model = u.model;
  }
  if (typeof u.effort === "string" && VALID_EFFORTS.has(u.effort.toLowerCase())) {
    usage.effort = u.effort.toLowerCase();
  }
  if (typeof u.speed === "string" && VALID_SPEEDS.has(u.speed.toLowerCase())) {
    usage.speed = u.speed.toLowerCase();
  }
  const resets = sanitizeResets(u.resets);
  if (resets) usage.resets = resets;
  const interval = finiteNum(raw.interval, 30, 2147483);
  return { status: "current", updatedAt, usage, ...(interval !== null ? { interval } : {}) };
}

export function sanitizeProfileEntry(entry, now = Date.now()) {
  if (!entry || typeof entry !== "object") return null;
  if (typeof entry.key !== "string" || !VALID_KEY_RE.test(entry.key)) return null;
  const state = sanitizeState(entry.state, now);
  if (!state) return null;
  const slot = VALID_SLOTS.has(entry.slot) ? entry.slot : "profile";
  const seenAt = finiteNum(entry.seenAt, 1, now + 5000) ?? now;
  return { key: entry.key, slot, seenAt, state };
}

export function mergeProfiles(existing, incoming, now = Date.now()) {
  const list = [];
  if (Array.isArray(existing)) {
    for (const item of existing) {
      const clean = sanitizeProfileEntry(item, now);
      if (clean && !list.some((p) => p.key === clean.key)) list.push(clean);
    }
  }
  if (incoming) {
    const clean = sanitizeProfileEntry(incoming, now);
    if (clean) {
      const idx = list.findIndex((p) => p.key === clean.key);
      if (idx >= 0) {
        if (clean.state.updatedAt >= list[idx].state.updatedAt) {
          list[idx] = clean;
        } else {
          list[idx] = { ...list[idx], slot: clean.slot !== "profile" ? clean.slot : list[idx].slot, seenAt: Math.max(list[idx].seenAt, clean.seenAt) };
        }
      } else {
        list.push(clean);
      }
    }
  }
  list.sort((a, b) => (b.state.updatedAt || 0) - (a.state.updatedAt || 0));
  return list.slice(0, MAX_PROFILES);
}

function readJsonSafe(filePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(tmp, filePath);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

// Each sendNativeMessage starts a separate process. Serialize the entire
// read/merge/rename, including expiry pruning and explicit comparison clears.
function withProfileLock(filePath, run) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const lock = filePath + ".lock";
  const deadline = performance.now() + 900; // Below the worker's 1500 ms timeout.
  const pause = new Int32Array(new SharedArrayBuffer(4));
  for (;;) {
    try {
      fs.closeSync(fs.openSync(lock, "wx"));
      break;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      if (performance.now() >= deadline) return { ok: false, error: "profile sync busy" };
      const owner = fs.statSync(lock, { throwIfNoEntry: false });
      if (owner && Date.now() - owner.mtimeMs > 30000) fs.rmSync(lock, { force: true });
      else Atomics.wait(pause, 0, 0, 10);
    }
  }
  try {
    return run();
  } finally {
    fs.unlinkSync(lock);
  }
}

export function extractCallerExtId(argv = process.argv) {
  for (const arg of argv.slice(2)) {
    const m = /^chrome-extension:\/\/([a-p]{32})\/?$/i.exec(String(arg || "").trim());
    if (m) return m[1].toLowerCase();
  }
  return "";
}

export function validateLaunchSpec(spec) {
  if (!spec || typeof spec !== "object") return { ok: false, error: "target not configured" };
  const exe = typeof spec.exe === "string" ? spec.exe.trim() : "";
  if (!exe || !ALLOWED_BIN_NAMES.has(path.win32.basename(exe).toLowerCase())) {
    return { ok: false, error: "unsupported browser binary" };
  }
  const url = typeof spec.url === "string" && spec.url.trim() ? spec.url.trim() : ALLOWED_CHATGPT_ORIGIN;
  if (url !== ALLOWED_CHATGPT_ORIGIN && url !== ALLOWED_CHATGPT_ORIGIN + "/") {
    return { ok: false, error: "only https://chatgpt.com is allowed" };
  }
  const args = [];
  if (typeof spec.userDataDir === "string" && spec.userDataDir.trim()) {
    const ud = spec.userDataDir.trim();
    if (/[\x00-\x1f"<>|?*]/.test(ud)) return { ok: false, error: "invalid userDataDir" };
    args.push(`--user-data-dir=${ud}`);
  }
  if (typeof spec.profileDirectory === "string" && spec.profileDirectory.trim()) {
    const pd = spec.profileDirectory.trim();
    if (!/^[A-Za-z0-9 _.-]{1,64}$/.test(pd)) return { ok: false, error: "invalid profileDirectory" };
    args.push(`--profile-directory=${pd}`);
  }
  if (spec.appMode === true) {
    args.push(`--app=${url}`);
  } else {
    args.push(url);
  }
  if (spec.noFirstRun === true) {
    args.push("--no-first-run", "--no-default-browser-check");
  }
  return { ok: true, exe, args };
}

function defaultSpawn(exe, args) {
  if (!fs.existsSync(exe)) {
    return { ok: false, error: "browser executable not found" };
  }
  const child = spawn(exe, args, { detached: true, stdio: "ignore", windowsHide: false });
  child.unref();
  return { ok: true };
}

export function handleMessage(msg, { dataDir = resolveBridgeDataDir(), callerExtId = "", now = Date.now(), spawnFn = defaultSpawn } = {}) {
  if (!msg || typeof msg !== "object") return { ok: false, error: "invalid message" };
  const syncPath = path.join(dataDir, "profiles-sync.json");
  const cfgPath = path.join(dataDir, "bridge-config.json");
  const cfg = readJsonSafe(cfgPath, {});
  const targetsMap = cfg && typeof cfg.targets === "object" && cfg.targets ? cfg.targets : {};
  const availableTargets = Object.keys(targetsMap).filter((k) => VALID_TARGETS.has(k) && validateLaunchSpec(targetsMap[k]).ok);
  const extSlotMap = cfg && typeof cfg.extSlotMap === "object" && cfg.extSlotMap ? cfg.extSlotMap : {};
  const mappedSlot = callerExtId && VALID_SLOTS.has(extSlotMap[callerExtId]) ? extSlotMap[callerExtId] : null;

  if (msg.op === "sync" || msg.op === "clear") return withProfileLock(syncPath, () => {
    if (msg.op === "clear") {
      writeJsonAtomic(syncPath, { version: 1, updatedAt: now, profiles: [] });
      return { ok: true, profiles: [], targets: availableTargets, defaultSlot: mappedSlot };
    }
    const stored = readJsonSafe(syncPath, null)?.profiles;
    let incoming = null;
    if (msg.profile && typeof msg.profile === "object") {
      const slot = msg.autoSlot === true && mappedSlot ? mappedSlot :
        VALID_SLOTS.has(msg.profile.slot) ? msg.profile.slot : (mappedSlot || "profile");
      incoming = { ...msg.profile, slot, seenAt: now };
    }
    const merged = mergeProfiles(stored, incoming, now);
    if (incoming || (Array.isArray(stored) && stored.length !== merged.length)) {
      writeJsonAtomic(syncPath, { version: 1, updatedAt: now, profiles: merged });
    }
    return {
      ok: true,
      profiles: merged,
      targets: availableTargets,
      defaultSlot: mappedSlot,
    };
  });

  if (msg.op === "open") {
    const target = typeof msg.target === "string" ? msg.target : "";
    if (!VALID_TARGETS.has(target)) return { ok: false, error: "invalid target" };
    const checked = validateLaunchSpec(targetsMap[target]);
    if (!checked.ok) return { ok: false, error: checked.error };
    const launched = spawnFn(checked.exe, checked.args);
    if (!launched || launched.ok !== true) {
      return { ok: false, error: launched?.error || "failed to launch target" };
    }
    return { ok: true, target, launched: true };
  }

  return { ok: false, error: "unknown op" };
}

export function encodeNativeFrame(obj) {
  const payload = Buffer.from(JSON.stringify(obj), "utf8");
  const header = Buffer.alloc(4);
  header.writeUInt32LE(payload.length, 0);
  return Buffer.concat([header, payload]);
}

function runStdioLoop() {
  const callerExtId = extractCallerExtId(process.argv);
  let buf = Buffer.alloc(0);
  process.stdin.on("data", (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 4) {
      const len = buf.readUInt32LE(0);
      if (len === 0 || len > MAX_MESSAGE_BYTES) {
        process.stdout.write(encodeNativeFrame({ ok: false, error: "message too large" }));
        process.exit(0);
      }
      if (buf.length < 4 + len) break;
      const raw = buf.subarray(4, 4 + len).toString("utf8");
      buf = buf.subarray(4 + len);
      let resp;
      try {
        resp = handleMessage(JSON.parse(raw), { callerExtId });
      } catch {
        resp = { ok: false, error: "malformed json" };
      }
      process.stdout.write(encodeNativeFrame(resp));
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  runStdioLoop();
}
