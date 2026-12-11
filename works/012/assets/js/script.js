(function () {
  const canvas = document.getElementById('volleyCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const stageEl = document.getElementById('volleyStage');
  const fsFab = document.getElementById('fullscreenGameFab');
  const mapBtn = document.getElementById('mapCycleBtn');
  const menuButtons = [];

  const BASE_W = 1100;
  const BASE_H = 600;
  let W = BASE_W;
  let H = BASE_H;
  let FLOOR = 530;
  let NET_X = BASE_W / 2;
  let NET_TOP = 320;
  const NET_W = 10;
  const POLE_R = 8;

  function applyWorldSize(w, h) {
    W = Math.max(800, Math.round(w));
    H = Math.max(480, Math.round(h));
    FLOOR = Math.round(H * 0.883);
    NET_TOP = Math.round(H * 0.533);
    NET_X = W / 2;
  }

  function clampEntitiesToField() {
    if (state.left) {
      state.left.x = clamp(state.left.x, state.left.rBody + 6, NET_X - NET_W / 2 - state.left.rBody - 2);
      state.left.y = Math.min(state.left.y, FLOOR);
      if (state.left.y >= FLOOR) {
        state.left.y = FLOOR;
        state.left.vy = 0;
        state.left.onGround = true;
      }
    }
    if (state.right) {
      state.right.x = clamp(
        state.right.x,
        NET_X + NET_W / 2 + state.right.rBody + 2,
        W - state.right.rBody - 6
      );
      state.right.y = Math.min(state.right.y, FLOOR);
      if (state.right.y >= FLOOR) {
        state.right.y = FLOOR;
        state.right.vy = 0;
        state.right.onGround = true;
      }
    }
    if (state.ball) {
      state.ball.x = clamp(state.ball.x, state.ball.r, W - state.ball.r);
      state.ball.y = clamp(state.ball.y, state.ball.r + 4, FLOOR - state.ball.r);
    }
  }

  // Volleyball jump: a bit higher + short float near apex
  const BLOB_G = 0.44;
  const JUMP = -12.6;
  const MOVE = 4.6;
  const HANG_VY = 2.6;
  const HANG_G = 0.16;
  const BALL_G = 0.085;
  const AIR = 0.989;
  const BALL_MAX = 8.6;
  const HIT_FORCE = 8.8;
  const HIT_VX = 0.36;
  const HIT_VY = 0.26;
  const NET_REST = 0.68;
  const WALL_REST = 0.9;
  const WIN_SCORE = 15;

  const keys = Object.create(null);
  let dpr = 1;
  let aiEnabled = true;
  let serving = -1;
  let freeze = 0;
  let message = '';
  let messageTimer = 0;
  let phase = 'menu';
  let winner = 0;
  let rafId = 0;
  let audioUnlocked = false;
  let bounceSfxCooldown = 0;

  const MAPS = [
    { id: 'egypt', label: { uk: 'Єгипет', ru: 'Египет', en: 'Egypt' } },
    { id: 'france', label: { uk: 'Франція', ru: 'Франция', en: 'France' } },
    { id: 'sea', label: { uk: 'Море', ru: 'Море', en: 'Sea' } },
    { id: 'highway', label: { uk: 'Траса', ru: 'Трасса', en: 'Highway' } },
    { id: 'forest', label: { uk: 'Ліс', ru: 'Лес', en: 'Forest' } }
  ];
  let mapIndex = 2;

  const SFX = {};
  const SFX_FILES = {
    hit: 'assets/sounds/hit.wav',
    jump: 'assets/sounds/jump.wav',
    bounce: 'assets/sounds/bounce.wav',
    point: 'assets/sounds/point.wav',
    sideout: 'assets/sounds/sideout.wav',
    foul: 'assets/sounds/foul.wav',
    win: 'assets/sounds/win.wav',
    lose: 'assets/sounds/lose.wav',
    sand: 'assets/sounds/sand.wav',
    serve: 'assets/sounds/serve.wav'
  };

  const SFX_VOL = {
    hit: 0.38,
    jump: 0.28,
    bounce: 0.22,
    point: 0.3,
    sideout: 0.22,
    foul: 0.2,
    win: 0.28,
    lose: 0.22,
    sand: 0.18,
    serve: 0.25
  };

  Object.keys(SFX_FILES).forEach((key) => {
    const a = new Audio(SFX_FILES[key]);
    a.preload = 'auto';
    a.volume = SFX_VOL[key] ?? 0.35;
    SFX[key] = a;
  });

  const MUSIC_CHILL = [
    'assets/sounds/music-chill-1.wav',
    'assets/sounds/music-chill-2.wav',
    'assets/sounds/music-chill-3.wav'
  ];
  const MUSIC_HYPE = [
    'assets/sounds/music-hype-1.wav',
    'assets/sounds/music-hype-2.wav',
    'assets/sounds/music-hype-3.wav'
  ];
  let musicMood = 'chill';
  let musicSrc = MUSIC_CHILL[0];
  let musicMenuMode = true;
  const music = new Audio(MUSIC_CHILL[0]);
  music.preload = 'auto';
  music.loop = false;
  music.volume = 0.22;

  function choosePool(menu) {
    if (menu) return MUSIC_CHILL;
    const total = state.scoreL + state.scoreR;
    const gap = Math.abs(state.scoreL - state.scoreR);
    const tense = total >= 8 || (total >= 4 && gap <= 1);
    if (tense) return Math.random() < 0.75 ? MUSIC_HYPE : MUSIC_CHILL;
    return Math.random() < 0.6 ? MUSIC_CHILL : MUSIC_HYPE;
  }

  function nextMusicSrc(menu) {
    const pool = choosePool(menu);
    let pick = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && pick === musicSrc) {
      pick = pool[(pool.indexOf(pick) + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length];
    }
    musicMood = MUSIC_HYPE.includes(pick) ? 'hype' : 'chill';
    musicSrc = pick;
    return pick;
  }

  function playNextMusic() {
    if (!audioUnlocked) return;
    music.src = nextMusicSrc(musicMenuMode);
    music.load();
    music.volume = musicMenuMode ? 0.24 : musicMood === 'hype' ? 0.17 : 0.13;
    const p = music.play();
    if (p && p.catch) p.catch(() => {});
  }

  music.addEventListener('ended', () => {
    playNextMusic();
  });

  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    Object.values(SFX).forEach((a) => {
      a.muted = true;
      a.play().then(() => {
        a.pause();
        a.currentTime = 0;
        a.muted = false;
      }).catch(() => {
        a.muted = false;
      });
    });
    music.muted = true;
    music.play().then(() => {
      music.pause();
      music.currentTime = 0;
      music.muted = false;
      startMusic(true);
    }).catch(() => {
      music.muted = false;
    });
  }

  function startMusic(menu = false) {
    if (!audioUnlocked) return;
    musicMenuMode = menu;
    playNextMusic();
  }

  function playSfx(name, rate = 1) {
    const base = SFX[name];
    if (!base) return;
    if (name === 'bounce') {
      if (bounceSfxCooldown > 0) return;
      bounceSfxCooldown = 10;
    }
    try {
      const a = base.cloneNode();
      a.volume = base.volume;
      a.playbackRate = rate;
      a.play().catch(() => {});
    } catch (_) {}
  }

  function isStageFullscreen() {
    return (
      document.fullscreenElement === stageEl ||
      document.webkitFullscreenElement === stageEl
    );
  }

  function updateFsLabel() {
    const active = isStageFullscreen();
    if (!fsFab) return;
    fsFab.hidden = false;
    fsFab.classList.toggle('is-exit', active);
    fsFab.textContent = active ? '✕' : '⛶';
    const label = active
      ? t('fullscreenExit', 'Згорнути')
      : t('fullscreen', 'На весь екран');
    fsFab.setAttribute('aria-label', label);
    fsFab.title = active ? `${label} (Esc)` : `${label} (F)`;
  }

  async function enterFullscreen() {
    if (!stageEl || isStageFullscreen()) return;
    unlockAudio();
    try {
      if (stageEl.requestFullscreen) await stageEl.requestFullscreen();
      else if (stageEl.webkitRequestFullscreen) stageEl.webkitRequestFullscreen();
    } catch (_) {}
    updateFsLabel();
    resize();
  }

  async function exitFullscreen() {
    if (!isStageFullscreen()) return;
    try {
      if (document.exitFullscreen) await document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    } catch (_) {}
    updateFsLabel();
    resize();
  }

  async function toggleFullscreen() {
    if (isStageFullscreen()) await exitFullscreen();
    else await enterFullscreen();
  }

  const state = {
    scoreL: 0,
    scoreR: 0,
    touchesL: 0,
    touchesR: 0,
    lastSide: 0,
    ball: null,
    left: null,
    right: null
  };

  function t(key, fallback) {
    if (window.WorkPageI18n && typeof window.WorkPageI18n.t === 'function') {
      const v = window.WorkPageI18n.t(key);
      if (v && v !== key) return v;
    }
    return fallback;
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function roundRectPath(x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, rr);
      return;
    }
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function len(x, y) {
    return Math.sqrt(x * x + y * y);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const wrap = canvas.parentElement;
    const fs = isStageFullscreen();

    if (fs) {
      const aw = Math.max(1, stageEl?.clientWidth || window.innerWidth);
      const ah = Math.max(1, stageEl?.clientHeight || window.innerHeight);
      const aspect = aw / ah;
      const baseAspect = BASE_W / BASE_H;
      if (aspect >= baseAspect) {
        applyWorldSize(BASE_H * aspect, BASE_H);
      } else {
        applyWorldSize(BASE_W, BASE_W / aspect);
      }
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = aw + 'px';
      canvas.style.height = ah + 'px';
    } else {
      applyWorldSize(BASE_W, BASE_H);
      const maxW = Math.min(W, (wrap?.clientWidth || window.innerWidth) - 16);
      const cssW = maxW;
      const cssH = Math.round(cssW * (H / W));
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = cssW + 'px';
      canvas.style.height = cssH + 'px';
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    clampEntitiesToField();
  }

  function makeBlob(side, color) {
    return {
      side,
      x: side < 0 ? W * 0.22 : W * 0.78,
      y: FLOOR,
      vx: 0,
      vy: 0,
      rHead: 24,
      rBody: 30,
      color,
      onGround: true,
      facing: side < 0 ? 1 : -1,
      hitCooldown: 0,
      headSquash: 0,
      headSquashAng: 0
    };
  }

  function bodyCenter(p) {
    // taller / more elongated pear
    return { x: p.x, y: p.y - p.rBody * 0.35 };
  }

  function headCenter(p) {
    return { x: p.x, y: p.y - p.rBody * 0.35 - p.rHead * 1.35 };
  }

  function resetBallServe(side) {
    state.ball = {
      x: side < 0 ? W * 0.28 : W * 0.72,
      y: FLOOR - 190,
      vx: 0,
      vy: 0,
      r: 36,
      spin: 0,
      squash: 0,
      squashAng: 0,
      active: false
    };
  }

  function resetPositions() {
    state.left = makeBlob(-1, '#2f6bff');
    state.right = makeBlob(1, '#e53935');
    state.touchesL = 0;
    state.touchesR = 0;
    state.lastSide = 0;
    resetBallServe(serving);
  }

  function startMatch(vsAi) {
    unlockAudio();
    aiEnabled = vsAi;
    state.scoreL = 0;
    state.scoreR = 0;
    serving = -1;
    winner = 0;
    phase = 'play';
    freeze = 30;
    resetPositions();
    showMsg(t('ready', 'Подача! Торкни м\'яч'), 90);
    playSfx('serve');
    startMusic(false);
  }

  function showMsg(text, frames) {
    message = text;
    messageTimer = frames;
  }

  function endRally(winnerSide) {
    playSfx('sand');
    if (winnerSide === serving) {
      if (serving < 0) state.scoreL += 1;
      else state.scoreR += 1;
      showMsg(t('pointServer', 'Очко подаючому!'), 70);
      playSfx('point');
    } else {
      serving = winnerSide;
      showMsg(t('sideOut', 'Перехід подачі'), 70);
      playSfx('sideout');
    }

    if (
      (state.scoreL >= WIN_SCORE || state.scoreR >= WIN_SCORE) &&
      Math.abs(state.scoreL - state.scoreR) >= 2
    ) {
      winner = state.scoreL > state.scoreR ? -1 : 1;
      phase = 'win';
      // vs AI: right win = soft lose sting; otherwise quiet win
      if (aiEnabled && winner > 0) playSfx('lose');
      else playSfx('win');
      startMusic(true);
      return;
    }

    freeze = 50;
    resetPositions();
    playSfx('serve', 0.95);
  }

  function foul(side) {
    playSfx('foul');
    showMsg(t('foul', 'Фол: 4 торкання!'), 70);
    endRally(side < 0 ? 1 : -1);
  }

  // --- Draw ---

  function nowSec() {
    return performance.now() / 1000;
  }

  function mapLang() {
    const lang =
      (window.WorkPageI18n && typeof window.WorkPageI18n.getLang === 'function'
        ? window.WorkPageI18n.getLang()
        : document.documentElement.lang) || 'uk';
    if (String(lang).startsWith('ru')) return 'ru';
    if (String(lang).startsWith('en')) return 'en';
    return 'uk';
  }

  function mapLabel() {
    const m = MAPS[mapIndex];
    return m.label[mapLang()] || m.label.en;
  }

  function cycleMap() {
    mapIndex = (mapIndex + 1) % MAPS.length;
    if (mapBtn) mapBtn.title = mapLabel() + ' (M)';
    showMsg(mapLabel(), 70);
  }

  function drawCloud(x, y, r, alpha) {
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.arc(x + r * 0.95, y + 4, r * 0.78, 0, Math.PI * 2);
    ctx.arc(x - r * 0.8, y + 5, r * 0.65, 0, Math.PI * 2);
    ctx.arc(x + r * 0.25, y - r * 0.35, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGround(c0, c1) {
    const y0 = Math.round(H * 0.7);
    const g = ctx.createLinearGradient(0, y0, 0, H);
    g.addColorStop(0, c0);
    g.addColorStop(1, c1);
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, W, H - y0);
  }

  function drawDriftingClouds(t, speedScale, alpha) {
    const clouds = [
      [80, 68, 38, 8],
      [240, 50, 26, 11],
      [480, 74, 34, 7],
      [660, 56, 28, 10],
      [360, 42, 22, 6]
    ];
    clouds.forEach(([bx, by, r, sp], i) => {
      let x = bx + t * sp * speedScale;
      x = ((x % (W + r * 4)) + W + r * 4) % (W + r * 4) - r * 2;
      drawCloud(x, by + Math.sin(t * 0.6 + i) * 3, r, alpha);
    });
  }

  function drawPalm(x, y, dir, t, phaseOff) {
    const sway = Math.sin(t * 1.35 + phaseOff) * 0.09 + Math.sin(t * 2.4 + phaseOff * 1.7) * 0.035;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.rotate(sway * dir);
    ctx.strokeStyle = '#8b5a2b';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-10 + sway * 40, -60, 5 + sway * 55, -118);
    ctx.stroke();
    const topX = 5 + sway * 55;
    const topY = -118;
    for (let i = 0; i < 6; i++) {
      const a = -1.35 + i * 0.42;
      const flap = Math.sin(t * 3.2 + i * 0.9 + phaseOff) * 0.18;
      const ang = a + flap + sway * 0.8;
      ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#3cb054';
      ctx.beginPath();
      ctx.ellipse(topX + Math.cos(ang) * 12, topY + Math.sin(ang) * 9, 42, 9, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTree(x, baseY, t, phase) {
    const sway = Math.sin(t * 1.2 + phase) * 0.05;
    ctx.save();
    ctx.translate(x, baseY);
    ctx.rotate(sway);
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(-6, -70, 12, 70);
    ctx.fillStyle = '#1f7a3a';
    ctx.beginPath();
    ctx.moveTo(0, -150);
    ctx.lineTo(38, -70);
    ctx.lineTo(-38, -70);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2f9e44';
    ctx.beginPath();
    ctx.moveTo(0, -175);
    ctx.lineTo(30, -100);
    ctx.lineTo(-30, -100);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMapEgypt(t) {
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.7);
    sky.addColorStop(0, '#f6c98a');
    sky.addColorStop(1, '#f0a35c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H * 0.7);
    // sun
    ctx.fillStyle = '#ffe566';
    ctx.beginPath();
    ctx.arc(W * 0.78, 90, 42 + Math.sin(t) * 2, 0, Math.PI * 2);
    ctx.fill();
    // dunes
    ctx.fillStyle = '#e2b36a';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.55);
    for (let x = 0; x <= W; x += 20) {
      ctx.lineTo(x, H * 0.52 + Math.sin(x * 0.01 + t * 0.2) * 10);
    }
    ctx.lineTo(W, H * 0.7);
    ctx.lineTo(0, H * 0.7);
    ctx.fill();
    // pyramids
    [[W * 0.18, H * 0.7, 120], [W * 0.32, H * 0.7, 80], [W * 0.82, H * 0.7, 100]].forEach(([px, py, h]) => {
      ctx.fillStyle = '#c9954a';
      ctx.beginPath();
      ctx.moveTo(px, py - h);
      ctx.lineTo(px + h * 0.7, py);
      ctx.lineTo(px - h * 0.7, py);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b07d38';
      ctx.beginPath();
      ctx.moveTo(px, py - h);
      ctx.lineTo(px + h * 0.7, py);
      ctx.lineTo(px, py);
      ctx.closePath();
      ctx.fill();
    });
    drawGround('#ecc978', '#c9954a');
    // sand drift
    for (let i = 0; i < 20; i++) {
      const x = ((i * 67 + t * 40) % (W + 20)) - 10;
      ctx.fillStyle = 'rgba(255,220,150,0.25)';
      ctx.fillRect(x, H * 0.75 + (i % 5) * 12, 8, 2);
    }
  }

  function drawMapFrance(t) {
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.7);
    sky.addColorStop(0, '#7ec8ff');
    sky.addColorStop(1, '#d7ecff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H * 0.7);
    drawDriftingClouds(t, 0.7, 0.75);
    // city silhouette
    ctx.fillStyle = '#5a6d86';
    for (let i = 0; i < 14; i++) {
      const bx = (i / 14) * W;
      const bh = 40 + ((i * 37) % 90);
      ctx.fillRect(bx, H * 0.7 - bh, W / 14 + 2, bh);
    }
    // Eiffel tower
    const ex = W * 0.5;
    const ey = H * 0.7;
    ctx.strokeStyle = '#3d4454';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ex - 40, ey);
    ctx.lineTo(ex, ey - 210);
    ctx.lineTo(ex + 40, ey);
    ctx.moveTo(ex - 28, ey - 70);
    ctx.lineTo(ex + 28, ey - 70);
    ctx.moveTo(ex - 18, ey - 130);
    ctx.lineTo(ex + 18, ey - 130);
    ctx.stroke();
    ctx.fillStyle = '#3d4454';
    ctx.fillRect(ex - 4, ey - 210, 8, 210);
    drawGround('#9aa7b5', '#6f7c8c');
    // cobble marks
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let i = 0; i < 40; i++) {
      ctx.fillRect((i * 53) % W, H * 0.74 + ((i * 19) % 80), 10, 3);
    }
  }

  function drawMapSea(t) {
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.48);
    sky.addColorStop(0, '#5eb8ff');
    sky.addColorStop(1, '#a8dcff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H * 0.48);
    drawDriftingClouds(t, 1, 0.82);
    const sea = ctx.createLinearGradient(0, H * 0.48, 0, H * 0.7);
    sea.addColorStop(0, '#1a5fa8');
    sea.addColorStop(1, '#2a86c8');
    ctx.fillStyle = sea;
    ctx.fillRect(0, H * 0.48, W, H * 0.22);
    for (let i = 0; i < 5; i++) {
      const amp = 3.5 + i * 0.8;
      const phase = t * (1.1 + i * 0.18) + i * 1.4;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 8) {
        const y = H * 0.5 + i * 18 + Math.sin(x * 0.028 + phase) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(255,255,255,${0.16 + i * 0.04})`;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    drawGround('#ecc978', '#d4a84a');
    drawPalm(72, H * 0.72, 1, t, 0);
    drawPalm(W - 72, H * 0.72, -1, t, 1.3);
  }

  function drawMapHighway(t) {
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.55);
    sky.addColorStop(0, '#1b2a44');
    sky.addColorStop(1, '#4a6288');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H * 0.55);
    // neon dusk sun
    ctx.fillStyle = '#ff7b54';
    ctx.beginPath();
    ctx.arc(W * 0.85, H * 0.28, 36, 0, Math.PI * 2);
    ctx.fill();
    // city glow
    ctx.fillStyle = '#2c3a52';
    for (let i = 0; i < 16; i++) {
      const bx = (i / 16) * W;
      const bh = 30 + ((i * 41) % 100);
      ctx.fillRect(bx, H * 0.55 - bh, W / 16 + 1, bh);
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(255,200,80,0.35)';
        ctx.fillRect(bx + 6, H * 0.55 - bh + 10, 4, 4);
        ctx.fillStyle = '#2c3a52';
      }
    }
    // road
    ctx.fillStyle = '#2a2d34';
    ctx.fillRect(0, H * 0.55, W, H * 0.45);
    ctx.fillStyle = '#3a3e48';
    ctx.fillRect(0, H * 0.7, W, H * 0.3);
    // lane dashes moving
    ctx.fillStyle = '#f5d76e';
    for (let i = 0; i < 20; i++) {
      const x = ((i * 70 + t * 120) % (W + 40)) - 20;
      ctx.fillRect(x, H * 0.62, 36, 6);
    }
    // guardrails
    ctx.strokeStyle = '#9aa3b2';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.7);
    ctx.lineTo(W, H * 0.7);
    ctx.stroke();
    // headlights dust
    for (let i = 0; i < 10; i++) {
      const x = ((i * 110 - t * 90) % (W + 50)) - 25;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x, H * 0.58, 50, 3);
    }
  }

  function drawMapForest(t) {
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.55);
    sky.addColorStop(0, '#87b7ff');
    sky.addColorStop(1, '#cfe6c4');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H * 0.55);
    drawDriftingClouds(t, 0.5, 0.55);
    // far trees
    for (let i = 0; i < 18; i++) {
      drawTree((i * 73) % W, H * 0.7, t, i);
    }
    drawGround('#4f7a3e', '#355a2c');
    // grass blades
    ctx.strokeStyle = 'rgba(180,230,120,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 50; i++) {
      const x = (i * 47) % W;
      const y = H * 0.74 + ((i * 13) % 60);
      const sway = Math.sin(t * 2 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + sway, y - 10, x + sway * 1.4, y - 18);
      ctx.stroke();
    }
    // fireflies
    for (let i = 0; i < 12; i++) {
      const x = (Math.sin(t * 0.7 + i) * 0.5 + 0.5) * W;
      const y = H * 0.35 + Math.cos(t * 0.9 + i * 1.3) * 80;
      ctx.fillStyle = `rgba(255,255,140,${0.35 + Math.sin(t * 3 + i) * 0.25})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBackground() {
    const t = nowSec();
    const id = MAPS[mapIndex].id;
    if (id === 'egypt') drawMapEgypt(t);
    else if (id === 'france') drawMapFrance(t);
    else if (id === 'highway') drawMapHighway(t);
    else if (id === 'forest') drawMapForest(t);
    else drawMapSea(t);
  }

  function drawNet() {
    const left = NET_X - NET_W / 2;
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(left, NET_TOP, NET_W, FLOOR - NET_TOP);
    ctx.beginPath();
    ctx.arc(NET_X, NET_TOP, POLE_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(20,20,30,0.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      const y = NET_TOP + 14 + i * 18;
      ctx.beginPath();
      ctx.moveTo(left + NET_W, y);
      ctx.lineTo(NET_X + 48, y + 6);
      ctx.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const x0 = left + NET_W + i * 10;
      ctx.beginPath();
      ctx.moveTo(x0, NET_TOP + 8);
      ctx.lineTo(x0 + 6, FLOOR - 6);
      ctx.stroke();
    }
  }

  function drawBlob(p) {
    const bc = bodyCenter(p);
    const hc = headCenter(p);
    const lift = Math.max(0, FLOOR - p.y);
    const shadowScale = 1 - Math.min(lift / 280, 0.55);
    const stretch = 1 + Math.min(lift / 320, 0.12);
    const midY = (bc.y + hc.y) * 0.5;
    const hs = clamp(p.headSquash || 0, 0, 1);
    const headCompress = 1 - hs * 0.16;
    const headStretch = 1 + hs * 0.14;
    const headAng = p.headSquashAng || 0;

    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(p.x, FLOOR + 8, p.rBody * 0.95 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(p.x, (bc.y + hc.y) * 0.5);
    ctx.scale(0.92, stretch);
    ctx.translate(-p.x, -(bc.y + hc.y) * 0.5);

    // body + mid (no head squash)
    ctx.beginPath();
    ctx.arc(bc.x, bc.y, p.rBody, 0, Math.PI * 2);
    ctx.arc(p.x, midY, p.rBody * 0.78, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill('nonzero');

    // head with soft impact squash
    ctx.save();
    ctx.translate(hc.x, hc.y);
    ctx.rotate(headAng);
    ctx.scale(headCompress, headStretch);
    ctx.rotate(-headAng);
    ctx.beginPath();
    ctx.arc(0, 0, p.rHead, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const gloss = ctx.createRadialGradient(-8, -10, 2, 0, 4, p.rHead * 1.4);
    gloss.addColorStop(0, 'rgba(255,255,255,0.42)');
    gloss.addColorStop(0.55, 'rgba(255,255,255,0.06)');
    gloss.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.beginPath();
    ctx.arc(0, 0, p.rHead, 0, Math.PI * 2);
    ctx.fillStyle = gloss;
    ctx.fill();

    // eyes on squashed head
    const ball = state.ball;
    const eyeSpread = 8;
    const eyeR = 6.5;
    const pupilR = 3;
    [[-eyeSpread, -2], [eyeSpread, -2]].forEach(([ox, oy]) => {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ox, oy, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();

      let px = 0;
      let py = 0;
      if (ball) {
        // approximate world look direction
        const wx = hc.x + ox;
        const wy = hc.y + oy;
        const dx = ball.x - wx;
        const dy = ball.y - wy;
        const d = len(dx, dy) || 1;
        px = (dx / d) * 3.2;
        py = (dy / d) * 3.2;
      }
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(ox + px, oy + py, pupilR, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    ctx.beginPath();
    ctx.arc(bc.x, bc.y, p.rBody, 0, Math.PI * 2);
    ctx.arc(p.x, midY, p.rBody * 0.78, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // touch indicators
    const touches = p.side < 0 ? state.touchesL : state.touchesR;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.fillStyle = i < touches ? '#ffd400' : 'rgba(0,0,0,0.28)';
      ctx.arc(p.x - 16 + i * 16, FLOOR + 22, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBall(b) {
    const lift = Math.max(0, FLOOR - (b.y + b.r));
    const s = 1 - Math.min(lift / 280, 0.6);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(b.x, FLOOR + 8, b.r * 0.95 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    const sp = len(b.vx, b.vy);
    // soft inflated-ball squash — subtle, not jelly mush
    const hitSquash = clamp(b.squash || 0, 0, 1);
    const flySquash = clamp(sp * 0.008, 0, 0.08);
    const amount = Math.max(hitSquash * 0.35, flySquash);
    const compress = 1 - amount * 0.14;
    const stretch = 1 + amount * 0.12;
    const deformAng =
      hitSquash > 0.12
        ? b.squashAng || 0
        : Math.atan2(b.vy, b.vx || 0.001);
    const panels = ['#ff4d6d', '#ffd60a', '#4cc9f0', '#80ed99', '#c77dff', '#ff9f1c'];

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(deformAng);
    ctx.scale(compress, stretch);
    ctx.rotate(-deformAng + b.spin);

    // colorful beach / gel panels
    const n = panels.length;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, b.r, a0, a1);
      ctx.closePath();
      ctx.fillStyle = panels[i];
      ctx.fill();
    }

    // soft equator swirl
    ctx.beginPath();
    ctx.ellipse(0, 0, b.r * 0.92, b.r * 0.28, 0.25, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // glossy gel highlight
    const gloss = ctx.createRadialGradient(-b.r * 0.35, -b.r * 0.4, 2, 0, 0, b.r);
    gloss.addColorStop(0, 'rgba(255,255,255,0.7)');
    gloss.addColorStop(0.35, 'rgba(255,255,255,0.18)');
    gloss.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fillStyle = gloss;
    ctx.fill();

    // rim
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, b.r - 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(40,30,60,0.2)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // tiny smile mark for fun
    ctx.strokeStyle = 'rgba(40,30,60,0.35)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(b.r * 0.12, b.r * 0.08, b.r * 0.22, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.fillStyle = 'rgba(40,30,60,0.45)';
    ctx.beginPath();
    ctx.arc(-b.r * 0.08, -b.r * 0.05, 2.2, 0, Math.PI * 2);
    ctx.arc(b.r * 0.28, -b.r * 0.05, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function wrapText(text, maxWidth) {
    const words = String(text).split(' ');
    const lines = [];
    let line = '';
    words.forEach((word) => {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = test;
    });
    if (line) lines.push(line);
    return lines;
  }

  function drawMenuButton(x, y, w, h, label, id) {
    roundRectPath(x, y, w, h, 12);
    ctx.fillStyle = 'rgba(255, 123, 2, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 180, 100, 0.8)';
    ctx.lineWidth = 2;
    roundRectPath(x, y, w, h, 12);
    ctx.stroke();
    ctx.fillStyle = '#17121f';
    ctx.font = '800 18px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
    menuButtons.push({ id, x, y, w, h });
  }

  function drawMenuScreen() {
    menuButtons.length = 0;
    ctx.fillStyle = 'rgba(6, 14, 28, 0.62)';
    ctx.fillRect(0, 0, W, H);

    const panelW = Math.min(520, W * 0.72);
    const panelH = 340;
    const px = W / 2 - panelW / 2;
    const py = H / 2 - panelH / 2 - 10;
    ctx.fillStyle = 'rgba(10, 18, 34, 0.82)';
    roundRectPath(px, py, panelW, panelH, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    roundRectPath(px, py, panelW, panelH, 18);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#fff';
    ctx.font = '800 44px "Space Grotesk", sans-serif';
    ctx.fillText(t('menuTitle', 'Gel Volley'), W / 2, py + 28);

    ctx.fillStyle = 'rgba(220, 232, 248, 0.92)';
    ctx.font = '600 16px "Space Grotesk", sans-serif';
    ctx.fillText(t('menuText', 'Обери режим і грай на одній клавіатурі.'), W / 2, py + 88);

    const help = t(
      'helpText',
      'Лівий: A/D + W. Правий: ← → ↑. Макс. 3 торкання. Очко лише подаючому; інакше — зміна подачі. До 15 (різниця 2).'
    );
    ctx.font = '600 14px "Space Grotesk", sans-serif';
    const helpBoxW = panelW - 48;
    const helpX = px + 24;
    const helpY = py + 122;
    const lines = wrapText(help, helpBoxW - 24);
    const helpH = 18 + lines.length * 20;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    roundRectPath(helpX, helpY, helpBoxW, helpH, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(220, 232, 248, 0.95)';
    ctx.textAlign = 'center';
    lines.forEach((line, i) => {
      ctx.fillText(line, W / 2, helpY + 12 + i * 20);
    });

    const btnW = Math.min(200, (panelW - 56) / 2);
    const btnH = 48;
    const gap = 16;
    const btnY = helpY + helpH + 28;
    const leftBtnX = W / 2 - btnW - gap / 2;
    const rightBtnX = W / 2 + gap / 2;
    drawMenuButton(leftBtnX, btnY, btnW, btnH, t('playAi', '1 гравець vs AI'), 'ai');
    drawMenuButton(rightBtnX, btnY, btnW, btnH, t('playHuman', '2 гравці'), 'human');

    ctx.fillStyle = 'rgba(180, 200, 220, 0.85)';
    ctx.font = '600 13px "Space Grotesk", sans-serif';
    ctx.fillText(t('mapHint', 'Карта: кнопка 🗺️ або M'), W / 2, btnY + btnH + 22);
  }

  function drawWinScreen() {
    menuButtons.length = 0;
    ctx.fillStyle = 'rgba(6, 14, 28, 0.62)';
    ctx.fillRect(0, 0, W, H);

    const title =
      winner < 0
        ? t('winLeft', 'Переміг лівий гравець!')
        : t('winRight', 'Переміг правий гравець!');
    const panelW = Math.min(460, W * 0.66);
    const panelH = 210;
    const px = W / 2 - panelW / 2;
    const py = H / 2 - panelH / 2;
    ctx.fillStyle = 'rgba(10, 18, 34, 0.85)';
    roundRectPath(px, py, panelW, panelH, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    roundRectPath(px, py, panelW, panelH, 18);
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = '800 32px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, W / 2, py + 70);

    const btnW = 200;
    const btnH = 48;
    drawMenuButton(W / 2 - btnW / 2, py + 120, btnW, btnH, t('playAgain', 'Ще раз'), 'again');
  }

  function drawHud() {
    if (phase === 'menu') {
      drawMenuScreen();
      return;
    }
    if (phase === 'win') {
      drawWinScreen();
      return;
    }

    // top scoreboard bar
    const barW = Math.min(380, W * 0.42);
    const barH = 64;
    const barX = W / 2 - barW / 2;
    const barY = 12;
    ctx.fillStyle = 'rgba(8, 14, 28, 0.78)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    roundRectPath(barX, barY, barW, barH, 14);
    ctx.fill();
    ctx.stroke();

    // soft inner glow line
    ctx.strokeStyle = 'rgba(255, 123, 2, 0.35)';
    ctx.lineWidth = 1;
    roundRectPath(barX + 1, barY + 1, barW - 2, barH - 2, 13);
    ctx.stroke();

    ctx.font = '800 40px "Space Grotesk", ui-monospace, monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';

    // left score
    ctx.fillStyle = '#5B8CFF';
    ctx.fillText(String(state.scoreL), barX + barW * 0.28, barY + barH / 2);
    if (serving < 0) {
      ctx.beginPath();
      ctx.arc(barX + barW * 0.12, barY + barH / 2, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // divider
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = '700 32px "Space Grotesk", sans-serif';
    ctx.fillText(':', W / 2, barY + barH / 2 - 1);

    // right score
    ctx.font = '800 40px "Space Grotesk", ui-monospace, monospace';
    ctx.fillStyle = '#FF5B5B';
    ctx.fillText(String(state.scoreR), barX + barW * 0.72, barY + barH / 2);
    if (serving > 0) {
      ctx.beginPath();
      ctx.arc(barX + barW * 0.88, barY + barH / 2, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // map badge under score
    const name = mapLabel();
    ctx.font = '700 16px "Space Grotesk", sans-serif';
    const nw = ctx.measureText(name).width + 28;
    const ny = barY + barH + 10;
    ctx.fillStyle = 'rgba(8, 14, 28, 0.6)';
    roundRectPath(W / 2 - nw / 2, ny, nw, 28, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 198, 120, 0.98)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, W / 2, ny + 14);

    // status toast
    if (messageTimer > 0) {
      const fade = messageTimer < 12 ? messageTimer / 12 : 1;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.font = '800 28px "Space Grotesk", sans-serif';
      const tw = Math.max(280, ctx.measureText(message).width + 56);
      const bx = W / 2 - tw / 2;
      const by = ny + 36;
      ctx.fillStyle = 'rgba(10, 16, 30, 0.86)';
      roundRectPath(bx, by, tw, 52, 16);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 210, 120, 0.7)';
      ctx.lineWidth = 2;
      roundRectPath(bx, by, tw, 52, 16);
      ctx.stroke();
      ctx.fillStyle = '#FFE6A8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(255, 180, 60, 0.4)';
      ctx.shadowBlur = 12;
      ctx.fillText(message, W / 2, by + 26);
      ctx.shadowBlur = 0;
      ctx.restore();
    }

    // controls strip inside canvas
    const help = t(
      'helpShort',
      'A/D/W · ← → ↑ · M карта · F екран'
    );
    ctx.font = '700 15px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const hw = Math.min(W - 120, ctx.measureText(help).width + 36);
    const hx = W / 2 - hw / 2;
    const hy = H - 30;
    ctx.fillStyle = 'rgba(8, 14, 28, 0.62)';
    roundRectPath(hx, hy - 14, hw, 28, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(240, 244, 255, 0.95)';
    ctx.fillText(help, W / 2, hy);
  }

  // --- Physics ---

  function limitBall(b) {
    const sp = len(b.vx, b.vy);
    if (sp > BALL_MAX) {
      const s = BALL_MAX / sp;
      b.vx *= s;
      b.vy *= s;
    }
  }

  function bounceBallWalls(b) {
    if (b.x < b.r) {
      b.x = b.r;
      b.vx = Math.abs(b.vx) * WALL_REST;
      b.squash = Math.max(b.squash, 0.55);
      b.squashAng = 0;
      playSfx('bounce', 0.9);
    }
    if (b.x > W - b.r) {
      b.x = W - b.r;
      b.vx = -Math.abs(b.vx) * WALL_REST;
      b.squash = Math.max(b.squash, 0.55);
      b.squashAng = 0;
      playSfx('bounce', 0.9);
    }
    if (b.y < b.r + 4) {
      b.y = b.r + 4;
      b.vy = Math.abs(b.vy) * WALL_REST;
      b.squash = Math.max(b.squash, 0.5);
      b.squashAng = Math.PI / 2;
      playSfx('bounce', 1.05);
    }
  }

  function bounceBallNet(b) {
    const left = NET_X - NET_W / 2;
    const right = NET_X + NET_W / 2;

    const dx = b.x - NET_X;
    const dy = b.y - NET_TOP;
    const dist = len(dx, dy);
    if (dist < b.r + POLE_R && dist > 0.001) {
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = b.r + POLE_R - dist;
      b.x += nx * overlap;
      b.y += ny * overlap;
      const dot = b.vx * nx + b.vy * ny;
      b.vx = (b.vx - 2 * dot * nx) * NET_REST;
      b.vy = (b.vy - 2 * dot * ny) * NET_REST;
      b.squash = Math.max(b.squash, 0.6);
      b.squashAng = Math.atan2(ny, nx);
      playSfx('bounce', 0.8);
      limitBall(b);
      return;
    }

    if (b.y + b.r > NET_TOP && b.x + b.r > left && b.x - b.r < right) {
      if (b.x < NET_X) {
        b.x = left - b.r;
        b.vx = -Math.abs(b.vx) * NET_REST;
      } else {
        b.x = right + b.r;
        b.vx = Math.abs(b.vx) * NET_REST;
      }
      b.squash = Math.max(b.squash, 0.55);
      b.squashAng = 0;
      playSfx('bounce', 0.75);
      limitBall(b);
    }
  }

  function resolveCircleHit(player, cx, cy, radius) {
    const b = state.ball;
    const dx = b.x - cx;
    const dy = b.y - cy;
    const dist = len(dx, dy);
    const minDist = b.r + radius;
    if (dist >= minDist || dist < 0.001) return false;

    const nx = dx / dist;
    const ny = dy / dist;
    const overlap = minDist - dist;
    b.x += nx * overlap;
    b.y += ny * overlap;

    // light gel pop: strong along normal, soft carry from blob
    b.vx = nx * HIT_FORCE + player.vx * HIT_VX;
    b.vy = ny * HIT_FORCE + player.vy * HIT_VY;

    // gel spring — always lifts a bit, never becomes a bullet
    if (b.vy > -3.2) b.vy = -3.2 + Math.min(0, player.vy * 0.15);

    b.squash = 0.85;
    b.squashAng = Math.atan2(ny, nx);
    // soft head dent toward ball (opposite of hit normal)
    player.headSquash = 0.9;
    player.headSquashAng = Math.atan2(-ny, -nx);
    limitBall(b);
    b.spin += player.vx * 0.035 + nx * 0.06;
    return true;
  }

  function hitBlob(player) {
    if (player.hitCooldown > 0) return false;
    const hc = headCenter(player);
    const bc = bodyCenter(player);

    // prefer head contact (angle control), then body
    let hit = resolveCircleHit(player, hc.x, hc.y, player.rHead);
    if (!hit) hit = resolveCircleHit(player, bc.x, bc.y, player.rBody * 0.92);
    if (!hit) return false;

    player.hitCooldown = 14;
    playSfx('hit', 0.95 + Math.random() * 0.12);

    if (!state.ball.active) {
      state.ball.active = true;
      playSfx('serve');
    }

    if (player.side < 0) {
      state.touchesL += 1;
      state.touchesR = 0;
      state.lastSide = -1;
      if (state.touchesL > 3) foul(-1);
    } else {
      state.touchesR += 1;
      state.touchesL = 0;
      state.lastSide = 1;
      if (state.touchesR > 3) foul(1);
    }
    return true;
  }

  function controlPlayer(p, leftKey, rightKey, jumpKey) {
    let move = 0;
    if (keys[leftKey]) move -= 1;
    if (keys[rightKey]) move += 1;

    // smooth horizontal (no snap)
    const target = move * MOVE;
    p.vx += (target - p.vx) * 0.35;
    if (Math.abs(p.vx) < 0.05) p.vx = 0;
    if (move) p.facing = move > 0 ? 1 : -1;

    if (keys[jumpKey] && p.onGround) {
      p.vy = JUMP;
      p.onGround = false;
      playSfx('jump');
    }

    if (p.hitCooldown > 0) p.hitCooldown -= 1;
    if (p.headSquash > 0.01) p.headSquash *= 0.82;
    else p.headSquash = 0;

    // volleyball hang: float a moment at the top, then drop
    const g = !p.onGround && Math.abs(p.vy) < HANG_VY ? HANG_G : BLOB_G;
    p.vy += g;
    p.x += p.vx;
    p.y += p.vy;

    if (p.side < 0) p.x = clamp(p.x, p.rBody + 6, NET_X - NET_W / 2 - p.rBody - 2);
    else p.x = clamp(p.x, NET_X + NET_W / 2 + p.rBody + 2, W - p.rBody - 6);

    if (p.y >= FLOOR) {
      p.y = FLOOR;
      p.vy = 0;
      p.onGround = true;
    }
  }

  function predictLandingX(b) {
    let x = b.x;
    let y = b.y;
    let vx = b.vx;
    let vy = b.vy;
    for (let i = 0; i < 180; i++) {
      vy += BALL_G;
      vx *= AIR;
      vy *= AIR;
      x += vx;
      y += vy;
      if (x < b.r) {
        x = b.r;
        vx = Math.abs(vx) * WALL_REST;
      }
      if (x > W - b.r) {
        x = W - b.r;
        vx = -Math.abs(vx) * WALL_REST;
      }
      if (y + b.r >= FLOOR) return x;
    }
    return x;
  }

  function controlAi(p) {
    const b = state.ball;
    let move = 0;
    let targetX = W * 0.78;
    let wantJump = false;
    const ballOnAiSide = b.x >= NET_X - 10;

    if (!b.active) {
      if (ballOnAiSide) {
        // own serve: walk under hanging ball and jump to start rally
        targetX = b.x;
        if (Math.abs(b.x - p.x) < 40 && p.onGround) wantJump = true;
      } else {
        targetX = W * 0.78;
      }
    } else if (ballOnAiSide || b.vx > 0.4) {
      targetX = clamp(predictLandingX(b), NET_X + 50, W - 40);
      if (
        b.vy > -1.5 &&
        b.y < p.y - 55 &&
        Math.abs(b.x - p.x) < 58 &&
        p.onGround
      ) {
        wantJump = true;
      }
    }

    if (targetX < p.x - 10) move = -1;
    else if (targetX > p.x + 10) move = 1;

    const target = move * MOVE * 0.95;
    p.vx += (target - p.vx) * 0.4;
    if (move) p.facing = move > 0 ? 1 : -1;

    if (wantJump) {
      p.vy = JUMP;
      p.onGround = false;
      playSfx('jump', 0.92);
    }

    if (p.hitCooldown > 0) p.hitCooldown -= 1;
    if (p.headSquash > 0.01) p.headSquash *= 0.82;
    else p.headSquash = 0;
    const g = !p.onGround && Math.abs(p.vy) < HANG_VY ? HANG_G : BLOB_G;
    p.vy += g;
    p.x += p.vx;
    p.y += p.vy;
    p.x = clamp(p.x, NET_X + NET_W / 2 + p.rBody + 2, W - p.rBody - 6);
    if (p.y >= FLOOR) {
      p.y = FLOOR;
      p.vy = 0;
      p.onGround = true;
    }
  }

  function updateBall() {
    const b = state.ball;
    if (!b.active) {
      // hang still until first touch
      return;
    }

    b.vy += BALL_G;
    b.vx *= AIR;
    b.vy *= AIR;
    b.x += b.vx;
    b.y += b.vy;
    b.spin += b.vx * 0.01;
    if (b.squash > 0.01) b.squash *= 0.84;
    else b.squash = 0;
    limitBall(b);

    bounceBallWalls(b);
    bounceBallNet(b);

    // reset touches when ball crosses net plane
    if (b.x < NET_X - 8 && state.lastSide > 0) {
      state.touchesR = 0;
      state.lastSide = -1;
    } else if (b.x > NET_X + 8 && state.lastSide < 0) {
      state.touchesL = 0;
      state.lastSide = 1;
    }

    if (b.y + b.r >= FLOOR) {
      b.y = FLOOR - b.r;
      const winnerSide = b.x < NET_X ? 1 : -1;
      endRally(winnerSide);
    }
  }

  function update() {
    if (phase === 'play') {
      if (freeze > 0) {
        freeze -= 1;
      } else {
        controlPlayer(state.left, 'KeyA', 'KeyD', 'KeyW');
        if (aiEnabled) controlAi(state.right);
        else controlPlayer(state.right, 'ArrowLeft', 'ArrowRight', 'ArrowUp');

        hitBlob(state.left);
        hitBlob(state.right);
        updateBall();
      }
    }

    if (messageTimer > 0) messageTimer -= 1;
    if (bounceSfxCooldown > 0) bounceSfxCooldown -= 1;

    drawBackground();
    drawNet();
    if (state.left) drawBlob(state.left);
    if (state.right) drawBlob(state.right);
    if (state.ball) drawBall(state.ball);
    drawHud();

    rafId = requestAnimationFrame(update);
  }

  function canvasPoint(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (phase !== 'menu' && phase !== 'win') return;
    const p = canvasPoint(e);
    const hit = menuButtons.find(
      (b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h
    );
    if (!hit) return;
    if (hit.id === 'ai') startMatch(true);
    else if (hit.id === 'human') startMatch(false);
    else if (hit.id === 'again') startMatch(aiEnabled);
  });

  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  mapBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    cycleMap();
  });
  fsFab?.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleFullscreen();
  });
  document.addEventListener('fullscreenchange', () => {
    updateFsLabel();
    resize();
  });
  document.addEventListener('webkitfullscreenchange', () => {
    updateFsLabel();
    resize();
  });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'Escape' && isStageFullscreen()) {
      e.preventDefault();
      exitFullscreen();
      return;
    }
    if (e.code === 'KeyF') toggleFullscreen();
    if (e.code === 'KeyM') cycleMap();
  }, true);

  window.addEventListener('pointerdown', unlockAudio, { once: true });
  window.addEventListener('keydown', unlockAudio, { once: true });

  window.addEventListener('resize', resize);

  resize();
  serving = -1;
  resetPositions();
  phase = 'menu';
  updateFsLabel();
  if (mapBtn) mapBtn.title = mapLabel() + ' (M)';
  rafId = requestAnimationFrame(update);

  window.addEventListener('beforeunload', () => cancelAnimationFrame(rafId));
})();
