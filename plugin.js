var http = require("http");
var fs = require("fs");
var fsp = fs.promises;
var os = require("os");
var path = require("path");
var { WebSocket } = require("ws");
var { envPort, log, vlog, errorMessage, generateQrSvg, getLocalIPv4s } = require("./lib/platform");
var { createOpenDeckAdapter } = require("./lib/opendeck");
var { createPhoneTransport } = require("./lib/phone");
var { createUsbBridge } = require("./lib/usb");
var { createDeckAuth } = require("./lib/deck-auth");
var { createControlWindow } = require("./lib/control-window");
var PLUGIN_VERSION = "1.0.0";
var CONTROL_ACTION_UUID = "com.bitgaram.webdeck.control";
var DEVICE_ID = "bitgaram-webdeck-1";
var DEVICE_NAME = "Bitgaram WebDeck";
var DEFAULT_ROWS = 3;
var DEFAULT_COLUMNS = 5;
var MIN_ROWS = 1;
var MAX_ROWS = 8;
var MIN_COLUMNS = 1;
var MAX_COLUMNS = 8;
var MIN_KEY_SCALE = 50;
var MAX_KEY_SCALE = 200;
var KEY_SCALE_STEP = 10;
var LABEL_MAX_LENGTH = 24;
var WEB_PORT = envPort("WEBDECK_PORT", 3e3);
var CONTROL_PORT = envPort("WEBDECK_CONTROL_PORT", 3001);
var HEARTBEAT_MS = 5e3;
var HEARTBEAT_MISS_LIMIT = 3;
var CLIENT_RATE_WINDOW_MS = 1e3;
var CLIENT_RATE_LIMIT = 240;
var CLIENT_MAX_BUFFERED_BYTES = 2 * 1024 * 1024;
var ROOT = __dirname;
var STATE_DIR = (() => {
  const appData = process.env.APPDATA;
  if (appData) return path.join(appData, "BitgaramWebDeck");
  const home = process.env.HOME || os.homedir();
  return home ? path.join(home, ".config", "BitgaramWebDeck") : path.join(ROOT, ".webdeck-state");
})();
var INSTANCE_LOCK_FILE = path.join(STATE_DIR, "instance.lock");
var INSTANCE_LOCK_STALE_MS = 3e4;
var INSTANCE_LOCK_TICK_MS = 5e3;
var LISTEN_TIMEOUT_MS = 8e3;
var HTTP_HEADERS_TIMEOUT_MS = 2e4;
var HTTP_REQUEST_TIMEOUT_MS = 3e4;
var HTTP_KEEPALIVE_TIMEOUT_MS = 3e4;
var WEB_INDEX = path.join(ROOT, "web", "index.html");
var PI_INDEX = path.join(ROOT, "pi", "index.html");
var APP_ICON = path.join(ROOT, "icons", "app.svg");
var PLUGIN_ICON = path.join(ROOT, "icons", "plugin.svg");
var CONFIG_FILE = resolveConfigFile();
function resolveConfigFile() {
  const override = process.env.WEBDECK_CONFIG_FILE;
  if (typeof override === "string") {
const value = override.trim();
if (!value || value === "0" || /^(none|off|false)$/i.test(value)) return null;
return path.resolve(value);
  }
  return path.join(STATE_DIR, "layout.json");
}
var odPort = 0;
var odPluginUUID = "";
var odRegisterEvent = "registerPlugin";
var odInfo = null;
var shuttingDown = false;
var brightness = 100;
var LAYOUT_VERSION = 2;
var PAGE_NAME_MAX_LENGTH = 24;
var DEVICE_ID_PREFIX = "bitgaram-webdeck-";
var keyScale = 100;
var pages = [];
var activePageId = null;
var nextDeviceSeq = 1;
var activeDeviceId = DEVICE_ID;
var deviceRows = DEFAULT_ROWS;
var deviceColumns = DEFAULT_COLUMNS;
var slotCount = deviceRows * deviceColumns;
var keyOrder = identityOrder(slotCount);
var keyLabels = new Array(slotCount).fill(null);
var slotsByDevice = new Map();
var slots = makeEmptySlots();
buildInitialPages();
activatePageGlobals(pages[0]);
loadStoredConfig();
var phoneClients = new Map();
var controlServer = null;
var controlPort = CONTROL_PORT;
var controlWindow = createControlWindow({ env: process.env });
var qrCache = { url: null, svg: null };
function identityOrder(count) {
  const out = new Array(count);
  for (let i = 0; i < count; i++) out[i] = i;
  return out;
}
function parseLayoutInt(value, min, max) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}
function clampLayoutInt(value, min, max, fallback) {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}
function isValidOrder(order, count) {
  if (!Array.isArray(order) || order.length !== count) return false;
  const seen = new Uint8Array(count);
  for (const pos of order) {
if (!Number.isInteger(pos) || pos < 0 || pos >= count || seen[pos]) return false;
seen[pos] = 1;
  }
  return true;
}
function normalizeLabel(value) {
  if (typeof value !== "string") return null;
  const collapsed = value.replace(/\s+/g, " ").trim();
  if (!collapsed) return null;
  return Array.from(collapsed).slice(0, LABEL_MAX_LENGTH).join("");
}
function normalizeLabels(raw, count) {
  const out = new Array(count).fill(null);
  if (Array.isArray(raw)) {
for (let i = 0; i < count && i < raw.length; i++) out[i] = normalizeLabel(raw[i]);
  }
  return out;
}
function isValidKeyScale(value) {
  return Number.isInteger(value) && value >= MIN_KEY_SCALE && value <= MAX_KEY_SCALE && (value - MIN_KEY_SCALE) % KEY_SCALE_STEP === 0;
}
function layoutLimits() {
  return {
minRows: MIN_ROWS,
maxRows: MAX_ROWS,
minColumns: MIN_COLUMNS,
maxColumns: MAX_COLUMNS,
minScale: MIN_KEY_SCALE,
maxScale: MAX_KEY_SCALE,
scaleStep: KEY_SCALE_STEP,
labelMaxLength: LABEL_MAX_LENGTH,
nameMaxLength: PAGE_NAME_MAX_LENGTH
  };
}
function pageDeviceId(seq) {
  return DEVICE_ID_PREFIX + seq;
}
function normalizePageName(value, fallback) {
  if (typeof value !== "string") return fallback || null;
  const collapsed = value.replace(/\s+/g, " ").trim();
  if (!collapsed) return fallback || null;
  return Array.from(collapsed).slice(0, PAGE_NAME_MAX_LENGTH).join("");
}
var pageIdSeq = 0;
function makePageId() {
  let id;
  do {
pageIdSeq += 1;
id = "pg" + Date.now().toString(36) + pageIdSeq.toString(36);
  } while (findPage(id));
  return id;
}
function findPage(pageId) {
  if (typeof pageId !== "string") return null;
  return pages.find((p) => p.id === pageId) || null;
}
function getActivePage() {
  return findPage(activePageId) || pages[0] || null;
}
function pageSummaries() {
  return pages.map((p) => ({ id: p.id, name: p.name }));
}
function nextDefaultPageName() {
  const used = new Set(pages.map((p) => p.name));
  let n = 1;
  while (used.has("\uD398\uC774\uC9C0 " + n)) n += 1;
  return "\uD398\uC774\uC9C0 " + n;
}
function allocateDeviceId() {
  let seq = Math.max(1, nextDeviceSeq);
  let id = pageDeviceId(seq);
  while (pages.some((p) => p.deviceId === id)) {
seq += 1;
id = pageDeviceId(seq);
  }
  nextDeviceSeq = seq + 1;
  return id;
}
function buildInitialPages() {
  pages = [{
id: "p1",
name: "\uD398\uC774\uC9C0 1",
deviceId: DEVICE_ID,
rows: DEFAULT_ROWS,
columns: DEFAULT_COLUMNS,
order: identityOrder(DEFAULT_ROWS * DEFAULT_COLUMNS),
labels: new Array(DEFAULT_ROWS * DEFAULT_COLUMNS).fill(null)
  }];
  activePageId = "p1";
  nextDeviceSeq = 2;
}
function createPageRecord(opts) {
  const rows = clampLayoutInt(opts && opts.rows, MIN_ROWS, MAX_ROWS, DEFAULT_ROWS);
  const columns = clampLayoutInt(opts && opts.columns, MIN_COLUMNS, MAX_COLUMNS, DEFAULT_COLUMNS);
  const count = rows * columns;
  return {
id: makePageId(),
name: normalizePageName(opts && opts.name, nextDefaultPageName()),
deviceId: allocateDeviceId(),
rows,
columns,
order: identityOrder(count),
labels: new Array(count).fill(null)
  };
}
function activatePageGlobals(page) {
  if (!page) return;
  activePageId = page.id;
  activeDeviceId = page.deviceId;
  deviceRows = page.rows;
  deviceColumns = page.columns;
  slotCount = deviceRows * deviceColumns;
  keyOrder = page.order;
  keyLabels = page.labels;
  slots = ensureDeviceSlots(page);
}
function ensureDeviceSlots(page) {
  const count = page.rows * page.columns;
  let cached = slotsByDevice.get(page.deviceId);
  if (!Array.isArray(cached) || cached.length !== count) {
cached = Array.from({ length: count }, emptySlot);
slotsByDevice.set(page.deviceId, cached);
  }
  return cached;
}
function ensureDeviceCache(deviceId) {
  if (!deviceId || deviceId === activeDeviceId) return slots;
  const page = pages.find((p) => p.deviceId === deviceId);
  if (!page) return null;
  return ensureDeviceSlots(page);
}
function saveActivePageState() {
  const page = findPage(activePageId);
  if (!page) return;
  page.rows = deviceRows;
  page.columns = deviceColumns;
  page.order = keyOrder;
  page.labels = keyLabels;
  slotsByDevice.set(page.deviceId, slots);
}
function normalizePageList(rawPages, rawNextSeq) {
  const result = [];
  const usedIds = new Set();
  const usedDevices = new Set();
  let nextSeq = Number.isInteger(Number(rawNextSeq)) && Number(rawNextSeq) >= 1 ? Math.floor(Number(rawNextSeq)) : 1;
  if (Array.isArray(rawPages)) {
for (let i = 0; i < rawPages.length; i++) {
  const raw = rawPages[i];
  if (!raw || typeof raw !== "object") continue;
  let id = typeof raw.id === "string" && raw.id.trim() ? raw.id.trim().slice(0, 64) : "";
  if (!id || usedIds.has(id)) {
    let n = i + 1;
    do {
      id = "pg" + n;
      n += 1;
    } while (usedIds.has(id));
  }
  usedIds.add(id);
  const rows = clampLayoutInt(raw.rows, MIN_ROWS, MAX_ROWS, DEFAULT_ROWS);
  const columns = clampLayoutInt(raw.columns, MIN_COLUMNS, MAX_COLUMNS, DEFAULT_COLUMNS);
  const count = rows * columns;
  let deviceId = typeof raw.deviceId === "string" && raw.deviceId.startsWith(DEVICE_ID_PREFIX) ? raw.deviceId : "";
  if (deviceId && usedDevices.has(deviceId)) deviceId = "";
  if (deviceId) usedDevices.add(deviceId);
  const m = /^bitgaram-webdeck-(\d+)$/.exec(deviceId);
  if (m) nextSeq = Math.max(nextSeq, Number(m[1]) + 1);
  result.push({
    id,
    name: normalizePageName(raw.name, "\uD398\uC774\uC9C0"),
    deviceId,
    rows,
    columns,
    order: isValidOrder(raw.order, count) ? raw.order.slice() : identityOrder(count),
    labels: normalizeLabels(raw.labels, count)
  });
}
  }
  if (result.length === 0) {
let id = "p1";
let n = 1;
while (usedIds.has(id)) {
  n += 1;
  id = "p" + n;
}
result.unshift({
  id,
  name: "\uD398\uC774\uC9C0 1",
  deviceId: "",
  rows: DEFAULT_ROWS,
  columns: DEFAULT_COLUMNS,
  order: identityOrder(DEFAULT_ROWS * DEFAULT_COLUMNS),
  labels: new Array(DEFAULT_ROWS * DEFAULT_COLUMNS).fill(null)
});
  }
  for (const page of result) {
if (page.deviceId) continue;
let candidate;
do {
  candidate = pageDeviceId(nextSeq);
  nextSeq += 1;
} while (usedDevices.has(candidate));
page.deviceId = candidate;
usedDevices.add(candidate);
  }
  pages = result;
  activePageId = result[0].id;
  nextDeviceSeq = Math.max(nextSeq, 1);
  if (!findPage(activePageId)) {
activePageId = pages[0] ? pages[0].id : null;
  }
  for (const page of pages) {
const m = /^bitgaram-webdeck-(\d+)$/.exec(page.deviceId);
if (m) nextDeviceSeq = Math.max(nextDeviceSeq, Number(m[1]) + 1);
  }
  while (pages.some((p) => p.deviceId === pageDeviceId(nextDeviceSeq))) nextDeviceSeq += 1;
}
function loadStoredConfig() {
  if (!CONFIG_FILE) return;
  let raw;
  try {
raw = fs.readFileSync(CONFIG_FILE, "utf8");
  } catch {
return;
  }
  let data;
  try {
data = JSON.parse(raw);
  } catch {
log("ignoring unreadable layout config:", CONFIG_FILE);
return;
  }
  if (!data || typeof data !== "object") return;
  const scale = Number(data.keyScale);
  if (isValidKeyScale(scale)) keyScale = scale;
  if (Array.isArray(data.pages)) {
normalizePageList(data.pages, data.nextDeviceSeq);
const storedActive = typeof data.activePageId === "string" ? findPage(data.activePageId) : null;
const active = storedActive || pages[0];
if (!storedActive && data.activePageId) log(`saved active page "${data.activePageId}" not found; using "${active.name}"`);
activatePageGlobals(active);
log(`loaded layout config v2: ${pages.length} page(s), active "${active.name}" (${active.deviceId}, ${deviceColumns}x${deviceRows}), size ${keyScale}%`);
return;
  }
  const legacyRows = clampLayoutInt(data.rows, MIN_ROWS, MAX_ROWS, DEFAULT_ROWS);
  const legacyColumns = clampLayoutInt(data.columns, MIN_COLUMNS, MAX_COLUMNS, DEFAULT_COLUMNS);
  const count = legacyRows * legacyColumns;
  pages = [{
id: "p1",
name: "\uD398\uC774\uC9C0 1",
deviceId: DEVICE_ID,
rows: legacyRows,
columns: legacyColumns,
order: isValidOrder(data.order, count) ? data.order.slice() : identityOrder(count),
labels: normalizeLabels(data.labels, count)
  }];
  activePageId = "p1";
  nextDeviceSeq = 2;
  activatePageGlobals(pages[0]);
  log(`migrated layout config v1: ${deviceColumns}x${deviceRows}, ${slotCount} keys, size ${keyScale}%`);
}
function writeLayoutConfigNow() {
  if (!CONFIG_FILE) return true;
  try {
saveActivePageState();
fs.mkdirSync(path.dirname(CONFIG_FILE), { recursive: true });
const payload = {
  version: LAYOUT_VERSION,
  keyScale,
  activePageId,
  nextDeviceSeq,
  pages: pages.map((p) => ({
    id: p.id,
    name: p.name,
    deviceId: p.deviceId,
    rows: p.rows,
    columns: p.columns,
    order: p.order,
    labels: p.labels
  }))
};
const tmp = `${CONFIG_FILE}.${process.pid}.tmp`;
fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), "utf8");
fs.renameSync(tmp, CONFIG_FILE);
return true;
  } catch (err) {
vlog("could not save layout config:", errorMessage(err));
return false;
  }
}
var layoutSaveTimer = null;
var LAYOUT_SAVE_DELAY_MS = 250;
function persistLayoutConfig(options) {
  if (!CONFIG_FILE) return;
  const immediate = !!(options && options.immediate);
  saveActivePageState();
  if (immediate) {
flushLayoutConfig();
return;
  }
  if (layoutSaveTimer) return;
  layoutSaveTimer = setTimeout(() => {
layoutSaveTimer = null;
writeLayoutConfigNow();
  }, LAYOUT_SAVE_DELAY_MS);
  layoutSaveTimer.unref?.();
}
function flushLayoutConfig() {
  if (layoutSaveTimer) {
clearTimeout(layoutSaveTimer);
layoutSaveTimer = null;
  }
  writeLayoutConfigNow();
}
function emptySlot() {
  return { image: null, title: "", titleParameters: null, state: 0, actionUuid: null, exists: false };
}
function makeEmptySlots() {
  return Array.from({ length: slotCount }, emptySlot);
}
function toPosition(value) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isInteger(n) && n >= 0 && n < slotCount ? n : null;
}
function toPositionFor(deviceId, value) {
  if (!deviceId || deviceId === activeDeviceId) return toPosition(value);
  const page = pages.find((p) => p.deviceId === deviceId);
  const count = page ? page.rows * page.columns : (slotsByDevice.get(deviceId) || []).length;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isInteger(n) && n >= 0 && n < count ? n : null;
}
function columnsFor(deviceId) {
  if (deviceId && deviceId !== activeDeviceId) {
const page = pages.find((p) => p.deviceId === deviceId);
if (page) return page.columns;
  }
  return deviceColumns;
}
function nonEmptyString(value) {
  return typeof value === "string" && value.length > 0 ? value : null;
}
function normalizeIp(ip) {
  if (typeof ip !== "string") return "";
  return ip.startsWith("::ffff:") ? ip.slice(7) : ip;
}
var od = createOpenDeckAdapter({
  port: () => odPort,
  pluginUUID: () => odPluginUUID,
  registerEvent: () => odRegisterEvent,
  deviceName: DEVICE_NAME,
  isServerOn: () => phone.isServerOn(),
  getActivePage,
  prepareDevice: (page) => ensureDeviceSlots(page),
  onEvent: handleOpenDeckEvent,
  onClosed: () => shutdown("opendeck-closed", 0),
  onUnreachable: () => shutdown("opendeck-unreachable", 1)
});
function buildStateMessage() {
  saveActivePageState();
  return {
type: "state",
device: activeDeviceId,
activePageId,
pages: pageSummaries(),
rows: deviceRows,
columns: deviceColumns,
slots,
brightness,
keyScale,
order: keyOrder,
labels: keyLabels,
limits: layoutLimits()
  };
}
function buildLayoutMessage() {
  saveActivePageState();
  return {
type: "layout",
device: activeDeviceId,
activePageId,
pages: pageSummaries(),
rows: deviceRows,
columns: deviceColumns,
keyScale,
order: keyOrder,
labels: keyLabels,
limits: layoutLimits()
  };
}
function broadcastLayout() {
  broadcast(buildLayoutMessage());
}
function sendToClient(ws, message) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
ws.send(JSON.stringify(message));
  } catch {
  }
}
function broadcast(message) {
  if (phoneClients.size === 0) return;
  if (pendingSlotUpdates && message.type !== "slot" && message.type !== "slots") {
flushSlotUpdates();
  }
  let payload;
  try {
payload = JSON.stringify(message);
  } catch {
return;
  }
  for (const ws of phoneClients.keys()) {
if (ws.readyState !== WebSocket.OPEN) continue;
if (ws.bufferedAmount > CLIENT_MAX_BUFFERED_BYTES) {
  continue;
}
try {
  ws.send(payload);
} catch {
}
  }
}
function sameTitleParameters(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  for (const key in a) if (a[key] !== b[key]) return false;
  for (const key in b) if (!(key in a)) return false;
  return true;
}
var SLOT_BATCH_LIMIT = 64;
var pendingSlotUpdates = null;
var slotFlushScheduled = false;
var SLOT_FIELDS = ["image", "title", "titleParameters", "state", "actionUuid", "exists"];
function slotPatch(cur, next) {
  let patch = null;
  for (const field of SLOT_FIELDS) {
const a = cur ? cur[field] : void 0;
const b = next[field];
const same = field === "titleParameters" ? sameTitleParameters(a, b) : a === b;
if (same) continue;
if (!patch) patch = {};
patch[field] = b;
  }
  return patch;
}
function setSlot(position, next) {
  const patch = slotPatch(slots[position], next);
  if (!patch) return;
  slots[position] = next;
  queueSlotUpdate(position, patch);
}
function queueSlotUpdate(position, patch) {
  if (phoneClients.size === 0) return;
  if (!pendingSlotUpdates) pendingSlotUpdates = new Map();
  const existing = pendingSlotUpdates.get(position);
  pendingSlotUpdates.set(position, existing ? Object.assign(existing, patch) : patch);
  if (slotFlushScheduled) return;
  slotFlushScheduled = true;
  setImmediate(flushSlotUpdates);
}
function flushSlotUpdates() {
  slotFlushScheduled = false;
  const pending = pendingSlotUpdates;
  pendingSlotUpdates = null;
  if (!pending || pending.size === 0) return;
  if (pending.size === 1) {
const [position, patch] = pending.entries().next().value;
broadcast({ type: "slot", position, patch });
return;
  }
  const updates = [];
  for (const [position, patch] of pending) {
updates.push({ position, patch });
if (updates.length >= SLOT_BATCH_LIMIT) {
  broadcast({ type: "slots", updates });
  updates.length = 0;
}
  }
  if (updates.length > 0) broadcast({ type: "slots", updates });
}
function resetSlots(broadcastChange) {
  pendingSlotUpdates = null;
  slots = makeEmptySlots();
  slotsByDevice.set(activeDeviceId, slots);
  if (broadcastChange && phoneClients.size > 0) broadcast(buildStateMessage());
}
function applyResizeLayout(nextRows, nextColumns, reason) {
  saveActivePageState();
  const oldCount = slotCount;
  const nextCount = nextRows * nextColumns;
  deviceRows = nextRows;
  deviceColumns = nextColumns;
  slotCount = nextCount;
  let nextOrder = keyOrder.slice();
  if (nextCount > oldCount) {
for (let p = oldCount; p < nextCount; p++) nextOrder.push(p);
  } else if (nextCount < oldCount) {
nextOrder = nextOrder.filter((p) => p < nextCount);
  }
  keyOrder = isValidOrder(nextOrder, nextCount) ? nextOrder : identityOrder(nextCount);
  keyLabels = normalizeLabels(keyLabels.slice(0, nextCount), nextCount);
  slots = makeEmptySlots();
  slotsByDevice.set(activeDeviceId, slots);
  saveActivePageState();
  const active = getActivePage();
  log(`deck resized -> ${deviceColumns}x${deviceRows} (${slotCount} keys) on "${active ? active.name : activePageId}" via ${reason}`);
  persistLayoutConfig({ immediate: true });
  if (od.isReady()) od.reregisterActive();
  broadcast(buildStateMessage());
}
function resetLayoutAll(reason) {
  saveActivePageState();
  const wasRegistered = od.registeredCount() > 0;
  const staleDevices = pages.map((p) => ({ name: p.name, deviceId: p.deviceId }));
  for (const page of staleDevices) od.unregisterPage(page);
  od.unregisterAll();
  keyScale = 100;
  slotsByDevice.clear();
  pages = [{
id: "p1",
name: "\uD398\uC774\uC9C0 1",
deviceId: DEVICE_ID,
rows: DEFAULT_ROWS,
columns: DEFAULT_COLUMNS,
order: identityOrder(DEFAULT_ROWS * DEFAULT_COLUMNS),
labels: new Array(DEFAULT_ROWS * DEFAULT_COLUMNS).fill(null)
  }];
  activePageId = "p1";
  nextDeviceSeq = Math.max(nextDeviceSeq, 2);
  activatePageGlobals(pages[0]);
  log(`deck layout reset -> ${deviceColumns}x${deviceRows} (${slotCount} keys), single page, via ${reason}`);
  persistLayoutConfig({ immediate: true });
  if (wasRegistered) od.registerActive();
  broadcast(buildStateMessage());
}
function switchToPage(pageId, reason) {
  const next = findPage(pageId);
  if (!next) return false;
  if (next.id === activePageId) return false;
  saveActivePageState();
  activatePageGlobals(next);
  od.registerActive();
  log(`page switch -> "${next.name}" (${next.deviceId}) via ${reason}`);
  persistLayoutConfig({ immediate: true });
  broadcast(buildStateMessage());
  return true;
}
function createRootPage(name, reason) {
  saveActivePageState();
  const page = createPageRecord({
name,
rows: deviceRows,
columns: deviceColumns
  });
  pages.push(page);
  log(`page created -> "${page.name}" (${page.deviceId}) via ${reason}`);
  switchToPage(page.id, reason);
  return page;
}
function duplicatePage(pageId, reason) {
  const source = findPage(pageId);
  if (!source) return null;
  saveActivePageState();
  const clone = createPageRecord({
name: source.name + " \uBCF5\uC0AC",
rows: source.rows,
columns: source.columns
  });
  clone.order = isValidOrder(source.order, source.rows * source.columns) ? source.order.slice() : identityOrder(clone.rows * clone.columns);
  clone.labels = normalizeLabels(source.labels, clone.rows * clone.columns);
  pages.push(clone);
  log(`page duplicated -> "${clone.name}" (${clone.deviceId}) from "${source.name}" via ${reason}`);
  switchToPage(clone.id, reason);
  return clone;
}
function moveRootPage(pageId, targetIndex) {
  const from = pages.findIndex((p) => p.id === pageId);
  if (from < 0) return false;
  const to = Math.max(0, Math.min(pages.length - 1, targetIndex));
  if (to === from) return false;
  const [moved] = pages.splice(from, 1);
  pages.splice(to, 0, moved);
  persistLayoutConfig({ immediate: true });
  broadcastLayout();
  return true;
}
function renamePage(pageId, name) {
  const page = findPage(pageId);
  if (!page) return false;
  const nextName = normalizePageName(name, null);
  if (!nextName || nextName === page.name) return false;
  page.name = nextName;
  od.reregisterPage(page);
  persistLayoutConfig({ immediate: true });
  broadcastLayout();
  return true;
}
function deletePageById(pageId, reason) {
  const target = findPage(pageId);
  if (!target) return false;
  if (pages.length <= 1) return false;
  saveActivePageState();
  const deletingActive = target.id === activePageId;
  const wasActiveDevice = od.registeredCount() > 0;
  od.unregisterPage(target);
  slotsByDevice.delete(target.deviceId);
  pages = pages.filter((p) => p.id !== target.id);
  let replacement = null;
  if (deletingActive) {
replacement = pages[0] || null;
if (replacement) {
  activatePageGlobals(replacement);
  if (wasActiveDevice) od.registerActive();
}
  }
  log(`page deleted -> "${target.name}" (${target.deviceId})${deletingActive && replacement ? `; active -> "${replacement.name}"` : ""} via ${reason}`);
  persistLayoutConfig({ immediate: true });
  broadcast(buildStateMessage());
  return true;
}
function handlePhoneLayoutMessage(msg, client) {
  const reason = `phone #${client.id}`;
  switch (msg.type) {
case "resize": {
  const nextRows = parseLayoutInt(msg.rows, MIN_ROWS, MAX_ROWS);
  const nextColumns = parseLayoutInt(msg.columns, MIN_COLUMNS, MAX_COLUMNS);
  if (nextRows === null || nextColumns === null) return;
  if (nextRows === deviceRows && nextColumns === deviceColumns) return;
  applyResizeLayout(nextRows, nextColumns, reason);
  return;
}
case "keyScale": {
  const nextScale = parseLayoutInt(msg.keyScale, MIN_KEY_SCALE, MAX_KEY_SCALE);
  if (nextScale === null || !isValidKeyScale(nextScale) || nextScale === keyScale) return;
  keyScale = nextScale;
  persistLayoutConfig();
  broadcastLayout();
  return;
}
case "swapKeys": {
  const a = parseLayoutInt(msg.a, 0, Math.max(0, slotCount - 1));
  const b = parseLayoutInt(msg.b, 0, Math.max(0, slotCount - 1));
  if (a === null || b === null || a === b) return;
  const tmp = keyOrder[a];
  keyOrder[a] = keyOrder[b];
  keyOrder[b] = tmp;
  persistLayoutConfig();
  broadcastLayout();
  return;
}
case "setLabel": {
  const position = parseLayoutInt(msg.position, 0, Math.max(0, slotCount - 1));
  if (position === null) return;
  if (msg.label !== null && msg.label !== void 0 && typeof msg.label !== "string") return;
  const label = normalizeLabel(msg.label);
  if (keyLabels[position] === label) return;
  keyLabels[position] = label;
  persistLayoutConfig();
  broadcastLayout();
  return;
}
case "switchPage": {
  if (typeof msg.pageId !== "string") return;
  switchToPage(msg.pageId, reason);
  return;
}
case "createPage": {
  const name = typeof msg.name === "string" ? msg.name : void 0;
  createRootPage(name, reason);
  return;
}
case "renamePage": {
  if (typeof msg.pageId !== "string") return;
  if (typeof msg.name !== "string") return;
  renamePage(msg.pageId, msg.name);
  return;
}
case "movePage": {
  if (typeof msg.pageId !== "string") return;
  const target = parseLayoutInt(msg.index, 0, Math.max(0, pages.length - 1));
  if (target === null) return;
  moveRootPage(msg.pageId, target);
  return;
}
case "duplicatePage": {
  if (typeof msg.pageId !== "string") return;
  duplicatePage(msg.pageId, reason);
  return;
}
case "deletePage": {
  if (typeof msg.pageId !== "string") return;
  deletePageById(msg.pageId, reason);
  return;
}
case "resetAll": {
  resetLayoutAll(reason);
  return;
}
default:
  return;
  }
}
function resolveSlotTarget(ev, options = {}) {
  const ctx = ev.context;
  let position = null;
  let deviceId = typeof ev.device === "string" ? ev.device : null;
  if (ctx && typeof ctx === "object") {
if (Number(ctx.index) > 0) return null;
if (ctx.controller && ctx.controller !== "Keypad") return null;
if (ctx.device) deviceId = ctx.device;
position = toPositionFor(deviceId, ctx.position);
  } else if (typeof ctx === "string" && ctx.length > 0) {
const parts = ctx.split(".");
if (parts.length >= 5) {
  const index = Number(parts[parts.length - 1]);
  const controller = parts[parts.length - 3];
  if (index > 0) return null;
  if (controller !== "Keypad") return null;
  if (parts[0]) deviceId = parts[0];
  position = toPositionFor(deviceId, parts[parts.length - 2]);
}
  }
  if (deviceId && !od.isRegistered(deviceId)) return null;
  if (position === null && options.allowCoordinates && ev.payload && ev.payload.coordinates) {
const row = Number(ev.payload.coordinates.row);
const column = Number(ev.payload.coordinates.column);
const columns = columnsFor(deviceId);
if (Number.isInteger(row) && Number.isInteger(column) && row >= 0 && column >= 0 && column < columns) {
  position = toPositionFor(deviceId, row * columns + column);
}
  }
  if (position === null) return null;
  return { deviceId: deviceId || activeDeviceId, position };
}
function setSlotFor(deviceId, position, next) {
  if (deviceId === activeDeviceId) {
setSlot(position, next);
return;
  }
  let cached = slotsByDevice.get(deviceId);
  if (!Array.isArray(cached)) {
const page = pages.find((p) => p.deviceId === deviceId);
if (!page) return;
cached = ensureDeviceSlots(page);
  }
  if (position < 0 || position >= cached.length) return;
  cached[position] = next;
}
function handleOpenDeckEvent(ev) {
  switch (ev.event) {
case "setImage":
  onSetImage(ev);
  break;
case "setTitle":
  onSetTitle(ev);
  break;
case "titleParametersDidChange":
  onTitleParametersDidChange(ev);
  break;
case "setState":
  onSetState(ev);
  break;
case "willAppear":
  onWillAppear(ev);
  break;
case "willDisappear":
  onWillDisappear(ev);
  break;
case "setBrightness":
  onSetBrightness(ev);
  break;
case "keyUp":
  if (ev.action === CONTROL_ACTION_UUID && !(ev.payload && ev.payload.isInMultiAction)) {
    log("control action pressed");
    phone.toggle().catch((err) => log("control action toggle failed:", errorMessage(err)));
  }
  break;
case "deviceDidConnect":
  if (ev.device === activeDeviceId) log("OpenDeck confirmed virtual device connection");
  break;
default:
  vlog("event:", ev.event);
  break;
  }
}
function onSetImage(ev) {
  if (ev.context === void 0 && (ev.device !== void 0 || ev.position !== void 0)) {
const deviceId = typeof ev.device === "string" ? ev.device : activeDeviceId;
if (!od.isRegistered(deviceId)) return;
if (ev.controller && ev.controller !== "Keypad") return;
const deviceCache = ensureDeviceCache(deviceId);
const image = nonEmptyString(ev.image);
if (ev.position === null || ev.position === void 0) {
  if (!image) {
    if (deviceId === activeDeviceId) resetSlots(true);
    else if (Array.isArray(deviceCache)) deviceCache.fill(emptySlot());
  }
  return;
}
const position = toPositionFor(deviceId, ev.position);
if (position === null) return;
if (!image) {
  setSlotFor(deviceId, position, emptySlot());
  return;
}
const cur = Array.isArray(deviceCache) ? deviceCache[position] : null;
if (cur && cur.image === image) return;
setSlotFor(deviceId, position, { ...cur || emptySlot(), image: image, exists: true });
if (deviceId === activeDeviceId) vlog(`setImage slot ${position} (${Math.round(image.length / 1024)} KB)`);
return;
  }
  const target = resolveSlotTarget(ev);
  if (!target) return;
  const { deviceId, position } = target;
  const payload = ev.payload || {};
  const image = nonEmptyString(payload.image);
  const cur = deviceId === activeDeviceId ? slots[position] : (slotsByDevice.get(deviceId) || [])[position] || emptySlot();
  const next = { ...cur, image, exists: true };
  if (Number.isInteger(payload.state)) next.state = payload.state;
  if (typeof ev.action === "string") next.actionUuid = ev.action;
  setSlotFor(deviceId, position, next);
}
function onTitleParametersDidChange(ev) {
  const target = resolveSlotTarget(ev, { allowCoordinates: true });
  if (!target) return;
  const { deviceId, position } = target;
  const payload = ev.payload || {};
  const cur = deviceId === activeDeviceId ? slots[position] : (slotsByDevice.get(deviceId) || [])[position] || emptySlot();
  const next = {
...cur,
exists: true,
title: typeof payload.title === "string" ? payload.title : "",
titleParameters: payload.titleParameters && typeof payload.titleParameters === "object" ? payload.titleParameters : null
  };
  if (Number.isInteger(payload.state)) next.state = payload.state;
  if (typeof ev.action === "string") next.actionUuid = ev.action;
  setSlotFor(deviceId, position, next);
}
function onSetTitle(ev) {
  const target = resolveSlotTarget(ev);
  if (!target) return;
  const { deviceId, position } = target;
  const payload = ev.payload || {};
  const cur = deviceId === activeDeviceId ? slots[position] : (slotsByDevice.get(deviceId) || [])[position] || emptySlot();
  const next = { ...cur, exists: true, title: typeof payload.title === "string" ? payload.title : "" };
  if (payload.titleParameters && typeof payload.titleParameters === "object") next.titleParameters = payload.titleParameters;
  if (Number.isInteger(payload.state)) next.state = payload.state;
  if (typeof ev.action === "string") next.actionUuid = ev.action;
  setSlotFor(deviceId, position, next);
}
function onSetState(ev) {
  const target = resolveSlotTarget(ev);
  if (!target) return;
  const { deviceId, position } = target;
  const state = ev.payload && Number.isInteger(ev.payload.state) ? ev.payload.state : 0;
  const cur = deviceId === activeDeviceId ? slots[position] : (slotsByDevice.get(deviceId) || [])[position] || emptySlot();
  const next = { ...cur, state };
  if (typeof ev.action === "string") next.actionUuid = ev.action;
  setSlotFor(deviceId, position, next);
}
function onWillAppear(ev) {
  const target = resolveSlotTarget(ev);
  if (!target) return;
  const { deviceId, position } = target;
  const cur = deviceId === activeDeviceId ? slots[position] : (slotsByDevice.get(deviceId) || [])[position] || emptySlot();
  const action = typeof ev.action === "string" ? ev.action : null;
  const switched = action !== null && cur.actionUuid !== null && cur.actionUuid !== action;
  const next = {
...switched ? emptySlot() : cur,
exists: true,
actionUuid: action || cur.actionUuid
  };
  if (ev.payload && Number.isInteger(ev.payload.state)) next.state = ev.payload.state;
  setSlotFor(deviceId, position, next);
}
function onWillDisappear(ev) {
  const target = resolveSlotTarget(ev);
  if (!target) return;
  setSlotFor(target.deviceId, target.position, emptySlot());
}
function onSetBrightness(ev) {
  if (ev.device && ev.device !== activeDeviceId) return;
  const value = Number(ev.brightness);
  if (!Number.isFinite(value)) return;
  brightness = Math.max(0, Math.min(100, Math.round(value)));
  broadcast({ type: "brightness", brightness });
}
var deckAuth = createDeckAuth({
  log,
  stateDir: STATE_DIR,
  normalizeIp
});
var phone = createPhoneTransport({
  clients: phoneClients,
  config: {
webPort: WEB_PORT,
controlPort: () => controlPort,
webIndex: WEB_INDEX,
appIcon: APP_ICON,
webDir: path.join(ROOT, "web"),
heartbeatMs: HEARTBEAT_MS,
heartbeatMissLimit: HEARTBEAT_MISS_LIMIT,
clientRateWindowMs: CLIENT_RATE_WINDOW_MS,
clientRateLimit: CLIENT_RATE_LIMIT,
clientMaxBufferedBytes: CLIENT_MAX_BUFFERED_BYTES,
listenTimeoutMs: LISTEN_TIMEOUT_MS,
httpHeadersTimeoutMs: HTTP_HEADERS_TIMEOUT_MS,
httpRequestTimeoutMs: HTTP_REQUEST_TIMEOUT_MS,
httpKeepAliveTimeoutMs: HTTP_KEEPALIVE_TIMEOUT_MS
  },
  isShuttingDown: () => shuttingDown,
  getActiveDeviceId: () => activeDeviceId,
  toPosition,
  normalizeIp,
  buildStateMessage,
  sendToClient,
  handleLayoutMessage: handlePhoneLayoutMessage,
  resetSlots,
  getStatus,
  registerActive: () => od.registerActive(),
  sendToOpenDeck: (msg) => od.send(msg),
  unregisterAll: () => od.unregisterAll(),
  // Phone "PC 서버 끄기" asks the whole plugin to exit, which ends WebDeck.exe
  // (the launcher waits on this process) and closes the control page.
  shutdownPlugin: (reason) => shutdown(reason || "phone-request"),
  // Deck address gate. The phone page is served only to a device that arrived
  // through /d/<code> (or already holds the cookie it issued).
  checkDeckCode: (code) => deckAuth.checkCode(code),
  issueSession: (req) => deckAuth.issueSession(req),
  hasSession: (req) => !!deckAuth.sessionFromRequest(req),
  getSessionId: (req) => {
const s = deckAuth.sessionFromRequest(req);
return s ? s.id : null;
  },
  getLocalIPv4s,
  log,
  vlog,
  errorMessage
});
var usbBridge = createUsbBridge({
  log,
  getPort: () => phone.getPort(),
  getIfaces: () => os.networkInterfaces(),
  adbDir: path.join(ROOT, "runtime", "adb"),
  // URL the phone's browser should open. Only while the phone server is on, so
  // plugging a cable into a stopped deck never lands on a dead page.
  getOpenUrl: () => {
if (!phone.isServerOn()) return null;
return `http://localhost:${phone.getPort()}${deckAuth.deckPath()}`;
  }
});
function closePhoneClients(sessionId, reason) {
  const list = Array.from(phoneClients.entries());
  for (const [ws, client] of list) {
if (sessionId && client.sessionId !== sessionId) continue;
try {
  ws.send(JSON.stringify({ type: "revoked" }));
} catch {
}
try {
  ws.close(4401, reason || "revoked");
} catch {
  try {
    ws.terminate();
  } catch {
  }
}
  }
}
var usbTimer = null;
var USB_REFRESH_MS = 1500;
function startUsbWatch() {
  if (usbTimer) return;
  usbTimer = setInterval(() => {
usbBridge.refresh(false).catch((err) => log("usb refresh failed:", errorMessage(err)));
  }, USB_REFRESH_MS);
  usbTimer.unref?.();
  usbBridge.refresh(true).catch((err) => log("usb refresh failed:", errorMessage(err)));
}
function stopUsbWatch() {
  if (usbTimer) {
clearInterval(usbTimer);
usbTimer = null;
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
function sendJson(res, status, obj, extra) {
  if (res.headersSent || res.writableEnded) return;
  const body = Buffer.from(JSON.stringify(obj), "utf8");
  res.writeHead(status, baseHeaders({ "Content-Type": "application/json; charset=utf-8", "Content-Length": body.length, ...extra }));
  res.end(body);
}
async function sendFile(res, filePath, contentType, headOnly, extra) {
  if (res.headersSent || res.writableEnded) return;
  let data;
  try {
data = await fsp.readFile(filePath);
  } catch {
sendJson(res, 404, { ok: false, error: "not found" }, extra);
return;
  }
  if (res.headersSent || res.writableEnded) return;
  res.writeHead(200, baseHeaders({ "Content-Type": contentType, "Content-Length": data.length, ...extra }));
  res.end(headOnly ? void 0 : data);
}
function getStatus() {
  const ips = getLocalIPv4s();
  const port = phone.getPort();
  const deckPath = deckAuth.deckPath();
  const urls = ips.map((ip) => `http://${ip}:${port}${deckPath}`);
  const url = urls[0] || null;
  let qrSvg = null;
  if (url) {
if (qrCache.url !== url) {
  try {
    qrCache = { url, svg: generateQrSvg(url) };
  } catch (err) {
    log("QR generation failed:", errorMessage(err));
    qrCache = { url, svg: null };
  }
}
qrSvg = qrCache.svg;
  }
  return {
ok: !phone.getLastError(),
name: DEVICE_NAME,
version: PLUGIN_VERSION,
serverOn: phone.isServerOn(),
starting: phone.isStarting(),
clients: phoneClients.size,
deviceRegistered: od.isDeviceRegistered(),
opendeckConnected: od.isReady(),
rows: deviceRows,
columns: deviceColumns,
keyScale,
activePageId,
pages: pageSummaries(),
deviceId: activeDeviceId,
port: phone.getPort(),
preferredPort: WEB_PORT,
controlPort,
ips,
url,
urls,
// The address itself, so the control page can show it and offer "copy" and
// "new address" without ever needing to parse it back out of a URL.
deckCode: deckAuth.getCode(),
deckPath,
plainUrls: ips.map((ip) => `http://${ip}:${port}`),
sessions: deckAuth.listSessions(),
qrSvg,
usb: getUsbStatus(),
brightness,
lastError: phone.getLastError()
  };
}
function getUsbStatus() {
  const usb = usbBridge.getState();
  const deckPath = deckAuth.deckPath();
  const tetherUrls = usb.tetherIps.map((ip) => `http://${ip}:${phone.getPort()}${deckPath}`);
  const localhostUrls = usb.urls.map((u) => u + deckPath);
  return {
adbAvailable: usb.adbAvailable,
adbSource: usb.adbSource,
devices: usb.devices.length,
unauthorized: usb.unauthorized,
serials: usb.devices,
reversePort: usb.reversePort,
reverseError: usb.reverseError,
stayOn: usb.stayOn,
tetherIps: usb.tetherIps,
localhostUrls,
tetherUrls,
active: !!(usb.reversePort || tetherUrls.length),
checkedAt: usb.checkedAt
  };
}
function isLoopbackHost(hostHeader) {
  return /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(String(hostHeader || ""));
}
function isAllowedOrigin(origin) {
  if (!origin) return true;
  return /^(https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?|tauri:\/\/localhost|https?:\/\/tauri\.localhost)$/i.test(origin);
}
async function handleControlHttp(req, res) {
  if (!isLoopbackHost(req.headers.host)) {
sendJson(res, 403, { ok: false, error: "forbidden host" });
return;
  }
  const origin = req.headers.origin;
  if (!isAllowedOrigin(origin)) {
sendJson(res, 403, { ok: false, error: "forbidden origin" });
return;
  }
  const cors = origin ? {
"Access-Control-Allow-Origin": origin,
Vary: "Origin",
"Access-Control-Allow-Methods": "GET, POST, OPTIONS",
"Access-Control-Allow-Headers": "Content-Type",
"Access-Control-Allow-Private-Network": "true"
  } : {};
  let pathname = "/";
  try {
pathname = new URL(req.url, "http://127.0.0.1").pathname;
  } catch {
sendJson(res, 400, { ok: false, error: "bad request" }, cors);
return;
  }
  const method = req.method || "GET";
  if (method === "OPTIONS") {
res.writeHead(204, baseHeaders({ ...cors, "Access-Control-Max-Age": "600" }));
res.end();
return;
  }
  if (method === "GET" || method === "HEAD") {
if (pathname === "/" || pathname === "/index.html") {
  await sendFile(res, PI_INDEX, "text/html; charset=utf-8", method === "HEAD", cors);
  return;
}
if (pathname === "/api/status") {
  if (method === "HEAD") {
    res.writeHead(200, baseHeaders({ "Content-Type": "application/json; charset=utf-8", ...cors }));
    res.end();
  } else {
    sendJson(res, 200, getStatus(), cors);
  }
  return;
}
if (pathname === "/favicon.ico") {
  await sendFile(res, PLUGIN_ICON, "image/svg+xml", method === "HEAD", cors);
  return;
}
sendJson(res, 404, { ok: false, error: "not found" }, cors);
return;
  }
  if (method === "POST") {
req.resume();
if (pathname === "/api/server/on") {
  const status = await phone.start("api");
  sendJson(res, 200, status, cors);
  return;
}
if (pathname === "/api/server/off") {
  const status = await phone.stop("api");
  sendJson(res, 200, status, cors);
  return;
}
if (pathname === "/api/server/toggle") {
  const status = await phone.toggle();
  sendJson(res, 200, status, cors);
  return;
}
if (pathname === "/api/devices/register") {
  od.registerActive();
  sendJson(res, 200, getStatus(), cors);
  return;
}
if (pathname === "/api/usb/refresh") {
  try {
    await usbBridge.refresh(true);
  } catch (err) {
    log("usb refresh failed:", errorMessage(err));
  }
  sendJson(res, 200, getStatus(), cors);
  return;
}
if (pathname === "/api/usb/open") {
  try {
    await usbBridge.openDeck();
  } catch (err) {
    log("usb open failed:", errorMessage(err));
  }
  sendJson(res, 200, getStatus(), cors);
  return;
}
if (pathname === "/api/usb/stay-on") {
  let on = false;
  try {
    on = new URL(req.url, "http://127.0.0.1").searchParams.get("on") === "1";
  } catch {
  }
  try {
    await usbBridge.setStayOn(on);
  } catch (err) {
    log("usb stay-on failed:", errorMessage(err));
  }
  sendJson(res, 200, getStatus(), cors);
  return;
}
if (pathname === "/api/deck/rotate") {
  try {
    deckAuth.rotate();
  } catch (err) {
    log("address rotation failed:", errorMessage(err));
    sendJson(res, 500, { ok: false, error: "rotate failed" }, cors);
    return;
  }
  closePhoneClients(null, "address-rotated");
  sendJson(res, 200, getStatus(), cors);
  return;
}
if (pathname === "/api/deck/revoke") {
  let id = "";
  try {
    const u = new URL(req.url, "http://127.0.0.1");
    id = u.searchParams.get("id") || "";
  } catch {
  }
  const removed = id ? deckAuth.revoke(id) : false;
  if (removed) closePhoneClients(id, "device-revoked");
  sendJson(res, 200, getStatus(), cors);
  return;
}
if (pathname === "/api/deck/revoke-all") {
  const count = deckAuth.revokeAll();
  if (count > 0) closePhoneClients(null, "all-revoked");
  sendJson(res, 200, getStatus(), cors);
  return;
}
if (pathname === "/api/shutdown") {
  sendJson(res, 200, { ...getStatus(), shuttingDown: true }, cors);
  setTimeout(() => {
    shutdown("control-request", 0).catch((err) => log("control shutdown failed:", errorMessage(err)));
  }, 80);
  return;
}
if (pathname === "/api/server/shutdown") {
  const status = await phone.stop("api-shutdown");
  sendJson(res, 200, status, cors);
  return;
}
sendJson(res, 404, { ok: false, error: "not found" }, cors);
return;
  }
  sendJson(res, 405, { ok: false, error: "method not allowed" }, { ...cors, Allow: "GET, POST, HEAD, OPTIONS" });
}
function createControlServer() {
  return new Promise((resolve, reject) => {
const server = http.createServer((req, res) => {
  handleControlHttp(req, res).catch((err) => {
    log("control request failed:", errorMessage(err));
    try {
      sendJson(res, 500, { ok: false, error: "internal error" });
    } catch {
    }
  });
});
server.on("clientError", (err, socket) => {
  try {
    socket.destroy();
  } catch {
  }
});
let port = CONTROL_PORT;
let attempts = 0;
const listen = () => {
  const onError = (err) => {
    server.removeListener("error", onError);
    if (err && err.code === "EADDRINUSE" && attempts < 9) {
      attempts += 1;
      port += 1;
      listen();
    } else {
      reject(err);
    }
  };
  server.once("error", onError);
  server.listen({ port, host: "127.0.0.1", exclusive: true }, () => {
    server.removeListener("error", onError);
    controlPort = port;
    resolve(server);
  });
};
listen();
  });
}
var INSTANCE_TOKEN = Math.random().toString(36).slice(2) + Date.now().toString(36);
var lockHeartbeatTimer = null;
function readInstanceLock() {
  try {
const raw = fs.readFileSync(INSTANCE_LOCK_FILE, "utf8").trim();
if (!raw) return null;
if (raw.startsWith("{")) {
  const parsed = JSON.parse(raw);
  return {
    pid: Number(parsed.pid),
    token: String(parsed.token || ""),
    updatedAt: Number(parsed.updatedAt) || 0
  };
}
let updatedAt = 0;
try {
  updatedAt = fs.statSync(INSTANCE_LOCK_FILE).mtimeMs;
} catch {
}
return { pid: Number(raw), token: "", updatedAt };
  } catch {
return null;
  }
}
function writeInstanceLock() {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  const body = JSON.stringify({ pid: process.pid, token: INSTANCE_TOKEN, updatedAt: Date.now() });
  const tmp = `${INSTANCE_LOCK_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, body, "utf8");
  fs.renameSync(tmp, INSTANCE_LOCK_FILE);
}
function startLockHeartbeat() {
  stopLockHeartbeat();
  lockHeartbeatTimer = setInterval(() => {
try {
  const held = readInstanceLock();
  if (held && held.token !== INSTANCE_TOKEN && held.pid !== process.pid) return;
  writeInstanceLock();
} catch (err) {
  vlog("could not refresh instance lock:", errorMessage(err));
}
  }, INSTANCE_LOCK_TICK_MS);
  lockHeartbeatTimer.unref?.();
}
function stopLockHeartbeat() {
  if (lockHeartbeatTimer) {
clearInterval(lockHeartbeatTimer);
lockHeartbeatTimer = null;
  }
}
function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0 || pid === process.pid) return false;
  try {
process.kill(pid, 0);
return true;
  } catch (err) {
return err && err.code === "EPERM";
  }
}
function claimInstanceLock() {
  const held = readInstanceLock();
  if (held && Date.now() - held.updatedAt < INSTANCE_LOCK_STALE_MS && isProcessAlive(held.pid)) {
return { ok: false, pid: held.pid };
  }
  try {
writeInstanceLock();
  } catch (err) {
vlog("could not write instance lock:", errorMessage(err));
return { ok: true, pid: process.pid };
  }
  startLockHeartbeat();
  return { ok: true, pid: process.pid };
}
function releaseInstanceLock() {
  stopLockHeartbeat();
  try {
const held = readInstanceLock();
if (held && held.pid === process.pid && held.token === INSTANCE_TOKEN) fs.unlinkSync(INSTANCE_LOCK_FILE);
  } catch {
  }
}
async function shutdown(reason, code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  log(`shutting down (${reason})`);
  releaseInstanceLock();
  stopUsbWatch();
  controlWindow.close();
  await usbBridge.restoreStayOn().catch((err) => vlog("usb stay-on restore failed:", errorMessage(err)));
  try {
deckAuth.flush();
  } catch {
  }
  phone.stopHeartbeat();
  flushLayoutConfig();
  od.unregisterAll();
  od.close();
  if (phoneClients.size > 0) {
broadcast({ type: "server-off" });
  }
  await phone.stop("shutdown").catch((err) => vlog("stop during shutdown failed:", errorMessage(err)));
  await new Promise((resolve) => setTimeout(resolve, 40));
  if (controlServer) {
try {
  controlServer.closeAllConnections?.();
} catch {
}
try {
  controlServer.close();
} catch {
}
controlServer = null;
  }
  setTimeout(() => process.exit(code), 60);
}
function parseArgs(argv) {
  const names = {
"-port": "port",
"--port": "port",
"-pluginUUID": "pluginUUID",
"--pluginUUID": "pluginUUID",
"-registerEvent": "registerEvent",
"--registerEvent": "registerEvent",
"-info": "info",
"--info": "info"
  };
  const out = {};
  for (let i = 0; i < argv.length; i++) {
const token = String(argv[i]);
const eq = token.indexOf("=");
if (eq > 0 && names[token.slice(0, eq)]) {
  out[names[token.slice(0, eq)]] = token.slice(eq + 1);
  continue;
}
if (names[token]) {
  out[names[token]] = argv[i + 1];
  i += 1;
}
  }
  return out;
}
async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const port = Number(args.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535 || !args.pluginUUID || !args.registerEvent) {
console.error("Usage: node plugin.js -port <port> -pluginUUID <uuid> -registerEvent <event> -info <json>");
process.exit(1);
  }
  odPort = port;
  odPluginUUID = String(args.pluginUUID);
  odRegisterEvent = String(args.registerEvent);
  if (args.info) {
try {
  odInfo = JSON.parse(String(args.info));
} catch {
  odInfo = null;
}
  }
  for (const signal of ["SIGINT", "SIGTERM", "SIGBREAK", "SIGHUP"]) {
try {
  process.on(signal, () => {
    shutdown(signal, 0);
  });
} catch {
}
  }
  process.on("exit", () => {
try {
  controlWindow.close();
} catch {
}
  });
  process.on("uncaughtException", (err) => {
log("uncaughtException:", err && err.stack ? err.stack : String(err));
  });
  process.on("unhandledRejection", (err) => {
log("unhandledRejection:", err && err.stack ? err.stack : String(err));
  });
  const lock = claimInstanceLock();
  if (!lock.ok) {
log(`another WebDeck instance is already running (pid ${lock.pid}); exiting`);
process.exit(0);
  }
  try {
controlServer = await createControlServer();
  } catch (err) {
log(`WARNING: local control page could not start on 127.0.0.1:${CONTROL_PORT} (${errorMessage(err)})`);
  }
  startUsbWatch();
  log(`Bitgaram WebDeck v${PLUGIN_VERSION} starting`);
  log(`  OpenDeck socket : ws://127.0.0.1:${odPort}  (plugin uuid: ${odPluginUUID})`);
  log(`  Phone web server: http://0.0.0.0:${phone.getPort()}  -> ${phone.isServerOn() ? "ON" : "OFF"} (starts OFF; switch on from the control window)`);
  log(`  Control page    : http://127.0.0.1:${controlPort}/`);
  if (odInfo && odInfo.application && odInfo.application.version) {
log(`  OpenDeck        : v${odInfo.application.version}`);
  }
  od.connect(1);
  if (controlServer) {
try {
  controlWindow.open(controlPort);
} catch (err) {
  log("could not open control window:", errorMessage(err));
}
  }
}
if (require.main === module) {
  main();
}
module.exports = {
  main,
  shutdown,
  generateQrSvg,
  getLocalIPv4s,
  // exported for tests / tooling
  DEVICE_ID,
  DEFAULT_ROWS,
  DEFAULT_COLUMNS,
  get ROWS() {
return deviceRows;
  },
  get COLUMNS() {
return deviceColumns;
  },
  get SLOT_COUNT() {
return slotCount;
  },
  get PORT() {
return phone.getPort();
  },
  WEB_PORT,
  CONTROL_PORT
};
