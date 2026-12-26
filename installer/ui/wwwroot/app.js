(function () {
  'use strict';

  var bridge = window.chrome && window.chrome.webview ? window.chrome.webview : null;
  var $ = function (id) { return document.getElementById(id); };

  var state = {
    mode: 'install',
    busy: false,
    view: 'welcome',
    target: 0,
    shown: 0,
    raf: 0,
    version: '1.0.0',
    installDir: '',
    openDeckExe: '',
    steps: {},
    logLines: [],
    lastAction: 'install'
  };

  var INSTALL_STEPS = [
    { id: 'prepare', title: '플러그인 준비', sub: '플러그인 파일을 설치 위치에 복사' },
    { id: 'node', title: 'Node.js LTS', sub: '최신 LTS 런타임 다운로드 · 검증' },
    { id: 'adb', title: 'Android adb', sub: 'USB 연결용 platform-tools' },
    { id: 'opendeck', title: 'OpenDeck', sub: '없을 때만 최신 버전 자동 설치' },
    { id: 'finish', title: '마무리', sub: '설치 확인 및 제거 정보 등록' }
  ];

  var UNINSTALL_STEPS = [
    { id: 'remove', title: '플러그인 삭제', sub: '플러그인 폴더와 런타임을 삭제' },
    { id: 'cleanup', title: '마무리', sub: '제거 정보 · 저장된 설정 정리' }
  ];

  function send(obj) {
    if (!bridge) return;
    try { bridge.postMessage(obj); } catch (e) { /* ignore */ }
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function show(view) {
    state.view = view;
    var views = document.querySelectorAll('.view');
    for (var i = 0; i < views.length; i++) {
      views[i].classList.toggle('active', views[i].id === 'view-' + view);
    }
  }

  /* ───────────── progress easing ───────────── */
  function renderProgress() {
    var p = Math.max(0, Math.min(100, state.shown));
    $('iPercent').textContent = String(Math.round(p));
    $('iFill').style.width = p.toFixed(2) + '%';
  }

  function tickProgress() {
    var diff = state.target - state.shown;
    if (Math.abs(diff) < 0.08) {
      state.shown = state.target;
      renderProgress();
      state.raf = 0;
      return;
    }
    state.shown += diff * 0.12;
    renderProgress();
    state.raf = requestAnimationFrame(tickProgress);
  }

  function setTarget(percent, label) {
    if (typeof percent === 'number' && !isNaN(percent)) {
      state.target = Math.max(0, Math.min(100, percent));
      if (!state.raf) state.raf = requestAnimationFrame(tickProgress);
    }
    if (label) $('iStatus').textContent = label;
  }

  /* ───────────── steps ───────────── */
  function renderSteps(list) {
    var ol = $('stepList');
    ol.innerHTML = '';
    state.steps = {};
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      var li = document.createElement('li');
      li.className = 'step';
      li.setAttribute('data-step', s.id);
      li.innerHTML = '<span class="orb"></span><span class="step-text"><b>' + escapeHtml(s.title) + '</b><small>' + escapeHtml(s.sub) + '</small></span>';
      ol.appendChild(li);
      state.steps[s.id] = { li: li, small: li.querySelector('small'), sub: s.sub };
    }
    updateStepsCount();
  }

  function setStep(id, st, detail) {
    var s = state.steps[id];
    if (!s) return;
    s.li.classList.remove('active', 'done', 'skip', 'error');
    if (st) s.li.classList.add(st);
    if (detail && detail.length) {
      s.small.textContent = detail;
      s.small.title = detail;
    } else if (s.sub) {
      s.small.textContent = s.sub;
    }
    updateStepsCount();
  }

  function updateStepsCount() {
    var total = Object.keys(state.steps).length;
    var done = 0;
    for (var id in state.steps) {
      if (!Object.prototype.hasOwnProperty.call(state.steps, id)) continue;
      var cl = state.steps[id].li.classList;
      if (cl.contains('done') || cl.contains('skip')) done++;
    }
    $('stepsCount').textContent = done + ' / ' + total;
  }

  /* ───────────── log ───────────── */
  function appendLog(line) {
    if (!line) return;
    state.logLines.push(line);
    if (state.logLines.length > 400) state.logLines.shift();
    var pre = $('logText');
    pre.textContent = state.logLines.join('\n');
    pre.scrollTop = pre.scrollHeight;
  }

  function resetProgress(title, eyebrow, steps) {
    state.target = 0;
    state.shown = 0;
    if (state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
    renderProgress();
    $('iStatus').textContent = title;
    $('iEyebrow').textContent = eyebrow;
    $('stepsTitle').textContent = eyebrow === '삭제 중' ? '삭제 단계' : '설치 단계';
    state.logLines = [];
    $('logText').textContent = '';
    $('logPanel').classList.remove('open');
    $('btnLog').classList.remove('open');
    $('btnLog').setAttribute('aria-expanded', 'false');
    renderSteps(steps);
  }

  function beginInstall() {
    if (state.busy || !bridge) return;
    state.busy = true;
    state.lastAction = 'install';
    resetProgress('설치를 준비하는 중...', '설치 중', INSTALL_STEPS);
    show('install');
    send({
      cmd: 'install',
      launchAfter: $('optLaunch').checked
    });
  }

  function beginUninstall() {
    if (state.busy || !bridge) return;
    state.busy = true;
    state.lastAction = 'uninstall';
    resetProgress('삭제를 준비하는 중...', '삭제 중', UNINSTALL_STEPS);
    show('install');
    send({ cmd: 'uninstall', removeSettings: $('optRemoveSettings').checked });
  }

  /* ───────────── done / error ───────────── */
  function resRow(label, value, mono) {
    return '<div class="res-row"><span>' + escapeHtml(label) + '</span><b' + (mono ? ' class="mono"' : '') + '>' + escapeHtml(value) + '</b></div>';
  }

  function onDone(m) {
    state.busy = false;
    var title = $('dTitle');
    var sub = $('dSub');
    var card = $('resultCard');
    var launchBtn = $('btnLaunch');

    if (m.mode === 'uninstall') {
      title.textContent = '삭제 완료';
      sub.innerHTML = m.removedSettings
        ? '플러그인과 저장된 설정을 모두 삭제했습니다.<br>OpenDeck을 다시 시작하면 목록에서 사라집니다.'
        : '플러그인을 삭제했습니다. 저장된 설정은 그대로 남아 있습니다.<br>OpenDeck을 다시 시작하면 목록에서 사라집니다.';
      card.innerHTML = resRow('삭제한 위치', m.installDir || '', true)
        + resRow('저장된 설정', m.removedSettings ? '함께 삭제됨' : '유지됨');
      launchBtn.style.display = 'none';
      show('done');
      return;
    }

    if (m.version) state.version = m.version;
    if (m.installDir) state.installDir = m.installDir;
    if (m.openDeckExe) state.openDeckExe = m.openDeckExe;

    title.textContent = '설치 완료';
    sub.innerHTML = 'OpenDeck을 실행하면 제어 창이 자동으로 열립니다.<br>제어 창에서 <b>폰 웹 덱 서버</b> 스위치를 켜고 폰으로 접속하세요.';
    card.innerHTML =
      resRow('버전', 'v' + (state.version || '')) +
      resRow('설치 위치', state.installDir || '', true) +
      resRow('OpenDeck', state.openDeckExe || '찾지 못했습니다 — 직접 설치한 뒤 실행해 주세요', !!state.openDeckExe) +
      resRow('실행', m.launched ? 'OpenDeck을 실행했습니다' : (state.openDeckExe ? '아직 실행하지 않음' : '—'));

    if (state.openDeckExe) {
      launchBtn.style.display = '';
      launchBtn.disabled = false;
      launchBtn.textContent = m.launched ? 'OpenDeck 다시 실행' : 'OpenDeck 실행';
    } else {
      launchBtn.style.display = 'none';
    }
    show('done');
  }

  function onError(message) {
    state.busy = false;
    $('errorText').textContent = message || '알 수 없는 오류가 발생했습니다.';
    show('error');
  }

  function onLaunched() {
    var launchBtn = $('btnLaunch');
    launchBtn.disabled = true;
    launchBtn.textContent = 'OpenDeck 실행됨';
  }

  function init(d) {
    state.mode = d.mode || 'install';
    state.version = d.version || '1.0.0';
    state.installDir = d.installDir || '';
    state.openDeckExe = d.openDeckExe || '';
    $('tbVersion').textContent = 'v' + state.version;
    $('tbMode').textContent = state.mode === 'uninstall' ? '삭제' : '설치';
    if (state.mode === 'uninstall') show('uninstall');
    else show('welcome');
  }

  if (bridge) {
    bridge.addEventListener('message', function (e) {
      var m = e.data;
      if (!m || !m.type) return;
      switch (m.type) {
        case 'init': init(m); break;
        case 'step': setStep(m.step, m.state, m.detail); break;
        case 'progress': setTarget(m.percent, m.label); break;
        case 'log': appendLog(m.line); break;
        case 'done': onDone(m); break;
        case 'error': onError(m.message); break;
        case 'launched': onLaunched(); break;
      }
    });
  }

  /* ───────────── controls ───────────── */
  $('btnInstall').addEventListener('click', beginInstall);
  $('btnCancel').addEventListener('click', function () { send({ cmd: 'close' }); });
  $('btnClose').addEventListener('click', function () { send({ cmd: 'close' }); });
  $('btnMin').addEventListener('click', function () { send({ cmd: 'minimize' }); });
  $('btnDoneClose').addEventListener('click', function () { send({ cmd: 'close' }); });
  $('btnErrorClose').addEventListener('click', function () { send({ cmd: 'close' }); });
  $('btnUninstallCancel').addEventListener('click', function () { send({ cmd: 'close' }); });
  $('btnUninstall').addEventListener('click', beginUninstall);

  $('btnLaunch').addEventListener('click', function () {
    if (state.busy) return;
    send({ cmd: 'launchOpenDeck' });
    $('btnLaunch').disabled = true;
    $('btnLaunch').textContent = '실행 중...';
  });

  $('btnRetry').addEventListener('click', function () {
    if (state.busy) return;
    if (state.lastAction === 'uninstall' || state.mode === 'uninstall') show('uninstall');
    else show('welcome');
  });

  $('btnLog').addEventListener('click', function () {
    var open = $('logPanel').classList.toggle('open');
    $('btnLog').classList.toggle('open', open);
    $('btnLog').setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { var pre = $('logText'); pre.scrollTop = pre.scrollHeight; }
  });

  var dragArea = $('dragArea');
  dragArea.addEventListener('mousedown', function (e) {
    if (e.button !== 0) return;
    send({ cmd: 'drag' });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !state.busy) send({ cmd: 'close' });
  });

  show('welcome');
  send({ cmd: 'ready' });
})();
