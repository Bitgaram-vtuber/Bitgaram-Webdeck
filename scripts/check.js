'use strict';
// Release-readiness checks (no test framework, just assertions).
//   npm run check

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
let total = 0;
let failed = 0;

function check(name, cond) {
  total += 1;
  if (cond) console.log('  ok   ' + name);
  else { failed += 1; console.log('  FAIL ' + name); }
}
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function exists(rel) { return fs.existsSync(path.join(ROOT, rel)); }

function main() {
  const manifest = JSON.parse(read('manifest.json'));
  const pkg = JSON.parse(read('package.json'));
  const pluginJs = read('plugin.js');

  check('manifest.json Version == package.json version', manifest.Version === pkg.version);
  check('plugin.js PLUGIN_VERSION matches manifest', pluginJs.includes('PLUGIN_VERSION = "' + manifest.Version + '"'));
  check('manifest SDKVersion is 2', String(manifest.SDKVersion) === '2');
  check('manifest CodePathWin is WebDeck.exe', manifest.CodePathWin === 'WebDeck.exe');
  check('manifest CodePathMac is WebDeck.sh', manifest.CodePathMac === 'WebDeck.sh');
  check('manifest CodePathLin is WebDeck.sh', manifest.CodePathLin === 'WebDeck.sh');
  check('manifest UUID is com.bitgaram.webdeck', manifest.UUID === 'com.bitgaram.webdeck');
  check('manifest has control action', Array.isArray(manifest.Actions) && manifest.Actions.some((a) => a && a.UUID === 'com.bitgaram.webdeck.control'));

  check('plugin.bundle.js exists', exists('plugin.bundle.js'));
  if (exists('plugin.bundle.js')) {
    const bundleTime = fs.statSync(path.join(ROOT, 'plugin.bundle.js')).mtimeMs;
    const sources = ['plugin.js', 'lib/platform.js', 'lib/opendeck.js', 'lib/phone.js', 'lib/usb.js', 'lib/deck-auth.js', 'lib/control-window.js'];
    const newest = Math.max.apply(null, sources.map((f) => fs.statSync(path.join(ROOT, f)).mtimeMs));
    check('plugin.bundle.js is up to date with sources', bundleTime >= newest);
    const bundle = read('plugin.bundle.js');
    check('bundle contains lib/opendeck.js', bundle.includes('lib/opendeck.js'));
    check('bundle contains lib/phone.js', bundle.includes('lib/phone.js'));
    check('bundle contains control-window code', bundle.includes('createControlWindow'));
    check('bundle contains deck-auth code', bundle.includes('createDeckAuth'));
  }

  check('lib source files exist', ['lib/platform.js', 'lib/opendeck.js', 'lib/phone.js', 'lib/usb.js', 'lib/deck-auth.js', 'lib/control-window.js'].every(exists));
  check('WebDeck.exe launcher exists', exists('WebDeck.exe'));
  check('WebDeck.sh launcher exists', exists('WebDeck.sh'));
  if (exists('WebDeck.sh')) {
    const sh = fs.readFileSync(path.join(ROOT, 'WebDeck.sh'));
    check('WebDeck.sh starts with #!/bin/sh', sh.toString('utf8').startsWith('#!/bin/sh'));
    check('WebDeck.sh uses LF line endings only', sh.indexOf(0x0d) === -1);
  }
  check('launcher source exists', exists('launcher/WebDeckLauncher.cs'));

  const targets = ['win-x64', 'darwin-x64', 'darwin-arm64', 'linux-x64', 'linux-arm64'];
  for (const target of targets) {
    const isWin = target === 'win-x64';
    const node = isWin ? 'runtime/' + target + '/node.exe' : 'runtime/' + target + '/bin/node';
    check('runtime ' + target + ' node present', exists(node));
    check('runtime ' + target + ' LICENSE present', exists('runtime/' + target + '/LICENSE'));
    const adb = isWin ? 'runtime/adb/' + target + '/platform-tools/adb.exe' : 'runtime/adb/' + target + '/platform-tools/adb';
    check('adb ' + target + ' present', exists(adb));
  }

  for (const rel of ['web/index.html', 'web/icon-192.png', 'web/icon-512.png', 'web/apple-touch-icon.png', 'pi/index.html', 'icons/app.ico', 'icons/app.svg', 'icons/control.svg', 'icons/plugin.svg']) {
    check('asset ' + rel + ' exists', exists(rel));
  }
  for (const rel of ['README.md', 'LICENSE', 'THIRD-PARTY-NOTICES.txt', 'installer/ui/WebDeckSetup.csproj', 'installer/ui/Program.cs', 'installer/ui/Engine.cs', 'installer/ui/HostForm.cs', 'installer/ui/wwwroot/index.html', 'installer/ui/wwwroot/app.js', 'installer/ui/wwwroot/styles.css', 'installer/ui/wwwroot/assets/PretendardVariable.woff2']) {
    check(rel + ' exists', exists(rel));
  }

  if (exists('README.md')) {
    const text = read('README.md');
    const links = [];
    const re = /\]\((?!https?:|#)([^)]+)\)/g;
    let m;
    while ((m = re.exec(text))) links.push(m[1]);
    const broken = links.filter((l) => !fs.existsSync(path.join(ROOT, l)));
    check('README relative links resolve (' + links.length + ')', broken.length === 0);
    if (broken.length) console.log('     broken: ' + broken.join(', '));
  }

  console.log('\n' + (total - failed) + ' / ' + total + ' checks passed');
  if (failed > 0) process.exit(1);
}

main();
