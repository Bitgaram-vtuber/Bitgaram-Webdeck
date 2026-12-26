'use strict';
// Builds distributable plugin folders under dist/<target>/com.bitgaram.webdeck.sdPlugin.
//   node scripts/make-dist.js          # current platform only
//   node scripts/make-dist.js --all    # all platforms

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const ALL = ['win-x64', 'darwin-x64', 'darwin-arm64', 'linux-x64', 'linux-arm64'];
const args = process.argv.slice(2);

function currentTarget() {
  if (process.platform === 'win32') return 'win-x64';
  if (process.platform === 'darwin') return process.arch === 'arm64' ? 'darwin-arm64' : 'darwin-x64';
  return process.arch === 'arm64' ? 'linux-arm64' : 'linux-x64';
}
function copyDir(src, dest) {
  if (!fs.existsSync(src)) return 0;
  let count = 0;
  fs.mkdirSync(dest, { recursive: true });
  for (const name of fs.readdirSync(src)) {
    const s = path.join(src, name);
    const d = path.join(dest, name);
    if (fs.statSync(s).isDirectory()) count += copyDir(s, d);
    else { fs.copyFileSync(s, d); count += 1; }
  }
  return count;
}
function dirSize(dir) {
  let total = 0;
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    total += st.isDirectory() ? dirSize(p) : st.size;
  }
  return total;
}

function buildTarget(target) {
  const isWin = target.startsWith('win');
  const out = path.join(ROOT, 'dist', target, 'com.bitgaram.webdeck.sdPlugin');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });

  const payload = ['manifest.json', 'package.json', 'plugin.bundle.js', 'README.md', 'LICENSE', 'THIRD-PARTY-NOTICES.txt'];
  for (const file of payload) {
    const src = path.join(ROOT, file);
    if (!fs.existsSync(src)) throw new Error('missing ' + file + ' (run npm run build first)');
    fs.copyFileSync(src, path.join(out, file));
  }
  for (const dir of ['icons', 'web', 'pi']) copyDir(path.join(ROOT, dir), path.join(out, dir));

  if (isWin) {
    fs.copyFileSync(path.join(ROOT, 'WebDeck.exe'), path.join(out, 'WebDeck.exe'));
    copyDir(path.join(ROOT, 'runtime', 'win-x64'), path.join(out, 'runtime', 'win-x64'));
    copyDir(path.join(ROOT, 'runtime', 'adb', 'win-x64'), path.join(out, 'runtime', 'adb', 'win-x64'));
  } else {
    const sh = path.join(ROOT, 'WebDeck.sh');
    if (fs.existsSync(sh)) {
      fs.copyFileSync(sh, path.join(out, 'WebDeck.sh'));
      try { fs.chmodSync(path.join(out, 'WebDeck.sh'), 0o755); } catch { /* windows */ }
    }
    copyDir(path.join(ROOT, 'runtime', target), path.join(out, 'runtime', target));
    copyDir(path.join(ROOT, 'runtime', 'adb', target), path.join(out, 'runtime', 'adb', target));
  }

  let files = 0;
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir)) {
      const p = path.join(dir, name);
      if (fs.statSync(p).isDirectory()) walk(p); else files += 1;
    }
  };
  walk(out);
  console.log('dist/' + target + ': ' + files + ' files, ' + (dirSize(out) / 1048576).toFixed(1) + ' MB');
}

const targets = args.includes('--all') ? ALL : [currentTarget()];
for (const target of targets) buildTarget(target);
