var { execFile } = require("child_process");
var fs = require("fs");
var os = require("os");
var path = require("path");
var ADB_TIMEOUT_MS = 3500;
var USB_IFACE_RE = /usb|rndis|rmnet|ncm|ecm|android|tether|\uD14C\uB354\uB9C1|\uC720\uC120/i;
var NON_PHONE_RE = /vethernet|wsl|hyper-v|virtualbox|vbox|vmware|vmnet|docker|tailscale|zerotier|tun|tap|loopback|hamachi|radmin|npcap|teredo|bluetooth/i;
function adbBinaryName() {
  return process.platform === "win32" ? "adb.exe" : "adb";
}
function bundledAdbPath(rootDir) {
  if (!rootDir) return null;
  const osKey = process.platform === "win32" ? "win" : process.platform === "darwin" ? "darwin" : "linux";
  const p = path.join(rootDir, `${osKey}-${process.arch}`, "platform-tools", adbBinaryName());
  return fs.existsSync(p) ? p : null;
}
function systemAdbCandidates() {
  const out = [];
  const home = os.homedir();
  out.push("adb");
  if (process.platform === "win32") {
    if (process.env.ANDROID_HOME) out.push(`${process.env.ANDROID_HOME}\\platform-tools\\adb.exe`);
    if (process.env.ANDROID_SDK_ROOT) out.push(`${process.env.ANDROID_SDK_ROOT}\\platform-tools\\adb.exe`);
    if (process.env.LOCALAPPDATA) out.push(`${process.env.LOCALAPPDATA}\\Android\\Sdk\\platform-tools\\adb.exe`);
    out.push("C:\\adb\\adb.exe");
    out.push(`${home}\\AppData\\Local\\Android\\Sdk\\platform-tools\\adb.exe`);
  } else if (process.platform === "darwin") {
    out.push("/opt/homebrew/bin/adb");
    out.push("/usr/local/bin/adb");
    out.push(`${home}/Library/Android/sdk/platform-tools/adb`);
  } else {
    out.push("/usr/bin/adb");
    out.push("/usr/local/bin/adb");
    out.push(`${home}/Android/Sdk/platform-tools/adb`);
  }
  return out;
}
function run(file, args) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    try {
      execFile(file, args, { timeout: ADB_TIMEOUT_MS, windowsHide: true, maxBuffer: 64 * 1024 }, (err, stdout, stderr) => {
        done({
          ok: !err,
          out: String(stdout || ""),
          err: err ? String(stderr || err.message || "") : String(stderr || "")
        });
      });
    } catch (err) {
      done({ ok: false, out: "", err: String(err && err.message ? err.message : err) });
    }
  });
}
function createUsbBridge(deps) {
  const log = deps.log;
  let adbPath = null;
  let adbSource = null;
  let adbProbed = false;
  let busy = false;
  const opened = new Set();
  const stayApplied = new Set();
  const state = {
    adbAvailable: false,
    adbSource: null,
    devices: [],
    // serials currently reverse-mapped
    unauthorized: 0,
    // phones waiting at the "Allow USB debugging?" dialog
    reversePort: null,
    // port that adb reverse is forwarding, if any
    reverseError: null,
    stayOn: false,
    tetherIps: [],
    // addresses of USB-tether adapters on this machine
    checkedAt: 0
  };
  function usbInterfaceIps() {
    const ips = [];
    let ifaces;
    try {
      ifaces = deps.getIfaces();
    } catch {
      return ips;
    }
    for (const [name, addrs] of Object.entries(ifaces || {})) {
      const lower = String(name).toLowerCase();
      if (NON_PHONE_RE.test(lower)) continue;
      if (!USB_IFACE_RE.test(lower) && !USB_IFACE_RE.test(String(name))) continue;
      for (const addr of addrs || []) {
        const family = typeof addr.family === "string" ? addr.family : addr.family === 4 ? "IPv4" : "IPv6";
        if (family !== "IPv4" || addr.internal) continue;
        if (!addr.address || addr.address.startsWith("169.254.")) continue;
        if (!ips.includes(addr.address)) ips.push(addr.address);
      }
    }
    return ips;
  }
  async function resolveAdb() {
    if (adbProbed) return adbPath;
    adbProbed = true;
    const bundled = bundledAdbPath(deps.adbDir);
    if (bundled) {
      const res = await run(bundled, ["version"]);
      if (res.ok) {
        adbPath = bundled;
        adbSource = "bundled";
        return adbPath;
      }
      log("usb: bundled adb did not start; falling back to a system install");
    }
    for (const candidate of systemAdbCandidates()) {
      const res = await run(candidate, ["version"]);
      if (res.ok) {
        adbPath = candidate;
        adbSource = "system";
        return adbPath;
      }
    }
    return adbPath;
  }
  async function deviceList() {
    if (!adbPath) return { authorized: [], unauthorized: [] };
    const res = await run(adbPath, ["devices"]);
    if (!res.ok) return { authorized: [], unauthorized: [] };
    const authorized = [];
    const unauthorized = [];
    for (const line of res.out.split(/\r?\n/).slice(1)) {
      const trimmed = line.trim();
      if (!trimmed || /^List of devices/i.test(trimmed)) continue;
      const parts = trimmed.split(/\s+/);
      const serial = parts[0];
      const status = parts[1];
      if (!serial) continue;
      if (status === "device") authorized.push(serial);
      else if (status === "unauthorized") unauthorized.push(serial);
    }
    return { authorized, unauthorized };
  }
  async function applyReverse(port, serials) {
    if (serials.length === 0) {
      state.devices = [];
      state.reversePort = null;
      state.reverseError = "USB \uC5F0\uACB0\uB41C Android \uAE30\uAE30\uB97C \uCC3E\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.";
      return;
    }
    let okCount = 0;
    let lastErr = null;
    for (const serial of serials) {
      const res = await run(adbPath, ["-s", serial, "reverse", `tcp:${port}`, `tcp:${port}`]);
      if (res.ok) okCount++;
      else lastErr = res.err || "adb reverse failed";
    }
    state.devices = okCount > 0 ? serials : [];
    state.reversePort = okCount > 0 ? port : null;
    state.reverseError = okCount > 0 ? null : lastErr;
    if (okCount > 0) log(`usb: adb reverse tcp:${port} -> ${okCount}/${serials.length} device(s)`);
  }
  async function openOnPhone(serial, url) {
    if (!adbPath || !url) return false;
    try {
      await run(adbPath, ["-s", serial, "shell", "input", "keyevent", "KEYCODE_WAKEUP"]);
      const res = await run(adbPath, ["-s", serial, "shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", url]);
      if (!res.ok) {
        log("usb: could not open the deck on the phone:", res.err);
        return false;
      }
      log(`usb: deck opened on ${serial}`);
      return true;
    } catch (err) {
      log("usb: open failed:", err && err.message ? err.message : String(err));
      return false;
    }
  }
  async function applyStayOn(serial, on) {
    if (!adbPath) return false;
    const res = await run(adbPath, ["-s", serial, "shell", "svc", "power", "stayon", on ? "usb" : "false"]);
    return res.ok;
  }
  async function refresh(force) {
    if (busy) return getState();
    busy = true;
    try {
      if (!adbProbed || force && !adbPath) {
        adbProbed = false;
        await resolveAdb();
      }
      state.adbAvailable = !!adbPath;
      state.adbSource = adbSource;
      state.tetherIps = usbInterfaceIps();
      const port = deps.getPort();
      if (adbPath && port) {
        const list = await deviceList();
        state.unauthorized = list.unauthorized.length;
        const portChanged = state.reversePort !== null && state.reversePort !== port;
        if (portChanged) opened.clear();
        const changed = list.authorized.join(",") !== state.devices.join(",") || state.reversePort !== port;
        if (changed || force) await applyReverse(port, list.authorized);
        const openUrl = typeof deps.getOpenUrl === "function" ? deps.getOpenUrl() : null;
        if (!openUrl) {
          opened.clear();
        } else if (state.reversePort) {
          for (const serial of state.devices) {
            if (opened.has(serial)) continue;
            opened.add(serial);
            await openOnPhone(serial, openUrl);
          }
        }
        for (const serial of Array.from(opened)) {
          if (!state.devices.includes(serial)) opened.delete(serial);
        }
        if (state.stayOn) {
          for (const serial of state.devices) {
            if (stayApplied.has(serial)) continue;
            stayApplied.add(serial);
            applyStayOn(serial, true);
          }
        }
        for (const serial of Array.from(stayApplied)) {
          if (!state.devices.includes(serial)) stayApplied.delete(serial);
        }
      } else if (!adbPath) {
        state.devices = [];
        state.reversePort = null;
        state.unauthorized = 0;
        opened.clear();
        stayApplied.clear();
      }
      state.checkedAt = Date.now();
    } finally {
      busy = false;
    }
    return getState();
  }
  async function openDeck() {
    const url = typeof deps.getOpenUrl === "function" ? deps.getOpenUrl() : null;
    if (!adbPath || !url) return false;
    const list = await deviceList();
    let any = false;
    for (const serial of list.authorized) {
      const ok = await openOnPhone(serial, url);
      if (ok) any = true;
      opened.add(serial);
    }
    return any;
  }
  async function setStayOn(enabled) {
    state.stayOn = !!enabled;
    if (!adbPath) return false;
    const list = await deviceList();
    let any = false;
    for (const serial of list.authorized) {
      await applyStayOn(serial, state.stayOn);
      any = true;
      if (state.stayOn) stayApplied.add(serial);
      else stayApplied.delete(serial);
    }
    return any;
  }
  async function restoreStayOn() {
    if (!adbPath || stayApplied.size === 0) return;
    for (const serial of Array.from(stayApplied)) {
      await applyStayOn(serial, false);
    }
    stayApplied.clear();
    state.stayOn = false;
  }
  function getState() {
    return {
      adbAvailable: state.adbAvailable,
      adbSource: state.adbSource,
      devices: state.devices.slice(),
      unauthorized: state.unauthorized,
      reversePort: state.reversePort,
      reverseError: state.reverseError,
      stayOn: state.stayOn,
      tetherIps: state.tetherIps.slice(),
      checkedAt: state.checkedAt,
      // What the phone's browser should open. localhost works through adb
      // reverse; a tether address works over the USB network without adb.
      urls: (() => {
        const urls = [];
        if (state.reversePort) urls.push(`http://localhost:${state.reversePort}`);
        return urls;
      })()
    };
  }
  return {
    refresh,
    getState,
    openDeck,
    setStayOn,
    restoreStayOn,
    isAdbAvailable: () => state.adbAvailable
  };
}
module.exports = { createUsbBridge: createUsbBridge, bundledAdbPath };
