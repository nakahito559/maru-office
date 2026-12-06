/* ============================================================
   COZY TILE: CAFE MATCH — game logic
   ============================================================ */
(function () {
  'use strict';

  var $ = function (sel) { return document.querySelector(sel); };
  var TRAY_SIZE = 7;
  var POCKET_SIZE = 3;
  var STAGE_COUNT = 12;
  var SAVE_KEY = 'cozytile.save.v1';

  var save = {
    unlocked: 1,
    stars: {},
    best: {},
    bonus: { undo: 0, remove3: 0, shuffle: 0 },
    sound: true,
    lastStage: 1,
    endless: 13
  };

  var S = {
    level: null,
    tiles: [],
    tray: [],
    pocket: [],
    score: 0,
    combo: 0,
    maxCombo: 0,
    idlePicks: 0,
    boosters: { undo: 0, remove3: 0, shuffle: 0 },
    undoStack: [],
    busy: false,
    over: false,
    cleared: false,
    usedBooster: 0,
    tileSize: 40,
    nextId: 1,
    hintShown: 0
  };

  /* ---------------- utils ---------------- */
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function remainingTiles() {
    var n = 0;
    for (var i = 0; i < S.tiles.length; i++) { if (!S.tiles[i].removed) { n++; } }
    return n;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('is-on'); }, 1700);
  }

  function note(msg, ms) {
    var el = $('#board-empty-note');
    if (!msg) {
      el.classList.remove('is-on');
      el.textContent = '';
      clearTimeout(note._t);
      return;
    }
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(note._t);
    if (ms) { note._t = setTimeout(function () { el.classList.remove('is-on'); }, ms); }
  }

  /* ---------------- save / load ---------------- */
  function loadSave() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) { return; }
      var data = JSON.parse(raw);
      if (!data || typeof data !== 'object') { return; }
      save.unlocked = clamp(parseInt(data.unlocked, 10) || 1, 1, STAGE_COUNT + 1);
      save.stars = data.stars && typeof data.stars === 'object' ? data.stars : {};
      save.best = data.best && typeof data.best === 'object' ? data.best : {};
      save.bonus = {
        undo: clamp(parseInt(data.bonus && data.bonus.undo, 10) || 0, 0, 3),
        remove3: clamp(parseInt(data.bonus && data.bonus.remove3, 10) || 0, 0, 3),
        shuffle: clamp(parseInt(data.bonus && data.bonus.shuffle, 10) || 0, 0, 3)
      };
      save.sound = data.sound !== false;
      save.lastStage = clamp(parseInt(data.lastStage, 10) || 1, 1, 9999);
      save.endless = Math.max(13, parseInt(data.endless, 10) || 13);
    } catch (e) { /* storage unavailable — play without saving */ }
  }

  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  }

  /* ---------------- screens ---------------- */
  function showScreen(name) {
    var screens = document.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) { screens[i].classList.remove('is-active'); }
    var el = $('#screen-' + name);
    if (el) { el.classList.add('is-active'); }
    if (name === 'stages') { renderStageGrid(); }
  }

  /* ---------------- stage select ---------------- */
  function renderStageGrid() {
    var grid = $('#stage-grid');
    grid.innerHTML = '';
    for (var n = 1; n <= STAGE_COUNT; n++) {
      var btn = document.createElement('button');
      var stars = save.stars[n] || 0;
      var locked = n > save.unlocked;
      btn.className = 'stage-btn' +
        (locked ? ' is-locked' : '') +
        (stars > 0 ? ' is-cleared' : '') +
        (n === save.lastStage ? ' is-current' : '');
      var starHtml = '';
      for (var s = 0; s < 3; s++) {
        starHtml += '<i class="' + (s < stars ? 'on' : '') + '">★</i>';
      }
      btn.innerHTML = '<span class="num">' + n + '</span>' +
        '<span class="meta">' + (locked ? 'LOCKED' : (save.best[n] ? 'BEST ' + save.best[n] : 'READY')) + '</span>' +
        '<span class="mini-stars">' + starHtml + '</span>';
      (function (stage, isLocked) {
        btn.addEventListener('click', function () {
          CTSound.init();
          if (isLocked) { toast('Clear stage ' + (stage - 1) + ' to unlock'); CTSound.error(); return; }
          startStage(stage);
        });
      })(n, locked);
      grid.appendChild(btn);
    }
  }

  /* ---------------- stage start ---------------- */
  function startStage(n) {
    var level = CTLevels.levelFor(n);
    S.level = level;
    S.tiles = [];
    S.tray = [];
    S.pocket = [];
    S.score = 0;
    S.combo = 0;
    S.maxCombo = 0;
    S.idlePicks = 0;
    S.undoStack = [];
    S.busy = false;
    S.over = false;
    S.cleared = false;
    S.usedBooster = 0;
    S.nextId = 1;
    S.hintShown = 0;

    S.boosters = {
      undo: clamp(level.boosters.undo + save.bonus.undo, 0, 9),
      remove3: clamp(level.boosters.remove3 + save.bonus.remove3, 0, 9),
      shuffle: clamp(level.boosters.shuffle + save.bonus.shuffle, 0, 9)
    };

    level.tiles.forEach(function (t) {
      S.tiles.push({
        id: S.nextId++,
        type: t.type,
        layer: t.layer,
        x: t.x,
        y: t.y,
        removed: false,
        el: null
      });
    });

    $('#stage-num').textContent = String(n);
    $('#overlay-win').hidden = true;
    $('#overlay-lose').hidden = true;
    showScreen('game');

    buildBoardDOM();
    buildTraySlots();
    buildPocketSlots();
    renderTray();
    renderPocket();
    updateHUD();
    updateBoosterUI();

    requestAnimationFrame(function () {
      layoutBoard();
      updateOcclusion();
    });

    if (n === 1) {
      note('Dimmed tiles are covered — clear the top layer first.', 4200);
    } else {
      note('');
    }

    save.lastStage = n;
    if (n < 13) { save.unlocked = Math.max(save.unlocked, Math.min(n, STAGE_COUNT)); }
    persist();
  }

  /* ---------------- board ---------------- */
  function buildBoardDOM() {
    var board = $('#board');
    board.innerHTML = '';
    S.tiles.forEach(function (t) {
      var el = document.createElement('div');
      el.className = 'tile';
      el.dataset.id = String(t.id);
      el.dataset.type = String(t.type);
      el.innerHTML = '<div class="face">' + CTIcons.svg(t.type) + '</div>';
      el.addEventListener('click', function () { onTileClick(t); });
      t.el = el;
      board.appendChild(el);
    });
  }

  function layoutBoard() {
    if (!S.level) { return; }
    var wrap = $('#board-wrap');
    var w = wrap.clientWidth;
    var h = wrap.clientHeight;
    if (!w || !h) { return; }
    var ext = S.level.extent;
    var pad = 6;
    var size = Math.floor(Math.min((w - pad * 2) / ext.x, (h - pad * 2) / ext.y));
    size = clamp(size, 18, 120);
    S.tileSize = size;
    var board = $('#board');
    board.style.width = Math.round(ext.x * size) + 'px';
    board.style.height = Math.round(ext.y * size) + 'px';
    var mat = $('#board-mat');
    if (mat) {
      mat.style.width = Math.round(ext.x * size) + 18 + 'px';
      mat.style.height = Math.round(ext.y * size) + 18 + 'px';
      mat.classList.add('is-on');
    }
    S.tiles.forEach(function (t) {
      if (t.removed || !t.el) { return; }
      t.el.style.width = size + 'px';
      t.el.style.height = size + 'px';
      t.el.style.left = (t.x * size).toFixed(2) + 'px';
      t.el.style.top = (t.y * size).toFixed(2) + 'px';
    });
    updateZ();
  }

  function updateZ() {
    S.tiles.forEach(function (t) {
      if (t.removed || !t.el) { return; }
      t.el.style.zIndex = String(10 + t.layer * 40 + Math.round(t.y * 2));
    });
  }

  function overlapArea(a, b) {
    var w = Math.min(a.x + 1, b.x + 1) - Math.max(a.x, b.x);
    var h = Math.min(a.y + 1, b.y + 1) - Math.max(a.y, b.y);
    return (w > 0 && h > 0) ? w * h : 0;
  }

  function isCovered(t) {
    for (var i = 0; i < S.tiles.length; i++) {
      var o = S.tiles[i];
      if (o.removed || o === t) { continue; }
      if (o.layer <= t.layer) { continue; }
      if (overlapArea(o, t) > 0.06) { return true; }
    }
    return false;
  }

  function updateOcclusion() {
    for (var i = 0; i < S.tiles.length; i++) {
      var t = S.tiles[i];
      if (t.removed || !t.el) { continue; }
      var covered = isCovered(t);
      t.el.classList.toggle('blocked', covered);
      t.el.classList.toggle('free', !covered);
    }
  }

  /* ---------------- tray ---------------- */
  function buildTraySlots() {
    var tray = $('#tray');
    tray.innerHTML = '';
    for (var i = 0; i < TRAY_SIZE; i++) {
      var d = document.createElement('div');
      d.className = 'slot';
      d.dataset.i = String(i);
      tray.appendChild(d);
    }
  }

  function insertionIndex(type) {
    var idx = S.tray.length;
    for (var i = S.tray.length - 1; i >= 0; i--) {
      if (S.tray[i].type === type) { idx = i + 1; break; }
    }
    return clamp(idx, 0, TRAY_SIZE - 1);
  }

  function renderTray(arrivingId) {
    var slots = $('#tray').children;
    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      var item = S.tray[i];
      slot.classList.toggle('filled', !!item);
      if (!item) { slot.innerHTML = ''; continue; }
      var el = slot.firstElementChild;
      if (!el || el.dataset.id !== String(item.id)) {
        slot.innerHTML = '';
        el = document.createElement('div');
        el.className = 'tray-tile';
        el.dataset.id = String(item.id);
        el.dataset.type = String(item.type);
        el.innerHTML = CTIcons.svg(item.type);
        if (arrivingId === item.id) { el.classList.add('arriving'); }
        slot.appendChild(el);
      }
    }
  }

  function traySlotRect(i) {
    var slot = $('#tray').children[i] || $('#tray').children[TRAY_SIZE - 1];
    return slot.getBoundingClientRect();
  }

  /* ---------------- pocket ---------------- */
  function buildPocketSlots() {
    var box = $('#pocket');
    box.innerHTML = '';
    for (var i = 0; i < POCKET_SIZE; i++) {
      var b = document.createElement('button');
      b.className = 'pocket-slot';
      b.dataset.i = String(i);
      b.setAttribute('aria-label', 'Pocket slot ' + (i + 1));
      (function (idx) {
        b.addEventListener('click', function () { takeBackPocket(idx); });
      })(i);
      box.appendChild(b);
    }
  }

  function renderPocket() {
    var slots = $('#pocket').children;
    for (var i = 0; i < slots.length; i++) {
      var item = S.pocket[i];
      slots[i].classList.toggle('has-tile', !!item);
      slots[i].innerHTML = item ? CTIcons.svg(item.type) : '';
    }
    $('#pocket-row').classList.toggle('is-on', S.pocket.length > 0);
  }

  /* ---------------- pick / place ---------------- */
  function onTileClick(t) {
    if (S.busy || S.over) { return; }
    if (t.removed) { return; }
    if (isCovered(t)) {
      if (S.hintShown < 2) {
        S.hintShown++;
        note('That tile is covered — clear the layer above it.');
        CTSound.error();
      }
      var face = t.el.querySelector('.face');
      if (face) {
        face.style.transform = 'translateX(-3px)';
        setTimeout(function () { face.style.transform = ''; }, 110);
      }
      return;
    }
    if (S.tray.length >= TRAY_SIZE) { return; }
    pickTile(t);
  }

  function fly(from, to, type) {
    var el = document.createElement('div');
    el.className = 'flying-tile';
    el.style.left = from.left + 'px';
    el.style.top = from.top + 'px';
    el.style.width = from.width + 'px';
    el.style.height = from.height + 'px';
    el.style.opacity = '0.98';
    el.innerHTML = '<div class="face">' + CTIcons.svg(type) + '</div>';
    document.body.appendChild(el);
    var dx = (to.left + to.width / 2) - (from.left + from.width / 2);
    var dy = (to.top + to.height / 2) - (from.top + from.height / 2);
    var scale = to.width / Math.max(1, from.width);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        el.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
        el.style.opacity = '0';
      });
    });
    setTimeout(function () { el.remove(); }, 340);
  }

  function snapshot() {
    return {
      board: S.tiles.filter(function (t) { return !t.removed; }).map(function (t) {
        return { id: t.id, type: t.type, layer: t.layer, x: t.x, y: t.y };
      }),
      tray: S.tray.map(function (o) { return { id: o.id, type: o.type }; }),
      pocket: S.pocket.map(function (o) { return { id: o.id, type: o.type }; }),
      score: S.score,
      combo: S.combo
    };
  }

  function pushUndo() {
    S.undoStack.push(snapshot());
    if (S.undoStack.length > 20) { S.undoStack.shift(); }
  }

  async function pickTile(t) {
    S.busy = true;
    CTSound.init();
    pushUndo();

    var from = t.el.getBoundingClientRect();
    var idx = S.tray.length >= TRAY_SIZE ? TRAY_SIZE - 1 : insertionIndex(t.type);
    var item = { id: t.id, type: t.type };

    t.removed = true;
    var oldEl = t.el;
    oldEl.classList.add('is-leaving');
    oldEl.style.pointerEvents = 'none';
    setTimeout(function () { if (oldEl.parentNode) { oldEl.remove(); } }, 150);

    S.tray.splice(idx, 0, item);
    renderTray(item.id);
    updateOcclusion();
    updateHUD();

    var to = traySlotRect(idx);
    fly(from, to, t.type);
    CTSound.pick();
    setTimeout(function () { CTSound.place(); }, 120);

    await wait(200);

    var arriving = document.querySelector('.tray-tile.arriving');
    if (arriving) { arriving.classList.remove('arriving'); }

    var matched = await settle();
    if (matched) {
      S.idlePicks = 0;
    } else {
      S.idlePicks++;
      if (S.idlePicks >= 3) { S.combo = 0; }
      updateHUD();
    }

    S.busy = false;
    evaluateState();
  }

  /* ---------------- matching ---------------- */
  async function settle() {
    var matchedAny = false;
    var guard = 0;
    while (guard++ < 40) {
      var byType = {};
      for (var i = 0; i < S.tray.length; i++) {
        var key = S.tray[i].type;
        (byType[key] = byType[key] || []).push(i);
      }
      var trio = null;
      var trioType = null;
      for (var k in byType) {
        if (byType[k].length >= 3) { trio = byType[k].slice(0, 3); trioType = Number(k); break; }
      }
      if (!trio) { break; }
      matchedAny = true;
      await runMatch(trio, trioType);
    }

    /* when the board is empty, slide any parked pocket tiles back into the tray */
    if (remainingTiles() === 0 && S.pocket.length > 0 && S.tray.length < TRAY_SIZE) {
      while (S.pocket.length > 0 && S.tray.length < TRAY_SIZE) {
        var it = S.pocket.shift();
        S.tray.splice(insertionIndex(it.type), 0, it);
      }
      renderTray();
      renderPocket();
      updateHUD();
      await wait(160);
      return settle() || matchedAny;
    }

    return matchedAny;
  }

  async function runMatch(idxs, type) {
    S.combo++;
    if (S.combo > S.maxCombo) { S.maxCombo = S.combo; }
    var gain = 100 * S.combo + (S.combo > 1 ? 40 * (S.combo - 1) : 0);
    S.score += gain;

    var slots = $('#tray').children;
    idxs.forEach(function (i) {
      var el = slots[i] ? slots[i].firstElementChild : null;
      if (el) { el.classList.add('popping'); }
    });

    CTSound.match(S.combo);

    var rect = traySlotRect(idxs[Math.floor(idxs.length / 2)]);
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    showFloat('+' + gain, cx, cy - 6);
    if (S.combo >= 2) { showComboBurst(S.combo, cx, cy - 34); }

    updateHUD();
    await wait(200);

    S.tray = S.tray.filter(function (_, i) { return idxs.indexOf(i) === -1; });
    renderTray();
    updateHUD();
    await wait(70);
  }

  function showFloat(text, x, y) {
    var d = document.createElement('div');
    d.className = 'float-score';
    d.textContent = text;
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 950);
  }

  function showComboBurst(n, x, y) {
    var d = document.createElement('div');
    d.className = 'combo-burst';
    d.textContent = 'COMBO ×' + n;
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 980);
  }

  /* ---------------- state checks ---------------- */
  function evaluateState() {
    if (S.over) { return; }
    var left = remainingTiles();
    if (left === 0 && S.tray.length === 0 && S.pocket.length === 0) {
      finishStage();
      return;
    }
    if (S.tray.length >= TRAY_SIZE) {
      loseStage();
    }
  }

  function finishStage() {
    S.over = true;
    S.cleared = true;
    var n = S.level.stage;
    var stars = S.usedBooster === 0 ? 3 : (S.usedBooster <= 2 ? 2 : 1);
    if (!save.stars[n] || stars > save.stars[n]) { save.stars[n] = stars; }
    if (!save.best[n] || S.score > save.best[n]) { save.best[n] = S.score; }
    if (n < 13) {
      save.unlocked = Math.max(save.unlocked, Math.min(n + 1, STAGE_COUNT + 1));
    } else {
      save.endless = Math.max(save.endless, n + 1);
    }
    save.bonus.undo = Math.min(3, save.bonus.undo + 1);
    save.bonus.remove3 = Math.min(3, save.bonus.remove3 + 1);
    save.bonus.shuffle = Math.min(3, save.bonus.shuffle + 1);
    save.lastStage = n + 1;
    persist();

    $('#win-score').textContent = String(S.score);
    $('#win-extra').textContent = 'Best combo ×' + Math.max(1, S.maxCombo) +
      ' · +1 booster of each kind for the next stage';
    var starEls = $('#win-stars').children;
    for (var i = 0; i < starEls.length; i++) { starEls[i].classList.remove('on'); }
    $('#overlay-win').hidden = false;
    var idx = 0;
    var tick = setInterval(function () {
      if (idx >= starEls.length) { clearInterval(tick); return; }
      if (idx < stars) { starEls[idx].classList.add('on'); }
      idx++;
    }, 220);

    CTSound.win();
    renderStageGrid();
  }

  function loseStage() {
    S.over = true;
    CTSound.lose();
    var undoBtn = $('#btn-lose-undo');
    var pocketBtn = $('#btn-lose-remove3');
    undoBtn.disabled = S.boosters.undo <= 0 || S.undoStack.length === 0;
    undoBtn.style.opacity = undoBtn.disabled ? .45 : 1;
    pocketBtn.disabled = S.boosters.remove3 <= 0 || S.pocket.length >= POCKET_SIZE || S.tray.length === 0;
    pocketBtn.style.opacity = pocketBtn.disabled ? .45 : 1;
    $('#overlay-lose').hidden = false;
  }

  /* ---------------- boosters ---------------- */
  function updateBoosterUI() {
    ['undo', 'remove3', 'shuffle'].forEach(function (k) {
      var countEl = $('#count-' + k);
      var btn = $('#btn-' + k);
      if (!countEl || !btn) { return; }
      countEl.textContent = String(S.boosters[k]);
      btn.classList.toggle('is-empty', S.boosters[k] <= 0);
    });
  }

  function useUndo() {
    if (S.busy) { return; }
    if (S.boosters.undo <= 0) { toast('No Undo left — clear a stage to earn more'); CTSound.error(); return; }
    if (!S.undoStack.length) { toast('Nothing to undo yet'); CTSound.error(); return; }
    var snap = S.undoStack.pop();
    S.boosters.undo--;
    S.usedBooster++;
    restoreSnapshot(snap);
    CTSound.undo();
    toast('Move undone');
    updateBoosterUI();
  }

  function restoreSnapshot(snap) {
    S.over = false;
    $('#overlay-lose').hidden = true;
    $('#overlay-win').hidden = true;
    S.tiles = snap.board.map(function (t) {
      return { id: t.id, type: t.type, layer: t.layer, x: t.x, y: t.y, removed: false, el: null };
    });
    S.tray = snap.tray.map(function (o) { return { id: o.id, type: o.type }; });
    S.pocket = snap.pocket.map(function (o) { return { id: o.id, type: o.type }; });
    S.score = snap.score;
    S.combo = snap.combo;
    buildBoardDOM();
    renderTray();
    renderPocket();
    updateHUD();
    layoutBoard();
    updateOcclusion();
    evaluateState();
  }

  function usePocket() {
    if (S.busy) { return; }
    if (S.boosters.remove3 <= 0) { toast('No Pocket charges left'); CTSound.error(); return; }
    var space = POCKET_SIZE - S.pocket.length;
    if (space <= 0) { toast('Pocket is full — tap a tile to take it back'); CTSound.error(); return; }
    if (S.tray.length === 0) { toast('The tray is empty'); CTSound.error(); return; }

    var moveCount = Math.min(3, space, S.tray.length);
    var moved = S.tray.splice(0, moveCount);
    moved.forEach(function (m) { S.pocket.push(m); });
    S.boosters.remove3--;
    S.usedBooster++;
    renderTray();
    renderPocket();
    updateHUD();
    updateBoosterUI();
    CTSound.pocket();
    $('#overlay-lose').hidden = true;
    S.over = false;
    evaluateState();
  }

  function takeBackPocket(index) {
    if (S.busy || S.over) { return; }
    if (!S.pocket[index]) { return; }
    if (S.tray.length >= TRAY_SIZE) { toast('No room in the tray'); CTSound.error(); return; }
    var it = S.pocket.splice(index, 1)[0];
    S.tray.splice(insertionIndex(it.type), 0, it);
    renderTray(it.id);
    renderPocket();
    updateHUD();
    CTSound.pocket();
    S.busy = true;
    settle().then(function () {
      var arriving = document.querySelector('.tray-tile.arriving');
      if (arriving) { arriving.classList.remove('arriving'); }
      S.busy = false;
      evaluateState();
    });
  }

  function useShuffle() {
    if (S.busy) { return; }
    if (S.boosters.shuffle <= 0) { toast('No Shuffle charges left'); CTSound.error(); return; }
    var alive = S.tiles.filter(function (t) { return !t.removed && t.el; });
    if (alive.length < 2) { toast('Nothing left to shuffle'); CTSound.error(); return; }

    var types = alive.map(function (t) { return t.type; });
    CTLevels.shuffleArray(types);
    alive.forEach(function (t, i) { t.type = types[i]; });

    S.boosters.shuffle--;
    S.usedBooster++;
    S.undoStack.length = 0;
    updateBoosterUI();

    alive.forEach(function (t) {
      t.el.dataset.type = String(t.type);
      var face = t.el.querySelector('.face');
      if (face) { face.innerHTML = CTIcons.svg(t.type); }
      t.el.classList.add('shuffling');
      setTimeout(function () { t.el.classList.remove('shuffling'); }, 520);
    });
    CTSound.shuffle();
    toast('Board shuffled');
    updateHUD();
  }

  /* ---------------- hud ---------------- */
  function updateHUD() {
    $('#score').textContent = String(S.score);
    $('#tiles-left').textContent = String(remainingTiles() + S.tray.length + S.pocket.length);
    var chip = $('#combo-chip');
    $('#combo').textContent = String(Math.max(1, S.combo));
    chip.classList.toggle('is-on', S.combo >= 2);
  }

  /* ---------------- sound toggle ---------------- */
  function syncSoundUI() {
    var on = !save.sound;
    var a = $('#btn-sound');
    var b = $('#btn-sound-title');
    if (a) { a.setAttribute('aria-pressed', on ? 'false' : 'true'); a.textContent = '♪'; }
    if (b) {
      b.setAttribute('aria-pressed', on ? 'false' : 'true');
      b.textContent = on ? '♪ Sound Off' : '♪ Sound On';
    }
  }

  function toggleSound() {
    save.sound = !save.sound;
    CTSound.init();
    CTSound.setMuted(!save.sound);
    syncSoundUI();
    persist();
    if (save.sound) { CTSound.pick(); }
  }

  /* ---------------- wiring ---------------- */
  function bind() {
    $('#btn-play').addEventListener('click', function () {
      CTSound.init();
      var target = clamp(save.lastStage, 1, 999);
      startStage(target);
    });
    $('#btn-stages').addEventListener('click', function () {
      CTSound.init();
      showScreen('stages');
    });
    $('#btn-stages-back').addEventListener('click', function () { showScreen('title'); });
    $('#btn-game-back').addEventListener('click', function () {
      if (S.over) { showScreen('title'); return; }
      showScreen('title');
    });
    $('#btn-sound').addEventListener('click', toggleSound);
    $('#btn-sound-title').addEventListener('click', toggleSound);

    $('#btn-help').addEventListener('click', function () { $('#overlay-help').hidden = false; });
    $('#btn-help-close').addEventListener('click', function () { $('#overlay-help').hidden = true; });

    $('#btn-undo').addEventListener('click', useUndo);
    $('#btn-remove3').addEventListener('click', usePocket);
    $('#btn-shuffle').addEventListener('click', useShuffle);

    $('#btn-next').addEventListener('click', function () {
      var next = S.level.stage + 1;
      $('#overlay-win').hidden = true;
      startStage(next);
    });
    $('#btn-replay').addEventListener('click', function () {
      $('#overlay-win').hidden = true;
      startStage(S.level.stage);
    });
    $('#btn-win-menu').addEventListener('click', function () {
      $('#overlay-win').hidden = true;
      showScreen('stages');
    });

    $('#btn-lose-retry').addEventListener('click', function () {
      $('#overlay-lose').hidden = true;
      startStage(S.level.stage);
    });
    $('#btn-lose-menu').addEventListener('click', function () {
      $('#overlay-lose').hidden = true;
      showScreen('stages');
    });
    $('#btn-lose-undo').addEventListener('click', function () {
      if (S.boosters.undo > 0 && S.undoStack.length) { useUndo(); }
    });
    $('#btn-lose-remove3').addEventListener('click', function () {
      if (S.boosters.remove3 > 0) { usePocket(); }
    });

    $('#btn-endless').addEventListener('click', function () {
      CTSound.init();
      startStage(Math.max(13, save.endless));
    });

    window.addEventListener('resize', function () {
      if ($('#screen-game').classList.contains('is-active')) { layoutBoard(); }
    });
    window.addEventListener('orientationchange', function () {
      setTimeout(function () { layoutBoard(); }, 250);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        $('#overlay-help').hidden = true;
      }
      if (e.key === 'u' || e.key === 'U') { useUndo(); }
      if (e.key === 's' || e.key === 'S') { useShuffle(); }
      if (e.key === 'p' || e.key === 'P') { usePocket(); }
    });
  }

  /* ---------------- boot ---------------- */
  function boot() {
    loadSave();
    CTSound.setMuted(!save.sound);
    bind();
    syncSoundUI();
    updateBoosterUI();

    var games = save.lastStage > 1 || Object.keys(save.stars).length > 0;
    var noteEl = $('#title-resume-note');
    if (noteEl) {
      noteEl.textContent = games ? 'Continue · Stage ' + save.lastStage : 'Stage 1';
    }

    /* exposed for automated checks / debugging */
    window.__cozyTile = {
      state: S,
      save: save,
      startStage: startStage,
      freeTiles: function () { return S.tiles.filter(function (t) { return !t.removed && !isCovered(t); }); }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
