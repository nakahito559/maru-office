/* ============================================================
   CHERRY ON: RHYTHM STAGE
   4-lane HTML5 rhythm game — canvas render engine
   ============================================================ */
(function () {
  "use strict";

  /* ---------------- data & constants ---------------- */
  const SONGS = window.CHERRY_SONGS || [];
  const LANE_COLORS = ["#ff3d7f", "#ff6fd8", "#a66bff", "#6be3ff"];
  const LANE_GLOW = ["rgba(255,61,127,", "rgba(255,111,216,", "rgba(166,107,255,", "rgba(107,227,255,"];
  const JUDGE = { perfect: 0.045, great: 0.090, good: 0.135 };
  const MISS_AT = 0.145;
  const STORE_SCORES = "cherryon_rhythm_scores_v1";
  const STORE_SETTINGS = "cherryon_rhythm_settings_v1";

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.prototype.slice.call(document.querySelectorAll(sel));

  const settings = Object.assign({ speed: 1.0, offset: 0, sfx: true }, readJSON(STORE_SETTINGS));
  let scores = readJSON(STORE_SCORES) || {};

  function readJSON(key) {
    try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { return null; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* private mode */ }
  }

  /* ---------------- dom ---------------- */
  const screens = {
    title: $("#screen-title"),
    select: $("#screen-select"),
    play: $("#screen-play"),
    result: $("#screen-result"),
  };
  const canvas = $("#game-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const overlayPause = $("#overlay-pause");
  const overlaySettings = $("#overlay-settings");
  const readyEl = $("#ready");
  const readyText = $("#ready-text");

  let currentScreen = "title";
  function showScreen(name) {
    Object.keys(screens).forEach((k) => screens[k].classList.toggle("is-active", k === name));
    currentScreen = name;
  }

  /* ---------------- audio ---------------- */
  const audioPool = {};
  function getAudio(song) {
    if (!audioPool[song.id]) {
      const a = new Audio();
      a.src = song.audio;
      a.preload = "auto";
      audioPool[song.id] = a;
    }
    return audioPool[song.id];
  }

  /* ---------------- web audio hit sfx ---------------- */
  let actx = null;
  function sfxHit(quality) {
    if (!settings.sfx) return;
    try {
      if (!actx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        actx = new AC();
      }
      if (actx.state === "suspended") actx.resume();
      const now = actx.currentTime;
      const osc = actx.createOscillator();
      const gain = actx.createGain();
      const freq = quality === "perfect" ? 1320 : quality === "great" ? 1100 : 880;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.6, now + 0.07);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(quality === "perfect" ? 0.16 : 0.11, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(gain).connect(actx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch (e) { /* audio unavailable */ }
  }

  /* ---------------- song select ---------------- */
  const ui = {
    songIndex: 0,
    diff: "normal",
    list: $("#song-list"),
    detailTitle: $("#detail-title"),
    detailSub: $("#detail-sub"),
    detailBpm: $("#detail-bpm"),
    bestRank: $("#best-rank"),
    bestScore: $("#best-score"),
    bestSub: $("#best-sub"),
  };

  function bestOf(song, diff) {
    return (scores[song.id] && scores[song.id][diff]) || null;
  }
  function rankFor(acc) {
    if (acc >= 95) return "S";
    if (acc >= 90) return "A";
    if (acc >= 80) return "B";
    return "C";
  }

  function buildSongCards() {
    ui.list.innerHTML = "";
    SONGS.forEach((song, i) => {
      const card = document.createElement("div");
      card.className = "song-card" + (i === ui.songIndex ? " is-active" : "");
      card.dataset.index = i;
      const badges = ["normal", "hard"].map((d) => {
        const b = bestOf(song, d);
        const label = d === "normal" ? "N" : "H";
        return b
          ? `<span class="badge rank-${b.rank}">${label} <b>${b.rank}</b> ${b.score.toLocaleString()}</span>`
          : `<span class="badge">${label} —</span>`;
      }).join("");
      card.innerHTML = `
        <img class="song-art" src="${song.jacket}" alt="${song.title}" draggable="false">
        <div class="song-txt">
          <div class="song-name">${song.title}</div>
          <div class="song-sub">${song.sub || "CHERRY ON"}</div>
          <div class="song-badges">${badges}</div>
        </div>`;
      card.addEventListener("click", () => selectSong(i));
      ui.list.appendChild(card);
    });
  }

  function selectSong(i) {
    ui.songIndex = i;
    const song = SONGS[i];
    getAudio(song); // preload
    $$(".song-card").forEach((c, k) => c.classList.toggle("is-active", k === i));
    ui.detailTitle.textContent = song.title;
    ui.detailSub.textContent = song.sub || "CHERRY ON";
    ui.detailBpm.textContent = song.bpm.toFixed(1);
    refreshDetail();
  }

  function refreshDetail() {
    const song = SONGS[ui.songIndex];
    const chart = song.charts[ui.diff];
    $$(".diff-tab").forEach((t) => t.classList.toggle("is-active", t.dataset.diff === ui.diff));
    // note count line inside tabs
    $$(".diff-tab").forEach((t) => {
      const d = t.dataset.diff;
      const n = song.charts[d].length;
      t.innerHTML = `${d.toUpperCase()}<small>${n} NOTES</small>`;
    });
    const best = bestOf(song, ui.diff);
    ui.bestRank.textContent = best ? best.rank : "—";
    ui.bestRank.className = "best-rank" + (best ? " rank-" + best.rank : "");
    if (best) {
      ui.bestScore.textContent = best.score.toLocaleString();
      ui.bestSub.textContent = `ACC ${best.acc.toFixed(2)}% · MAX COMBO ${best.combo}`;
    } else {
      ui.bestScore.textContent = "NO RECORD";
      ui.bestSub.textContent = `${chart.length} notes · play to set a score`;
    }
  }

  /* ---------------- song artwork backdrop ---------------- */
  function prepareBackdrop(song) {
    G.backdrop = null;
    G.jacketImg = null;
    const img = new Image();
    img.onload = () => {
      G.jacketImg = img;
      const size = 360;
      const c = document.createElement("canvas");
      c.width = size; c.height = size;
      const c2 = c.getContext("2d");
      c2.filter = "blur(16px) saturate(1.15)";
      const s = Math.max(size / img.width, size / img.height);
      const w = img.width * s, h = img.height * s;
      c2.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
      G.backdrop = c;
    };
    img.src = song.jacket;
  }

  /* ---------------- layout ---------------- */
  const L = {};
  let VW = 0, VH = 0, DPR = 1;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    VW = canvas.clientWidth || window.innerWidth;
    VH = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(VW * DPR);
    canvas.height = Math.round(VH * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    layout();
  }
  function layout() {
    const portrait = VH >= VW;
    const isDesktop = window.matchMedia && window.matchMedia("(pointer:fine)").matches;
    const topPad = Math.max(52, Math.min(VH * 0.10, 76));
    let fieldW;
    if (portrait) {
      fieldW = Math.min(VW * 0.96, VH * 0.62);
    } else {
      fieldW = Math.min(VH * 0.62, VW * 0.52);
    }
    fieldW = Math.max(fieldW, 240);
    L.portrait = portrait;
    L.desktop = isDesktop;
    L.fieldX = (VW - fieldW) / 2;
    L.fieldW = fieldW;
    L.laneW = fieldW / 4;
    L.top = topPad;
    L.judgeY = VH * (portrait ? 0.795 : 0.80);
    L.height = L.judgeY - L.top;
    L.noteH = Math.max(12, Math.min(24, L.laneW * 0.24));
    L.padH = Math.max(54, Math.min(VH * 0.12, 96));
  }

  /* ---------------- game state ---------------- */
  const G = {
    song: null,
    chart: null,
    notes: [],
    laneNotes: [[], [], [], []],
    laneHead: [0, 0, 0, 0],
    running: false,
    paused: false,
    finished: false,
    songTime: 0,
    preRoll: 0,
    audioStartAt: 0,
    startedAt: 0,
    audioStarted: false,
    score: 0,
    combo: 0,
    maxCombo: 0,
    counts: { perfect: 0, great: 0, good: 0, miss: 0 },
    judged: 0,
    laneFlash: [0, 0, 0, 0],
    lanePress: [0, 0, 0, 0],
    particles: [],
    rings: [],
    popups: [],
    petals: [],
    lastFrame: 0,
    raf: 0,
    beatPhase: 0,
    approach: 2.4,
  };

  function resetGameState() {
    G.notes = [];
    G.laneNotes = [[], [], [], []];
    G.laneHead = [0, 0, 0, 0];
    G.score = 0; G.combo = 0; G.maxCombo = 0; G.judged = 0;
    G.counts = { perfect: 0, great: 0, good: 0, miss: 0 };
    G.particles = []; G.rings = []; G.popups = [];
    G.laneFlash = [0, 0, 0, 0];
    G.finished = false;
    G.paused = false;
  }

  function startSong(songIndex, diff) {
    const song = SONGS[songIndex];
    ui.songIndex = songIndex;
    ui.diff = diff;
    getAudio(song);
    resetGameState();
    G.song = song;
    G.diff = diff;
    G.chart = song.charts[diff];
    G.approach = 1.9 / settings.speed;
    prepareBackdrop(song);

    G.chart.forEach(([ms, lane]) => {
      const note = { t: ms / 1000, lane: lane | 0, hit: false, missed: false };
      G.notes.push(note);
      G.laneNotes[note.lane].push(note);
    });
    G.notes.sort((a, b) => a.t - b.t);

    const first = G.chart.length ? G.chart[0][0] / 1000 : 1;
    G.preRoll = Math.max(0, Math.min(2.5, G.approach - first));

    const audio = getAudio(song);
    try { audio.pause(); } catch (e) {}
    try { audio.currentTime = 0; } catch (e) {}

    G.songTime = -G.preRoll;
    G.startedAt = performance.now();
    G.audioStarted = false;
    G.audioStartAt = G.startedAt + G.preRoll * 1000;
    G.running = true;
    G.paused = false;
    G.lastFrame = performance.now();

    $("#play-title").textContent = song.title;
    $("#play-diff").textContent = diff.toUpperCase();
    $("#play-acc").textContent = "100.00%";
    $("#play-score").textContent = "0";
    lastAccShown = -1;
    showScreen("play");
    resize();
    updateReadyUI();

    if (G.preRoll > 0.02) {
      readyEl.classList.add("show");
      readyText.textContent = "GET READY";
    } else {
      readyEl.classList.add("show");
      readyText.textContent = "GET READY";
    }

    setTimeout(() => {
      if (!G.running || G.paused) return;
      audio.volume = 1;
      const p = audio.play();
      if (p && p.catch) p.catch(() => { G.needAudioTap = true; });
      G.audioStarted = true;
    }, Math.max(0, G.audioStartAt - performance.now()));

    cancelAnimationFrame(G.raf);
    G.raf = requestAnimationFrame(loop);
  }

  function updateReadyUI() {
    if (!G.running) return;
    if (G.songTime < 0) {
      readyText.textContent = "GET READY";
      readyEl.classList.add("show");
    } else if (G.songTime < 1.6) {
      readyEl.classList.add("show");
    } else {
      readyEl.classList.remove("show");
    }
  }

  /* ---------------- judging ---------------- */
  function judgeAt(lane, inputTime) {
    if (!G.running || G.paused || G.finished) return;
    const at = G.songTime - settings.offset / 1000;
    const arr = G.laneNotes[lane];
    let i = G.laneHead[lane];
    // notes already past the hit window are misses, not silently dropped
    while (i < arr.length && arr[i].t < at - JUDGE.good) {
      const n = arr[i];
      if (!n.hit && !n.missed) registerMiss(n);
      i++;
    }
    while (i < arr.length && (arr[i].hit || arr[i].missed)) i++;
    G.laneHead[lane] = i;
    let best = null, bestD = 1;
    for (let j = i; j < arr.length && arr[j].t <= at + JUDGE.good + 0.04; j++) {
      const n = arr[j];
      if (n.hit || n.missed) continue;
      const d = at - n.t;
      if (Math.abs(d) < Math.abs(bestD)) { best = n; bestD = d; }
    }
    G.lanePress[lane] = 1;
    if (!best) {
      // empty tap: light feedback, no penalty
      G.laneFlash[lane] = Math.max(G.laneFlash[lane], 0.35);
      return;
    }
    const ad = Math.abs(bestD);
    let kind;
    if (ad <= JUDGE.perfect) kind = "perfect";
    else if (ad <= JUDGE.great) kind = "great";
    else if (ad <= JUDGE.good) kind = "good";
    else return;

    best.hit = true;
    registerHit(kind, lane, bestD);
  }

  function registerHit(kind, lane, delta) {
    const base = kind === "perfect" ? 1000 : kind === "great" ? 700 : 400;
    G.combo++;
    G.maxCombo = Math.max(G.maxCombo, G.combo);
    const mult = 1 + Math.min(G.combo, 50) * 0.01;
    G.score += Math.round(base * mult);
    G.counts[kind]++;
    G.judged++;
    G.laneFlash[lane] = 1;
    sfxHit(kind);
    spawnHitEffects(lane, kind);
    G.popups.push({ text: kind.toUpperCase(), color: kind === "perfect" ? "#fff0f8" : kind === "great" ? "#ffb3da" : "#b9a0ff", t0: performance.now(), lane });
    if (G.popups.length > 2) G.popups.splice(0, G.popups.length - 2);
    updateLiveStats();
  }

  function registerMiss(note) {
    note.missed = true;
    G.combo = 0;
    G.counts.miss++;
    G.judged++;
    G.popups.push({ text: "MISS", color: "#a58bb6", t0: performance.now(), lane: note.lane });
    if (G.popups.length > 2) G.popups.splice(0, G.popups.length - 2);
    updateLiveStats();
  }

  function accuracy() {
    if (!G.judged) return 100;
    return ((G.counts.perfect + G.counts.great * 0.75 + G.counts.good * 0.5) / G.judged) * 100;
  }

  let lastAccShown = -1;
  function updateLiveStats() {
    const acc = accuracy();
    if (Math.abs(acc - lastAccShown) > 0.004) {
      $("#play-acc").textContent = acc.toFixed(2) + "%";
      lastAccShown = acc;
    }
    const scoreEl = $("#play-score");
    if (scoreEl) scoreEl.textContent = G.score.toLocaleString();
  }

  /* ---------------- effects ---------------- */
  function spawnHitEffects(lane, kind) {
    const cx = L.fieldX + L.laneW * (lane + 0.5);
    const cy = L.judgeY;
    G.rings.push({ x: cx, y: cy, t0: performance.now(), color: LANE_COLORS[lane], kind });
    const n = kind === "perfect" ? 10 : kind === "great" ? 7 : 4;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 190;
      G.particles.push({
        x: cx + (Math.random() - 0.5) * L.laneW * 0.5,
        y: cy - 6,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 90,
        life: 0.55 + Math.random() * 0.25,
        t0: performance.now(),
        color: LANE_COLORS[lane],
        size: 1.6 + Math.random() * 2.6,
      });
    }
    if (G.particles.length > 260) G.particles.splice(0, G.particles.length - 260);
  }

  /* ---------------- loop ---------------- */
  function loop(now) {
    if (!G.running) return;
    const dt = Math.min(0.05, (now - G.lastFrame) / 1000 || 0.016);
    G.lastFrame = now;

    if (!G.paused) {
      updateClock(now, dt);
      updateNotes();
      updateEffects(dt);
      draw(now, dt);
      if (!G.finished && shouldFinish()) finishSong();
    } else {
      draw(now, 0);
    }
    G.raf = requestAnimationFrame(loop);
  }

  function updateClock(now, dt) {
    if (!G.audioStarted) {
      G.songTime = -G.preRoll + (now - G.startedAt) / 1000;
      if (now >= G.audioStartAt) {
        G.audioStarted = true;
        const a = getAudio(G.song);
        G.songTime = Math.max(G.songTime, a.currentTime);
      }
    } else {
      const a = getAudio(G.song);
      G.songTime += dt;
      if (!a.paused && !a.ended) {
        const diff = a.currentTime - G.songTime;
        if (Math.abs(diff) > 0.12) G.songTime = a.currentTime;
        else G.songTime += diff * 0.12;
      }
    }
    updateReadyUI();
    const bpm = (G.song && G.song.bpm) || 120;
    G.beatPhase = ((G.songTime * bpm) / 60) % 1;
    if (G.beatPhase < 0) G.beatPhase += 1;
  }

  function updateNotes() {
    const t = G.songTime;
    for (let lane = 0; lane < 4; lane++) {
      const arr = G.laneNotes[lane];
      let i = G.laneHead[lane];
      while (i < arr.length && arr[i].t + MISS_AT < t) {
        const n = arr[i];
        if (!n.hit && !n.missed) registerMiss(n);
        i++;
      }
      // head may pass notes that were hit out of order
      while (i < arr.length && (arr[i].hit || arr[i].missed)) i++;
      G.laneHead[lane] = i;
    }
  }

  function updateEffects(dt) {
    for (let i = G.particles.length - 1; i >= 0; i--) {
      const p = G.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * dt;
      p.vx *= 0.99;
      if ((performance.now() - p.t0) / 1000 > p.life) G.particles.splice(i, 1);
    }
    const now = performance.now();
    G.rings = G.rings.filter((r) => (now - r.t0) / 1000 < 0.45);
    G.popups = G.popups.filter((p) => (now - p.t0) / 1000 < 0.65);
    for (let i = 0; i < 4; i++) {
      G.laneFlash[i] = Math.max(0, G.laneFlash[i] - dt * 3.2);
      G.lanePress[i] = Math.max(0, G.lanePress[i] - dt * 6);
    }
  }

  function shouldFinish() {
    if (!G.song) return false;
    const a = getAudio(G.song);
    const end = G.song.duration - 0.12;
    const allJudged = G.notes.length > 0 && G.laneHead.reduce((s, h, i) => s + (G.laneNotes[i].length - h), 0) === 0;
    return (G.audioStarted && a.ended) || (G.songTime > end) || (G.songTime > 3 && allJudged && a.paused);
  }

  /* ---------------- drawing ---------------- */
  function roundRect(c, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.lineTo(x + w - rr, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rr);
    c.lineTo(x + w, y + h - rr);
    c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    c.lineTo(x + rr, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rr);
    c.lineTo(x, y + rr);
    c.quadraticCurveTo(x, y, x + rr, y);
    c.closePath();
  }

  function draw(now, dt) {
    const W = VW, H = VH;
    // background
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#1a0526");
    g.addColorStop(0.55, "#120320");
    g.addColorStop(1, "#080110");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    if (G.backdrop) {
      const bw = G.backdrop.width, bh = G.backdrop.height;
      const sc = Math.max(W / bw, H / bh) * 1.1;
      const dw = bw * sc, dh = bh * sc;
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.drawImage(G.backdrop, (W - dw) / 2, (H - dh) / 2 - H * 0.05, dw, dh);
      ctx.restore();
      const dim = ctx.createLinearGradient(0, 0, 0, H);
      dim.addColorStop(0, "rgba(10,1,18,0.55)");
      dim.addColorStop(0.45, "rgba(10,1,18,0.35)");
      dim.addColorStop(1, "rgba(10,1,18,0.72)");
      ctx.fillStyle = dim;
      ctx.fillRect(0, 0, W, H);
    }
    drawStage(now);
    drawSides(now);
    drawPetals(now, dt);

    // playfield
    const fx = L.fieldX, fw = L.fieldW, top = L.top, jy = L.judgeY;
    ctx.save();
    ctx.fillStyle = "rgba(9,1,17,0.62)";
    roundRect(ctx, fx - 8, top - 8, fw + 16, jy - top + L.padH + 16, 22);
    ctx.fill();
    const panel = ctx.createLinearGradient(0, top, 0, jy);
    panel.addColorStop(0, "rgba(255,255,255,0.012)");
    panel.addColorStop(1, "rgba(255,120,200,0.06)");
    ctx.fillStyle = panel;
    roundRect(ctx, fx - 8, top - 8, fw + 16, jy - top + L.padH + 16, 22);
    ctx.fill();

    // lane columns + flashes
    for (let i = 0; i < 4; i++) {
      const x = fx + i * L.laneW;
      const tint = ctx.createLinearGradient(0, top, 0, jy);
      tint.addColorStop(0, LANE_GLOW[i] + "0.012)");
      tint.addColorStop(0.75, LANE_GLOW[i] + "0.045)");
      tint.addColorStop(1, LANE_GLOW[i] + "0.09)");
      ctx.fillStyle = tint;
      ctx.fillRect(x + 1, top, L.laneW - 2, jy - top);
      if (G.laneFlash[i] > 0 || G.lanePress[i] > 0) {
        const a = Math.max(G.laneFlash[i], G.lanePress[i] * 0.5);
        const lg = ctx.createLinearGradient(0, jy - L.height * 0.9, 0, jy + 8);
        lg.addColorStop(0, LANE_GLOW[i] + "0)");
        lg.addColorStop(1, LANE_GLOW[i] + (0.26 * a).toFixed(3) + ")");
        ctx.fillStyle = lg;
        ctx.fillRect(x + 1, jy - L.height, L.laneW - 2, L.height);
      }
      // separator
      ctx.fillStyle = "rgba(255,180,220,0.13)";
      ctx.fillRect(x, top, 1, jy - top + L.padH);
      if (i === 3) ctx.fillRect(x + L.laneW - 1, top, 1, jy - top + L.padH);
    }

    // top progress line
    drawProgress();

    // beat pulse glow behind judge line
    const pulse = Math.pow(1 - G.beatPhase, 3);
    const jg = ctx.createLinearGradient(0, jy - 40, 0, jy + 40);
    jg.addColorStop(0, "rgba(255,46,138,0)");
    jg.addColorStop(0.5, "rgba(255,46,138," + (0.10 + 0.16 * pulse).toFixed(3) + ")");
    jg.addColorStop(1, "rgba(255,46,138,0)");
    ctx.fillStyle = jg;
    ctx.fillRect(fx, jy - 40, fw, 80);

    // notes
    drawNotes();

    // judge line
    ctx.save();
    ctx.shadowColor = "rgba(255,46,138,0.9)";
    ctx.shadowBlur = 16 + pulse * 18;
    ctx.fillStyle = "rgba(255,150,205," + (0.65 + 0.3 * pulse).toFixed(3) + ")";
    ctx.fillRect(fx, jy - 1.2, fw, 2.4);
    ctx.restore();

    // receptors
    drawReceptors();

    // effects
    drawEffects(now);

    // HUD: score / combo / judgment
    drawCanvasHud();

    ctx.restore();
  }

  function drawStage(now) {    const W = VW, H = VH;
    const t = now / 1000;
    // spotlights
    const beams = [
      { x: W * 0.32, color: "rgba(255,46,138,0.10)" },
      { x: W * 0.68, color: "rgba(166,107,255,0.10)" },
    ];
    beams.forEach((b, i) => {
      const sway = Math.sin(t * 0.35 + i * 1.7) * W * 0.05;
      const grad = ctx.createLinearGradient(b.x + sway, 0, b.x + sway * 0.4, H * 0.8);
      grad.addColorStop(0, b.color);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(b.x + sway - 10, -20);
      ctx.lineTo(b.x + sway + 10, -20);
      ctx.lineTo(b.x + sway + W * 0.22, H * 0.85);
      ctx.lineTo(b.x + sway - W * 0.22, H * 0.85);
      ctx.closePath();
      ctx.fill();
    });

    // floor grid
    ctx.save();
    ctx.strokeStyle = "rgba(255,120,200,0.055)";
    ctx.lineWidth = 1;
    const horizon = H * 0.62;
    for (let i = 0; i < 12; i++) {
      const p = ((t * 0.25 + i / 12) % 1);
      const y = horizon + Math.pow(p, 2.2) * (H - horizon);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + i * W * 0.02, horizon);
      ctx.lineTo(W / 2 + i * W * 0.16, H);
      ctx.stroke();
    }
    ctx.restore();

    // vignette
    const vg = ctx.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.25, W / 2, H * 0.5, Math.max(W, H) * 0.78);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  // floating cherry petals
  function ensurePetals() {
    if (G.petals.length) return;
    for (let i = 0; i < 18; i++) {
      G.petals.push({
        x: Math.random(), y: Math.random(),
        s: 3 + Math.random() * 5,
        sp: 0.01 + Math.random() * 0.025,
        sway: Math.random() * Math.PI * 2,
        hue: Math.random() > 0.5 ? "rgba(255,120,190," : "rgba(200,150,255,",
        a: 0.10 + Math.random() * 0.2,
      });
    }
  }
  function drawSides(now) {
    if (L.portrait || !G.song) return;
    const leftW = L.fieldX, rightX = L.fieldX + L.fieldW, rightW = VW - rightX;
    /* ---- album art on the left ---- */
    const size = Math.min(VH * 0.44, leftW * 0.66);
    const ax = (leftW - size) / 2;
    const ay = VH * 0.44 - size / 2;
    ctx.save();
    ctx.shadowColor = "rgba(255,46,138,0.45)";
    ctx.shadowBlur = 40;
    roundRect(ctx, ax, ay, size, size, 18);
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    ctx.fill();
    ctx.restore();
    if (G.jacketImg) {
      ctx.save();
      roundRect(ctx, ax, ay, size, size, 18);
      ctx.clip();
      ctx.drawImage(G.jacketImg, ax, ay, size, size);
      ctx.restore();
      ctx.save();
      roundRect(ctx, ax, ay, size, size, 18);
      ctx.strokeStyle = "rgba(255,180,220,0.35)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
    // title block under the art
    ctx.save();
    ctx.textAlign = "center";
    ctx.font = Math.round(Math.min(22, size * 0.095)) + "px 'CherryDisplay',sans-serif";
    ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(255,46,138,0.5)";
    ctx.shadowBlur = 16;
    ctx.fillText(G.song.title, ax + size / 2, ay + size + 34);
    ctx.shadowBlur = 0;
    ctx.font = "700 9px 'CherryBody',sans-serif";
    ctx.fillStyle = "rgba(255,170,215,0.75)";
    ctx.fillText("CHERRY ON  \u00b7  " + G.diff.toUpperCase() + "  \u00b7  " + G.song.bpm.toFixed(1) + " BPM", ax + size / 2, ay + size + 52);
    ctx.restore();

    /* ---- live judgement card on the right ---- */
    const cw = Math.min(rightW * 0.8, 290);
    const ch = 232;
    const cx0 = rightX + (rightW - cw) / 2;
    const cy0 = VH * 0.44 - ch / 2;
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.045)";
    roundRect(ctx, cx0, cy0, cw, ch, 18);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,150,205,0.18)";
    ctx.lineWidth = 1;
    roundRect(ctx, cx0, cy0, cw, ch, 18);
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.font = "700 9px 'CherryBody',sans-serif";
    ctx.fillStyle = "rgba(255,170,215,0.6)";
    ctx.fillText("JUDGEMENT", cx0 + 20, cy0 + 26);
    const rows = [
      ["PERFECT", G.counts.perfect, "#ff5fa8"],
      ["GREAT", G.counts.great, "#c07bff"],
      ["GOOD", G.counts.good, "#6be3ff"],
      ["MISS", G.counts.miss, "#8d759f"],
    ];
    rows.forEach((r, i) => {
      const y = cy0 + 58 + i * 30;
      ctx.fillStyle = r[2];
      ctx.beginPath(); ctx.arc(cx0 + 24, y - 4, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.font = "700 10px 'CherryBody',sans-serif";
      ctx.fillStyle = "rgba(230,205,242,0.85)";
      ctx.fillText(r[0], cx0 + 36, y);
      ctx.textAlign = "right";
      ctx.font = "400 16px 'CherryDisplay',sans-serif";
      ctx.fillStyle = "#fff";
      ctx.fillText(String(r[1]), cx0 + cw - 20, y + 2);
      ctx.textAlign = "left";
    });
    ctx.font = "700 9px 'CherryBody',sans-serif";
    ctx.fillStyle = "rgba(255,170,215,0.55)";
    ctx.fillText("ACCURACY", cx0 + 20, cy0 + ch - 18);
    ctx.textAlign = "right";
    ctx.font = "400 15px 'CherryDisplay',sans-serif";
    ctx.fillStyle = "#ffd9ea";
    ctx.fillText(accuracy().toFixed(2) + "%", cx0 + cw - 20, cy0 + ch - 15);
    ctx.restore();
  }

  function drawPetals(now, dt) {
    ensurePetals();
    const W = VW, H = VH;
    ctx.save();
    G.petals.forEach((p) => {
      p.y += p.sp * (dt * 60) * 0.02;
      p.sway += dt * 0.8;
      if (p.y > 1.05) { p.y = -0.05; p.x = Math.random(); }
      const x = p.x * W + Math.sin(p.sway) * 18;
      const y = p.y * H;
      ctx.fillStyle = p.hue + p.a.toFixed(2) + ")";
      ctx.beginPath();
      ctx.ellipse(x, y, p.s, p.s * 0.6, p.sway, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawProgress() {
    const fx = L.fieldX, fw = L.fieldW;
    const dur = G.song ? G.song.duration : 1;
    const p = Math.max(0, Math.min(1, G.songTime / dur));
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    roundRect(ctx, fx, L.top - 14, fw, 4, 2);
    ctx.fill();
    if (p > 0) {
      const gr = ctx.createLinearGradient(fx, 0, fx + fw, 0);
      gr.addColorStop(0, "#ff2e8a");
      gr.addColorStop(1, "#a66bff");
      ctx.fillStyle = gr;
      roundRect(ctx, fx, L.top - 14, Math.max(4, fw * p), 4, 2);
      ctx.fill();
    }
  }

  function drawNotes() {
    const t = G.songTime;
    const pxPerSec = L.height / G.approach;
    const noteH = L.noteH;
    const w = L.laneW * 0.8;
    for (let lane = 0; lane < 4; lane++) {
      const arr = G.laneNotes[lane];
      for (let i = G.laneHead[lane]; i < arr.length; i++) {
        const n = arr[i];
        if (n.hit || n.missed) continue;
        const dy = (n.t - t) * pxPerSec;
        if (dy < -40) continue;
        if (dy > L.height + 40) break;
        const y = L.judgeY - dy - noteH / 2;
        const x = L.fieldX + lane * L.laneW + (L.laneW - w) / 2;
        const fade = Math.max(0.15, Math.min(1, (L.height - dy) / 80));
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.shadowColor = LANE_COLORS[lane];
        ctx.shadowBlur = 14;
        const ng = ctx.createLinearGradient(0, y, 0, y + noteH);
        ng.addColorStop(0, "#ffffff");
        ng.addColorStop(0.35, LANE_COLORS[lane]);
        ng.addColorStop(1, LANE_COLORS[lane]);
        ctx.fillStyle = ng;
        roundRect(ctx, x, y, w, noteH, noteH * 0.42);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        roundRect(ctx, x + 4, y + noteH * 0.18, w - 8, Math.max(2, noteH * 0.16), noteH * 0.08);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawReceptors() {
    const jy = L.judgeY;
    const keys = ["D", "F", "J", "K"];
    for (let lane = 0; lane < 4; lane++) {
      const cx = L.fieldX + L.laneW * (lane + 0.5);
      const w = L.laneW * 0.86;
      const h = L.noteH + 8;
      const x = cx - w / 2;
      const y = jy - h / 2;
      const press = G.lanePress[lane];
      ctx.save();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = LANE_COLORS[lane];
      ctx.globalAlpha = 0.55 + press * 0.45;
      ctx.shadowColor = LANE_COLORS[lane];
      ctx.shadowBlur = 10 + press * 22;
      roundRect(ctx, x, y, w, h, h * 0.4);
      ctx.stroke();
      ctx.globalAlpha = 0.10 + press * 0.35;
      ctx.fillStyle = LANE_COLORS[lane];
      ctx.fill();
      ctx.restore();

      if (L.desktop) {
        ctx.save();
        ctx.font = "700 10px 'CherryBody',sans-serif";
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.textAlign = "center";
        ctx.fillText(keys[lane], cx, jy + h / 2 + 18);
        ctx.restore();
      }
    }
  }

  function drawEffects(now) {
    // rings
    G.rings.forEach((r) => {
      const age = (now - r.t0) / 1000;
      const p = Math.min(1, age / 0.45);
      const rad = 8 + p * L.laneW * 0.75;
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.9;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3 * (1 - p) + 0.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
    // particles
    G.particles.forEach((p) => {
      const age = (now - p.t0) / 1000;
      const a = Math.max(0, 1 - age / p.life);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.6 + a * 0.6), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // judgment popups — only the freshest one, with a pop-in
    const pop = G.popups[G.popups.length - 1];
    if (pop) {
      const age = (now - pop.t0) / 1000;
      if (age < 0.6) {
        const a = Math.max(0, 1 - age / 0.6);
        const scale = 1 + Math.max(0, 0.18 - age) * 2.2;
        const size = Math.round(Math.min(24, L.fieldW * 0.068) * scale);
        ctx.save();
        ctx.globalAlpha = Math.min(1, a * 1.6);
        ctx.textAlign = "center";
        ctx.font = size + "px 'CherryDisplay','Arial Black',sans-serif";
        ctx.fillStyle = pop.color;
        ctx.shadowColor = pop.color;
        ctx.shadowBlur = 14;
        ctx.fillText(pop.text, VW / 2, L.judgeY - 96 - age * 18);
        ctx.restore();
      }
    }
  }

  function drawCanvasHud() {
    // combo
    if (G.combo >= 3) {
      const pop = Math.min(1, G.combo / 60);
      const size = Math.round(Math.min(54, L.fieldW * 0.18) * (1 + pop * 0.12));
      ctx.save();
      ctx.textAlign = "center";
      const cy = L.top + L.height * 0.32;
      const grad = ctx.createLinearGradient(0, cy - size, 0, cy + size);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.55, "#ff9ed0");
      grad.addColorStop(1, "#b42bff");
      ctx.font = size + "px 'CherryDisplay','Arial Black',sans-serif";
      ctx.fillStyle = grad;
      ctx.shadowColor = "rgba(255,46,138,0.65)";
      ctx.shadowBlur = 26;
      ctx.fillText(String(G.combo), VW / 2, cy);
      ctx.shadowBlur = 0;
      ctx.font = "800 10px 'CherryBody',sans-serif";
      ctx.fillStyle = "rgba(255,190,225,0.8)";
      ctx.fillText("C O M B O", VW / 2, cy + 18);
      ctx.restore();
    }
  }

  /* ---------------- pause / finish ---------------- */
  function pauseGame() {
    if (!G.running || G.paused || G.finished) return;
    G.paused = true;
    const a = getAudio(G.song);
    try { a.pause(); } catch (e) {}
    overlayPause.classList.add("is-open");
  }
  function resumeGame() {
    if (!G.running || !G.paused) return;
    overlayPause.classList.remove("is-open");
    G.paused = false;
    G.lastFrame = performance.now();
    const a = getAudio(G.song);
    G.audioStarted = true;
    const p = a.play();
    if (p && p.catch) p.catch(() => {});
  }
  function quitToSelect() {
    G.running = false;
    G.paused = false;
    G.finished = true;
    cancelAnimationFrame(G.raf);
    const a = G.song ? getAudio(G.song) : null;
    if (a) { try { a.pause(); a.currentTime = 0; } catch (e) {} }
    overlayPause.classList.remove("is-open");
    readyEl.classList.remove("show");
    openSelect();
  }

  function finishSong() {
    G.finished = true;
    G.running = false;
    cancelAnimationFrame(G.raf);
    const a = getAudio(G.song);
    try { a.pause(); } catch (e) {}
    readyEl.classList.remove("show");
    showResult();
  }

  function showResult() {
    const song = G.song;
    const diff = G.diff;
    const acc = accuracy();
    const rank = rankFor(acc);
    const prev = bestOf(song, diff);
    const isBest = !prev || G.score > prev.score;
    if (isBest) {
      scores[song.id] = scores[song.id] || {};
      scores[song.id][diff] = { score: G.score, acc: acc, rank: rank, combo: G.maxCombo, at: Date.now() };
      writeJSON(STORE_SCORES, scores);
    }
    $("#res-kicker").textContent = G.counts.miss === 0 ? "FULL COMBO" : "STAGE CLEAR";
    $("#res-rank").textContent = rank;
    $("#res-rank").className = "rank-badge rank-" + rank;
    $("#res-song").innerHTML = `<b>${song.title}</b> · ${diff.toUpperCase()}`;
    $("#res-score").textContent = G.score.toLocaleString();
    $("#res-acc").textContent = "ACCURACY " + acc.toFixed(2) + "%";
    $("#res-perfect").textContent = G.counts.perfect;
    $("#res-great").textContent = G.counts.great;
    $("#res-good").textContent = G.counts.good;
    $("#res-miss").textContent = G.counts.miss;
    $("#res-combo").textContent = G.maxCombo;
    $("#res-best").classList.toggle("show", isBest);
    showScreen("result");
  }

  /* ---------------- navigation ---------------- */
  function openSelect() {
    buildSongCards();
    selectSong(Math.min(ui.songIndex, SONGS.length - 1));
    showScreen("select");
  }

  /* ---------------- input ---------------- */
  const KEYMAP = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 };
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (currentScreen === "play") {
      if (e.code === "Escape") { e.preventDefault(); G.paused ? resumeGame() : pauseGame(); return; }
      if (e.code === "Space") { e.preventDefault(); G.paused ? resumeGame() : pauseGame(); return; }
      const lane = KEYMAP[e.code];
      if (lane !== undefined) { e.preventDefault(); judgeAt(lane, G.songTime); }
    } else if (currentScreen === "title") {
      if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); openSelect(); }
    } else if (currentScreen === "select") {
      if (e.code === "Enter") { e.preventDefault(); startSong(ui.songIndex, ui.diff); }
      if (e.code === "Escape") { e.preventDefault(); showScreen("title"); }
    }
  }, { passive: false });

  function laneFromEvent(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < L.fieldX || x > L.fieldX + L.fieldW) return -1;
    if (y < L.top * 0.6) return -1; // keep top HUD taps harmless
    const lane = Math.floor((x - L.fieldX) / L.laneW);
    return lane >= 0 && lane < 4 ? lane : -1;
  }

  if (window.PointerEvent) {
    canvas.addEventListener("pointerdown", (e) => {
      if (G.needAudioTap && G.song) {
        G.needAudioTap = false;
        const a = getAudio(G.song);
        const p = a.play();
        if (p && p.catch) p.catch(() => {});
      }
      const lane = laneFromEvent(e.clientX, e.clientY);
      if (lane < 0) return;
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      judgeAt(lane, G.songTime);
    }, { passive: false });
  } else {
    canvas.addEventListener("touchstart", (e) => {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        const lane = laneFromEvent(t.clientX, t.clientY);
        if (lane >= 0) judgeAt(lane, G.songTime);
      }
    }, { passive: false });
  }
  // block context menu / double-tap zoom on the field
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("touchmove", (e) => { if (currentScreen === "play") e.preventDefault(); }, { passive: false });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && currentScreen === "play") pauseGame();
  });

  /* ---------------- UI wiring ---------------- */
  $("#btn-start").addEventListener("click", openSelect);
  $("#btn-select-back").addEventListener("click", () => showScreen("title"));
  $("#btn-play").addEventListener("click", () => startSong(ui.songIndex, ui.diff));
  $("#btn-pause").addEventListener("click", pauseGame);
  $("#btn-resume").addEventListener("click", resumeGame);
  $("#btn-pause-restart").addEventListener("click", () => { overlayPause.classList.remove("is-open"); startSong(ui.songIndex, G.diff || ui.diff); });
  $("#btn-quit").addEventListener("click", quitToSelect);
  $("#btn-retry").addEventListener("click", () => startSong(ui.songIndex, G.diff || ui.diff));
  $("#btn-back").addEventListener("click", openSelect);

  $$(".diff-tab").forEach((tab) => {
    tab.addEventListener("click", () => { ui.diff = tab.dataset.diff; refreshDetail(); });
  });

  /* settings */
  const overlaySettingsPrev = { from: null };
  function openSettings(from) {
    overlaySettingsPrev.from = from || null;
    $("#range-speed").value = settings.speed;
    $("#range-offset").value = settings.offset;
    $("#val-speed").textContent = settings.speed.toFixed(1) + "x";
    $("#val-offset").textContent = settings.offset + " ms";
    $("#toggle-sfx").classList.toggle("is-on", !!settings.sfx);
    $("#toggle-sfx").setAttribute("aria-pressed", String(!!settings.sfx));
    overlaySettings.classList.add("is-open");
  }
  $("#btn-settings").addEventListener("click", () => openSettings(null));
  $("#btn-pause-settings").addEventListener("click", () => openSettings("pause"));
  $("#btn-settings-close").addEventListener("click", () => {
    overlaySettings.classList.remove("is-open");
    writeJSON(STORE_SETTINGS, settings);
    if (overlaySettingsPrev.from === "pause") overlayPause.classList.add("is-open");
    overlaySettingsPrev.from = null;
  });
  $("#range-speed").addEventListener("input", (e) => {
    settings.speed = parseFloat(e.target.value);
    $("#val-speed").textContent = settings.speed.toFixed(1) + "x";
    if (G.running) G.approach = 1.9 / settings.speed;
  });
  $("#range-offset").addEventListener("input", (e) => {
    settings.offset = parseInt(e.target.value, 10);
    $("#val-offset").textContent = settings.offset + " ms";
  });
  $("#toggle-sfx").addEventListener("click", (e) => {
    settings.sfx = !settings.sfx;
    e.currentTarget.classList.toggle("is-on", settings.sfx);
    e.currentTarget.setAttribute("aria-pressed", String(settings.sfx));
  });

  /* ---------------- boot ---------------- */
  function boot() {
    if (document.fonts && document.fonts.load) {
      document.fonts.load("12px CherryDisplay");
      document.fonts.load("12px CherryBody");
    }
    buildSongCards();
    selectSong(0);
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", () => setTimeout(resize, 120));
    // preload each jacket eagerly
    SONGS.forEach((s) => { const img = new Image(); img.src = s.jacket; });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  /* small hook for automated QA of the deployed build */
  window.__CHERRY = { G, getAudio, finishSong, startSong, judge: judgeAt };
})();
