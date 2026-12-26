var http = require("http");
var fs = require("fs");
var path = require("path");
var zlib = require("zlib");
var crypto = require("crypto");
var { WebSocketServer } = require("ws");
var WEB_MANIFEST = {
  name: "Bitgaram WebDeck",
  short_name: "WebDeck",
  description: "OpenDeck virtual stream deck",
  start_url: "/",
  scope: "/",
  display: "standalone",
  orientation: "any",
  background_color: "#07080b",
  theme_color: "#07080b",
  icons: [
    { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }
  ]
};
var WEB_SERVICE_WORKER = `'use strict';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) { event.waitUntil(self.clients.claim()); });
// No fetch handler: every request goes to the network exactly as before.
`;
function createPhoneTransport(deps) {
  const { clients, config } = deps;
  let server = null;
  let wss = null;
  let on = false;
  let starting = false;
  let heartbeatTimer = null;
  let lastError = null;
  let port = config.webPort;
  let counter = 0;
  let opChain = Promise.resolve();
  function queueOp(fn) {
    const run = opChain.then(fn, fn);
    opChain = run.then(
      () => void 0,
      () => void 0
    );
    return run;
  }
  function start(reason = "api") {
    return queueOp(() => doStart(reason));
  }
  function stop(reason = "api") {
    return queueOp(() => doStop(reason));
  }
  function toggle() {
    return queueOp(() => {
      if (on) return doStop("toggle");
      return doStart("toggle");
    });
  }
  async function doStart(reason) {
    if (on || deps.isShuttingDown()) return deps.getStatus();
    starting = true;
    lastError = null;
    deps.vlog(`starting phone web server (${reason})`);
    try {
      const bound = await bindServer();
      if (deps.isShuttingDown()) {
        try {
          bound.wss.close();
        } catch {
        }
        try {
          bound.server.closeAllConnections?.();
          bound.server.close();
        } catch {
        }
        starting = false;
        return deps.getStatus();
      }
      server = bound.server;
      wss = bound.wss;
      port = bound.port;
      on = true;
      starting = false;
      startHeartbeat();
      deps.registerActive();
      const urls = deps.getLocalIPv4s().map((ip) => `http://${ip}:${port}`);
      deps.log(`phone web server ON (${reason}) -> ${urls.length ? urls.join(", ") : `port ${port} (no LAN IPv4 found)`}`);
    } catch (err) {
      starting = false;
      on = false;
      server = null;
      wss = null;
      port = config.webPort;
      if (err && err.code === "EADDRINUSE") {
        lastError = `\uD3EC\uD2B8 ${config.webPort}\uBD80\uD130 \uB300\uCCB4 \uD3EC\uD2B8\uAE4C\uC9C0 \uBAA8\uB450 \uB2E4\uB978 \uD504\uB85C\uADF8\uB7A8\uC5D0\uC11C \uC0AC\uC6A9 \uC911\uC785\uB2C8\uB2E4.`;
      } else {
        lastError = `\uC6F9 \uC11C\uBC84\uB97C \uC2DC\uC791\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4: ${deps.errorMessage(err)}`;
      }
      deps.log("failed to start phone web server:", lastError);
    }
    return deps.getStatus();
  }
  async function doStop(reason) {
    lastError = null;
    const srv = server;
    const wsServer = wss;
    server = null;
    wss = null;
    on = false;
    starting = false;
    stopHeartbeat();
    if (!srv) return deps.getStatus();
    const list = Array.from(clients.keys());
    for (const ws of list) {
      try {
        ws.send(JSON.stringify({ type: "server-off" }));
      } catch {
      }
    }
    for (const ws of list) {
      try {
        ws.close(1001, "server-off");
      } catch {
        try {
          ws.terminate();
        } catch {
        }
      }
    }
    if (list.length > 0) {
      await new Promise((resolve) => {
        let pending = list.length;
        let finished = false;
        let timer = null;
        const finish = () => {
          if (finished) return;
          finished = true;
          if (timer) clearTimeout(timer);
          resolve();
        };
        const done = () => {
          pending -= 1;
          if (pending <= 0) finish();
        };
        list.forEach((ws) => {
          if (ws.readyState === 3) done();
          else ws.once("close", done);
        });
        if (!finished) {
          timer = setTimeout(() => {
            for (const ws of list) {
              try {
                ws.terminate();
              } catch {
              }
            }
            finish();
          }, 250);
        }
      });
    }
    deps.unregisterAll();
    for (const ws of Array.from(clients.keys())) clients.delete(ws);
    deps.resetSlots(false);
    try {
      wsServer?.close();
    } catch {
    }
    try {
      srv.closeAllConnections?.();
    } catch {
    }
    await new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(finish, 2e3);
      timer.unref?.();
      try {
        srv.close(finish);
      } catch {
        finish();
      }
    });
    deps.log(`phone web server OFF (${reason}); port ${port} closed`);
    return deps.getStatus();
  }
  async function bindServer() {
    let lastErr = null;
    for (let i = 0; i < 10; i++) {
      if (deps.isShuttingDown()) break;
      const candidate = config.webPort + i;
      if (candidate === config.controlPort()) continue;
      try {
        return await bindServerOnPort(candidate);
      } catch (err) {
        lastErr = err;
        if (!err || err.code !== "EADDRINUSE") break;
        deps.log(`phone web server port ${candidate} is in use; trying ${candidate + 1}`);
      }
    }
    throw lastErr || new Error("phone web server unavailable");
  }
  function bindServerOnPort(bindPort) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const srv = http.createServer(handleHttp);
      const wsServer = new WebSocketServer({ noServer: true, perMessageDeflate: false, maxPayload: 64 * 1024 });
      srv.headersTimeout = config.httpHeadersTimeoutMs;
      srv.requestTimeout = config.httpRequestTimeoutMs;
      srv.keepAliveTimeout = config.httpKeepAliveTimeoutMs;
      srv.maxConnections = 64;
      const listenTimer = setTimeout(() => {
        onError(Object.assign(new Error(`listen timeout on port ${bindPort}`), { code: "ETIMEDOUT" }));
      }, config.listenTimeoutMs);
      listenTimer.unref?.();
      srv.on("upgrade", (req, socket, head) => {
        let pathname = "";
        try {
          pathname = new URL(req.url, "http://localhost").pathname;
        } catch {
          pathname = "";
        }
        if (pathname !== "/ws") {
          try {
            socket.write("HTTP/1.1 404 Not Found\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
          } catch {
          }
          socket.destroy();
          return;
        }
        wsServer.handleUpgrade(req, socket, head, (ws) => wsServer.emit("connection", ws, req));
      });
      srv.on("clientError", (err, socket) => {
        try {
          socket.destroy();
        } catch {
        }
      });
      wsServer.on("connection", handleConnection);
      wsServer.on("error", (err) => deps.vlog("phone wss error:", deps.errorMessage(err)));
      const onError = (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(listenTimer);
        try {
          wsServer.close();
        } catch {
        }
        try {
          srv.close();
        } catch {
        }
        reject(err);
      };
      srv.once("error", onError);
      srv.listen({ port: bindPort, host: "0.0.0.0", exclusive: true }, () => {
        if (settled) return;
        settled = true;
        clearTimeout(listenTimer);
        srv.removeListener("error", onError);
        srv.on("error", (err) => deps.log("phone web server error:", deps.errorMessage(err)));
        resolve({ server: srv, wss: wsServer, port: bindPort });
      });
    });
  }
  function startHeartbeat() {
    stopHeartbeat();
    heartbeatTimer = setInterval(() => {
      for (const ws of Array.from(clients.keys())) {
        if (ws.bufferedAmount > config.clientMaxBufferedBytes) {
          deps.log(`phone client #${ws.client ? ws.client.id : "?"} fell behind (${ws.bufferedAmount} bytes); dropping`);
          try {
            ws.terminate();
          } catch {
          }
          continue;
        }
        if (ws.isAlive === false) {
          ws.missedPings = (ws.missedPings || 0) + 1;
          if (ws.missedPings >= config.heartbeatMissLimit) {
            deps.log("phone client stopped responding; dropping connection");
            try {
              ws.terminate();
            } catch {
            }
            continue;
          }
        } else {
          ws.missedPings = 0;
        }
        ws.isAlive = false;
        try {
          ws.ping();
        } catch {
        }
      }
    }, config.heartbeatMs);
    heartbeatTimer.unref?.();
  }
  function stopHeartbeat() {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  }
  function baseHeaders(extra) {
    return {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      ...extra
    };
  }
  function sendText(res, status, text, extra) {
    if (res.headersSent || res.writableEnded) return;
    const body = Buffer.from(text, "utf8");
    res.writeHead(status, baseHeaders({ "Content-Type": "text/plain; charset=utf-8", "Content-Length": body.length, ...extra }));
    res.end(body);
  }
  const assetCache = new Map();
  const BROTLI_QUALITY = 9;
  const GZIP_LEVEL = 9;
  const COMPRESS_MIN_BYTES = 1024;
  function encodeAsset(filePath, stats) {
    const raw = fs.readFileSync(filePath);
    const cached = { mtimeMs: stats.mtimeMs, size: stats.size, raw, gzip: null, br: null, etag: null };
    cached.etag = '"' + crypto.createHash("sha1").update(raw).digest("base64url").slice(0, 20) + '"';
    if (raw.length >= COMPRESS_MIN_BYTES) {
      try {
        cached.gzip = zlib.gzipSync(raw, { level: GZIP_LEVEL });
      } catch {
        cached.gzip = null;
      }
      try {
        cached.br = zlib.brotliCompressSync(raw, {
          params: { [zlib.constants.BROTLI_PARAM_QUALITY]: BROTLI_QUALITY }
        });
      } catch {
        cached.br = null;
      }
    }
    return cached;
  }
  function loadAsset(filePath) {
    let stats;
    try {
      stats = fs.statSync(filePath);
    } catch {
      assetCache.delete(filePath);
      return null;
    }
    const cached = assetCache.get(filePath);
    if (cached && cached.mtimeMs === stats.mtimeMs && cached.size === stats.size) return cached;
    try {
      const fresh = encodeAsset(filePath, stats);
      assetCache.set(filePath, fresh);
      return fresh;
    } catch {
      assetCache.delete(filePath);
      return null;
    }
  }
  function acceptedQuality(accept, coding) {
    const named = new RegExp(`(?:^|,)\\s*${coding}\\s*(?:;\\s*q=([0-9.]+))?\\s*(?:,|$)`);
    const explicit = named.exec(accept);
    if (explicit) return explicit[1] === void 0 ? 1 : Number(explicit[1]) || 0;
    const wildcard = /(?:^|,)\s*\*\s*(?:;\s*q=([0-9.]+))?\s*(?:,|$)/.exec(accept);
    if (wildcard) return wildcard[1] === void 0 ? 1 : Number(wildcard[1]) || 0;
    return 0;
  }
  function pickEncoding(req, asset) {
    if (!asset.gzip && !asset.br) return null;
    const accept = String(req.headers["accept-encoding"] || "").toLowerCase();
    const acceptsBr = asset.br && acceptedQuality(accept, "br") > 0;
    const acceptsGzip = asset.gzip && acceptedQuality(accept, "gzip") > 0;
    if (!acceptsBr && !acceptsGzip) return null;
    if (acceptsGzip && (!acceptsBr || asset.gzip.length <= asset.br.length)) {
      return { body: asset.gzip, encoding: "gzip" };
    }
    return { body: asset.br, encoding: "br" };
  }
  function sendAsset(req, res, filePath, contentType, headOnly, extra) {
    if (res.headersSent || res.writableEnded) return;
    const asset = loadAsset(filePath);
    if (!asset) {
      sendText(res, 404, "Not found", extra);
      return;
    }
    const headers = { "Content-Type": contentType, ETag: asset.etag, Vary: "Accept-Encoding" };
    const ifNoneMatch = req.headers["if-none-match"];
    if (ifNoneMatch) {
      const candidates = ifNoneMatch.split(",").map((s) => s.trim());
      if (candidates.includes(asset.etag) || candidates.includes("*")) {
        res.writeHead(304, baseHeaders(headers));
        res.end();
        return;
      }
    }
    const picked = pickEncoding(req, asset);
    const body = picked ? picked.body : asset.raw;
    if (picked) headers["Content-Encoding"] = picked.encoding;
    headers["Content-Length"] = body.length;
    res.writeHead(200, baseHeaders({ ...headers, ...extra }));
    res.end(headOnly ? void 0 : body);
  }
  function normalizeDeckCode(raw) {
    if (typeof raw !== "string") return "";
    let text = raw;
    try {
      text = decodeURIComponent(text);
    } catch {
    }
    return text.replace(/[\s-]+/g, "").toLowerCase();
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  }
  function renderEntryPage(error) {
    const errorBlock = error ? `<div class="err" id="err" role="alert">${escapeHtml(error)}</div>` : '<div class="err" id="err" role="alert" hidden></div>';
    return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark light">
<title>WebDeck</title>
<style>
  :root { color-scheme: dark light; }
  html, body { margin: 0; min-height: 100%; }
  body {
display: grid; place-items: center; padding: 24px; box-sizing: border-box;
background: #0b0d12; color: #e9edf5;
font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans KR", sans-serif;
  }
  @media (prefers-color-scheme: light) {
body { background: #eef1f6; color: #16202e; }
.card { background: #fff; border-color: rgba(15,23,42,.12); box-shadow: 0 18px 44px rgba(15,23,42,.12); }
.sub, .hint { color: #5d6b80; }
.code { background: #f4f6fa; border-color: rgba(15,23,42,.18); color: #16202e; }
.code::placeholder { color: #7a8698; }
  }
  .card {
width: 100%; max-width: 24rem; padding: 24px; border-radius: 18px; box-sizing: border-box; text-align: center;
border: 1px solid rgba(255,255,255,.1); background: #11141c;
box-shadow: 0 18px 50px rgba(0,0,0,.5);
  }
  .title { font-size: 17px; font-weight: 700; }
  .sub { margin-top: 8px; font-size: 13px; line-height: 1.55; color: #8b93a7; word-break: keep-all; }
  form { margin-top: 18px; display: grid; gap: 10px; }
  .code {
width: 100%; box-sizing: border-box; padding: 13px 14px; border-radius: 12px;
border: 1px solid rgba(255,255,255,.18); background: #0b0e15; color: #e9edf5;
font: 600 18px/1.2 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
letter-spacing: .12em; text-align: center; text-transform: lowercase;
  }
  .code::placeholder { color: #6b7488; letter-spacing: 0; font-weight: 500; font-size: 14px; text-transform: none; }
  .code:focus { outline: 2px solid #4f8bff; outline-offset: 2px; }
  .go {
border: 0; border-radius: 12px; padding: 13px 16px; cursor: pointer;
background: #2f6bff; color: #fff; font-family: inherit; font-size: 15px; font-weight: 700; line-height: 1.1;
  }
  .go:active { transform: translateY(1px); }
  .go:focus-visible { outline: 2px solid #9dbcff; outline-offset: 2px; }
  .err { margin-top: 12px; font-size: 13px; line-height: 1.45; color: #ff8a8a; }
  .err[hidden] { display: none; }
  .hint { margin-top: 12px; font-size: 12px; line-height: 1.5; color: #8b93a7; }
</style></head>
<body><div class="card">
  <div class="title">WebDeck \uC811\uC18D \uCF54\uB4DC</div>
  <div class="sub">PC\uC758 WebDeck \uC81C\uC5B4 \uD654\uBA74\uC5D0 \uD45C\uC2DC\uB41C <b>\uB371 \uC8FC\uC18C \uCF54\uB4DC</b> 8\uC790\uB9AC\uB97C \uC785\uB825\uD558\uC138\uC694.<br>QR\uC744 \uCC0D\uC5B4 \uB4E4\uC5B4\uAC00\uB3C4 \uB429\uB2C8\uB2E4.</div>
  <form method="post" action="/unlock" id="form" novalidate>
<input class="code" id="code" name="code" type="text" inputmode="text" autocomplete="off"
  autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="24"
  placeholder="\uB371 \uC8FC\uC18C \uCF54\uB4DC 8\uC790\uB9AC" aria-label="\uB371 \uC8FC\uC18C \uCF54\uB4DC" autofocus>
<button class="go" type="submit">\uC811\uC18D</button>
  </form>
  ${errorBlock}
  <div class="hint">\uCF54\uB4DC\uB294 \uC81C\uC5B4 \uD654\uBA74\uC5D0\uC11C \uD655\uC778\uD558\uAC70\uB098 \uBCF5\uC0AC\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.</div>
</div>
<script>
(function () {
  var form = document.getElementById('form');
  var input = document.getElementById('code');
  var err = document.getElementById('err');
  function norm(v) { return String(v || '').replace(/[\\s-]+/g, '').toLowerCase(); }
  form.addEventListener('submit', function (ev) {
var code = norm(input.value);
input.value = code;
if (!/^[a-z0-9]{8}$/.test(code)) {
  ev.preventDefault();
  err.textContent = code ? '\uB371 \uC8FC\uC18C \uCF54\uB4DC 8\uC790\uB9AC\uB97C \uC815\uD655\uD788 \uC785\uB825\uD574 \uC8FC\uC138\uC694.' : '\uB371 \uC8FC\uC18C \uCF54\uB4DC\uB97C \uC785\uB825\uD574 \uC8FC\uC138\uC694.';
  err.hidden = false;
  input.focus();
}
  });
  try { input.focus(); } catch (e) {}
})();
</script>
</body></html>`;
  }
  function sendEntryPage(res, options = {}) {
    if (res.headersSent || res.writableEnded) return;
    const body = Buffer.from(renderEntryPage(options.error || ""), "utf8");
    res.writeHead(options.status || 200, baseHeaders({ "Content-Type": "text/html; charset=utf-8", "Content-Length": body.length }));
    res.end(options.headOnly ? void 0 : body);
  }
  function readRequestBody(req, limit) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      let size = 0;
      let tooLarge = false;
      req.on("data", (chunk) => {
        if (tooLarge) return;
        size += chunk.length;
        if (size > limit) {
          tooLarge = true;
          chunks.length = 0;
          return;
        }
        chunks.push(chunk);
      });
      req.on("end", () => {
        if (tooLarge) reject(new Error("body too large"));
        else resolve(Buffer.concat(chunks).toString("utf8"));
      });
      req.on("error", reject);
      req.on("aborted", () => reject(new Error("request aborted")));
    });
  }
  function signIn(req, res) {
    if (deps.hasSession(req)) {
      res.writeHead(303, baseHeaders({ Location: "/" }));
      res.end();
      return;
    }
    const issued = deps.issueSession(req);
    res.writeHead(303, baseHeaders({ Location: "/", "Set-Cookie": issued.cookie }));
    res.end();
  }
  function handleUnlockPost(req, res, pathname) {
    if (pathname !== "/unlock") {
      req.resume();
      sendText(res, 405, "Method not allowed", { Allow: "GET, HEAD" });
      return;
    }
    readRequestBody(req, 2048).then((raw) => {
      let candidate = "";
      try {
        candidate = new URLSearchParams(raw).get("code") || "";
      } catch {
        candidate = "";
      }
      const code = normalizeDeckCode(candidate);
      if (!deps.checkDeckCode(code)) {
        sendEntryPage(res, {
          error: code ? "\uCF54\uB4DC\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uD655\uC778\uD574 \uC8FC\uC138\uC694." : "\uB371 \uC8FC\uC18C \uCF54\uB4DC\uB97C \uC785\uB825\uD574 \uC8FC\uC138\uC694."
        });
        return;
      }
      signIn(req, res);
    }).catch(() => {
      if (!res.headersSent && !res.writableEnded) sendText(res, 400, "Bad request");
    });
  }
  function handleHttp(req, res) {
    let pathname = "/";
    try {
      pathname = new URL(req.url, "http://localhost").pathname;
    } catch {
      sendText(res, 400, "Bad request");
      return;
    }
    const method = req.method || "GET";
    if (method === "POST") {
      handleUnlockPost(req, res, pathname);
      return;
    }
    if (method !== "GET" && method !== "HEAD") {
      sendText(res, 405, "Method not allowed", { Allow: "GET, HEAD, POST" });
      return;
    }
    const headOnly = method === "HEAD";
    if (pathname === "/d" || pathname.startsWith("/d/")) {
      const raw = pathname.length > 3 ? pathname.slice(3).replace(/\/+$/, "") : "";
      if (!deps.checkDeckCode(normalizeDeckCode(raw))) {
        sendText(res, 404, "Not found");
        return;
      }
      signIn(req, res);
      return;
    }
    if (pathname.length > 1 && pathname.indexOf("/", 1) < 0) {
      const code = normalizeDeckCode(pathname.slice(1));
      if (deps.checkDeckCode(code)) {
        signIn(req, res);
        return;
      }
    }
    const authed = deps.hasSession(req);
    if (pathname === "/" || pathname === "/index.html") {
      if (!authed) {
        sendEntryPage(res, { headOnly });
        return;
      }
      sendAsset(req, res, config.webIndex, "text/html; charset=utf-8", headOnly);
      return;
    }
    if (!authed) {
      sendText(res, 404, "Not found");
      return;
    }
    if (pathname === "/manifest.webmanifest") {
      const body = Buffer.from(JSON.stringify(WEB_MANIFEST));
      res.writeHead(200, baseHeaders({ "Content-Type": "application/manifest+json; charset=utf-8", "Content-Length": body.length }));
      res.end(headOnly ? void 0 : body);
      return;
    }
    if (pathname === "/icon.svg") {
      sendAsset(req, res, config.appIcon, "image/svg+xml", headOnly);
      return;
    }
    if (pathname === "/icon-192.png" || pathname === "/icon-512.png" || pathname === "/apple-touch-icon.png") {
      sendAsset(req, res, path.join(config.webDir, pathname.slice(1)), "image/png", headOnly);
      return;
    }
    if (pathname === "/sw.js") {
      if (headOnly) {
        res.writeHead(200, baseHeaders({ "Content-Type": "text/javascript; charset=utf-8" }));
        res.end();
        return;
      }
      const body = Buffer.from(WEB_SERVICE_WORKER, "utf8");
      res.writeHead(200, baseHeaders({
        "Content-Type": "text/javascript; charset=utf-8",
        "Content-Length": body.length,
        "Service-Worker-Allowed": "/"
      }));
      res.end(body);
      return;
    }
    if (pathname === "/favicon.ico") {
      res.writeHead(204, baseHeaders());
      res.end();
      return;
    }
    sendText(res, 404, "Not found");
  }
  function handleConnection(ws, req) {
    if (!on || deps.isShuttingDown()) {
      try {
        ws.close(1001, "server-off");
      } catch {
      }
      return;
    }
    if (!deps.hasSession(req)) {
      try {
        ws.close(4401, "unauthorized");
      } catch {
      }
      return;
    }
    const client = {
      id: ++counter,
      ip: deps.normalizeIp(req.socket.remoteAddress),
      since: Date.now(),
      // Ties the socket to the cookie session so "disconnect this device" can
      // close exactly that phone's socket instead of every phone.
      sessionId: typeof deps.getSessionId === "function" ? deps.getSessionId(req) : null
    };
    ws.isAlive = true;
    ws.missedPings = 0;
    ws.client = client;
    ws.pressedKeys = new Map();
    ws.rateWindowStart = Date.now();
    ws.rateCount = 0;
    clients.set(ws, client);
    deps.log(`phone connected (#${client.id}, ${client.ip}); clients=${clients.size}`);
    ws.on("pong", () => {
      ws.isAlive = true;
    });
    ws.on("message", (data, isBinary) => {
      ws.isAlive = true;
      if (isBinary) return;
      const now = Date.now();
      if (now - ws.rateWindowStart >= config.clientRateWindowMs) {
        ws.rateWindowStart = now;
        ws.rateCount = 0;
      }
      ws.rateCount += 1;
      if (ws.rateCount > config.clientRateLimit) {
        if (ws.rateCount === config.clientRateLimit + 1) {
          deps.log(`phone #${client.id} is sending too many messages; throttling`);
        }
        return;
      }
      let msg;
      try {
        msg = JSON.parse(data.toString("utf8"));
      } catch {
        return;
      }
      if (!msg || typeof msg !== "object") return;
      switch (msg.type) {
        case "keyDown":
        case "keyUp": {
          const position = deps.toPosition(msg.position);
          if (position === null) return;
          if (msg.type === "keyDown") {
            const device = deps.getActiveDeviceId();
            deps.sendToOpenDeck({ event: "keyDown", payload: { device: device, position } });
            ws.pressedKeys.set(position, device);
            break;
          }
          const pressedDevice = ws.pressedKeys.get(position);
          const device = pressedDevice || deps.getActiveDeviceId();
          deps.sendToOpenDeck({ event: "keyUp", payload: { device, position } });
          ws.pressedKeys.delete(position);
          break;
        }
        case "resize":
        case "keyScale":
        case "swapKeys":
        case "setLabel":
        case "switchPage":
        case "createPage":
        case "renamePage":
        case "movePage":
        case "duplicatePage":
        case "deletePage":
        case "resetAll": {
          deps.handleLayoutMessage(msg, client);
          break;
        }
        case "disconnect": {
          deps.log(`phone #${client.id} requested disconnect`);
          releasePressedKeys(ws);
          clients.delete(ws);
          try {
            ws.close(1e3, "client-disconnect");
          } catch {
            try {
              ws.terminate();
            } catch {
            }
          }
          break;
        }
        case "shutdownServer": {
          deps.log(`phone #${client.id} requested server shutdown`);
          try {
            deps.sendToClient(ws, { type: "shutting-down", scope: "server" });
          } catch {
          }
          releasePressedKeys(ws);
          setTimeout(() => {
            stop("phone-request").catch((err) => deps.log("server shutdown failed:", deps.errorMessage(err))).finally(() => {
              if (typeof deps.shutdownPlugin === "function") {
                deps.shutdownPlugin("phone-request").catch?.((err) => {
                  deps.log("plugin shutdown failed:", deps.errorMessage(err));
                });
              }
            });
          }, 60);
          break;
        }
        case "hello": {
          deps.sendToClient(ws, deps.buildStateMessage());
          break;
        }
        case "ping": {
          deps.sendToClient(ws, { type: "pong", t: Date.now() });
          break;
        }
        default:
          break;
      }
    });
    ws.on("close", () => handleDisconnect(ws));
    ws.on("error", (err) => deps.vlog(`phone socket error (#${client.id}):`, deps.errorMessage(err)));
    deps.registerActive();
    deps.sendToClient(ws, deps.buildStateMessage());
  }
  function releasePressedKeys(ws) {
    if (!ws || !ws.pressedKeys || ws.pressedKeys.size === 0) return;
    for (const [position, device] of ws.pressedKeys) {
      if (!device || !Number.isInteger(position)) continue;
      deps.sendToOpenDeck({ event: "keyUp", payload: { device, position } });
    }
    ws.pressedKeys.clear();
  }
  function handleDisconnect(ws) {
    const removed = clients.delete(ws);
    if (!removed) return;
    const id = ws.client ? ws.client.id : "?";
    releasePressedKeys(ws);
    deps.log(`phone disconnected (#${id}); clients=${clients.size}`);
  }
  return {
    start,
    stop,
    toggle,
    isServerOn: () => on,
    isStarting: () => starting,
    getPort: () => port,
    getLastError: () => lastError,
    stopHeartbeat,
    clientCount: () => clients.size
  };
}
module.exports = { createPhoneTransport: createPhoneTransport };
