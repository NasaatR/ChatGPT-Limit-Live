#!/usr/bin/env node
/* One-click Windows installer for the ChatGPT Limit Live local cross-profile bridge.
   Registers HKCU Native Messaging host (Chrome + Edge, zero UAC), writes bridge-config.json
   with detected Personal/Work Chrome profiles, and syncs unpacked extension files locally. */
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const EXT_SRC = path.join(REPO_ROOT, "extension");
const HOST_NAME = "com.nasaat.chatgpt_limit_live";
const DEFAULT_TOOLS_EXT = "C:\\Tools\\ChromeExtensions\\ChatGPT-Limit-Live";
const DEFAULT_YANDEX_EXT = "D:\\YandexDisk\\GitHub\\ChatGPT-Limit-Live\\extension";

export function chromeUnpackedExtensionId(winPath) {
  const digest = crypto.createHash("sha256").update(Buffer.from(winPath, "utf16le")).digest("hex").slice(0, 32);
  let out = "";
  for (const ch of digest) out += String.fromCharCode(97 + parseInt(ch, 16));
  return out;
}

function findExe(candidates) {
  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }
  return "";
}

function findChromeExe() {
  return findExe([
    path.join(process.env.ProgramFiles || "C:\\Program Files", "Google", "Chrome", "Application", "chrome.exe"),
    path.join(process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)", "Google", "Chrome", "Application", "chrome.exe"),
    path.join(process.env.LOCALAPPDATA || "", "Google", "Chrome", "Application", "chrome.exe"),
  ]);
}

function findEdgeExe() {
  return findExe([
    path.join(process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)", "Microsoft", "Edge", "Application", "msedge.exe"),
    path.join(process.env.ProgramFiles || "C:\\Program Files", "Microsoft", "Edge", "Application", "msedge.exe"),
    path.join(process.env.LOCALAPPDATA || "", "Microsoft", "Edge", "Application", "msedge.exe"),
  ]);
}

function readJsonSafe(p) {
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    return null;
  }
}

function detectChromeProfiles(localAppData) {
  const userData = path.join(localAppData, "Google", "Chrome", "User Data");
  const localState = readJsonSafe(path.join(userData, "Local State"));
  const cache = localState?.profile?.info_cache || {};
  let workProfile = "";
  const profileIds = Object.keys(cache);
  for (const dir of profileIds) {
    if (dir === "Default") continue;
    const info = cache[dir] || {};
    const hay = `${info.name || ""} ${info.shortcut_name || ""} ${info.user_name || ""} ${info.gaia_name || ""}`.toLowerCase();
    if (hay.includes("mosaicdesigners4") || hay.includes("chatgpt work") || hay.includes("work")) {
      workProfile = dir;
      break;
    }
  }
  return { userData, personalProfile: "Default", workProfile, allProfiles: profileIds };
}

function scanInstalledExtensionIds(userData, profileDirs) {
  const found = new Map(); // profileDir -> Set<extId>
  for (const dir of profileDirs) {
    const ids = new Set();
    for (const file of ["Secure Preferences", "Preferences"]) {
      const data = readJsonSafe(path.join(userData, dir, file));
      const exts = data?.extensions?.settings;
      if (!exts || typeof exts !== "object") continue;
      for (const [eid, info] of Object.entries(exts)) {
        if (!/^[a-p]{32}$/.test(eid)) continue;
        const p = String(info?.path || "").toLowerCase();
        const name = String(info?.manifest?.name || "").toLowerCase();
        if (p.includes("chatgpt-limit-live") || name.includes("chatgpt limit live")) {
          ids.add(eid);
        }
      }
    }
    if (ids.size) found.set(dir, ids);
  }
  return found;
}

function copyDirClean(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDirClean(from, to);
    } else if (entry.isFile()) {
      fs.copyFileSync(from, to);
    }
  }
}

function registerNativeHostRegistry(manifestPath) {
  const keys = [
    `HKCU\\Software\\Google\\Chrome\\NativeMessagingHosts\\${HOST_NAME}`,
    `HKCU\\Software\\Microsoft\\Edge\\NativeMessagingHosts\\${HOST_NAME}`,
  ];
  for (const key of keys) {
    execFileSync("reg.exe", ["add", key, "/ve", "/t", "REG_SZ", "/d", manifestPath, "/f"], { stdio: "pipe" });
  }
}

export function resolveWorkTarget({ chromeExe = "", edgeExe = "", workProfile = "", edgeWorkUserData = "" } = {}) {
  if (edgeExe && edgeWorkUserData && fs.existsSync(edgeWorkUserData)) {
    return {
      browser: "edge",
      exe: edgeExe,
      userDataDir: edgeWorkUserData,
      appMode: true,
      noFirstRun: true,
      url: "https://chatgpt.com",
    };
  }
  if (chromeExe && workProfile) {
    return {
      browser: "chrome",
      exe: chromeExe,
      profileDirectory: workProfile,
      appMode: true,
      url: "https://chatgpt.com",
    };
  }
  if (chromeExe) {
    // Fallback: dedicated isolated Chrome work profile directory inside standard Chrome User Data
    return {
      browser: "chrome",
      exe: chromeExe,
      profileDirectory: "ChatGPT Work",
      appMode: true,
      url: "https://chatgpt.com",
    };
  }
  return null;
}

function main() {
  if (process.platform !== "win32") {
    console.error("setup-bridge.mjs is intended for Windows 10/11.");
    process.exit(1);
  }
  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
  const bridgeInstallDir = path.join(localAppData, "Programs", "ChatGPT-Limit-Live-Bridge");
  const bridgeDataDir = path.join(localAppData, "ChatGPT-Limit-Live");
  fs.mkdirSync(bridgeInstallDir, { recursive: true });
  fs.mkdirSync(bridgeDataDir, { recursive: true });

  // 1. Copy host.mjs & write host.cmd using exact node.exe path
  const hostMjs = path.join(bridgeInstallDir, "host.mjs");
  const hostCmd = path.join(bridgeInstallDir, "host.cmd");
  fs.copyFileSync(path.join(__dirname, "host.mjs"), hostMjs);
  fs.writeFileSync(hostCmd, `@echo off\r\n"${process.execPath}" "${hostMjs}" %*\r\n`, "utf8");

  // 2. Sync extension files to local unpacked folders (C:\Tools\ChromeExtensions + Yandex mirror if present)
  const syncedDirs = [];
  if (fs.existsSync(EXT_SRC)) {
    copyDirClean(EXT_SRC, DEFAULT_TOOLS_EXT);
    syncedDirs.push(DEFAULT_TOOLS_EXT);
    if (fs.existsSync("D:\\YandexDisk\\GitHub\\ChatGPT-Limit-Live")) {
      copyDirClean(EXT_SRC, DEFAULT_YANDEX_EXT);
      syncedDirs.push(DEFAULT_YANDEX_EXT);
    }
  }

  // 3. Detect Chrome/Edge profiles, extension IDs, and Personal/Work targets
  const chromeExe = findChromeExe();
  const edgeExe = findEdgeExe();
  const edgeWorkUserData = path.join(localAppData, "ChatGPT-Work-Edge", "User Data");
  const { userData, personalProfile, workProfile, allProfiles } = detectChromeProfiles(localAppData);
  const installedByProfile = scanInstalledExtensionIds(userData, allProfiles.length ? allProfiles : ["Default"]);
  const edgeWorkInstalled = fs.existsSync(edgeWorkUserData)
    ? (scanInstalledExtensionIds(edgeWorkUserData, ["Default"]).get("Default") || new Set())
    : new Set();

  const toolsId = chromeUnpackedExtensionId(DEFAULT_TOOLS_EXT);
  const yandexId = chromeUnpackedExtensionId(DEFAULT_YANDEX_EXT);
  const repoId = chromeUnpackedExtensionId(EXT_SRC);
  const allowedIds = new Set([toolsId, yandexId, repoId, ...edgeWorkInstalled]);
  for (const ids of installedByProfile.values()) {
    for (const id of ids) allowedIds.add(id);
  }

  // Auto-map distinct extension IDs to personal/work slots so dual profiles need zero manual config
  const extSlotMap = {};
  const personalIds = installedByProfile.get(personalProfile) || new Set();
  const workIds = new Set([
    ...(workProfile ? (installedByProfile.get(workProfile) || new Set()) : []),
    ...edgeWorkInstalled,
  ]);
  for (const id of personalIds) {
    if (!workIds.has(id)) extSlotMap[id] = "personal";
  }
  for (const id of workIds) {
    if (!personalIds.has(id)) extSlotMap[id] = "work";
  }
  // If Default uses Yandex ID and Tools ID isn't in Default, pre-map Tools ID as work (Edge/Profile target)
  if (personalIds.has(yandexId) && !personalIds.has(toolsId) && !extSlotMap[toolsId]) {
    extSlotMap[toolsId] = "work";
  }

  const targets = {};
  if (chromeExe) {
    targets.personal = {
      browser: "chrome",
      exe: chromeExe,
      profileDirectory: personalProfile,
      appMode: false,
      url: "https://chatgpt.com",
    };
  }
  const workTarget = resolveWorkTarget({ chromeExe, edgeExe, workProfile, edgeWorkUserData });
  if (workTarget) {
    targets.work = workTarget;
  }

  const bridgeConfigPath = path.join(bridgeDataDir, "bridge-config.json");
  fs.writeFileSync(
    bridgeConfigPath,
    JSON.stringify({ version: 1, targets, extSlotMap }, null, 2) + "\n",
    "utf8"
  );

  const manifestPath = path.join(bridgeInstallDir, `${HOST_NAME}.json`);
  const nativeManifest = {
    name: HOST_NAME,
    description: "ChatGPT Limit Live local cross-profile quota sync and window switcher",
    path: hostCmd,
    type: "stdio",
    allowed_origins: Array.from(allowedIds).sort().map((id) => `chrome-extension://${id}/`),
  };
  fs.writeFileSync(manifestPath, JSON.stringify(nativeManifest, null, 2) + "\n", "utf8");
  registerNativeHostRegistry(manifestPath);

  console.log(JSON.stringify({
    ok: true,
    hostName: HOST_NAME,
    manifestPath,
    hostCmd,
    bridgeConfigPath,
    syncedDirs,
    targets: Object.keys(targets),
    workTarget: targets.work || null,
    extSlotMap,
    allowedOriginCount: nativeManifest.allowed_origins.length,
  }, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main();
}
