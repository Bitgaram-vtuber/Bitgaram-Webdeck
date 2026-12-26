'use strict';
// Downloads the latest Android platform-tools (adb) from Google into runtime/adb/.
//   node scripts/fetch-adb.js
// Layout: runtime/adb/<os>-<arch>/platform-tools/adb[.exe] (+ Windows DLLs)

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const CACHE = path.join(ROOT, '.build-cache');
const SOURCES = [
  { key: 'windows', url: 'https://dl.google.com/android/repository/platform-tools-latest-windows.zip', targets: ['win-x64'], files: ['adb.exe', 'AdbWinApi.dll', 'AdbWinUsbApi.dll'] },
  { key: 'darwin', url: 'https://dl.google.com/android/repository/platform-tools-latest-darwin.zip', targets: ['darwin-x64', 'darwin-arm64'], files: ['adb'] },
  { key: 'linux', url: 'https://dl.google.com/android/repository/platform-tools-latest-linux.zip', targets: ['linux-x64', 'linux-arm64'], files: ['adb'] },
];

async function fetchBuffer(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + url);
  return Buffer.from(await res.arrayBuffer());
}
function unzip(zip, dest) {
  const ps = spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command',
    "Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::ExtractToDirectory('" +
    zip.replace(/'/g, "''") + "', '" + dest.replace(/'/g, "''") + "')"], { stdio: 'inherit' });
  if (ps.status !== 0) throw new Error('zip extraction failed for ' + zip);
}

(async () => {
  fs.mkdirSync(CACHE, { recursive: true });
  for (const src of SOURCES) {
    const zip = path.join(CACHE, 'platform-tools-' + src.key + '.zip');
    console.log('fetching platform-tools (' + src.key + ')');
    fs.writeFileSync(zip, await fetchBuffer(src.url));
    const tmp = path.join(CACHE, 'adb-extract-' + src.key);
    fs.rmSync(tmp, { recursive: true, force: true });
    unzip(zip, tmp);
    for (const target of src.targets) {
      const outDir = path.join(ROOT, 'runtime', 'adb', target, 'platform-tools');
      fs.rmSync(path.join(ROOT, 'runtime', 'adb', target), { recursive: true, force: true });
      fs.mkdirSync(outDir, { recursive: true });
      for (const file of src.files) {
        const from = path.join(tmp, 'platform-tools', file);
        if (!fs.existsSync(from)) throw new Error('missing ' + file + ' in platform-tools archive');
        const to = path.join(outDir, file);
        fs.copyFileSync(from, to);
        if (file === 'adb') { try { fs.chmodSync(to, 0o755); } catch { /* windows */ } }
      }
      console.log('  adb installed: runtime/adb/' + target);
    }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log('adb: done');
})().catch((err) => { console.error('fetch-adb: ' + err.message); process.exit(1); });
