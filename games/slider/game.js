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
  'game.slide-puzzle': '数字滑盘',
  'slidePuzzle.final': '用了 <b>{m}</b> 步 · {t}',
  'slidePuzzle.first': '还没有记录 —— 先拼一局吧！',
  'slidePuzzle.hudBest': '最佳',
  'slidePuzzle.hudMoves': '步数',
  'slidePuzzle.hudTime': '用时',
  'slidePuzzle.mode3': '3 × 3 拼图',
  'slidePuzzle.mode4': '4 × 4 拼图',
  'slidePuzzle.mode5': '5 × 5 拼图',
  'slidePuzzle.over': '拼好啦！',
};

(function () {
  'use strict';

  var panel = document.getElementById('panel');
  var boardEl = document.getElementById('board');
  var BEST_KEY = 'slide_puzzle_best_v1';
  var KEYS = { '3': 'slidePuzzle.mode3', '4': 'slidePuzzle.mode4', '5': 'slidePuzzle.mode5' };
  var PAR = { 3: 45, 4: 80, 5: 130 };     // 三星门槛：步数 ≤ par

  var size = 3;
  var board = [];            // board[idx] = 数字(0 = 空格)；idx = row * size + col
  var tiles = {};            // 数字 -> DOM 元素
  var moves = 0, started = false, solved = false;
  var startTime = 0, frozen = 0;
  var timerId = null;
  var best = {};
  try { best = JSON.parse(scores.get(BEST_KEY) || '{}') || {}; } catch (e) { best = {}; }

  // ===== Sound =====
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
    slide: function () { beep(320, 0.05, 'triangle', 0.05); },
    win:   function () {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        setTimeout(function () { beep(f, 0.18, 'triangle', 0.09); }, i * 95);
      });
    }
  };
  var muteBtn = document.getElementById('mute-btn');
  muteBtn.addEventListener('click', function (e) {
    e.stopPropagation(); muted = !muted;
    muteBtn.textContent = muted ? '🔇' : '🔊';
  });

  // ===== Helpers =====
  function idxToRC(i) { return { r: (i / size) | 0, c: i % size }; }
  function neighborIdx(i) {
    var p = idxToRC(i), out = [];
    if (p.r > 0) out.push(i - size);
    if (p.r < size - 1) out.push(i + size);
    if (p.c > 0) out.push(i - 1);
    if (p.c < size - 1) out.push(i + 1);
    return out;
  }
  function blankIdx() { return board.indexOf(0); }
  function isSolved() {
    for (var i = 0; i < size * size - 1; i++) if (board[i] !== i + 1) return false;
    return board[size * size - 1] === 0;
  }
  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function elapsed() { return solved ? frozen : (started ? (Date.now() - startTime) / 1000 : 0); }

  // ===== Build =====
  // 打乱用的是「从已完成局面随机走合法步」——这样天然保证可解，
  // 不需要再做逆序数校验。过滤掉上一步的位置，避免来回原地走。
  function scramble() {
    var total = size * size;
    board = [];
    for (var i = 0; i < total - 1; i++) board.push(i + 1);
    board.push(0);
    var blank = total - 1, prev = -1;
    var steps = total * 26;
    for (var s = 0; s < steps; s++) {
      var nb = neighborIdx(blank).filter(function (x) { return x !== prev; });
      if (!nb.length) nb = neighborIdx(blank);
      var pick = nb[(Math.random() * nb.length) | 0];
      board[blank] = board[pick]; board[pick] = 0;
      prev = blank; blank = pick;
    }
    if (isSolved()) return scramble();
  }

  function build() {
    boardEl.innerHTML = '';
    tiles = {};
    var total = size * size;
    for (var n = 1; n < total; n++) {
      var el = document.createElement('div');
      el.className = 'tile';
      el.dataset.num = String(n);
      el.textContent = String(n);
      boardEl.appendChild(el);
      tiles[n] = el;
    }
    layout();
  }

  function layout() {
    var cs = boardEl.clientWidth / size;
    if (!cs) return;
    var side = Math.round(cs - Math.max(5, cs * 0.07));
    var inset = Math.round((cs - side) / 2);
    Object.keys(tiles).forEach(function (n) {
      var el = tiles[n], i = board.indexOf(parseInt(n, 10));
      var p = idxToRC(i);
      el.style.width = side + 'px';
      el.style.height = side + 'px';
      el.style.fontSize = Math.round(side * 0.36) + 'px';
      el.style.transform = 'translate(' + (p.c * cs + inset) + 'px,' + (p.r * cs + inset) + 'px)';
      el.classList.toggle('done', i === parseInt(n, 10) - 1);
    });
  }

  // ===== HUD =====
  function refreshBest() {
    var b = best[String(size)];
    var txt = b ? (b.m + ' · ' + fmtTime(b.t)) : '—';
    document.getElementById('hud-best').textContent = txt;
    document.getElementById('over-best').textContent = b
      ? t('common.bestLabel', { n: b.m + ' · ' + fmtTime(b.t) })
      : '';
  }
  function refreshHud() {
    document.getElementById('hud-moves').textContent = moves;
    document.getElementById('hud-time').textContent = fmtTime(elapsed());
  }
  var lastFinal = null;
  function refreshFinal() {
    if (!lastFinal) return;
    document.getElementById('final-line').innerHTML =
      t('slidePuzzle.final', { m: lastFinal.m, t: fmtTime(lastFinal.t) });
  }
  function refreshAll() { refreshBest(); refreshHud(); refreshFinal(); refreshModes(); }

  function refreshModes() {
    Array.prototype.forEach.call(document.querySelectorAll('#modes button'), function (b) {
      b.classList.toggle('on', parseInt(b.dataset.mode, 10) === size);
      b.title = t(KEYS[b.dataset.mode]);
    });
  }

  // ===== Game flow =====
  var overOverlay = document.getElementById('over-overlay');

  function newGame() {
    solved = false; started = false; moves = 0;
    frozen = 0; startTime = 0; lastFinal = null;
    scramble(); build();
    overOverlay.classList.add('hidden');
    refreshBest(); refreshHud();
    if (timerId) { clearInterval(timerId); timerId = null; }
  }

  function begin() {
    if (started) return;
    started = true; startTime = Date.now();
    if (timerId) clearInterval(timerId);
    timerId = setInterval(function () { if (started && !solved) refreshHud(); }, 200);
  }

  function tryMoveIndex(target) {
    if (solved || !board.length) return false;
    var blank = blankIdx();
    if (target < 0 || target >= size * size || target === blank) return false;
    if (neighborIdx(blank).indexOf(target) < 0) return false;   // 只允许与空格相邻的块滑入
    var n = board[target];
    board[blank] = n; board[target] = 0;
    moves++;
    begin();
    sfx.slide();
    layout(); refreshHud();
    if (isSolved()) win();
    return true;
  }

  function moveBlank(dir) {
    var blank = blankIdx(), p = idxToRC(blank), target = -1;
    if (dir === 'left' && p.c > 0) target = blank - 1;
    if (dir === 'right' && p.c < size - 1) target = blank + 1;
    if (dir === 'up' && p.r > 0) target = blank - size;
    if (dir === 'down' && p.r < size - 1) target = blank + size;
    if (target < 0) return;
    tryMoveIndex(target);
  }

  function win() {
    solved = true; frozen = elapsed();
    if (timerId) { clearInterval(timerId); timerId = null; }
    sfx.win();
    var par = PAR[size] || 80;
    var stars = moves <= par ? 3 : (moves <= par * 1.6 ? 2 : 1);
    var rec = false;
    var prev = best[String(size)];
    if (!prev || moves < prev.m || (moves === prev.m && frozen < prev.t)) {
      best[String(size)] = { m: moves, t: Math.round(frozen * 10) / 10 };
      try { scores.set(BEST_KEY, JSON.stringify(best)); } catch (e) {}
      rec = true;
    }
    lastFinal = { m: moves, t: frozen };
    document.getElementById('stars').textContent = ['★☆☆', '★★☆', '★★★'][stars - 1];
    document.getElementById('new-record').classList.toggle('hidden', !rec);
    refreshFinal();
    refreshBest();
    overOverlay.classList.remove('hidden');
    notifyGame('game-result', 'win');
  }

  // ===== Input =====
  var downX = 0, downY = 0, downTile = null;
  boardEl.addEventListener('pointerdown', function (e) {
    downX = e.clientX; downY = e.clientY;
    downTile = e.target && e.target.dataset && e.target.dataset.num
      ? parseInt(e.target.dataset.num, 10) : null;
    if (boardEl.setPointerCapture && e.pointerId !== undefined) {
      try { boardEl.setPointerCapture(e.pointerId); } catch (err) {}
    }
  });
  boardEl.addEventListener('pointerup', function (e) {
    var dx = e.clientX - downX, dy = e.clientY - downY;
    var adx = Math.abs(dx), ady = Math.abs(dy);
    if (Math.max(adx, ady) > 24) {                 // 滑动：空格朝手指方向移动
      if (adx > ady) moveBlank(dx > 0 ? 'left' : 'right');
      else moveBlank(dy > 0 ? 'up' : 'down');
      downTile = null;
      return;
    }
    if (downTile !== null) {
      var target = board.indexOf(downTile);
      downTile = null;
      tryMoveIndex(target);
    }
  });
  boardEl.addEventListener('pointercancel', function () { downTile = null; });

  window.addEventListener('keydown', function (e) {
    var k = String(e.key || '').toLowerCase();
    var map = {
      arrowleft: 'left', arrowright: 'right', arrowup: 'up', arrowdown: 'down',
      a: 'left', d: 'right', w: 'up', s: 'down'
    };
    if (map[k]) { e.preventDefault(); moveBlank(map[k]); return; }
    if (k === ' ') { e.preventDefault(); if (solved || !started) newGame(); }
  });

  Array.prototype.forEach.call(document.querySelectorAll('#modes button'), function (b) {
    b.addEventListener('click', function () {
      var want = parseInt(b.dataset.mode, 10);
      if (want === size) { newGame(); return; }
      size = want;
      panel.dataset.size = String(size);
      newGame();
      refreshModes();
      // 换难度后格尺寸变了（CSS 变量），等一帧重新量位置
      requestAnimationFrame(layout);
    });
  });
  document.getElementById('btn-new').addEventListener('click', newGame);
  document.getElementById('btn-again').addEventListener('click', newGame);

  window.addEventListener('resize', layout);
  refreshModes();
  newGame();
})();
