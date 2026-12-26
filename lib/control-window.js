var fs = require("fs");
var os = require("os");
var path = require("path");
var { spawn, spawnSync } = require("child_process");
var { log: log, vlog: vlog, errorMessage: errorMessage } = require("./platform");
var WINDOW_WIDTH = 440;
var WINDOW_HEIGHT = 720;
var WINDOW_SIZE = `${WINDOW_WIDTH},${WINDOW_HEIGHT}`;
var DISABLE_VALUES = new Set(["0", "off", "false", "none", "no"]);
var MAX_SCAN_DEPTH = 4;
var MAX_SCAN_DIRS = 260;
var SKIP_DIR_NAMES = new Set(["node_modules", ".git", "$recycle.bin", "system volume information"]);
var BROWSER_DEFS = [
  // ---- Chromium-based -----------------------------------------------------
  {
    key: "chrome",
    engine: "chromium",
    progIds: ["ChromeHTML"],
    rels: [["Google", "Chrome", "Application", "chrome.exe"]]
  },
  {
    key: "edge",
    engine: "chromium",
    progIds: ["MSEdgeHTM"],
    rels: [["Microsoft", "Edge", "Application", "msedge.exe"]]
  },
  {
    key: "chromium",
    engine: "chromium",
    progIds: ["ChromiumHTM"],
    rels: [["Chromium", "Application", "chrome.exe"]]
  },
  {
    key: "thorium",
    engine: "chromium",
    progIds: ["ThoriumHTML"],
    rels: [
      ["Thorium", "Application", "thorium.exe"],
      ["Thorium", "Application", "chrome.exe"],
      ["Thorium", "thorium.exe"]
    ]
  },
  {
    key: "brave",
    engine: "chromium",
    progIds: ["BraveHTML"],
    rels: [["BraveSoftware", "Brave-Browser", "Application", "brave.exe"]]
  },
  {
    key: "vivaldi",
    engine: "chromium",
    progIds: ["VivaldiHTM"],
    rels: [["Vivaldi", "Application", "vivaldi.exe"]]
  },
  {
    key: "whale",
    engine: "chromium",
    progIds: ["WhaleHTML"],
    rels: [["Naver", "Naver Whale", "Application", "whale.exe"]]
  },
  {
    key: "opera",
    engine: "chromium",
    progIds: ["OperaStable"],
    rels: [
      ["Programs", "Opera", "opera.exe"],
      ["Opera", "opera.exe"]
    ]
  },
  {
    key: "opera-gx",
    engine: "chromium",
    progIds: ["OperaGXStable"],
    rels: [
      ["Programs", "Opera GX", "opera.exe"],
      ["Opera GX", "opera.exe"]
    ]
  },
  {
    key: "yandex",
    engine: "chromium",
    progIds: ["YandexBrowser"],
    rels: [["Yandex", "YandexBrowser", "Application", "browser.exe"]]
  },
  {
    key: "iron",
    engine: "chromium",
    progIds: ["IronHTML"],
    rels: [
      ["SRWare Iron", "iron.exe"],
      ["Iron", "iron.exe"]
    ]
  },
  {
    key: "slimjet",
    engine: "chromium",
    progIds: ["SlimjetHTML"],
    rels: [["Slimjet", "slimjet.exe"]]
  },
  {
    key: "supermium",
    engine: "chromium",
    progIds: ["SupermiumHTML"],
    rels: [
      ["Supermium", "supermium.exe"],
      ["Supermium", "Application", "supermium.exe"]
    ]
  },
  {
    key: "arc",
    engine: "chromium",
    progIds: ["Arc"],
    rels: [
      ["Programs", "Arc", "Arc.exe"],
      ["Arc", "Arc.exe"]
    ]
  },
  {
    key: "cent",
    engine: "chromium",
    progIds: ["CentBrowserHTML"],
    rels: [["CentBrowser", "Application", "chrome.exe"]]
  },
  // ---- Gecko-based (Firefox family) --------------------------------------
  {
    key: "firefox",
    engine: "gecko",
    progIds: ["FirefoxURL", "FirefoxHTML"],
    rels: [["Mozilla Firefox", "firefox.exe"]]
  },
  {
    key: "librewolf",
    engine: "gecko",
    progIds: ["LibreWolfURL", "LibreWolfHTML"],
    rels: [["LibreWolf", "librewolf.exe"]]
  },
  {
    key: "waterfox",
    engine: "gecko",
    progIds: ["WaterfoxURL", "WaterfoxHTML"],
    rels: [["Waterfox", "waterfox.exe"]]
  },
  {
    key: "floorp",
    engine: "gecko",
    progIds: ["FloorpURL", "FloorpHTML"],
    rels: [
      ["Floorp", "floorp.exe"],
      ["Programs", "Floorp", "floorp.exe"]
    ]
  },
  {
    key: "zen",
    engine: "gecko",
    progIds: ["ZenURL", "ZenHTML"],
    rels: [
      ["Zen Browser", "zen.exe"],
      ["Zen", "zen.exe"],
      ["Programs", "Zen Browser", "zen.exe"]
    ]
  },
  {
    key: "palemoon",
    engine: "gecko",
    progIds: ["PaleMoonURL", "PaleMoonHTML"],
    rels: [["Pale Moon", "palemoon.exe"]]
  }
];
var PORTABLE_EXE_INFO = new Map([
  ["chrome.exe", { rank: 0, engine: "chromium" }],
  ["chromium.exe", { rank: 0, engine: "chromium" }],
  ["msedge.exe", { rank: 1, engine: "chromium" }],
  ["thorium.exe", { rank: 2, engine: "chromium" }],
  ["brave.exe", { rank: 3, engine: "chromium" }],
  ["vivaldi.exe", { rank: 4, engine: "chromium" }],
  ["whale.exe", { rank: 5, engine: "chromium" }],
  ["opera.exe", { rank: 6, engine: "chromium" }],
  ["iron.exe", { rank: 7, engine: "chromium" }],
  ["slimjet.exe", { rank: 8, engine: "chromium" }],
  ["supermium.exe", { rank: 9, engine: "chromium" }],
  ["arc.exe", { rank: 10, engine: "chromium" }],
  ["firefox.exe", { rank: 11, engine: "gecko" }],
  ["librewolf.exe", { rank: 12, engine: "gecko" }],
  ["waterfox.exe", { rank: 13, engine: "gecko" }],
  ["floorp.exe", { rank: 14, engine: "gecko" }],
  ["zen.exe", { rank: 15, engine: "gecko" }],
  ["palemoon.exe", { rank: 16, engine: "gecko" }],
  ["mullvad-browser.exe", { rank: 17, engine: "gecko" }]
]);
var BROWSER_DIR_PATTERN = /chrom|thorium|brave|vivaldi|opera|whale|iron|slimjet|supermium|firefox|librewolf|waterfox|floorp|pale.?moon|mullvad|tor.?browser|arc|cent/i;
var GECKO_USER_PREFS = [
  'user_pref("browser.shell.checkDefaultBrowser", false);',
  'user_pref("browser.aboutwelcome.enabled", false);',
  'user_pref("trailhead.firstrun.didSeeAboutWelcome", true);',
  'user_pref("browser.startup.homepage_override.mstone", "ignore");',
  'user_pref("browser.startup.homepage_override.buildID", "ignore");',
  'user_pref("browser.startup.page", 0);',
  'user_pref("browser.sessionstore.resume_from_crash", false);',
  'user_pref("browser.tabs.warnOnClose", false);',
  'user_pref("datareporting.policy.dataSubmissionPolicyBypassNotification", true);',
  'user_pref("toolkit.telemetry.reportingpolicy.firstRun", false);',
  'user_pref("browser.uitour.enabled", false);'
];
function readDefaultBrowserProgId() {
  try {
    const res = spawnSync("reg", [
      "query",
      "HKCU\\Software\\Microsoft\\Windows\\Shell\\Associations\\UrlAssociations\\http\\UserChoice",
      "/v",
      "ProgId"
    ], { encoding: "utf8", windowsHide: true, timeout: 1500 });
    if (!res || res.status !== 0 || !res.stdout) return null;
    const match = /ProgId\s+REG_SZ\s+([^\r\n]+)/i.exec(res.stdout);
    return match ? match[1].trim() : null;
  } catch {
    return null;
  }
}
function readProgIdCommand(progId) {
  if (typeof progId !== "string" || !/^[A-Za-z0-9._-]+$/.test(progId)) return null;
  try {
    const res = spawnSync("reg", [
      "query",
      `HKCR\\${progId}\\shell\\open\\command`,
      "/ve"
    ], { encoding: "utf8", windowsHide: true, timeout: 1500 });
    if (!res || res.status !== 0 || !res.stdout) return null;
    const match = /REG_(?:EXPAND_)?SZ\s+([^\r\n]+)/i.exec(res.stdout);
    return match ? match[1].trim() : null;
  } catch {
    return null;
  }
}
function browserKeyForProgId(progId) {
  if (typeof progId !== "string" || !progId) return null;
  const id = progId.trim().toLowerCase();
  for (const def of BROWSER_DEFS) {
    for (const prefix of def.progIds) {
      if (id.startsWith(prefix.toLowerCase())) return def.key;
    }
  }
  return null;
}
function exeFromCommand(command) {
  if (typeof command !== "string") return null;
  const s = command.trim();
  if (!s) return null;
  if (s[0] === '"') {
    const end = s.indexOf('"', 1);
    return end > 1 ? s.slice(1, end) : null;
  }
  const match = /^(.+?\.exe)(?:\s|$)/i.exec(s);
  return match ? match[1] : null;
}
function engineForExe(exe, key) {
  const base = path.basename(String(exe || "")).toLowerCase();
  if (!base) return null;
  if (key) {
    const def = BROWSER_DEFS.find((d) => d.key === key);
    if (def && def.rels.some((rel) => rel[rel.length - 1].toLowerCase() === base)) return def.engine;
  }
  const info = PORTABLE_EXE_INFO.get(base);
  return info ? info.engine : null;
}
function processAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return !!(err && err.code === "EPERM");
  }
}
function createControlWindow(deps = {}) {
  const platform = deps.platform || process.platform;
  const env = deps.env || process.env;
  const spawnFn = deps.spawn || spawn;
  const fsImpl = deps.fs || fs;
  const isAlive = deps.isProcessAlive || processAlive;
  const killProcess = deps.killProcess || ((pid) => process.kill(pid));
  const queryDefaultBrowser = deps.queryDefaultBrowser || readDefaultBrowserProgId;
  const queryProgIdCommand = deps.queryProgIdCommand || readProgIdCommand;
  let tracked = null;
  function stateDir() {
    if (env.LOCALAPPDATA) return path.join(env.LOCALAPPDATA, "BitgaramWebDeck");
    if (platform === "win32" && env.APPDATA) return path.join(env.APPDATA, "BitgaramWebDeck");
    const home = env.HOME || os.homedir();
    return home ? path.join(home, ".config", "BitgaramWebDeck") : path.join(os.tmpdir(), "BitgaramWebDeck");
  }
  function stateFile() {
    return path.join(stateDir(), "control-window.json");
  }
  function chromiumProfileDir() {
    return path.join(stateDir(), "control-profile");
  }
  function geckoProfileDir(key) {
    const suffix = key && key !== "firefox" ? `-${key}` : "";
    return path.join(stateDir(), `control-profile-firefox${suffix}`);
  }
  function prepareGeckoProfile(dir) {
    try {
      fsImpl.mkdirSync(dir, { recursive: true });
    } catch {
    }
    try {
      fsImpl.writeFileSync(path.join(dir, "user.js"), GECKO_USER_PREFS.join("\n") + "\n", "utf8");
    } catch {
    }
  }
  function autoOpenEnabled() {
    const raw = typeof env.WEBDECK_OPEN_CONTROL === "string" ? env.WEBDECK_OPEN_CONTROL.trim().toLowerCase() : "";
    return !DISABLE_VALUES.has(raw);
  }
  function userHome() {
    return env.USERPROFILE || env.HOME || os.homedir();
  }
  function listSubdirs(dir) {
    try {
      return fsImpl.readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => path.join(dir, entry.name));
    } catch {
      return [];
    }
  }
  function dirExists(dir) {
    try {
      return !!fsImpl.statSync(dir).isDirectory();
    } catch {
      return false;
    }
  }
  function findPortableExecutables() {
    const roots = [];
    const seen = new Set();
    const addRoot = (dir) => {
      if (!dir) return;
      const key = dir.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      if (dirExists(dir)) roots.push(dir);
    };
    const home = userHome();
    const portableAppsRoots = [];
    if (env.SystemDrive) portableAppsRoots.push(path.join(env.SystemDrive, "PortableApps"));
    else portableAppsRoots.push("C:\\PortableApps");
    for (const letter of "DEFGHIJKLMNOPQRSTUVWXYZ") portableAppsRoots.push(`${letter}:\\PortableApps`);
    if (home) portableAppsRoots.push(path.join(home, "PortableApps"));
    if (env.LOCALAPPDATA) portableAppsRoots.push(path.join(env.LOCALAPPDATA, "PortableApps"));
    if (env.APPDATA) portableAppsRoots.push(path.join(env.APPDATA, "PortableApps"));
    for (const pa of portableAppsRoots) {
      for (const sub of listSubdirs(pa)) {
        if (BROWSER_DIR_PATTERN.test(path.basename(sub))) addRoot(sub);
      }
    }
    if (home) {
      addRoot(path.join(home, "Chromium"));
      addRoot(path.join(home, "chromium"));
      addRoot(path.join(home, "Thorium"));
      addRoot(path.join(home, "thorium"));
      addRoot(path.join(home, "Firefox"));
      addRoot(path.join(home, "firefox"));
      addRoot(path.join(home, "Portable"));
      addRoot(path.join(home, "portable"));
      for (const sub of listSubdirs(path.join(home, "Downloads"))) {
        if (BROWSER_DIR_PATTERN.test(path.basename(sub))) addRoot(sub);
      }
    }
    if (env.LOCALAPPDATA) {
      addRoot(path.join(env.LOCALAPPDATA, "Chromium"));
      addRoot(path.join(env.LOCALAPPDATA, "Thorium"));
    }
    if (env.SystemDrive) {
      addRoot(path.join(env.SystemDrive, "Chromium"));
      addRoot(path.join(env.SystemDrive, "Thorium"));
    }
    const found = [];
    for (const start of roots) {
      const queue = [{ dir: start, depth: 0 }];
      let visited = 0;
      while (queue.length > 0 && visited < MAX_SCAN_DIRS) {
        const { dir, depth } = queue.shift();
        let entries;
        try {
          entries = fsImpl.readdirSync(dir, { withFileTypes: true });
        } catch {
          continue;
        }
        visited += 1;
        for (const entry of entries) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            if (depth < MAX_SCAN_DEPTH && !SKIP_DIR_NAMES.has(entry.name.toLowerCase())) {
              queue.push({ dir: full, depth: depth + 1 });
            }
          } else if (entry.isFile()) {
            const info = PORTABLE_EXE_INFO.get(entry.name.toLowerCase());
            if (info) found.push({ path: full, rank: info.rank, engine: info.engine });
          }
        }
      }
    }
    const pathValue = env.PATH || env.Path || "";
    for (const dir of String(pathValue).split(";")) {
      const clean = dir.trim();
      if (!clean) continue;
      let entries;
      try {
        entries = fsImpl.readdirSync(clean, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        if (!entry.isFile()) continue;
        const info = PORTABLE_EXE_INFO.get(entry.name.toLowerCase());
        if (info) found.push({ path: path.join(clean, entry.name), rank: info.rank, engine: info.engine });
      }
    }
    found.sort((a, b) => a.rank - b.rank || a.path.localeCompare(b.path));
    return found.map((entry) => ({ path: entry.path, engine: entry.engine, key: null }));
  }
  function installedCandidates() {
    const out = [];
    if (env.WEBDECK_BROWSER_EXE) {
      out.push({
        path: env.WEBDECK_BROWSER_EXE,
        engine: engineForExe(env.WEBDECK_BROWSER_EXE, null) || "chromium",
        key: null
      });
    }
    if (platform !== "win32") return out;
    const roots = [env.ProgramFiles, env["ProgramFiles(x86)"], env.LOCALAPPDATA].filter(Boolean);
    const pushDef = (def) => {
      for (const rel of def.rels) {
        for (const root of roots) {
          out.push({ path: path.join(root, ...rel), engine: def.engine, key: def.key });
        }
      }
    };
    let progId = null;
    try {
      progId = queryDefaultBrowser();
    } catch {
      progId = null;
    }
    const defaultKey = browserKeyForProgId(progId);
    if (progId) {
      try {
        const exe = exeFromCommand(queryProgIdCommand(progId));
        const engine = exe ? engineForExe(exe, defaultKey) : null;
        if (exe && engine) out.push({ path: exe, engine, key: defaultKey });
      } catch {
      }
    }
    if (defaultKey) {
      const preferred = BROWSER_DEFS.find((def) => def.key === defaultKey);
      if (preferred) pushDef(preferred);
    }
    for (const def of BROWSER_DEFS) {
      if (def.key === defaultKey) continue;
      pushDef(def);
    }
    const deduped = [];
    const keys = new Set();
    for (const candidate of out) {
      const key = String(candidate.path).toLowerCase();
      if (keys.has(key)) continue;
      keys.add(key);
      deduped.push(candidate);
    }
    return deduped;
  }
  function firstExisting(candidates) {
    for (const candidate of candidates) {
      if (!candidate || !candidate.path) continue;
      try {
        if (fsImpl.existsSync(candidate.path)) return candidate;
      } catch {
      }
    }
    return null;
  }
  function findBrowser() {
    const installed = firstExisting(installedCandidates());
    if (installed) return installed;
    if (platform !== "win32") return null;
    return firstExisting(findPortableExecutables());
  }
  function readState() {
    try {
      const data = JSON.parse(fsImpl.readFileSync(stateFile(), "utf8"));
      if (!data || typeof data !== "object") return null;
      const pid = Number(data.pid);
      const port = Number(data.port);
      if (!Number.isInteger(pid) || pid <= 0 || !Number.isInteger(port)) return null;
      return {
        pid,
        port,
        exe: typeof data.exe === "string" ? data.exe : "",
        watcherPid: Number(data.watcherPid) || 0
      };
    } catch {
      return null;
    }
  }
  function writeState(entry) {
    try {
      fsImpl.mkdirSync(stateDir(), { recursive: true });
      const payload = {
        pid: entry.pid,
        port: entry.port,
        watcherPid: 0,
        exe: entry.exe,
        startedAt: (new Date()).toISOString()
      };
      const tmp = `${stateFile()}.${process.pid}.tmp`;
      fsImpl.writeFileSync(tmp, JSON.stringify(payload), "utf8");
      fsImpl.renameSync(tmp, stateFile());
    } catch (err) {
      vlog("could not save control window state:", errorMessage(err));
    }
  }
  function clearStateFor(pid) {
    try {
      const cur = readState();
      if (cur && cur.pid === pid) fsImpl.unlinkSync(stateFile());
    } catch {
    }
  }
  function openDefaultBrowser(url) {
    try {
      let cmd;
      let args;
      if (platform === "win32") {
        cmd = "cmd.exe";
        args = ["/c", "start", "", url];
      } else if (platform === "darwin") {
        cmd = "open";
        args = [url];
      } else {
        cmd = "xdg-open";
        args = [url];
      }
      const child = spawnFn(cmd, args, { detached: true, stdio: "ignore", windowsHide: true });
      child.on?.("error", () => {
      });
      child.unref?.();
      log(`control page opened in default browser -> ${url}`);
      return true;
    } catch (err) {
      log("could not open control page in default browser:", errorMessage(err));
      return false;
    }
  }
  function open(port) {
    if (!autoOpenEnabled()) {
      vlog("control window auto-open disabled by WEBDECK_OPEN_CONTROL");
      return false;
    }
    if (!Number.isInteger(port) || port <= 0) return false;
    const existing = readState();
    if (existing && existing.port === port && isAlive(existing.pid)) {
      tracked = existing;
      vlog(`control window already open (pid ${existing.pid})`);
      return false;
    }
    const url = `http://127.0.0.1:${port}/`;
    const browser = findBrowser();
    if (!browser) return openDefaultBrowser(url);
    let child;
    try {
      if (browser.engine === "gecko") {
        const profile = geckoProfileDir(browser.key);
        prepareGeckoProfile(profile);
        child = spawnFn(browser.path, [
          "--new-instance",
          "--profile",
          profile,
          "--new-window",
          url,
          "--width",
          String(WINDOW_WIDTH),
          "--height",
          String(WINDOW_HEIGHT)
        ], { detached: true, stdio: "ignore" });
      } else {
        try {
          fsImpl.mkdirSync(chromiumProfileDir(), { recursive: true });
        } catch {
        }
        child = spawnFn(browser.path, [
          `--app=${url}`,
          `--user-data-dir=${chromiumProfileDir()}`,
          `--window-size=${WINDOW_SIZE}`,
          "--no-first-run",
          "--no-default-browser-check",
          "--disable-sync"
        ], { detached: true, stdio: "ignore" });
      }
      if (!child || !Number.isInteger(child.pid)) return false;
      child.on?.("error", () => {
      });
      child.unref?.();
    } catch (err) {
      log("could not open control window:", errorMessage(err));
      return false;
    }
    tracked = { pid: child.pid, port, exe: browser.path };
    writeState(tracked);
    log(`control window opened -> ${url} (${path.basename(browser.path)}, ${browser.engine}, pid ${child.pid})`);
    return true;
  }
  function close() {
    const entry = tracked;
    tracked = null;
    if (!entry) return false;
    clearStateFor(entry.pid);
    if (!isAlive(entry.pid)) return false;
    try {
      killProcess(entry.pid);
      vlog(`closed control window (pid ${entry.pid})`);
      return true;
    } catch (err) {
      vlog("could not close control window:", errorMessage(err));
      return false;
    }
  }
  return {
    open,
    close,
    autoOpenEnabled,
    isOpen: () => !!(tracked && isAlive(tracked.pid)),
    getTracked: () => tracked ? { ...tracked } : null,
    findBrowser,
    findBrowserExe: () => {
      const found = findBrowser();
      return found ? found.path : null;
    }
  };
}
module.exports = {
  createControlWindow: createControlWindow,
  WINDOW_SIZE,
  WINDOW_WIDTH,
  WINDOW_HEIGHT,
  BROWSER_DEFS,
  processAlive,
  browserKeyForProgId,
  exeFromCommand,
  engineForExe
};
