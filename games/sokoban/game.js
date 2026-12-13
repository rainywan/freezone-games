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
  'game.sokoban': '推箱子',
  'sokoban.boxes': '箱子',
  'sokoban.cleared': '已通关 {n} / {t} 关',
  'sokoban.down': '下',
  'sokoban.finalLine': '{m} 步 · 推动 {p} 次 · 最佳 {b}',
  'sokoban.first': '还没有通关记录',
  'sokoban.left': '左',
  'sokoban.levelLabel': '关卡',
  'sokoban.moves': '步数',
  'sokoban.next': '下一关',
  'sokoban.nextLevel': '下一关',
  'sokoban.over': '过关',
  'sokoban.overAll': '30 关全部通关 —— 你是仓库大师！',
  'sokoban.prev': '上一关',
  'sokoban.progress': '第 {n} / {t} 关',
  'sokoban.restart': '本关重来',
  'sokoban.right': '右',
  'sokoban.solved': '过关！点「下一关」继续。',
  'sokoban.stuck': '有箱子被顶进死角了 —— 撤销一步，换个顺序试试。',
  'sokoban.undo': '撤销',
  'sokoban.up': '上',
};

(function () {
  'use strict';

  /* ============ 关卡数据 ============ */
  /* 30 关：由 _gen-sokoban.js 反向生成（保证有解）+ 正向重放复验 + 有界 BFS 复算最少推动次数。
     图例：# 墙 / 空格 地板 / . 目标 / $ 箱子 / * 箱子在目标上 / @ 玩家 / + 玩家在目标上。
     每关注释：[关号] 尺寸 箱子数 minPushes(构造解长度)。 */
  var LEVELS = [
    /* [1] 7x7 箱子=1 minPushes=3 构造解=29 */
    ['#######', '#     #', '#   . #', '#     #', '#  $@ #', '#     #', '#######'],
    /* [2] 9x8 箱子=1 minPushes=3 构造解=73 */
    ['#########', '#       #', '#       #', '#       #', '#       #', '#       #', '# . @$  #', '#########'],
    /* [3] 9x7 箱子=1 minPushes=3 构造解=51 */
    ['#########', '#       #', '#   @$  #', '#       #', '#   .   #', '#       #', '#########'],
    /* [4] 8x8 箱子=1 minPushes=3 构造解=39 */
    ['########', '#      #', '#     .#', '#   #  #', '#      #', '#     $#', '#     @#', '########'],
    /* [5] 7x8 箱子=1 minPushes=4 构造解=26 */
    ['#######', '#     #', '#   $@#', '#     #', '# .   #', '#     #', '#     #', '#######'],
    /* [6] 6x8 箱子=2 minPushes=4 构造解=22 */
    ['######', '#    #', '#   .#', '# $  #', '# +  #', '##  $#', '#    #', '######'],
    /* [7] 7x8 箱子=2 minPushes=4 构造解=52 */
    ['#######', '#     #', '#     #', '#   #.#', '# $   #', '# @. $#', '#     #', '#######'],
    /* [8] 7x6 箱子=2 minPushes=4 构造解=40 */
    ['#######', '#   @ #', '# .#$ #', '#     #', '#*    #', '#######'],
    /* [9] 9x6 箱子=2 minPushes=4 构造解=12 */
    ['#########', '#   .$ ##', '# .     #', '#   $   #', '#  #@#  #', '#########'],
    /* [10] 9x7 箱子=2 minPushes=4 构造解=74 */
    ['#########', '#       #', '# # .   #', '#.    $ #', '#$   #  #', '#@      #', '#########'],
    /* [11] 8x7 箱子=3 minPushes=6 构造解=38 */
    ['########', '#      #', '# $  $@#', '#  .   #', '#    . #', '# $ .  #', '########'],
    /* [12] 9x7 箱子=3 minPushes=6 构造解=58 */
    ['#########', '#   . $@#', '# $ #   #', '#    .  #', '#       #', '#*      #', '#########'],
    /* [13] 7x8 箱子=4 minPushes=6 构造解=6 */
    ['#######', '##    #', '#     #', '#  . .#', '#  $#$#', '#  .$@#', '# .$ ##', '#######'],
    /* [14] 7x7 箱子=4 minPushes=6 构造解=8 */
    ['#######', '#  $. #', '# ## .#', '# .   #', '#   $$#', '##  *@#', '#######'],
    /* [15] 6x8 箱子=4 minPushes=6 构造解=22 */
    ['######', '#    #', '# .  #', '#  . #', '#.  *#', '#$$$##', '# @  #', '######'],
    /* [16] 6x8 箱子=4 minPushes=6 构造解=40 */
    ['######', '#*   #', '#..# #', '#  $ #', '#  $@#', '#$ . #', '#    #', '######'],
    /* [17] 8x8 箱子=3 minPushes=7 构造解=17 */
    ['########', '# $  . #', '#      #', '#      #', '#   .  #', '# $    #', '##@ .$ #', '########'],
    /* [18] 8x7 箱子=3 minPushes=7 构造解=37 */
    ['########', '# .  $ #', '#      #', '##     #', '# $  .##', '#@$.   #', '########'],
    /* [19] 9x7 箱子=4 minPushes=7 构造解=73 */
    ['#########', '# $. *  #', '#     . #', '#       #', '#   $@  #', '#   $ . #', '#########'],
    /* [20] 9x6 箱子=4 minPushes=7 构造解=15 */
    ['#########', '# .   $@#', '#     $ #', '#     .##', '# $ . *##', '#########'],
    /* [21] 9x6 箱子=4 minPushes=7 构造解=15 */
    ['#########', '# $  .* #', '#    $@ #', '#    .  #', '# $  .  #', '#########'],
    /* [22] 9x7 箱子=2 minPushes=8 构造解=68 */
    ['#########', '#@$   . #', '#   . # #', '#   #   #', '# $    ##', '#       #', '#########'],
    /* [23] 9x5 箱子=3 minPushes=8 构造解=18 */
    ['#########', '#   . $ #', '# .   $@#', '#   . $ #', '#########'],
    /* [24] 8x8 箱子=4 minPushes=8 构造解=18 */
    ['########', '#*     #', '#      #', '#. #$  #', '#  $@  #', '#$ . . #', '#      #', '########'],
    /* [25] 8x8 箱子=4 minPushes=8 构造解=42 */
    ['########', '#@$ .  #', '#      #', '#   .  #', '# $    #', '#      #', '# $ *. #', '########'],
    /* [26] 9x8 箱子=3 minPushes=9 构造解=23 */
    ['#########', '# .@$   #', '#       #', '#  $ $  #', '#     . #', '#     . #', '#       #', '#########'],
    /* [27] 9x7 箱子=4 minPushes=9 构造解=13 */
    ['#########', '# .*  $@#', '#      $#', '#      .#', '#       #', '# $   . #', '#########'],
    /* [28] 6x8 箱子=4 minPushes=9 构造解=23 */
    ['######', '#    #', '#$  .#', '#@$  #', '#*   #', '#. .$#', '# #  #', '######'],
    /* [29] 9x8 箱子=4 minPushes=11 构造解=11 */
    ['#########', '#       #', '#  .  ..#', '# $  $  #', '#       #', '#     #$#', '# .   $@#', '#########'],
    /* [30] 9x8 箱子=3 minPushes=12 构造解=70 */
    ['#########', '#  .  $ #', '# .     #', '#    #  #', '#     $ #', '#       #', '# .  $@ #', '#########'],
  ];

  var SCORE_KEY = 'sokoban_best_v1';

  var panel = document.getElementById('panel');
  var boardEl = document.getElementById('board');
  var sideEl = document.querySelector('.side');
  var padEl = document.querySelector('.padcol');

  var hintEl = document.getElementById('hint');
  var statusEl = document.getElementById('status');
  var overOverlay = document.getElementById('over-overlay');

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
    step:  function () { beep(300, 0.03, 'sine', 0.04); },
    push:  function () { beep(180, 0.06, 'square', 0.06); setTimeout(function () { beep(140, 0.05, 'square', 0.04); }, 40); },
    lock:  function () { beep(680, 0.07, 'triangle', 0.07); setTimeout(function () { beep(900, 0.08, 'triangle', 0.06); }, 55); },
    bad:   function () { beep(120, 0.08, 'sawtooth', 0.05); },
    undo:  function () { beep(420, 0.05, 'triangle', 0.05); },
    win:   function () { [0, 100, 200, 320].forEach(function (d, i) { setTimeout(function () { beep(520 + i * 170, 0.15, 'triangle', 0.09); }, d); }); },
    lose:  function () { beep(220, 0.2, 'sawtooth', 0.08); }
  };
  var muteBtn = document.getElementById('mute-btn');
  muteBtn.addEventListener('click', function (e) {
    e.stopPropagation(); muted = !muted;
    muteBtn.textContent = muted ? '🔇' : '🔊';
  });

  // ===== 状态 =====
  var levelIdx = 0;
  var W = 7, H = 7, CELLS = 49;
  var wall = [], goal = [];            // 静态：墙 / 目标点
  var boxes = {};                      // 动态：箱子下标 → 1
  var player = 0;
  var moves = 0, pushes = 0;
  var history = [];                    // 撤销栈：每步存一份 {player, boxes, moves, pushes}
  var solved = false, deadlocked = false;
  var lastResult = null;
  var cellEls = [], crateEls = [], walkEls = [];
  var heroEl = null, heroCell = -1;
  var store = loadStore();

  var DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  var DIRK = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };

  function loadStore() {
    var out = { cur: 0, best: {} };
    try {
      var raw = JSON.parse(scores.get(SCORE_KEY) || '{}') || {};
      if (typeof raw.cur === 'number') out.cur = Math.max(0, Math.min(LEVELS.length - 1, raw.cur | 0));
      if (raw.best && typeof raw.best === 'object') out.best = raw.best;
    } catch (e) {}
    return out;
  }
  function saveStore() {
    try { scores.set(SCORE_KEY, JSON.stringify(store)); } catch (e) {}
  }
  function clearedCount() {
    var n = 0, i;
    for (i = 0; i < LEVELS.length; i++) if (store.best[i + 1]) n++;
    return n;
  }

  // ===== 关卡装载 =====
  function loadLevel(idx, keepOverlay) {
    levelIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    var rows = LEVELS[levelIdx];
    H = rows.length; W = rows[0].length; CELLS = W * H;
    wall = []; goal = []; boxes = {}; player = 0;
    moves = 0; pushes = 0; history = [];
    solved = false; deadlocked = false; lastResult = null;
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var i = y * W + x, c = rows[y][x] || ' ';
        wall[i] = c === '#';
        goal[i] = c === '.' || c === '*' || c === '+';
        if (c === '$' || c === '*') boxes[i] = 1;
        if (c === '@' || c === '+') player = i;
      }
    }
    buildBoard();
    if (store.cur !== levelIdx) { store.cur = levelIdx; saveStore(); }
    if (!keepOverlay) overOverlay.classList.add('hidden');
    refreshAll();
  }

  // ===== 棋盘 DOM =====
  function buildBoard() {
    boardEl.innerHTML = '';
    boardEl.style.gridTemplateColumns = 'repeat(' + W + ', var(--cs))';
    boardEl.style.gridTemplateRows = 'repeat(' + H + ', var(--cs))';
    cellEls = []; crateEls = []; walkEls = [];
    for (var i = 0; i < CELLS; i++) {
      var d = document.createElement('div');
      d.className = 'scell' + (wall[i] ? ' wall' : '') + (goal[i] ? ' goal' : '');
      d.dataset.i = String(i);
      if (!wall[i]) {
        var c = document.createElement('span');
        c.className = 'crate';
        c.style.display = 'none';
        d.appendChild(c);
        crateEls[i] = c;
      } else crateEls[i] = null;
      boardEl.appendChild(d);
      cellEls[i] = d;
    }
    heroEl = document.createElement('span');
    heroEl.className = 'hero';
    if (!wall[player]) cellEls[player].appendChild(heroEl);
    heroCell = player;
    render();
  }
  function render(popIdx) {
    for (var i = 0; i < CELLS; i++) {
      var c = crateEls[i];
      if (!c) continue;
      var has = !!boxes[i];
      c.style.display = has ? 'block' : 'none';
      c.className = 'crate' + (has && goal[i] ? ' on' : '') + (has && i === popIdx ? ' pop' : '');
    }
    if (heroCell !== player) {
      if (cellEls[heroCell]) { try { cellEls[heroCell].removeChild(heroEl); } catch (e) {} }
      cellEls[player].appendChild(heroEl);
      heroCell = player;
    }
    var lm = mqLandscape.matches;
    for (var j = 0; j < CELLS; j++) {
      if (cellEls[j].className.indexOf('walk') >= 0) cellEls[j].className = cellEls[j].className.replace(/ ?walk/g, '');
    }
    if (!lm) {   // 竖屏没有 D-pad 在下面，点相邻格子是最顺手的第二输入
      for (var d2 = 0; d2 < 4; d2++) {
        var k = Object.keys(DIRV)[d2], dv = DIRV[k];
        var nx = (player % W) + dv[0], ny = ((player / W) | 0) + dv[1];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        var t = ny * W + nx;
        if (!wall[t]) cellEls[t].className += ' walk';
      }
    }
  }

  // ===== 规则 =====
  function boxCount() { var n = 0; for (var i in boxes) n++; return n; }
  function onGoalCount() { var n = 0; for (var i in boxes) if (goal[i]) n++; return n; }

  /* 死局判定（只报「不可能再有解」的情况，绝不误报）：
     ① 箱子被夹在两条互相垂直的墙之间 → 再也推不动，肯定死
     ② 箱子贴着某面墙且它所在的那条「整段可滑动区间」里没有任何目标点 → 它永远离不开这行/列 */
  function runHasGoal(i, dx, dy) {
    var x = i % W, y = (i / W) | 0;
    while (x >= 0 && y >= 0 && x < W && y < H && !wall[y * W + x]) {
      if (goal[y * W + x]) return true;
      x += dx; y += dy;
    }
    return false;
  }
  function isDeadlock() {
    for (var b in boxes) {
      var i = +b;
      if (goal[i]) continue;
      var x = i % W, y = (i / W) | 0;
      var up = y === 0 || wall[(y - 1) * W + x];
      var down = y === H - 1 || wall[(y + 1) * W + x];
      var left = x === 0 || wall[y * W + x - 1];
      var right = x === W - 1 || wall[y * W + x + 1];
      if ((up || down) && (left || right)) return true;
      if (up || down) { if (!runHasGoal(i, -1, 0) && !runHasGoal(i, 1, 0)) return true; }
      if (left || right) { if (!runHasGoal(i, 0, -1) && !runHasGoal(i, 0, 1)) return true; }
    }
    return false;
  }

  // push 一步：dir 是 'up'|'down'|'left'|'right'
  function doMove(dirName) {
    if (solved) return false;
    var dv = DIRV[dirName];
    if (!dv) return false;
    var px = player % W, py = (player / W) | 0;
    var nx = px + dv[0], ny = py + dv[1];
    if (nx < 0 || ny < 0 || nx >= W || ny >= H) { sfx.bad(); return false; }
    var t = ny * W + nx;
    if (wall[t]) { sfx.bad(); return false; }
    var snap = null;
    var pushIdx = -1;
    if (boxes[t]) {
      var bx = nx + dv[0], by = ny + dv[1];
      if (bx < 0 || by < 0 || bx >= W || by >= H) { sfx.bad(); return false; }
      var b2 = by * W + bx;
      if (wall[b2] || boxes[b2]) { sfx.bad(); return false; }
      snap = snapshot();
      delete boxes[t]; boxes[b2] = 1;
      pushes++;
      pushIdx = b2;
      sfx.push();
    } else {
      snap = snapshot();
      sfx.step();
    }
    history.push(snap);
    moves++;
    player = t;
    if (pushIdx >= 0 && goal[pushIdx]) sfx.lock();

    render(pushIdx);
    deadlocked = isDeadlock();
    var allOn = onGoalCount() === boxCount();
    if (allOn) { solveLevel(); return true; }
    renderHud(); renderStatus(); renderHint();
    return true;
  }
  function snapshot() {
    var b = {};
    for (var k in boxes) b[k] = 1;
    return { player: player, boxes: b, moves: moves, pushes: pushes };
  }
  function restore(s) {
    player = s.player;
    boxes = {};
    for (var k in s.boxes) boxes[k] = 1;
    moves = s.moves; pushes = s.pushes;
  }
  function undo() {
    if (!history.length) return false;
    restore(history.pop());
    solved = false; lastResult = null;
    overOverlay.classList.add('hidden');
    deadlocked = isDeadlock();
    render();
    refreshAll();
    sfx.undo();
    return true;
  }
  function restart() {
    loadLevel(levelIdx, false);
    sfx.undo();
  }
  function solveLevel() {
    solved = true;
    var rec = false, prev = store.best[levelIdx + 1];
    if (!prev || moves < prev) { store.best[levelIdx + 1] = moves; rec = true; }
    store.cur = Math.min(LEVELS.length - 1, Math.max(store.cur, levelIdx + (levelIdx < LEVELS.length - 1 ? 1 : 0)));
    saveStore();
    var allDone = clearedCount() === LEVELS.length;
    lastResult = {
      level: levelIdx + 1, moves: moves, pushes: pushes,
      best: store.best[levelIdx + 1], record: rec, allDone: allDone
    };
    renderHud(); renderStatus(); renderOver();
    overOverlay.classList.remove('hidden');
    notifyGame('game-result', 'win');
    sfx.win();
  }
  function gotoLevel(n) {
    var i = Math.max(0, Math.min(LEVELS.length - 1, n));
    loadLevel(i, false);
  }

  // ===== HUD / 文案 =====
  function renderHud() {
    document.getElementById('hud-level').textContent = (levelIdx + 1) + '/' + LEVELS.length;
    document.getElementById('hud-moves').textContent = String(moves);
    document.getElementById('hud-crates').textContent = onGoalCount() + '/' + boxCount();
    document.getElementById('btn-undo').disabled = history.length === 0;
    document.getElementById('btn-prev').disabled = levelIdx === 0;
    document.getElementById('btn-next').disabled = levelIdx === LEVELS.length - 1;
    document.getElementById('btn-next').classList.toggle('hot', solved);
  }
  function renderStatus() {
    statusEl.textContent = solved
      ? t('sokoban.solved')
      : t('sokoban.progress', { n: levelIdx + 1, t: LEVELS.length });
  }
  function renderHint() {
    hintEl.textContent = deadlocked && !solved ? t('sokoban.stuck') : '';
  }
  function renderOver() {
    if (!lastResult) return;
    var r = lastResult;
    document.getElementById('over-title').textContent = r.allDone
      ? t('sokoban.overAll')
      : t('sokoban.progress', { n: r.level, t: LEVELS.length });
    document.getElementById('final-line').textContent =
      t('sokoban.finalLine', { m: r.moves, p: r.pushes, b: r.best });
    document.getElementById('over-best').textContent = t('common.bestScore', { n: r.best });
    document.getElementById('new-record').classList.toggle('hidden', !r.record);
    var nb = document.getElementById('btn-next-level');
    nb.classList.toggle('hidden', r.level >= LEVELS.length);
    nb.textContent = t('sokoban.nextLevel');
  }
  function refreshAll() {
    renderHud(); renderStatus(); renderHint(); renderOver(); fit();
  }

  // ===== 输入：键盘 =====
  document.addEventListener('keydown', function (e) {
    var k = String(e.key || '').toLowerCase();
    var map = {
      arrowleft: 'left', arrowright: 'right', arrowup: 'up', arrowdown: 'down',
      a: 'left', d: 'right', w: 'up', s: 'down'
    };
    if (map[k]) { doMove(map[k]); e.preventDefault(); return; }
    if (k === 'u' || k === 'z') { undo(); e.preventDefault(); return; }
    if (k === 'r') { restart(); e.preventDefault(); return; }
    if (k === 'n') { if (levelIdx < LEVELS.length - 1) gotoLevel(levelIdx + 1); e.preventDefault(); return; }
    if (k === 'p') { if (levelIdx > 0) gotoLevel(levelIdx - 1); e.preventDefault(); return; }
  });

  // ===== 输入：格子点击（走一步 / 点相邻格）=====
  boardEl.addEventListener('click', function (e) {
    var el = e.target;
    while (el && el !== boardEl && el.dataset.i === undefined) el = el.parentNode;
    if (!el || el === boardEl) return;
    var i = parseInt(el.dataset.i, 10);
    if (i === player) return;
    var px = player % W, py = (player / W) | 0, tx = i % W, ty = (i / W) | 0;
    var dx = tx - px, dy = ty - py;
    if (Math.abs(dx) + Math.abs(dy) !== 1) return;         // 只认正相邻的四格
    if (dx === 1) doMove('right');
    else if (dx === -1) doMove('left');
    else if (dy === 1) doMove('down');
    else if (dy === -1) doMove('up');
  });

  // ===== 输入：滑动 =====
  var sw = null;
  boardEl.addEventListener('pointerdown', function (e) {
    sw = { x: e.clientX, y: e.clientY };
  });
  boardEl.addEventListener('pointerup', function (e) {
    if (!sw) return;
    var dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    sw = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;   // 太短当点击处理
    if (Math.abs(dx) > Math.abs(dy)) doMove(dx > 0 ? 'right' : 'left');
    else doMove(dy > 0 ? 'down' : 'up');
  });
  boardEl.addEventListener('pointercancel', function () { sw = null; });

  // ===== 输入：屏幕方向键（单击走一格，按住连续走）=====
  var holdTimer = null;
  Array.prototype.forEach.call(document.querySelectorAll('#dpad button'), function (b) {
    var handled = false;                    // 逻辑上只走一次：pointerdown 已经走过了，尾随的 click 就丢掉
    function stopHold() { if (holdTimer) { clearInterval(holdTimer); holdTimer = null; } }
    b.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      handled = true;
      doMove(b.dataset.dir);
      stopHold();
      holdTimer = setInterval(function () { doMove(b.dataset.dir); }, 170);
    });
    ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture'].forEach(function (ev) {
      b.addEventListener(ev, stopHold);
    });
    b.addEventListener('click', function () {
      if (handled) { handled = false; return; }
      doMove(b.dataset.dir);
    });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });

  document.getElementById('btn-undo').addEventListener('click', undo);
  document.getElementById('btn-restart').addEventListener('click', restart);
  document.getElementById('btn-prev').addEventListener('click', function () { if (levelIdx > 0) gotoLevel(levelIdx - 1); });
  document.getElementById('btn-next').addEventListener('click', function () { if (levelIdx < LEVELS.length - 1) gotoLevel(levelIdx + 1); });
  document.getElementById('btn-next-level').addEventListener('click', function () {
    if (levelIdx < LEVELS.length - 1) gotoLevel(levelIdx + 1);
    else { overOverlay.classList.add('hidden'); gotoLevel(0); }
  });

  // ===== 尺寸自适应 =====
  /* 棋盘尺寸随关卡变（6×7 ~ 9×8），所以 fit() 每次换关都要重算：
     竖屏：可用高 = 视口 − body 内边距 − 面板内边距 − 页脚 − 侧栏(.side) − 方向键(.padcol) − 余量
     横屏：左右分栏，可用宽改为减掉侧栏与方向键的宽度，高度只减页脚。
     两个方向都实测，不写死魔数。 */
  var GAP = 2, MIN_C = 12, MAX_C = 64;
  var mqLandscape = window.matchMedia('(orientation: landscape) and (max-height: 700px)');
  function fit() {
    var bcs = getComputedStyle(document.body);
    var pcs = getComputedStyle(panel);
    var bodyPadV = parseFloat(bcs.paddingTop) + parseFloat(bcs.paddingBottom);
    var bodyPadH = parseFloat(bcs.paddingLeft) + parseFloat(bcs.paddingRight);
    var panelPadV = parseFloat(pcs.paddingTop) + parseFloat(pcs.paddingBottom);
    var panelPadH = parseFloat(pcs.paddingLeft) + parseFloat(pcs.paddingRight);
    var footerH = 0;
    var land = mqLandscape.matches;
    var BORDER = 2, BOARD_PAD = GAP * 3;     // 面板描边 + 棋盘自身内边距（不扣会横向溢出几像素）
    var availW, availH;
    if (land) {
      availW = window.innerWidth - bodyPadH - panelPadH - BORDER - BOARD_PAD - sideEl.offsetWidth - padEl.offsetWidth - 16;
      availH = window.innerHeight - bodyPadV - panelPadV - BORDER - BOARD_PAD - footerH - 6;
    } else {
      availW = window.innerWidth - bodyPadH - panelPadH - BORDER - BOARD_PAD - 4;
      availH = window.innerHeight - bodyPadV - panelPadV - BORDER - BOARD_PAD - footerH - sideEl.offsetHeight - padEl.offsetHeight - 16;
    }
    var cs = Math.floor(Math.min((availW - (W - 1) * GAP) / W, (availH - (H - 1) * GAP) / H));
    cs = Math.max(MIN_C, Math.min(MAX_C, cs));
    panel.style.setProperty('--cs', cs + 'px');
    panel.style.setProperty('--gap', GAP + 'px');
  }
  var resizeTimer = null;
  window.addEventListener('resize', function () {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(fit, 80);
  });
  window.addEventListener('orientationchange', function () { setTimeout(fit, 200); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  window.addEventListener('load', function () { setTimeout(fit, 300); });

  // ===== 启动 =====
  loadLevel(store.cur, false);
  fit();
  setTimeout(fit, 120);
})();
