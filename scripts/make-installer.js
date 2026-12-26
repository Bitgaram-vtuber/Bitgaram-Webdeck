'use strict';
// Builds the Windows installer: dist/installer/BitgaramWebDeck-Setup-<version>.exe
// Single exe hosting WebView2 with WebDeck's HTML UI (sources in installer/ui/).
//   npm run installer

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist', 'win-x64', 'com.bitgaram.webdeck.sdPlugin');
const OUT_DIR = path.join(ROOT, 'dist', 'installer');
const UI_DIR = path.join(ROOT, 'installer', 'ui');
const CSPROJ = path.join(UI_DIR, 'WebDeckSetup.csproj');
const BUILD_DIR = path.join(ROOT, '.installer-build');
const WEBVIEW2_VERSION = '1.0.4443.33';

function fail(message) { console.error('installer: ' + message); process.exit(1); }
function run(cmd, args, opts) {
  const res = spawnSync(cmd, args, Object.assign({ stdio: 'inherit' }, opts || {}));
  if (res.error) fail(cmd + ' 실행 실패: ' + res.error.message);
  if (res.status !== 0) fail(cmd + ' 실패 (exit ' + res.status + ')');
}
function copyDir(src, dest, skipRootName) {
  fs.mkdirSync(dest, { recursive: true });
  for (const name of fs.readdirSync(src)) {
    if (skipRootName && name === skipRootName) continue;
    const s = path.join(src, name);
    const d = path.join(dest, name);
    if (fs.statSync(s).isDirectory()) copyDir(s, d, null);
    else fs.copyFileSync(s, d);
  }
}

function main() {
  if (process.platform !== 'win32') { console.log('installer: skipped (Windows only)'); return; }
  if (!fs.existsSync(DIST_DIR)) fail('dist 배포본이 없습니다. 먼저 `npm run dist`를 실행하세요.');
  if (!fs.existsSync(CSPROJ)) fail('installer\\ui\\WebDeckSetup.csproj 가 없습니다.');

  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  const version = String(manifest.Version || '1.0.0');
  fs.rmSync(BUILD_DIR, { recursive: true, force: true });
  fs.rmSync(path.join(UI_DIR, 'ui.zip'), { force: true });
  fs.rmSync(path.join(UI_DIR, 'costura-win-x64'), { recursive: true, force: true });

  const stage = path.join(BUILD_DIR, 'ui-stage');
  const payloadStage = path.join(BUILD_DIR, 'payload');
  copyDir(DIST_DIR, payloadStage, 'runtime');
  copyDir(path.join(UI_DIR, 'wwwroot'), path.join(stage, 'wwwroot'), null);

  const psZip = (src, dest, scriptName) => {
    const script = path.join(BUILD_DIR, scriptName);
    const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
    fs.writeFileSync(script, [
      "$ErrorActionPreference = 'Stop'",
      'Add-Type -AssemblyName System.IO.Compression.FileSystem',
      '[System.IO.Compression.ZipFile]::CreateFromDirectory(' + q(src) + ', ' + q(dest) + ', [System.IO.Compression.CompressionLevel]::Optimal, $false)',
      '',
    ].join('\r\n'), 'utf8');
    run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script]);
  };
  const payloadZip = path.join(BUILD_DIR, 'payload.zip');
  psZip(payloadStage, payloadZip, 'zip-payload.ps1');
  fs.copyFileSync(payloadZip, path.join(stage, 'payload.zip'));
  psZip(stage, path.join(UI_DIR, 'ui.zip'), 'zip-ui.ps1');

  run('dotnet', ['restore', CSPROJ, '--nologo', '-v', 'q']);
  const nugetRoot = path.join(process.env.USERPROFILE || '', '.nuget', 'packages', 'microsoft.web.webview2');
  let loader = path.join(nugetRoot, WEBVIEW2_VERSION, 'runtimes', 'win-x64', 'native', 'WebView2Loader.dll');
  if (!fs.existsSync(loader) && fs.existsSync(nugetRoot)) {
    for (const v of fs.readdirSync(nugetRoot).sort().reverse()) {
      const p = path.join(nugetRoot, v, 'runtimes', 'win-x64', 'native', 'WebView2Loader.dll');
      if (fs.existsSync(p)) { loader = p; break; }
    }
  }
  if (!fs.existsSync(loader)) fail('WebView2Loader.dll을 NuGet 캐시에서 찾지 못했습니다.');
  const costuraDir = path.join(UI_DIR, 'costura-win-x64');
  fs.mkdirSync(costuraDir, { recursive: true });
  fs.copyFileSync(loader, path.join(costuraDir, 'WebView2Loader.dll'));

  try {
    run('dotnet', ['build', CSPROJ, '-c', 'Release', '--nologo', '-v', 'q',
      '/p:Version=' + version, '/p:AssemblyVersion=' + version + '.0', '/p:FileVersion=' + version + '.0']);
  } finally {
    fs.rmSync(path.join(UI_DIR, 'ui.zip'), { force: true });
    fs.rmSync(costuraDir, { recursive: true, force: true });
    fs.rmSync(BUILD_DIR, { recursive: true, force: true });
  }

  const built = path.join(UI_DIR, 'bin', 'Release', 'net48', 'BitgaramWebDeck-Setup.exe');
  if (!fs.existsSync(built)) fail('설치 프로그램이 생성되지 않았습니다: ' + built);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outExe = path.join(OUT_DIR, 'BitgaramWebDeck-Setup-' + version + '.exe');
  fs.copyFileSync(built, outExe);
  console.log('installer: ' + path.relative(ROOT, outExe) + ' (' + (fs.statSync(outExe).size / 1024).toFixed(1) + ' KB, v' + version + ', WebView2 UI)');
}

main();
