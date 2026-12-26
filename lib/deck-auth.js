var fs = require("fs");
var path = require("path");
var crypto = require("crypto");
var CODE_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
var CODE_LENGTH = 8;
var COOKIE_NAME = "wd_s";
var COOKIE_MAX_AGE_S = 365 * 24 * 60 * 60;
var PERSIST_DELAY_MS = 2e3;
var TOUCH_INTERVAL_MS = 60 * 1e3;
function randomCode() {
  const limit = Math.floor(256 / CODE_ALPHABET.length) * CODE_ALPHABET.length;
  let out = "";
  while (out.length < CODE_LENGTH) {
    const bytes = crypto.randomBytes(CODE_LENGTH * 2);
    for (let i = 0; i < bytes.length && out.length < CODE_LENGTH; i++) {
      if (bytes[i] >= limit) continue;
      out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    }
  }
  return out;
}
function isValidCode(value) {
  if (typeof value !== "string" || value.length !== CODE_LENGTH) return false;
  for (const ch of value) {
    if (!CODE_ALPHABET.includes(ch)) return false;
  }
  return true;
}
function sameCode(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}
function readCookie(header, name) {
  if (!header) return null;
  for (const part of String(header).split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() !== name) continue;
    const value = part.slice(eq + 1).trim();
    return value || null;
  }
  return null;
}
function createDeckAuth(deps) {
  const log = deps.log || (() => {
  });
  const file = path.join(deps.stateDir, "deck.json");
  let code = null;
  let sessions = new Map();
  let persistTimer = null;
  let dirty = false;
  function snapshot() {
    return {
      version: 1,
      code,
      sessions: Array.from(sessions.entries()).map(([id, s]) => [
        id,
        { createdAt: s.createdAt, lastSeenAt: s.lastSeenAt, ip: s.ip, ua: s.ua }
      ])
    };
  }
  function writeNow() {
    dirty = false;
    try {
      fs.mkdirSync(deps.stateDir, { recursive: true });
      const body = JSON.stringify(snapshot());
      const tmp = `${file}.${process.pid}.tmp`;
      fs.writeFileSync(tmp, body);
      fs.renameSync(tmp, file);
    } catch (err) {
      log("could not save deck state:", err && err.message ? err.message : String(err));
    }
  }
  function schedulePersist() {
    dirty = true;
    if (persistTimer) return;
    persistTimer = setTimeout(() => {
      persistTimer = null;
      if (dirty) writeNow();
    }, PERSIST_DELAY_MS);
    persistTimer.unref?.();
  }
  function flush() {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    if (dirty) writeNow();
  }
  function load() {
    let data = null;
    try {
      data = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch {
      data = null;
    }
    if (data && isValidCode(data.code)) {
      code = data.code;
    } else {
      code = randomCode();
      log(`deck address created: /d/${code}`);
    }
    if (data && Array.isArray(data.sessions)) {
      for (const entry of data.sessions) {
        if (!Array.isArray(entry) || entry.length !== 2) continue;
        const [id, s] = entry;
        if (typeof id !== "string" || !id || !s || typeof s !== "object") continue;
        sessions.set(id, {
          createdAt: Number(s.createdAt) || Date.now(),
          lastSeenAt: Number(s.lastSeenAt) || Date.now(),
          ip: typeof s.ip === "string" ? s.ip : "",
          ua: typeof s.ua === "string" ? s.ua : ""
        });
      }
    }
    writeNow();
  }
  load();
  function getCode() {
    return code;
  }
  function deckPath() {
    return `/d/${code}`;
  }
  function checkCode(candidate) {
    if (!code) return false;
    if (typeof candidate !== "string") return false;
    return sameCode(candidate, code);
  }
  function sessionIdFromRequest(req) {
    const id = readCookie(req.headers && req.headers.cookie, COOKIE_NAME);
    if (!id) return null;
    const session = sessions.get(id);
    if (!session) return null;
    const now = Date.now();
    if (now - session.lastSeenAt >= TOUCH_INTERVAL_MS) {
      session.lastSeenAt = now;
      schedulePersist();
    }
    return id;
  }
  function sessionFromRequest(req) {
    const id = sessionIdFromRequest(req);
    if (!id) return null;
    const s = sessions.get(id);
    return s ? { id, createdAt: s.createdAt, lastSeenAt: s.lastSeenAt, ip: s.ip, ua: s.ua } : null;
  }
  function issueSession(req) {
    const id = crypto.randomBytes(32).toString("hex");
    const now = Date.now();
    sessions.set(id, {
      createdAt: now,
      lastSeenAt: now,
      ip: deps.normalizeIp ? deps.normalizeIp(req.socket && req.socket.remoteAddress) : "",
      ua: String(req.headers && req.headers["user-agent"] || "").slice(0, 160)
    });
    schedulePersist();
    const cookie = `${COOKIE_NAME}=${id}; Path=/; Max-Age=${COOKIE_MAX_AGE_S}; HttpOnly; SameSite=Lax`;
    return { id, cookie };
  }
  function listSessions() {
    return Array.from(sessions.entries()).map(([id, s]) => ({
      id,
      createdAt: s.createdAt,
      lastSeenAt: s.lastSeenAt,
      ip: s.ip,
      ua: s.ua
    })).sort((a, b) => b.lastSeenAt - a.lastSeenAt);
  }
  function revoke(id) {
    const removed = sessions.delete(id);
    if (removed) schedulePersist();
    return removed;
  }
  function revokeAll() {
    const count = sessions.size;
    sessions.clear();
    schedulePersist();
    return count;
  }
  function rotate() {
    code = randomCode();
    const kicked = sessions.size;
    sessions.clear();
    writeNow();
    log(`deck address replaced: /d/${code} (${kicked} device(s) disconnected)`);
    return { code, kicked };
  }
  return {
    getCode,
    deckPath,
    checkCode,
    sessionFromRequest,
    sessionIdFromRequest,
    issueSession,
    listSessions,
    revoke,
    revokeAll,
    rotate,
    flush
  };
}
module.exports = { createDeckAuth: createDeckAuth, COOKIE_NAME, isValidCode };
