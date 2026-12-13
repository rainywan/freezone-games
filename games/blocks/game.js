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
  'game.block-drop': '方块下落',
  'blockDrop.docTitle': '方块下落 — 免费在线俄罗斯方块类游戏',
  'blockDrop.title': '方块下落',
  'blockDrop.subtitle': '堆叠 · 消行 · 生存',
  'blockDrop.tip': '点箭头移动，⟳ 旋转，↔ 暂存，⤓ 直落。<br>填满一行就能消掉。',
  'blockDrop.hudScore': '得分',
  'blockDrop.hudLevel': '等级',
  'blockDrop.hudLines': '消行',
  'blockDrop.hudBest': '最高',
  'blockDrop.finalLabel': '最终得分',
  'blockDrop.fourLineClear': '{n} 次四行消除',
  'blockDrop.first': '第一次堆叠 —— 祝你好运！',
  'blockDrop.ariaLeft': '向左移动',
  'blockDrop.ariaRight': '向右移动',
  'blockDrop.ariaRotate': '旋转',
  'blockDrop.ariaSoft': '软降',
  'blockDrop.ariaHard': '硬降',
  'blockDrop.canvasNext': '下一个',
  'blockDrop.canvasHold': '暂存',
  'blockDrop.paused': '已暂停',
  'blockDrop.resume': '点继续回到游戏',
  'blockDrop.linesCleared': '消除 {n} 行',
  'blockDrop.finalLevel': '第 {n} 关',
};

(function () {
  'use strict';

  // ===== Canvas =====
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var W = 480, H = 640;
  var COLS = 10, ROWS = 20;
  var CELL = 27;
  var BOARD_W = COLS * CELL, BOARD_H = ROWS * CELL;
  var BX = 24, BY = (H - BOARD_H) / 2;

  function fitDPR() {
    var dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fitDPR();
  window.addEventListener('resize', fitDPR);

  if (!ctx.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      this.moveTo(x + r, y);
      this.arcTo(x + w, y, x + w, y + h, r);
      this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r);
      this.arcTo(x, y, x + w, y, r);
      this.closePath();
      return this;
    };
  }

  // ===== Sound =====
  var audioCtx = null, muted = false;
  function beep(freq, dur, type, vol) {
    if (muted) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.1, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + dur);
    } catch (e) {}
  }
  var sfx = {
    move:  function () { beep(240, 0.03, 'square', 0.04); },
    rotate:function () { beep(420, 0.05, 'square', 0.05); },
    lock:  function () { beep(180, 0.06, 'sine', 0.07); },
    clear: function (n) {
      var notes = [523, 659, 784, 1046];
      for (var i = 0; i < Math.min(n + 1, 4); i++) {
        (function (f, delay) { setTimeout(function () { beep(f, 0.14, 'sine', 0.1); }, delay); })(notes[i], i * 90);
      }
    },
    level: function () { [659, 880, 1046].forEach(function (f, i) { setTimeout(function () { beep(f, 0.13, 'triangle', 0.09); }, i * 100); }); },
    over:  function () { beep(200, 0.3, 'sawtooth', 0.13); setTimeout(function () { beep(120, 0.45, 'sawtooth', 0.12); }, 170); }
  };
  var muteBtn = document.getElementById('mute-btn');
  muteBtn.addEventListener('click', function (e) {
    e.stopPropagation(); muted = !muted;
    muteBtn.textContent = muted ? '🔇' : '🔊';
  });

  // ===== Pieces =====
  // each piece: list of rotation states, each state = array of [x,y] cells in a 4x4 box
  var SHAPES = {
    I: { color: '#4dd0e1', cells: [
      [[0,1],[1,1],[2,1],[3,1]],
      [[2,0],[2,1],[2,2],[2,3]],
      [[0,2],[1,2],[2,2],[3,2]],
      [[1,0],[1,1],[1,2],[1,3]]
    ] },
    J: { color: '#5c6bc0', cells: [
      [[0,0],[0,1],[1,1],[2,1]],
      [[1,0],[2,0],[1,1],[1,2]],
      [[0,1],[1,1],[2,1],[2,2]],
      [[1,0],[1,1],[0,2],[1,2]]
    ] },
    L: { color: '#ffb74d', cells: [
      [[2,0],[0,1],[1,1],[2,1]],
      [[1,0],[1,1],[1,2],[2,2]],
      [[0,1],[1,1],[2,1],[0,2]],
      [[0,0],[1,0],[1,1],[1,2]]
    ] },
    O: { color: '#ffd76e', cells: [
      [[1,0],[2,0],[1,1],[2,1]],
      [[1,0],[2,0],[1,1],[2,1]],
      [[1,0],[2,0],[1,1],[2,1]],
      [[1,0],[2,0],[1,1],[2,1]]
    ] },
    S: { color: '#81c784', cells: [
      [[1,0],[2,0],[0,1],[1,1]],
      [[1,0],[1,1],[2,1],[2,2]],
      [[1,1],[2,1],[0,2],[1,2]],
      [[0,0],[0,1],[1,1],[1,2]]
    ] },
    T: { color: '#ba68c8', cells: [
      [[1,0],[0,1],[1,1],[2,1]],
      [[1,0],[1,1],[2,1],[1,2]],
      [[0,1],[1,1],[2,1],[1,2]],
      [[1,0],[0,1],[1,1],[1,2]]
    ] },
    Z: { color: '#e57373', cells: [
      [[0,0],[1,0],[1,1],[2,1]],
      [[2,0],[1,1],[2,1],[1,2]],
      [[0,1],[1,1],[1,2],[2,2]],
      [[1,0],[0,1],[1,1],[0,2]]
    ] }
  };
  var KEYS = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

  var STATE = { READY: 0, PLAYING: 1, PAUSED: 2, OVER: 3 };
  var state = STATE.READY;
  var BEST_KEY = 'blockdrop_best_v1';
  var best = parseInt(scores.get(BEST_KEY) || '0', 10) || 0;

  var board, cur, nextKey, holdKey, holdUsed, score, lines, level, dropAcc, dropMs;
  var clearing, clearT, shake, frames, lineCounts;

  function newBoard() {
    var b = [];
    for (var r = 0; r < ROWS; r++) { b.push([]); for (var c = 0; c < COLS; c++) b[r].push(null); }
    return b;
  }

  function randKey() { return KEYS[Math.floor(Math.random() * KEYS.length)]; }

  function spawn() {
    var key = nextKey || randKey();
    nextKey = randKey();
    cur = { key: key, rot: 0, x: 3, y: -1 };
    holdUsed = false;
    if (collides(cur, 0, 0, 0)) {
      // try nudging up once; if still blocked → top out
      if (collides({ key: key, rot: 0, x: 3, y: -2 }, 0, 0, 0)) { gameOver(); return false; }
      cur.y = -2;
    }
    return true;
  }

  function cellsOf(piece, rot, x, y) {
    var shape = SHAPES[piece].cells[((rot % 4) + 4) % 4];
    return shape.map(function (c) { return { x: x + c[0], y: y + c[1] }; });
  }

  function collides(piece, dx, dy, drot) {
    var cs = cellsOf(piece.key, piece.rot + drot, piece.x + dx, piece.y + dy);
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      if (c.x < 0 || c.x >= COLS || c.y >= ROWS) return true;
      if (c.y >= 0 && board[c.y][c.x]) return true;
    }
    return false;
  }

  function tryRotate() {
    if (clearing || state !== STATE.PLAYING) return;
    var kicks = [0, 1, -1, 2, -2];   // simple wall kicks
    for (var k = 0; k < kicks.length; k++) {
      if (!collides(cur, kicks[k], 0, 1)) {
        cur.rot += 1;
        cur.x += kicks[k];
        sfx.rotate();
        return;
      }
    }
  }

  function move(dx) {
    if (clearing || state !== STATE.PLAYING) return;
    if (!collides(cur, dx, 0, 0)) { cur.x += dx; sfx.move(); }
  }

  function softDrop() {
    if (clearing || state !== STATE.PLAYING) return;
    if (!collides(cur, 0, 1, 0)) { cur.y += 1; score += 1; updateHud(); dropAcc = 0; }
    else lockPiece();
  }

  function hardDrop() {
    if (clearing || state !== STATE.PLAYING) return;
    var dropped = 0;
    while (!collides(cur, 0, 1, 0)) { cur.y += 1; dropped++; }
    score += dropped * 2;
    updateHud();
    shake = 0;
    lockPiece();
  }

  function hold() {
    if (clearing || state !== STATE.PLAYING || holdUsed) return;
    var prev = holdKey;
    holdKey = cur.key;
    if (prev) {
      cur = { key: prev, rot: 0, x: 3, y: -1 };
    } else {
      spawn();
    }
    holdUsed = true;
    sfx.rotate();
  }

  function lockPiece() {
    var cs = cellsOf(cur.key, cur.rot, cur.x, cur.y);
    var outOfBounds = false;
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      if (c.y < 0) { outOfBounds = true; continue; }
      board[c.y][c.x] = SHAPES[cur.key].color;
    }
    sfx.lock();

    // find full lines
    var full = [];
    for (var r = 0; r < ROWS; r++) {
      var complete = true;
      for (var q = 0; q < COLS; q++) if (!board[r][q]) { complete = false; break; }
      if (complete) full.push(r);
    }

    if (full.length) {
      clearing = full; clearT = 1;
      var base = [0, 40, 100, 300, 1200][full.length] || 1200;
      score += base * level;
      lines += full.length;
      lineCounts[full.length] = (lineCounts[full.length] || 0) + 1;
      sfx.clear(full.length);
      updateHud();
      // remove rows after a short flash
      setTimeout(function () {
        for (var i = 0; i < full.length; i++) {
          board.splice(full[i], 1);
          board.unshift(new Array(COLS).fill(null));
        }
        var newLevel = 1 + Math.floor(lines / 10);
        if (newLevel > level) {
          level = newLevel;
          dropMs = Math.max(250, 1050 - (level - 1) * 55);
          sfx.level();
          updateHud();
        }
        clearing = null;
        if (outOfBounds) { gameOver(); return; }
        if (!spawn()) return;
      }, 180);
      return;
    }

    if (outOfBounds) { gameOver(); return; }
    spawn();
  }

  function gravityMs() { return Math.max(250, 1050 - (level - 1) * 55); }

  function updateHud() {
    document.getElementById('hud-score').textContent = score;
    document.getElementById('hud-level').textContent = level;
    document.getElementById('hud-lines').textContent = lines;
    document.getElementById('hud-best').textContent = best;
  }
  function refreshBest() {
    document.getElementById('start-best').textContent = best > 0 ? t('common.bestScore', { n: best }) : t('blockDrop.first');
    document.getElementById('over-best').textContent = t('common.bestLabel', { n: best });
  }
  function renderOverStats() {
    document.getElementById('over-stats').innerHTML =
      t('blockDrop.finalLevel', { n: level }) + ' · ' + t('blockDrop.linesCleared', { n: lines }) + '<br>' +
      (lineCounts[4] ? '🧊 ' + t('blockDrop.fourLineClear', { n: lineCounts[4] }) : '&nbsp;');
  }
  refreshBest();

  function reset() {
    board = newBoard();
    score = 0; lines = 0; level = 1; dropAcc = 0; dropMs = gravityMs();
    holdKey = null; holdUsed = false; nextKey = randKey();
    clearing = null; clearT = 0; shake = 0; frames = 0;
    lineCounts = {};
    spawn();
    updateHud();
  }
  function startGame() {
    reset();
    state = STATE.PLAYING;
    pause.textContent = '暂停';
    document.getElementById('start-overlay').classList.add('hidden');
    document.getElementById('over-overlay').classList.add('hidden');
  }
  function retry() { startGame(); }
  function gameOver() {
    state = STATE.OVER;
    notifyGame('game-result', 'lose');
    sfx.over();
    var isRecord = score > best;
    if (isRecord) { best = score; scores.set(BEST_KEY, String(best)); }
    document.getElementById('final-score').textContent = score;
    document.getElementById('new-record').classList.toggle('hidden', !isRecord);
    renderOverStats();
    refreshBest();
    document.getElementById('medal').textContent = score >= 8000 ? '👑' : score >= 4000 ? '🥇' : score >= 1500 ? '🥈' : score >= 500 ? '🥉' : '🧊';
    document.getElementById('over-overlay').classList.remove('hidden');
  }

  // ===== Input =====
  var pause = document.getElementById('pause');
  pause.addEventListener('click', togglePause);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && state === STATE.PLAYING) togglePause();
  });
  function togglePause() {
    if (state === STATE.PLAYING) { state = STATE.PAUSED; pause.textContent = '继续'; }
    else if (state === STATE.PAUSED) { state = STATE.PLAYING; pause.textContent = '暂停'; }
  }
  window.addEventListener('keydown', function (e) {
    if (e.code === 'Space') { e.preventDefault(); if (state === STATE.READY) startGame(); else if (state === STATE.OVER) retry(); else hardDrop(); return; }
    if (state === STATE.OVER) return;
    switch (e.key) {
      case 'ArrowLeft': case 'a': case 'A': e.preventDefault(); move(-1); break;
      case 'ArrowRight': case 'd': case 'D': e.preventDefault(); move(1); break;
      case 'ArrowDown': case 's': case 'S': e.preventDefault(); softDrop(); break;
      case 'ArrowUp': case 'w': case 'W': e.preventDefault(); tryRotate(); break;
      case 'c': case 'C': e.preventDefault(); hold(); break;
      case 'p': case 'P': case 'Escape': e.preventDefault(); togglePause(); break;
    }
  });

  document.querySelectorAll('.touch-pad button').forEach(function (b) {
    b.addEventListener('click', function () {
      var act = b.dataset.act;
      if (act === 'hold') hold();
      else if (act === 'left') move(-1);
      else if (act === 'right') move(1);
      else if (act === 'rotate') tryRotate();
      else if (act === 'soft') softDrop();
      else if (act === 'hard') hardDrop();
    });
  });

  // swipe on the board: down = hard drop, tap = rotate
  var tsX = null, tsY = null;
  var wrap = document.getElementById('wrap');
  wrap.addEventListener('touchstart', function (e) {
    if (e.target.closest('button')) return;
    tsX = e.touches[0].clientX; tsY = e.touches[0].clientY;
  }, { passive: true });
  wrap.addEventListener('touchend', function (e) {
    if (tsX === null) return;
    var dx = e.changedTouches[0].clientX - tsX;
    var dy = e.changedTouches[0].clientY - tsY;
    tsX = tsY = null;
    if (Math.abs(dx) < 20 && Math.abs(dy) < 20) { tryRotate(); return; }
    if (Math.abs(dy) > Math.abs(dx)) { if (dy > 30) hardDrop(); else softDrop(); }
    else { move(dx > 0 ? 1 : -1); }
  }, { passive: true });

  document.getElementById('btn-start').addEventListener('click', startGame);
  document.getElementById('btn-retry').addEventListener('click', retry);
  // ===== Update =====
  function update(dt) {
    frames++;
    if (shake > 0) shake = Math.max(0, shake - dt);
    if (clearT > 0) clearT = Math.max(0, clearT - 0.06 * dt);
    if (state !== STATE.PLAYING || clearing) return;

    dropAcc += 16.666 * dt;
    if (dropAcc >= dropMs) {
      dropAcc = 0;
      if (!collides(cur, 0, 1, 0)) cur.y += 1;
      else lockPiece();
    }
  }

  // ===== Draw =====
  function drawCell(x, y, color, alpha) {
    var px = BX + x * CELL, py = BY + y * CELL;
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(px + 1, py + 1, CELL - 2, CELL - 2, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    ctx.beginPath();
    ctx.roundRect(px + 3, py + 3, CELL - 6, 5, 3);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawMini(x, y, key, cellSize) {
    if (!key) return;
    var shape = SHAPES[key].cells[0];
    for (var i = 0; i < shape.length; i++) {
      var px = x + shape[i][0] * cellSize, py = y + shape[i][1] * cellSize;
      ctx.fillStyle = SHAPES[key].color;
      ctx.beginPath();
      ctx.roundRect(px + 1, py + 1, cellSize - 2, cellSize - 2, 3);
      ctx.fill();
    }
  }

  function draw() {
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

    // background
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#111d2c');
    bg.addColorStop(1, '#1b2f42');
    ctx.fillStyle = bg;
    ctx.fillRect(-20, -20, W + 40, H + 40);

    // board well
    ctx.fillStyle = 'rgba(0,0,0,.42)';
    ctx.beginPath();
    ctx.roundRect(BX - 6, BY - 6, BOARD_W + 12, BOARD_H + 12, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(BX - 6, BY - 6, BOARD_W + 12, BOARD_H + 12, 10);
    ctx.stroke();

    // grid
    ctx.strokeStyle = 'rgba(255,255,255,.05)';
    ctx.lineWidth = 1;
    for (var c = 1; c < COLS; c++) {
      ctx.beginPath(); ctx.moveTo(BX + c * CELL, BY); ctx.lineTo(BX + c * CELL, BY + BOARD_H); ctx.stroke();
    }
    for (var r = 1; r < ROWS; r++) {
      ctx.beginPath(); ctx.moveTo(BX, BY + r * CELL); ctx.lineTo(BX + BOARD_W, BY + r * CELL); ctx.stroke();
    }

    // settled blocks
    for (var y = 0; y < ROWS; y++) {
      for (var x = 0; x < COLS; x++) {
        if (!board[y][x]) continue;
        var isClearingRow = clearing && clearing.indexOf(y) >= 0;
        drawCell(x, y, isClearingRow ? '#ffffff' : board[y][x], isClearingRow ? clearT : 1);
      }
    }

    if (state !== STATE.OVER && cur) {
      var cs = cellsOf(cur.key, cur.rot, cur.x, cur.y);
      var color = SHAPES[cur.key].color;

      // ghost piece
      var gy = cur.y;
      while (true) {
        var ok = true;
        var gcs = cellsOf(cur.key, cur.rot, cur.x, gy + 1);
        for (var g = 0; g < gcs.length; g++) {
          var gc = gcs[g];
          if (gc.x < 0 || gc.x >= COLS || gc.y >= ROWS || (gc.y >= 0 && board[gc.y][gc.x])) { ok = false; break; }
        }
        if (!ok) break;
        gy++;
      }
      var ghost = cellsOf(cur.key, cur.rot, cur.x, gy);
      for (var q = 0; q < ghost.length; q++) {
        if (ghost[q].y < 0) continue;
        drawCell(ghost[q].x, ghost[q].y, color, 0.16);
      }

      // active piece
      for (var i = 0; i < cs.length; i++) {
        if (cs[i].y < 0) continue;
        drawCell(cs[i].x, cs[i].y, color);
      }
    }

    // side panels: NEXT + HOLD
    var panelX = BX + BOARD_W + 22;
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    ctx.beginPath();
    ctx.roundRect(panelX, BY + 118, 104, 92, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.6)';
    ctx.font = '700 11px -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(t('blockDrop.canvasNext'), panelX + 12, BY + 138);
    drawMini(panelX + 22, BY + 150, nextKey, 18);

    ctx.fillStyle = 'rgba(255,255,255,.05)';
    ctx.beginPath();
    ctx.roundRect(panelX, BY + 222, 104, 92, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.6)';
    ctx.fillText(t('blockDrop.canvasHold'), panelX + 12, BY + 242);
    drawMini(panelX + 22, BY + 254, holdKey, 18);

    if (state === STATE.PAUSED) {
      ctx.fillStyle = 'rgba(8,16,28,.7)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      ctx.font = '800 26px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t('blockDrop.paused'), W / 2, H / 2 - 6);
      ctx.font = '600 13px -apple-system, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      ctx.fillText(t('blockDrop.resume'), W / 2, H / 2 + 22);
    }

    ctx.restore();
  }

  // ===== Loop =====
  var last = performance.now();
  function loop(t) {
    // 先排下一帧：即使某帧 update/draw 抛异常，也只是这一帧没画完，
    // 不会让「下一帧永远排不上」→ 游戏永久冻结（实战踩过：一次 TypeError 冻死整局）
    requestAnimationFrame(loop);
    var dt = Math.min((t - last) / 16.666, 2.5);
    last = t;
    update(dt);
    draw();
  }
  reset();
  state = STATE.READY;
  requestAnimationFrame(loop);

  document.addEventListener('visibilitychange', function () { last = performance.now(); });
})();
