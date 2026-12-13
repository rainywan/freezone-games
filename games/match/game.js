// Simplified Chinese strings from web-games/i18n.js
const labels = {
  'common.start': '开始',
  'common.playAgain': '再玩一次',
  'common.newGame': '新游戏',
  'common.paused': '已暂停',
  'common.newRecord': '🏆 新纪录！',
  'common.toggleSound': '开关声音',
  'common.bestScore': '🏅 最高分：{n}',
  'common.bestLabel': '最高分：{n}',
  'game.gem-match': '宝石消消乐',
  'gemMatch.final': '得分 <b>{n}</b> · 到达第 {l} 关',
  'gemMatch.first': '还没有记录 —— 先消一对宝石试试！',
  'gemMatch.goal': '🎯 目标 {n} · 当前 {m}',
  'gemMatch.hudLevel': '关卡',
  'gemMatch.hudMoves': '步数',
  'gemMatch.hudScore': '得分',
  'gemMatch.lose': '游戏结束',
  'gemMatch.next': '下一关',
  'gemMatch.over': '过关啦！',
  'gemMatch.restart': '重来',
  'gemMatch.shuffled': '没有可消的交换了 —— 已自动重洗棋盘！',
};

(function () {
  'use strict';

  var N = 8;                      // 8×8 棋盘
  var TYPES = 6;                  // 6 种宝石
  var MOVES_PER_LEVEL = 30;
  var SWAP_F = 8, CLEAR_F = 11, FALL_F = 10;
  var TOAST_F = 110;
  var DEDUP_MS = 260;
  var STORE_KEY = 'gem_match_best_v1';

  var panel = document.getElementById('panel');
  var boardEl = document.getElementById('board');

  var toastEl = document.getElementById('toast');
  var goalEl = document.getElementById('goal');

  // ===== 手绘宝石：形状各不相同（色盲友好）+ 高光 =====
  var GEM_DEFS = [
    { // 0 菱形
      body: '<path d="M50 5 L94 50 L50 95 L6 50 Z" fill="#e8524a" stroke="#9e2b24" stroke-width="4" stroke-linejoin="round"/>' +
            '<path d="M50 5 L94 50 L50 50 Z" fill="#ff8f86" opacity=".5"/>' +
            '<ellipse cx="33" cy="32" rx="11" ry="6.5" fill="#fff" opacity=".62" transform="rotate(-32 33 32)"/>'
    },
    { // 1 六边形
      body: '<path d="M50 4 L91 27 L91 73 L50 96 L9 73 L9 27 Z" fill="#3d86f5" stroke="#1c56a8" stroke-width="4" stroke-linejoin="round"/>' +
            '<path d="M50 4 L91 27 L91 50 L50 50 Z" fill="#9dc0ff" opacity=".45"/>' +
            '<ellipse cx="32" cy="29" rx="11" ry="6.5" fill="#fff" opacity=".62" transform="rotate(-32 32 29)"/>'
    },
    { // 2 五角星
      body: '<path d="M50 4 L61.8 36.5 L96 36.5 L68.2 57.5 L79 91 L50 70.5 L21 91 L31.8 57.5 L4 36.5 L38.2 36.5 Z" fill="#37c068" stroke="#1a7c40" stroke-width="4" stroke-linejoin="round"/>' +
            '<path d="M50 4 L61.8 36.5 L50 36.5 Z" fill="#8ff0b3" opacity=".55"/>' +
            '<ellipse cx="39" cy="34" rx="8" ry="5" fill="#fff" opacity=".62" transform="rotate(-32 39 34)"/>'
    },
    { // 3 圆形
      body: '<circle cx="50" cy="50" r="44" fill="#f5b731" stroke="#a9740b" stroke-width="4"/>' +
            '<circle cx="50" cy="50" r="26" fill="#ffe1a0" opacity=".5"/>' +
            '<ellipse cx="34" cy="31" rx="12" ry="7.5" fill="#fff" opacity=".62" transform="rotate(-32 34 31)"/>'
    },
    { // 4 三角
      body: '<path d="M50 6 L96 90 L4 90 Z" fill="#a86cf0" stroke="#6636a8" stroke-width="4" stroke-linejoin="round"/>' +
            '<path d="M50 6 L96 90 L50 90 Z" fill="#d6b9ff" opacity=".45"/>' +
            '<ellipse cx="42" cy="60" rx="10" ry="6" fill="#fff" opacity=".6" transform="rotate(-32 42 60)"/>'
    },
    { // 5 水滴
      body: '<path d="M50 5 C50 5 88 47 88 65 A38 38 0 0 1 12 65 C12 47 50 5 50 5 Z" fill="#23c4c4" stroke="#0d7d7d" stroke-width="4" stroke-linejoin="round"/>' +
            '<path d="M50 5 C50 5 88 47 88 65 A38 38 0 0 1 50 65 Z" fill="#9df0f0" opacity=".45"/>' +
            '<ellipse cx="37" cy="66" rx="10" ry="6.5" fill="#fff" opacity=".62" transform="rotate(-32 37 66)"/>'
    }
  ];
  function gemSVG(t) {
    return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
           GEM_DEFS[t].body + '</svg>';
  }

  // ===== 音效 =====
  var audioCtx = null, muted = false;
  function beep(freq, dur, type, vol) {
    if (muted) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.12, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + dur);
    } catch (e) {}
  }
  var sfx = {
    pick:  function () { beep(560, 0.04, 'triangle', 0.05); },
    swap:  function () { beep(420, 0.06, 'sine', 0.06); },
    match: function (n) { beep(500 + n * 90, 0.09, 'triangle', 0.08); },
    nope:  function () { beep(160, 0.11, 'sawtooth', 0.05); },
    shuffle: function () { beep(300, 0.1, 'square', 0.05); setTimeout(function () { beep(420, 0.1, 'square', 0.05); }, 90); },
    win:   function () { [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { setTimeout(function () { beep(f, 0.2, 'triangle', 0.09); }, i * 95); }); },
    lose:  function () { beep(220, 0.25, 'sawtooth', 0.12); setTimeout(function () { beep(130, 0.35, 'sawtooth', 0.12); }, 150); }
  };
  var muteBtn = document.getElementById('mute-btn');
  muteBtn.addEventListener('click', function (e) {
    e.stopPropagation(); muted = !muted;
    muteBtn.textContent = muted ? '🔇' : '🔊';
  });

  // ===== 状态 =====
  var grid = [];                 // grid[r][c] = 0..5
  var cellEls = [];              // cellEls[r][c] = 元素
  var marks = null;              // 待消除标记（8×8 bool）
  var anim = { state: 'idle', t: 0 };
  var pending = null;            // {r1,c1,r2,c2}
  var sel = null;                // {r,c}
  var cursor = { r: 0, c: 0 };
  var score = 0, levelScore = 0, level = 1, movesLeft = MOVES_PER_LEVEL;
  var combo = 0, started = false, over = false, clearedNow = false;
  var overKey = null;
  var best = 0, bestStreakLevel = 0;
  var toastT = 0;

  try {
    var raw = JSON.parse(scores.get(STORE_KEY) || '{}') || {};
    best = raw.best || 0; bestStreakLevel = raw.level || 0;
  } catch (e) { best = 0; bestStreakLevel = 0; }

  function targetFor(lv) { return 1000 + (lv - 1) * 850; }

  // ===== 规则 =====
  function swapG(g, r1, c1, r2, c2) { var tmp = g[r1][c1]; g[r1][c1] = g[r2][c2]; g[r2][c2] = tmp; }
  function matchSet(g) {
    var m = [], r, c, i;
    for (r = 0; r < N; r++) m.push([false, false, false, false, false, false, false, false]);
    for (r = 0; r < N; r++) {
      c = 0;
      while (c < N) {
        var v = g[r][c]; if (v < 0) { c++; continue; }
        var e = c;
        while (e + 1 < N && g[r][e + 1] === v) e++;
        if (e - c + 1 >= 3) for (i = c; i <= e; i++) m[r][i] = true;
        c = e + 1;
      }
    }
    for (c = 0; c < N; c++) {
      r = 0;
      while (r < N) {
        var v2 = g[r][c]; if (v2 < 0) { r++; continue; }
        var e2 = r;
        while (e2 + 1 < N && g[e2 + 1][c] === v2) e2++;
        if (e2 - r + 1 >= 3) for (i = r; i <= e2; i++) m[i][c] = true;
        r = e2 + 1;
      }
    }
    return m;
  }
  function countMatches(g) {
    var m = matchSet(g), n = 0, r, c;
    for (r = 0; r < N; r++) for (c = 0; c < N; c++) if (m[r][c]) n++;
    return n;
  }
  // ★ 世界必须有解：必须存在一步合法交换能成三消
  function hasAnyMove(g) {
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
      if (c + 1 < N) { swapG(g, r, c, r, c + 1); var ok = countMatches(g) > 0; swapG(g, r, c, r, c + 1); if (ok) return true; }
      if (r + 1 < N) { swapG(g, r, c, r + 1, c); var ok2 = countMatches(g) > 0; swapG(g, r, c, r + 1, c); if (ok2) return true; }
    }
    return false;
  }
  function newBoard() {
    var g, tries = 0, r, c, t;
    do {
      g = [];
      for (r = 0; r < N; r++) {
        var row = [];
        for (c = 0; c < N; c++) {
          var opts = [];
          for (t = 0; t < TYPES; t++) {
            if (c >= 2 && row[c - 1] === t && row[c - 2] === t) continue;
            if (r >= 2 && g[r - 1][c] === t && g[r - 2][c] === t) continue;
            opts.push(t);
          }
          row.push(opts[(Math.random() * opts.length) | 0]);
        }
        g.push(row);
      }
      tries++;
    } while ((countMatches(g) > 0 || !hasAnyMove(g)) && tries < 300);
    return g;
  }
  // 死局重洗：保留同一批宝石，重排到「无即消 + 至少一步可走」
  function reshuffle() {
    var flat = [], r, c;
    for (r = 0; r < N; r++) for (c = 0; c < N; c++) if (grid[r][c] >= 0) flat.push(grid[r][c]);
    for (var k = 0; k < 400; k++) {
      for (var i = flat.length - 1; i > 0; i--) {
        var j = (Math.random() * (i + 1)) | 0, tmp = flat[i]; flat[i] = flat[j]; flat[j] = tmp;
      }
      var g = [], p = 0;
      for (r = 0; r < N; r++) { var row = []; for (c = 0; c < N; c++) row.push(flat[p++]); g.push(row); }
      if (countMatches(g) === 0 && hasAnyMove(g)) {
        grid = g;
        for (r = 0; r < N; r++) for (c = 0; c < N; c++) cellEls[r][c].classList.add('drop');
        return true;
      }
    }
    grid = newBoard();
    return false;
  }
  function resolveDeadlock() {
    if (hasAnyMove(grid)) return false;
    reshuffle();
    toastT = TOAST_F;
    refreshToast();
    sfx.shuffle();
    return true;
  }
  function gravity() {
    for (var c = 0; c < N; c++) {
      var write = N - 1;
      for (var r = N - 1; r >= 0; r--) {
        if (grid[r][c] >= 0) { grid[write][c] = grid[r][c]; if (write !== r) grid[r][c] = -1; write--; }
      }
      for (var r2 = write; r2 >= 0; r2--) grid[r2][c] = (Math.random() * TYPES) | 0;
    }
  }

  // ===== 渲染 =====
  function buildDom() {
    boardEl.innerHTML = '';
    cellEls = [];
    for (var r = 0; r < N; r++) {
      var row = [];
      for (var c = 0; c < N; c++) {
        var el = document.createElement('div');
        el.className = 'cell';
        el.dataset.r = String(r); el.dataset.c = String(c);
        boardEl.appendChild(el);
        row.push(el);
      }
      cellEls.push(row);
    }
    paintAll();
    fit();
  }
  function paintCell(r, c) {
    var el = cellEls[r][c], v = grid[r][c];
    el.innerHTML = v >= 0 ? gemSVG(v) : '';
    el.classList.toggle('sel', !!(sel && sel.r === r && sel.c === c));
    el.classList.toggle('cursor', cursor.r === r && cursor.c === c);
  }
  function paintAll() {
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
      var el = cellEls[r][c];
      el.className = 'cell';
      paintCell(r, c);
    }
  }
  function markClear() {
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
      if (marks && marks[r][c]) cellEls[r][c].classList.add('clear');
    }
  }

  // ===== 尺寸自适应（穷举不行就按宽高双约束取小）=====
  function fit() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var land = vw > vh && vh <= 560;
    var G = land ? 1 : (vw < 460 ? 2 : 4);
    var bcs = getComputedStyle(document.body);
    var pcs = getComputedStyle(panel);
    var padX = parseFloat(bcs.paddingLeft || 0) + parseFloat(bcs.paddingRight || 0) +
               parseFloat(pcs.paddingLeft || 0) + parseFloat(pcs.paddingRight || 0) + 2;
    var availW = vw - padX;
    if (land) availW -= 282;   // 横屏时页脚是侧栏、面板右侧还有 116px 侧栏，都要从可用宽里扣掉
    var chrome = panel.offsetHeight - boardEl.offsetHeight;   // 面板里除棋盘以外的一切
    if (!(chrome > 0)) chrome = 150;
    var padY = parseFloat(bcs.paddingTop || 0) + parseFloat(bcs.paddingBottom || 0);
    var footerH = 0;
    var availH = vh - padY - footerH - chrome;
    var cs = Math.min((availW - G * (N - 1)) / N, (availH - G * (N - 1)) / N);
    if (!(cs > 0)) cs = 24;
    cs = Math.max(18, Math.min(62, cs));
    panel.style.setProperty('--cs', cs.toFixed(2) + 'px');
    panel.style.setProperty('--gap', G + 'px');
  }

  // ===== HUD / 文案 =====
  function refreshHud() {
    document.getElementById('hud-level').textContent = level;
    document.getElementById('hud-score').textContent = score;
    document.getElementById('hud-moves').textContent = movesLeft;
    goalEl.textContent = t('gemMatch.goal', { n: targetFor(level), m: levelScore });
  }
  function refreshBest() {
    document.getElementById('over-best').textContent = best > 0 ? t('common.bestLabel', { n: best }) : '';
  }
  function refreshToast() { toastEl.textContent = toastT > 0 ? t('gemMatch.shuffled') : ''; }
  function refreshOver() {
    if (!overKey) { document.getElementById('over-title').textContent = ''; document.getElementById('final-line').innerHTML = ''; return; }
    document.getElementById('over-title').textContent = t(overKey);
    document.getElementById('final-line').innerHTML = t('gemMatch.final', { n: score, l: level });
  }
  function refreshAll() { refreshHud(); refreshBest(); refreshToast(); refreshOver(); }

  // ===== 流程 =====
  var overOverlay = document.getElementById('over-overlay');
  var endRec = false;

  function newGame(lv, showStart) {
    if (lv <= 1) score = 0;              // 全新一局：总分归零；过关后累加
    level = lv; levelScore = 0;
    movesLeft = MOVES_PER_LEVEL;
    combo = 0; sel = null; cursor = { r: 0, c: 0 };
    anim = { state: 'idle', t: 0 }; pending = null; marks = null;
    over = false; clearedNow = false; overKey = null; endRec = false;
    toastT = 0;
    grid = newBoard();
    buildDom();
    paintAll();
    overOverlay.classList.add('hidden');
    document.getElementById('btn-next').classList.remove('hidden');
    document.getElementById('btn-again').classList.add('hidden');
    started = !showStart;
    refreshAll();
  }
  function begin() {
    if (started && !over) return;
    started = true;
  }
  function restart() { newGame(1, false); }

  function endGame(clear) {
    over = true; clearedNow = clear;
    started = true;
    overKey = clear ? 'gemMatch.over' : 'gemMatch.lose';
    endRec = false;
    if (score > best) { best = score; endRec = true; }
    if (level > bestStreakLevel) bestStreakLevel = level;
    try { scores.set(STORE_KEY, JSON.stringify({ best: best, level: bestStreakLevel })); } catch (e) {}
    document.getElementById('new-record').classList.toggle('hidden', !endRec);
    document.getElementById('btn-next').classList.toggle('hidden', !clear);
    document.getElementById('btn-again').classList.toggle('hidden', clear);
    refreshOver(); refreshBest(); refreshHud();
    overOverlay.classList.remove('hidden');
    notifyGame('game-result', clear ? 'win' : 'lose');
    if (clear) sfx.win(); else sfx.lose();
  }

  // ===== 帧驱动的动画状态机 =====
  function trySwap(r1, c1, r2, c2) {
    if (over || anim.state !== 'idle') return false;
    begin();
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return false;
    swapG(grid, r1, c1, r2, c2);
    pending = { r1: r1, c1: c1, r2: r2, c2: c2 };
    anim = { state: 'swap', t: 0 };
    sel = null; cursor = { r: r1, c: c1 };
    paintCell(r1, c1); paintCell(r2, c2);
    sfx.swap();
    return true;
  }
  function step() {
    if (toastT > 0) { toastT--; if (toastT === 0) refreshToast(); }
    var a = anim;
    if (a.state === 'idle') return;
    a.t++;
    if (a.state === 'swap') {
      if (a.t >= SWAP_F) {
        var m = matchSet(grid);
        if (countMatches(grid) > 0) {
          movesLeft--;
          marks = m; combo = 1;
          grant(marks, combo);
          anim = { state: 'clear', t: 0 };
          markClear(); refreshHud();
        } else {
          swapG(grid, pending.r1, pending.c1, pending.r2, pending.c2);   // 换回去
          var e1 = cellEls[pending.r1][pending.c1], e2 = cellEls[pending.r2][pending.c2];
          e1.classList.remove('nope'); void e1.offsetWidth; e1.classList.add('nope');
          e2.classList.remove('nope'); void e2.offsetWidth; e2.classList.add('nope');
          sfx.nope();
          anim = { state: 'swapback', t: 0 };
          paintCell(pending.r1, pending.c1); paintCell(pending.r2, pending.c2);
        }
      }
    } else if (a.state === 'swapback') {
      if (a.t >= SWAP_F) { anim = { state: 'idle', t: 0 }; pending = null; }
    } else if (a.state === 'clear') {
      if (a.t >= CLEAR_F) {
        for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (marks[r][c]) grid[r][c] = -1;
        marks = null;
        gravity();
        anim = { state: 'fall', t: 0 };
        paintAll();
        for (var r2 = 0; r2 < N; r2++) for (var c2 = 0; c2 < N; c2++) cellEls[r2][c2].classList.add('drop');
      }
    } else if (a.state === 'fall') {
      if (a.t >= FALL_F) {
        anim = { state: 'idle', t: 0 }; pending = null;
        if (countMatches(grid) > 0) {          // 连锁
          combo++;
          marks = matchSet(grid);
          grant(marks, combo);
          anim = { state: 'clear', t: 0 };
          markClear();
        } else {
          combo = 0;
          resolveDeadlock();
          paintAll();
          refreshHud();
          if (levelScore >= targetFor(level)) { endGame(true); return; }
          if (movesLeft <= 0) { endGame(false); return; }
        }
      }
    }
  }
  function grant(m, c) {
    var n = 0, r, cc;
    for (r = 0; r < N; r++) for (cc = 0; cc < N; cc++) if (m[r][cc]) n++;
    var gain = 10 * n * c * c;
    score += gain; levelScore += gain;
    sfx.match(Math.min(c, 4));
    refreshHud();
  }

  // ===== 输入 =====
  var lastActT = 0, lastActR = -1, lastActC = -1;
  function resetDedup() { lastActT = 0; lastActR = -1; lastActC = -1; }
  function tapCell(r, c) {
    if (over) return;
    var now = Date.now();
    if (r === lastActR && c === lastActC && now - lastActT < DEDUP_MS) return;   // 同一动作被多源重复触发
    lastActT = now; lastActR = r; lastActC = c;
    begin();
    if (anim.state !== 'idle') return;
    cursor = { r: r, c: c };
    if (sel && sel.r === r && sel.c === c) { sel = null; paintCell(r, c); return; }
    if (sel && Math.abs(sel.r - r) + Math.abs(sel.c - c) === 1) {
      var s = sel;
      sel = null;
      paintCell(s.r, s.c);
      trySwap(s.r, s.c, r, c);
      return;
    }
    var prev = sel;
    sel = { r: r, c: c };
    if (prev) paintCell(prev.r, prev.c);
    paintCell(r, c);
    sfx.pick();
  }
  function cellFromPoint(clientX, clientY) {
    var rect = boardEl.getBoundingClientRect();
    var cs = rect.width / N, gap = 0;
    var r = Math.floor((clientY - rect.top) / cs), c = Math.floor((clientX - rect.left) / cs);
    if (r < 0 || r >= N || c < 0 || c >= N) return null;
    void gap;
    return { r: r, c: c };
  }
  var dragFrom = null, dragging = false;
  boardEl.addEventListener('pointerdown', function (e) {
    if (anim.state !== 'idle') return;
    var cell = cellFromPoint(e.clientX, e.clientY);
    if (!cell) return;
    if (e.cancelable) e.preventDefault();
    dragFrom = cell; dragging = true;
    tapCell(cell.r, cell.c);
    try { boardEl.setPointerCapture && boardEl.setPointerCapture(e.pointerId); } catch (err) {}
  });
  boardEl.addEventListener('pointermove', function (e) {
    if (!dragging || !dragFrom || anim.state !== 'idle') return;
    var rect = boardEl.getBoundingClientRect();
    var cs = rect.width / N;
    var dr = Math.round((e.clientY - rect.top) / cs - 0.5) - dragFrom.r;
    var dc = Math.round((e.clientX - rect.left) / cs - 0.5) - dragFrom.c;
    if (Math.abs(dr) + Math.abs(dc) === 1) {
      var r2 = dragFrom.r + dr, c2 = dragFrom.c + dc;
      if (r2 >= 0 && r2 < N && c2 >= 0 && c2 < N) {
        dragging = false;
        resetDedup();
        trySwap(dragFrom.r, dragFrom.c, r2, c2);
      }
    }
  });
  function endDrag() { dragging = false; dragFrom = null; }
  boardEl.addEventListener('pointerup', endDrag);
  boardEl.addEventListener('pointercancel', endDrag);
  boardEl.addEventListener('click', function (e) {           // click 兜底（pointer 未生效 / 合成点击）
    var el = e.target;
    while (el && el !== boardEl && !(el.dataset && el.dataset.r !== undefined)) el = el.parentNode;
    if (!el || el === boardEl || el.dataset.r === undefined) return;
    tapCell(parseInt(el.dataset.r, 10), parseInt(el.dataset.c, 10));
  });

  document.getElementById('btn-restart').addEventListener('click', restart);
  document.getElementById('btn-next').addEventListener('click', function () { newGame(level + 1, false); });
  document.getElementById('btn-again').addEventListener('click', function () { newGame(1, false); });
  // 点面板空白处也能开局（手机盲点也要进得去；按钮除外，免得点 NEXT/SHARE 就开局）
  document.addEventListener('click', function (e) {
    var el = e.target;
    while (el && el !== document.body) { if (el.tagName === 'BUTTON') return; el = el.parentNode; }
    begin();
  });

  window.addEventListener('keydown', function (e) {
    var k = String(e.key || '').toLowerCase();
    if (k === 'arrowleft' || k === 'a') { cursor.c = (cursor.c - 1 + N) % N; paintAll(); e.preventDefault(); return; }
    if (k === 'arrowright' || k === 'd') { cursor.c = (cursor.c + 1) % N; paintAll(); e.preventDefault(); return; }
    if (k === 'arrowup' || k === 'w') { cursor.r = (cursor.r - 1 + N) % N; paintAll(); e.preventDefault(); return; }
    if (k === 'arrowdown' || k === 's') { cursor.r = (cursor.r + 1) % N; paintAll(); e.preventDefault(); return; }
    if (k === 'enter' || k === ' ') { resetDedup(); tapCell(cursor.r, cursor.c); e.preventDefault(); return; }
    if (k === 'escape') { var p = sel; sel = null; if (p) paintCell(p.r, p.c); return; }
    if (k === 'r') { restart(); e.preventDefault(); return; }
  });

  // ===== 主循环 =====
  var last = performance.now(), acc = 0;
  function loop(ts) {
    requestAnimationFrame(loop);            // ★ 先排下一帧，单帧异常不连坐
    var dt = Math.min((ts - last) / 16.666, 2.5);
    last = ts;
    acc += dt;
    var guard = 0;
    while (acc >= 1 && guard++ < 8) { acc -= 1; step(); }
  }
  document.addEventListener('visibilitychange', function () { last = performance.now(); acc = 0; });
  requestAnimationFrame(loop);

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(fit, 80);
  });
  window.addEventListener('orientationchange', function () { setTimeout(fit, 200); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  window.addEventListener('load', function () { setTimeout(fit, 300); });

  newGame(1, false);
})();
