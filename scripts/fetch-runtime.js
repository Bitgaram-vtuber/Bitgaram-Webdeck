'use strict';
// Downloads the official Node.js runtimes into runtime/<target>/ and verifies SHA-256.
//   node scripts/fetch-runtime.js                 # default version, all targets
//   node scripts/fetch-runtime.js v24.24.0 linux-x64
// Targets: win-x64, darwin-x64, darwin-arm64, linux-x64, linux-arm64

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DEFAULT_VERSION = '24.24.0';
const ALL_TARGETS = ['win-x64', 'darwin-x64', 'darwin-arm64', 'linux-x64', 'linux-arm64'];
const CACHE = path.join(ROOT, '.build-cache');

function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }
async function fetchBuffer(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + url);
  return Buffer.from(await res.arrayBuffer());
}
function extractZip(zip, dest) {
  const ps = spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command',
    "Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::ExtractToDirectory('" +
    zip.replace(/'/g, "''") + "', '" + dest.replace(/'/g, "''") + "')"], { stdio: 'inherit' });
  if (ps.status !== 0) throw new Error('zip extraction failed');
}
function extractTarGz(file, dest) {
  fs.mkdirSync(dest, { recursive: true });
  const res = spawnSync('tar.exe', ['-xzf', file, '-C', dest], { stdio: 'inherit' });
  if (res.status !== 0) throw new Error('tar extraction failed');
}

async function fetchTarget(version, target) {
  const isWin = target === 'win-x64';
  const archive = 'node-v' + version + '-' + target + (isWin ? '.zip' : '.tar.gz');
  const base = 'https://nodejs.org/dist/v' + version + '/';
  fs.mkdirSync(CACHE, { recursive: true });
  console.log('fetching ' + archive);
  const shasums = (await fetchBuffer(base + 'SHASUMS256.txt')).toString('utf8');
  let expected = null;
  for (const line of shasums.split(/\r?\n/)) {
    const m = /^([0-9a-f]{64})\s+\*?(.+)$/i.exec(line.trim());
    if (m && m[2].trim() === archive) { expected = m[1].toLowerCase(); break; }
  }
  if (!expected) throw new Error('checksum not found for ' + archive);
  const cached = path.join(CACHE, archive);
  let buf;
  if (fs.existsSync(cached) && sha256(fs.readFileSync(cached)) === expected) { buf = fs.readFileSync(cached); console.log('  cache hit'); }
  else {
    buf = await fetchBuffer(base + archive);
    if (sha256(buf) !== expected) throw new Error('SHA-256 mismatch for ' + archive);
    fs.writeFileSync(cached, buf);
  }
  const tmp = path.join(CACHE, 'extract-' + target);
  fs.rmSync(tmp, { recursive: true, force: true });
  const nodeDir = path.join(tmp, 'node-v' + version + '-' + target);
  if (isWin) extractZip(cached, tmp); else extractTarGz(cached, tmp);
  const outDir = path.join(ROOT, 'runtime', target);
  fs.rmSync(outDir, { recursive: true, force: true });
  if (isWin) {
    fs.mkdirSync(outDir, { recursive: true });
    fs.copyFileSync(path.join(nodeDir, 'node.exe'), path.join(outDir, 'node.exe'));
    if (fs.existsSync(path.join(nodeDir, 'LICENSE'))) fs.copyFileSync(path.join(nodeDir, 'LICENSE'), path.join(outDir, 'LICENSE'));
  } else {
    fs.mkdirSync(path.join(outDir, 'bin'), { recursive: true });
    fs.copyFileSync(path.join(nodeDir, 'bin', 'node'), path.join(outDir, 'bin', 'node'));
    try { fs.chmodSync(path.join(outDir, 'bin', 'node'), 0o755); } catch { /* windows */ }
    if (fs.existsSync(path.join(nodeDir, 'LICENSE'))) fs.copyFileSync(path.join(nodeDir, 'LICENSE'), path.join(outDir, 'LICENSE'));
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('  runtime installed: runtime/' + target);
}

(async () => {
  const version = process.argv[2] ? process.argv[2].replace(/^v/, '') : DEFAULT_VERSION;
  const targets = process.argv[3] ? [process.argv[3]] : ALL_TARGETS;
  for (const target of targets) {
    if (!ALL_TARGETS.includes(target)) { console.error('Unknown target: ' + target); process.exit(1); }
    await fetchTarget(version, target);
  }
  console.log('runtime: done (' + targets.length + ' target(s), v' + version + ')');
})().catch((err) => { console.error('fetch-runtime: ' + err.message); process.exit(1); });
