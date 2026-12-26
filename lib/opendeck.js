var { WebSocket: WebSocket } = require("ws");
var { log: log, vlog: vlog, errorMessage: errorMessage } = require("./platform");
function createOpenDeckAdapter(deps) {
  let ws = null;
  let ready = false;
  let closed = false;
  let retryTimer = null;
  const registered = new Set();
  let deviceRegistered = false;
  function send(message) {
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    try {
      ws.send(JSON.stringify(message));
      return true;
    } catch (err) {
      log("failed to send to OpenDeck:", errorMessage(err));
      return false;
    }
  }
  function registrationPayload(page) {
    const target = page && page.deviceId ? page : deps.getActivePage();
    if (!target) return null;
    return {
      id: target.deviceId,
      name: `${deps.deviceName} \xB7 ${target.name}`,
      rows: target.rows,
      columns: target.columns,
      encoders: 0,
      type: 0
    };
  }
  function registerPage(page) {
    if (!page || !page.deviceId || !ready) return false;
    if (!deps.isServerOn()) return false;
    deps.prepareDevice(page);
    if (registered.has(page.deviceId)) return false;
    const payload = registrationPayload(page);
    if (!payload) return false;
    if (!send({ event: "registerDevice", payload })) return false;
    registered.add(page.deviceId);
    if (page.deviceId === deps.getActivePage()?.deviceId) deviceRegistered = true;
    vlog(`registerDevice -> ${page.deviceId} "${page.name}" (${page.columns}x${page.rows}, ${page.rows * page.columns} keys)`);
    return true;
  }
  function registerActive() {
    if (!ready || !deps.isServerOn()) return;
    const active = deps.getActivePage();
    if (!active) return;
    const first = registerPage(active);
    for (const id of Array.from(registered)) {
      if (id !== active.deviceId) release(id);
    }
    deviceRegistered = registered.has(active.deviceId);
    if (first) {
      log(`registerDevice -> ${active.deviceId} "${active.name}" (${active.columns}x${active.rows}, ${active.rows * active.columns} keys)`);
    }
  }
  function release(deviceId) {
    registered.delete(deviceId);
    const active = deps.getActivePage();
    if (active && deviceId === active.deviceId) deviceRegistered = false;
    if (!ready) return;
    send({ event: "deregisterDevice", payload: deviceId });
  }
  function reregisterPage(page) {
    if (!page || !page.deviceId || !ready) return;
    if (!registered.has(page.deviceId)) return;
    release(page.deviceId);
    if (registerPage(page)) {
      vlog(`re-registerDevice -> ${page.deviceId} "${page.name}" (${page.columns}x${page.rows}, ${page.rows * page.columns} keys)`);
    }
  }
  function reregisterActive() {
    const active = deps.getActivePage();
    if (!active) return;
    reregisterPage(active);
    deviceRegistered = registered.has(active.deviceId);
    log(`re-registerDevice -> ${active.deviceId} "${active.name}" (${active.columns}x${active.rows}, ${active.rows * active.columns} keys)`);
  }
  function unregisterAll() {
    const ids = Array.from(registered);
    registered.clear();
    deviceRegistered = false;
    if (ids.length === 0) return;
    if (ready) for (const id of ids) send({ event: "deregisterDevice", payload: id });
    log(`deregisterDevice -> ${ids.join(", ")}`);
  }
  function unregisterPage(page) {
    if (!page || !page.deviceId) return;
    if (!registered.has(page.deviceId)) return;
    release(page.deviceId);
    vlog(`deregisterDevice -> ${page.deviceId} "${page.name}"`);
  }
  function scheduleRetry(attempt) {
    if (closed) return;
    const MAX_ATTEMPTS = 6;
    if (attempt >= MAX_ATTEMPTS) {
      log(`could not reach OpenDeck after ${MAX_ATTEMPTS} attempts; exiting`);
      deps.onUnreachable();
      return;
    }
    const delay = Math.min(8e3, 500 * Math.pow(2, attempt - 1));
    vlog(`OpenDeck retry ${attempt}/${MAX_ATTEMPTS} in ${delay}ms`);
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => connect(attempt + 1), delay);
    retryTimer.unref?.();
  }
  function connect(attempt = 1) {
    if (closed) return;
    const port = deps.port();
    vlog(`connecting to OpenDeck at ws://127.0.0.1:${port} (attempt ${attempt})`);
    let sock;
    try {
      sock = new WebSocket(`ws://127.0.0.1:${port}`, { perMessageDeflate: false });
    } catch (err) {
      log("failed to create OpenDeck socket:", errorMessage(err));
      scheduleRetry(attempt);
      return;
    }
    ws = sock;
    let opened = false;
    sock.on("open", () => {
      if (ws !== sock) return;
      opened = true;
      sock.send(JSON.stringify({ event: deps.registerEvent(), uuid: deps.pluginUUID() }));
      ready = true;
      log(`registered with OpenDeck (plugin=${deps.pluginUUID()})`);
      registerActive();
    });
    sock.on("message", (data, isBinary) => {
      if (isBinary) return;
      let event;
      try {
        event = JSON.parse(data.toString("utf8"));
      } catch {
        return;
      }
      if (event && typeof event === "object") deps.onEvent(event);
    });
    sock.on("error", (err) => {
      if (ws === sock) vlog("OpenDeck socket error:", errorMessage(err));
    });
    sock.on("close", () => {
      if (ws === sock) {
        ws = null;
        ready = false;
        deviceRegistered = false;
        registered.clear();
      }
      if (closed) return;
      if (!opened) {
        scheduleRetry(attempt);
        return;
      }
      log("OpenDeck connection closed; shutting down");
      deps.onClosed();
    });
  }
  function close() {
    closed = true;
    clearTimeout(retryTimer);
    retryTimer = null;
    const sock = ws;
    ws = null;
    ready = false;
    if (!sock) return;
    try {
      sock.close(1e3, "plugin-shutdown");
    } catch {
    }
  }
  return {
    send,
    connect,
    registerPage,
    registerActive,
    release,
    reregisterPage,
    reregisterActive,
    unregisterAll,
    unregisterPage,
    close,
    isReady: () => ready,
    isRegistered: (deviceId) => registered.has(deviceId),
    isDeviceRegistered: () => deviceRegistered,
    setDeviceRegistered: (value) => {
      deviceRegistered = !!value;
    },
    registeredCount: () => registered.size
  };
}
module.exports = { createOpenDeckAdapter: createOpenDeckAdapter };
