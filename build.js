'use strict';
// Bundles plugin.js (+ lib/*.js + ws) into plugin.bundle.js and builds WebDeck.exe.
//
//   node build.js               bundle + launcher
//   node build.js --skip-native bundle only (keep existing WebDeck.exe)
//   node build.js --js-only     same as --skip-native

const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = __dirname;
const args = process.argv.slice(2);
const skipNative = args.includes('--skip-native') || args.includes('--js-only');

function fail(message) { console.error('build: ' + message); process.exit(1); }

function findCsc() {
  const candidates = [
    'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe',
    'C:\\Windows\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe',
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  return null;
}

async function bundle() {
  const esbuild = require('esbuild');
  const outfile = path.join(ROOT, 'plugin.bundle.js');
  await esbuild.build({
    entryPoints: [path.join(ROOT, 'plugin.js')],
    outfile,
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    banner: { js: '#!/usr/bin/env node' },
    legalComments: 'none',
    logLevel: 'warning',
  });
  console.log('bundle: plugin.bundle.js (' + (fs.statSync(outfile).size / 1024).toFixed(1) + ' KB)');
}

function buildLauncher() {
  if (skipNative) { console.log('launcher: skipped (--skip-native)'); return; }
  const src = path.join(ROOT, 'launcher', 'WebDeckLauncher.cs');
  const outExe = path.join(ROOT, 'WebDeck.exe');
  const icon = path.join(ROOT, 'icons', 'app.ico');
  if (!fs.existsSync(src)) { console.log('launcher: source missing, keeping existing WebDeck.exe'); return; }
  const csc = findCsc();
  if (csc) {
    const cscArgs = ['/nologo', '/target:winexe', '/platform:anycpu', '/optimize+', '/warn:4', '/out:' + outExe, '/reference:System.dll'];
    if (fs.existsSync(icon)) cscArgs.push('/win32icon:' + icon);
    cscArgs.push(src);
    try {
      execFileSync(csc, cscArgs, { stdio: 'inherit' });
      console.log('launcher: WebDeck.exe (' + (fs.statSync(outExe).size / 1024).toFixed(1) + ' KB, csc)');
      return;
    } catch (err) { fail('csc failed: ' + err.message); }
  }
  const csproj = path.join(ROOT, 'launcher', 'WebDeckLauncher.csproj');
  const outDir = path.join(ROOT, '.launcher-build');
  fs.rmSync(outDir, { recursive: true, force: true });
  const res = spawnSync('dotnet', ['build', csproj, '-c', 'Release', '--nologo', '-v', 'q', '-o', outDir], { stdio: 'inherit' });
  if (res.status !== 0 || !fs.existsSync(path.join(outDir, 'WebDeck.exe'))) {
    console.log('launcher: dotnet build unavailable, keeping existing WebDeck.exe');
    return;
  }
  fs.copyFileSync(path.join(outDir, 'WebDeck.exe'), outExe);
  console.log('launcher: WebDeck.exe (' + (fs.statSync(outExe).size / 1024).toFixed(1) + ' KB, dotnet)');
}

(async () => { await bundle(); buildLauncher(); })().catch((err) => fail(err && err.stack ? err.stack : String(err)));
