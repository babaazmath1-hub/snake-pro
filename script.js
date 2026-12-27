/* =========================================================
   SNAKE PRO — Modern Arcade Web Engine
   Smooth 60fps interpolated canvas · Power-ups · Skins
   Modes · Web Audio SFX · Live Demo · Leaderboard
   ========================================================= */

(() => {
  'use strict';

  // ---------------- Config ----------------
  const GRID = 20;
  const INITIAL_LENGTH = 4;
  const COMBO_WINDOW_MS = 4200;
  const FROST_DURATION_MS = 6000;
  const BONUS_LIFETIME_MS = 8500;
  const STORAGE_KEY = 'snake_pro_azmath_v1';

  const DIFFICULTIES = {
    chill:  { label: 'Chill',  tps: 6.5,  ramp: 0.14, mult: 1 },
    normal: { label: 'Normal', tps: 9.0,  ramp: 0.22, mult: 1.5 },
    pro:    { label: 'Pro',    tps: 12.0, ramp: 0.28, mult: 2 },
    insane: { label: 'Insane', tps: 15.5, ramp: 0.34, mult: 3 },
  };

  const MODES = {
    classic:   'Classic',
    wrap:      'Portal Wrap',
    obstacles: 'Obstacles',
  };

  const THEME_PALETTES = {
    emerald: {
      boardA: '#081220',
      boardB: '#0b182a',
      gridLine: 'rgba(16, 245, 165, 0.055)',
      gridDot: 'rgba(16, 245, 165, 0.16)',
      accent: '#10f5a5',
      accent2: '#00d2ff',
      headGlow: 'rgba(16, 245, 165, 0.55)',
      obsFill: '#1a2f48',
      obsStroke: 'rgba(0, 210, 255, 0.45)',
      mote: 'rgba(16, 245, 165, 0.18)',
    },
    sunset: {
      boardA: '#180a1c',
      boardB: '#210e24',
      gridLine: 'rgba(255, 126, 95, 0.06)',
      gridDot: 'rgba(254, 180, 123, 0.18)',
      accent: '#ff7e5f',
      accent2: '#feb47b',
      headGlow: 'rgba(255, 126, 95, 0.55)',
      obsFill: '#3b1c36',
      obsStroke: 'rgba(254, 180, 123, 0.48)',
      mote: 'rgba(255, 160, 110, 0.2)',
    },
    ocean: {
      boardA: '#051021',
      boardB: '#081930',
      gridLine: 'rgba(56, 189, 248, 0.06)',
      gridDot: 'rgba(45, 212, 191, 0.18)',
      accent: '#38bdf8',
      accent2: '#2dd4bf',
      headGlow: 'rgba(56, 189, 248, 0.58)',
      obsFill: '#113054',
      obsStroke: 'rgba(45, 212, 191, 0.45)',
      mote: 'rgba(56, 189, 248, 0.2)',
    },
    amethyst: {
      boardA: '#0f0820',
      boardB: '#160d2d',
      gridLine: 'rgba(192, 132, 252, 0.06)',
      gridDot: 'rgba(244, 114, 182, 0.18)',
      accent: '#c084fc',
      accent2: '#f472b6',
      headGlow: 'rgba(192, 132, 252, 0.58)',
      obsFill: '#2c184c',
      obsStroke: 'rgba(244, 114, 182, 0.45)',
      mote: 'rgba(192, 132, 252, 0.2)',
    },
  };

  const ACHIEVEMENTS = [
    { id: 'first_bite', icon: '🍎', title: 'First Bite',    desc: 'Eat your first apple' },
    { id: 'combo_3',    icon: '🔥', title: 'On Fire',       desc: 'Reach a x3 combo streak' },
    { id: 'score_100',  icon: '💯', title: 'Century Club',  desc: 'Score 100+ points in a run' },
    { id: 'score_300',  icon: '👑', title: 'Arcade Legend', desc: 'Score 300+ points in a run' },
    { id: 'powerup',    icon: '💎', title: 'Power Hunter',  desc: 'Grab a bonus or power-up' },
    { id: 'shield_save',icon: '🛡️', title: 'Close Call',    desc: 'Survive a hit with a shield' },
  ];

  // ---------------- DOM ----------------
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const arenaFrame = document.getElementById('arenaFrame');

  const startOverlay = document.getElementById('startOverlay');
  const pauseOverlay = document.getElementById('pauseOverlay');
  const gameOverOverlay = document.getElementById('gameOverOverlay');

  const hudScore = document.getElementById('hudScore');
  const hudBest = document.getElementById('hudBest');
  const hudLength = document.getElementById('hudLength');
  const hudLevel = document.getElementById('hudLevel');
  const hudCombo = document.getElementById('hudCombo');
  const comboFill = document.getElementById('comboFill');
  const scoreCard = document.getElementById('scoreCard');
  const activeModePill = document.getElementById('activeModePill');
  const powerupBadges = document.getElementById('powerupBadges');

  const btnStart = document.getElementById('btnStart');
  const btnPause = document.getElementById('btnPause');
  const btnAudio = document.getElementById('btnAudio');
  const btnHome = document.getElementById('btnHome');
  const btnResume = document.getElementById('btnResume');
  const btnRestartPause = document.getElementById('btnRestartPause');
  const btnMenuPause = document.getElementById('btnMenuPause');
  const btnPlayAgain = document.getElementById('btnPlayAgain');
  const btnMenuOver = document.getElementById('btnMenuOver');
  const btnClearScores = document.getElementById('btnClearScores');
  const dpadPause = document.getElementById('dpadPause');

  const leaderboardList = document.getElementById('leaderboardList');
  const achievementsGrid = document.getElementById('achievementsGrid');
  const achievementCount = document.getElementById('achievementCount');
  const toastContainer = document.getElementById('toastContainer');

  const newRecordBadge = document.getElementById('newRecordBadge');
  const gameOverReason = document.getElementById('gameOverReason');
  const finalScoreEl = document.getElementById('finalScore');
  const statApples = document.getElementById('statApples');
  const statMaxCombo = document.getElementById('statMaxCombo');
  const statLength = document.getElementById('statLength');
  const statTime = document.getElementById('statTime');

  // ---------------- Persistent State ----------------
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          highScore: parsed.highScore || 0,
          leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard : [],
          achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
          theme: THEME_PALETTES[parsed.theme] ? parsed.theme : 'emerald',
          mode: MODES[parsed.mode] ? parsed.mode : 'classic',
          difficulty: DIFFICULTIES[parsed.difficulty] ? parsed.difficulty : 'normal',
          skin: ['neon', 'scales', 'dragon', 'prism'].includes(parsed.skin) ? parsed.skin : 'neon',
          soundOn: parsed.soundOn !== false,
        };
      }
    } catch (_) { /* ignore storage errors */ }
    return {
      highScore: 0,
      leaderboard: [],
      achievements: [],
      theme: 'emerald',
      mode: 'classic',
      difficulty: 'normal',
      skin: 'neon',
      soundOn: true,
    };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (_) { /* ignore storage errors */ }
  }

  const store = loadState();

  // ---------------- Web Audio Synth ----------------
  let audioCtx = null;
  function ensureAudio() {
    if (!store.soundOn) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type = 'sine', volume = 0.08, slideTo = null, delay = 0) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const sfx = {
    click() {
      playTone(520, 0.06, 'triangle', 0.04, 680);
    },
    eat(comboLevel) {
      const pitch = 360 + Math.min(comboLevel, 8) * 52;
      playTone(pitch, 0.11, 'sine', 0.09, pitch * 1.38);
      playTone(pitch * 1.5, 0.09, 'triangle', 0.045, pitch * 1.9, 0.03);
    },
    bonus() {
      playTone(523.25, 0.11, 'triangle', 0.08, null, 0);
      playTone(659.25, 0.11, 'triangle', 0.08, null, 0.06);
      playTone(783.99, 0.14, 'triangle', 0.09, null, 0.12);
      playTone(1046.5, 0.24, 'sine', 0.09, null, 0.18);
    },
    frost() {
      playTone(880, 0.22, 'sine', 0.07, 440);
      playTone(1174, 0.25, 'triangle', 0.04, 660, 0.05);
    },
    shieldGain() {
      playTone(392, 0.15, 'triangle', 0.08, 523.25);
      playTone(587.33, 0.22, 'sine', 0.07, 783.99, 0.06);
    },
    shieldBreak() {
      playTone(320, 0.2, 'sawtooth', 0.08, 110);
      playTone(640, 0.14, 'triangle', 0.06, 180, 0.02);
    },
    levelUp() {
      playTone(440, 0.1, 'triangle', 0.06, null, 0);
      playTone(554.37, 0.1, 'triangle', 0.06, null, 0.07);
      playTone(659.25, 0.18, 'triangle', 0.07, null, 0.14);
    },
    gameOver() {
      playTone(300, 0.18, 'sawtooth', 0.06, 220, 0);
      playTone(220, 0.22, 'sawtooth', 0.06, 150, 0.12);
      playTone(145, 0.4, 'sawtooth', 0.065, 65, 0.26);
    },
    pause(isPaused) {
      playTone(isPaused ? 420 : 520, 0.09, 'sine', 0.05, isPaused ? 300 : 680);
    },
  };

  // ---------------- Canvas Sizing (HiDPI) ----------------
  let cellSize = 30;
  let canvasPx = 600;

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = Math.max(260, Math.round(rect.width));
    canvasPx = size;
    cellSize = size / GRID;
    if (canvas.width !== Math.round(size * dpr) || canvas.height !== Math.round(size * dpr)) {
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', resizeCanvas);

  // ---------------- Game Variables ----------------
  let phase = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover'
  let snake = [];
  let prevSnake = [];
  let dir = { x: 1, y: 0 };
  let nextDirQueue = [];
  let food = { x: 14, y: 10 };
  let special = null; // { x, y, type: 'star'|'frost'|'shield', bornAt, lifetime }
  let obstacles = [];

  let score = 0;
  let level = 1;
  let applesEaten = 0;
  let combo = 1;
  let maxCombo = 1;
  let comboTimerMs = 0;
  let frostTimerMs = 0;
  let shieldCount = 0;
  let runElapsedMs = 0;
  let foodEatenSinceSpecial = 0;
  let dead = false;
  let isNewRecord = false;
  let recordToasted = false;
  let tickAccum = 0;
  let lastFrameTime = performance.now();
  let visualTime = 0;
  let shieldFlashTimer = 0;
  let levelUpBanner = null; // { text, timer }
  let tongueTimer = 0;

  // FX
  let particles = [];
  let rings = [];
  let popups = [];
  let motes = [];

  function initMotes() {
    motes = [];
    for (let i = 0; i < 24; i++) {
      motes.push({
        x: Math.random(),
        y: Math.random(),
        r: 1 + Math.random() * 2.1,
        vx: (Math.random() - 0.5) * 0.016,
        vy: -0.008 - Math.random() * 0.014,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }
  initMotes();

  // ---------------- Helpers ----------------
  function posKey(x, y) {
    return `${x},${y}`;
  }

  function isOccupied(x, y, includeFood = true, includeSpecial = true) {
    for (const s of snake) {
      if (s.x === x && s.y === y) return true;
    }
    for (const o of obstacles) {
      if (o.x === x && o.y === y) return true;
    }
    if (includeFood && food && food.x === x && food.y === y) return true;
    if (includeSpecial && special && special.x === x && special.y === y) return true;
    return false;
  }

  function findFreeCell(minDistFromHead = 0) {
    const head = snake[0];
    const candidates = [];
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        if (!isOccupied(x, y)) {
          const dist = head ? Math.abs(x - head.x) + Math.abs(y - head.y) : 99;
          if (dist >= minDistFromHead) {
            candidates.push({ x, y });
          }
        }
      }
    }
    if (candidates.length === 0 && minDistFromHead > 0) {
      return findFreeCell(0);
    }
    if (candidates.length === 0) return { x: 0, y: 0 };
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function buildObstacles(count = 10) {
    obstacles = [];
    if (store.mode !== 'obstacles') return;

    // Symmetric stylish blocks with safe center corridor for starting snake
    const patterns = [
      [{ x: 4, y: 4 }, { x: 5, y: 4 }, { x: 4, y: 5 }],
      [{ x: 15, y: 4 }, { x: 14, y: 4 }, { x: 15, y: 5 }],
      [{ x: 4, y: 15 }, { x: 5, y: 15 }, { x: 4, y: 14 }],
      [{ x: 15, y: 15 }, { x: 14, y: 15 }, { x: 15, y: 14 }],
      [{ x: 9, y: 6 }, { x: 10, y: 6 }],
      [{ x: 9, y: 13 }, { x: 10, y: 13 }],
    ];
    for (const cluster of patterns) {
      for (const p of cluster) {
        if (obstacles.length < count) obstacles.push({ ...p });
      }
    }
  }

  function cloneSnake(arr) {
    return arr.map(s => ({ x: s.x, y: s.y }));
  }

  function formatTime(ms) {
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  // ---------------- FX Spawners ----------------
  function spawnBurst(gx, gy, color, count = 14, speedScale = 1) {
    const cx = (gx + 0.5) * cellSize;
    const cy = (gy + 0.5) * cellSize;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = (55 + Math.random() * 145) * speedScale;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2 + Math.random() * 3.2,
        life: 0.45 + Math.random() * 0.35,
        age: 0,
        color,
      });
    }
  }

  function spawnRing(gx, gy, color, maxRadius = 2.2) {
    rings.push({
      x: (gx + 0.5) * cellSize,
      y: (gy + 0.5) * cellSize,
      r: cellSize * 0.25,
      maxR: cellSize * maxRadius,
      age: 0,
      life: 0.48,
      color,
    });
  }

  function spawnPopup(gx, gy, text, color = '#fff', size = 15) {
    popups.push({
      x: (gx + 0.5) * cellSize,
      y: (gy + 0.2) * cellSize,
      text,
      color,
      size,
      age: 0,
      life: 0.95,
    });
  }

  function triggerShake() {
    arenaFrame.classList.remove('shake');
    void arenaFrame.offsetWidth;
    arenaFrame.classList.add('shake');
  }

  // ---------------- Achievements & Leaderboard ----------------
  function unlockAchievement(id) {
    if (phase === 'menu') return;
    if (store.achievements.includes(id)) return;
    const meta = ACHIEVEMENTS.find(a => a.id === id);
    if (!meta) return;
    store.achievements.push(id);
    saveState();
    renderAchievements();
    showToast(meta.icon, 'Achievement Unlocked', meta.title);
  }

  function showToast(icon, label, title) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `
      <span class="toast-icon">${icon}</span>
      <div class="toast-body">
        <span class="toast-label">${label}</span>
        <span class="toast-title">${title}</span>
      </div>
    `;
    toastContainer.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  function addLeaderboardEntry(finalScore) {
    if (finalScore <= 0) return;
    store.leaderboard.push({
      score: finalScore,
      mode: store.mode,
      difficulty: store.difficulty,
      date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    });
    store.leaderboard.sort((a, b) => b.score - a.score);
    store.leaderboard = store.leaderboard.slice(0, 5);
    saveState();
    renderLeaderboard();
  }

  function renderLeaderboard() {
    if (store.leaderboard.length === 0) {
      leaderboardList.innerHTML = '<li class="empty-state">No runs yet — play your first game!</li>';
      return;
    }
    leaderboardList.innerHTML = store.leaderboard
      .map((entry, idx) => `
        <li class="lb-row">
          <div class="lb-left">
            <span class="lb-rank">${idx + 1}</span>
            <div>
              <div class="lb-meta">${MODES[entry.mode] || entry.mode} · ${entry.difficulty}</div>
              <div class="lb-meta" style="opacity:.65">${entry.date}</div>
            </div>
          </div>
          <span class="lb-score">${entry.score}</span>
        </li>
      `)
      .join('');
  }

  function renderAchievements() {
    achievementCount.textContent = `${store.achievements.length} / ${ACHIEVEMENTS.length}`;
    achievementsGrid.innerHTML = ACHIEVEMENTS.map(a => {
      const unlocked = store.achievements.includes(a.id);
      return `
        <div class="ach-tile ${unlocked ? 'unlocked' : ''}" title="${a.desc}">
          <span class="ach-icon">${unlocked ? a.icon : '🔒'}</span>
          <span class="ach-title">${a.title}</span>
          <span class="ach-desc">${a.desc}</span>
        </div>
      `;
    }).join('');
  }

  // ---------------- HUD & UI Sync ----------------
  function syncUIControls() {
    document.documentElement.setAttribute('data-theme', store.theme);
    document.querySelectorAll('.theme-dot').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.themeChoice === store.theme);
    });
    document.querySelectorAll('[data-setting="mode"] .seg-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.value === store.mode);
    });
    document.querySelectorAll('[data-setting="difficulty"] .seg-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.value === store.difficulty);
    });
    document.querySelectorAll('[data-setting="skin"] .skin-chip').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.value === store.skin);
    });
    btnAudio.setAttribute('aria-pressed', String(store.soundOn));
    activeModePill.textContent = `${MODES[store.mode]} · ${DIFFICULTIES[store.difficulty].label}`;
    arenaFrame.classList.toggle('portal-active', store.mode === 'wrap');
    hudBest.textContent = store.highScore;
  }

  function updateHUD(popScore = false) {
    hudScore.textContent = score;
    hudBest.textContent = Math.max(store.highScore, score);
    hudLength.textContent = snake.length;
    hudLevel.textContent = level;
    hudCombo.textContent = `x${combo}`;
    const pct = combo > 1 ? Math.max(0, Math.min(100, (comboTimerMs / COMBO_WINDOW_MS) * 100)) : 0;
    comboFill.style.width = `${pct}%`;

    if (popScore) {
      scoreCard.classList.remove('pop');
      void scoreCard.offsetWidth;
      scoreCard.classList.add('pop');
    }

    // Power-up status badges
    const badges = [];
    if (frostTimerMs > 0) {
      badges.push(`<span class="pu-badge frost">❄ Slow ${(frostTimerMs / 1000).toFixed(1)}s</span>`);
    }
    if (shieldCount > 0) {
      badges.push(`<span class="pu-badge shield">◆ Shield ×${shieldCount}</span>`);
    }
    powerupBadges.innerHTML = badges.join('');
  }

  function setOverlay(name) {
    startOverlay.classList.toggle('active', name === 'menu');
    pauseOverlay.classList.toggle('active', name === 'paused');
    gameOverOverlay.classList.toggle('active', name === 'gameover');
    btnPause.disabled = (name !== 'playing' && name !== 'paused');
    btnPause.classList.toggle('is-paused', name === 'paused');
  }

  // ---------------- Reset & Start ----------------
  function initWorld(isDemo = false) {
    snake = [];
    const startX = 6;
    const startY = 10;
    for (let i = 0; i < INITIAL_LENGTH; i++) {
      snake.push({ x: startX - i, y: startY });
    }
    prevSnake = cloneSnake(snake);
    dir = { x: 1, y: 0 };
    nextDirQueue = [];
    score = 0;
    level = 1;
    applesEaten = 0;
    combo = 1;
    maxCombo = 1;
    comboTimerMs = 0;
    frostTimerMs = 0;
    shieldCount = 0;
    runElapsedMs = 0;
    foodEatenSinceSpecial = 0;
    dead = false;
    isNewRecord = false;
    recordToasted = false;
    tickAccum = 0;
    special = null;
    levelUpBanner = null;
    particles = [];
    rings = [];
    popups = [];

    if (isDemo) {
      obstacles = [];
    } else {
      buildObstacles(16);
    }

    food = findFreeCell(3);
    updateHUD(false);
  }

  function startGame() {
    ensureAudio();
    sfx.click();
    phase = 'playing';
    initWorld(false);
    setOverlay('playing');
    lastFrameTime = performance.now();
  }

  function togglePause() {
    if (phase === 'playing') {
      phase = 'paused';
      sfx.pause(true);
      setOverlay('paused');
    } else if (phase === 'paused') {
      phase = 'playing';
      sfx.pause(false);
      lastFrameTime = performance.now();
      setOverlay('playing');
    }
  }

  function returnToMenu() {
    sfx.click();
    phase = 'menu';
    initWorld(true);
    setOverlay('menu');
  }

  // ---------------- Autopilot for Live Menu Background ----------------
  function chooseDemoDirection() {
    const head = snake[0];
    const dirs = [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: 1 },
      { x: 0, y: -1 },
    ].filter(d => !(d.x === -dir.x && d.y === -dir.y));

    const safe = dirs.filter(d => {
      let nx = head.x + d.x;
      let ny = head.y + d.y;
      if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) return false;
      for (let i = 0; i < snake.length - 1; i++) {
        if (snake[i].x === nx && snake[i].y === ny) return false;
      }
      return true;
    });

    if (safe.length === 0) return dir;
    safe.sort((a, b) => {
      const da = Math.abs(head.x + a.x - food.x) + Math.abs(head.y + a.y - food.y);
      const db = Math.abs(head.x + b.x - food.x) + Math.abs(head.y + b.y - food.y);
      return da - db;
    });
    return safe[0];
  }

  // ---------------- Input Handling ----------------
  function queueDirection(x, y) {
    if (phase !== 'playing') return;
    const last = nextDirQueue.length > 0 ? nextDirQueue[nextDirQueue.length - 1] : dir;
    if (last.x === x && last.y === y) return;
    if (last.x === -x && last.y === -y) return;
    if (nextDirQueue.length < 2) {
      nextDirQueue.push({ x, y });
    }
  }

  document.addEventListener('keydown', e => {
    const key = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      e.preventDefault();
    }

    if (key === 'm') {
      toggleAudio();
      return;
    }

    if (key === 'p' || key === ' ') {
      if (phase === 'playing' || phase === 'paused') {
        togglePause();
      } else if (phase === 'menu' && key === ' ') {
        startGame();
      } else if (phase === 'gameover' && key === ' ') {
        startGame();
      }
      return;
    }

    if (key === 'r' && (phase === 'playing' || phase === 'paused' || phase === 'gameover')) {
      startGame();
      return;
    }

    if (key === 'enter' && (phase === 'menu' || phase === 'gameover')) {
      startGame();
      return;
    }

    if (key === 'arrowup' || key === 'w')    queueDirection(0, -1);
    if (key === 'arrowdown' || key === 's')  queueDirection(0, 1);
    if (key === 'arrowleft' || key === 'a')  queueDirection(-1, 0);
    if (key === 'arrowright' || key === 'd') queueDirection(1, 0);
  });

  // Touch Swipe
  let touchStartX = 0;
  let touchStartY = 0;
  canvas.addEventListener('touchstart', e => {
    const t = e.touches[0];
    touchStartX = t.clientX;
    touchStartY = t.clientY;
  }, { passive: true });

  canvas.addEventListener('touchend', e => {
    if (phase !== 'playing') return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartX;
    const dy = t.clientY - touchStartY;
    if (Math.abs(dx) < 22 && Math.abs(dy) < 22) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      queueDirection(dx > 0 ? 1 : -1, 0);
    } else {
      queueDirection(0, dy > 0 ? 1 : -1);
    }
  }, { passive: true });

  // D-Pad buttons
  document.querySelectorAll('.dpad-btn[data-dir]').forEach(btn => {
    const handler = e => {
      e.preventDefault();
      const d = btn.dataset.dir;
      if (d === 'up') queueDirection(0, -1);
      if (d === 'down') queueDirection(0, 1);
      if (d === 'left') queueDirection(-1, 0);
      if (d === 'right') queueDirection(1, 0);
    };
    btn.addEventListener('pointerdown', handler);
  });
  dpadPause.addEventListener('pointerdown', e => {
    e.preventDefault();
    togglePause();
  });

  // Setting Controls
  function toggleAudio() {
    store.soundOn = !store.soundOn;
    saveState();
    syncUIControls();
    if (store.soundOn) sfx.click();
  }

  document.querySelectorAll('.theme-dot').forEach(btn => {
    btn.addEventListener('click', () => {
      store.theme = btn.dataset.themeChoice;
      saveState();
      syncUIControls();
      sfx.click();
    });
  });

  document.querySelectorAll('[data-setting="mode"] .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      store.mode = btn.dataset.value;
      saveState();
      syncUIControls();
      sfx.click();
    });
  });

  document.querySelectorAll('[data-setting="difficulty"] .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      store.difficulty = btn.dataset.value;
      saveState();
      syncUIControls();
      sfx.click();
    });
  });

  document.querySelectorAll('[data-setting="skin"] .skin-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      store.skin = btn.dataset.value;
      saveState();
      syncUIControls();
      sfx.click();
    });
  });

  btnStart.addEventListener('click', startGame);
  btnPlayAgain.addEventListener('click', startGame);
  btnRestartPause.addEventListener('click', startGame);
  btnPause.addEventListener('click', togglePause);
  btnResume.addEventListener('click', togglePause);
  btnHome.addEventListener('click', returnToMenu);
  btnMenuPause.addEventListener('click', returnToMenu);
  btnMenuOver.addEventListener('click', returnToMenu);
  btnAudio.addEventListener('click', toggleAudio);
  btnClearScores.addEventListener('click', () => {
    store.leaderboard = [];
    store.highScore = 0;
    saveState();
    renderLeaderboard();
    syncUIControls();
    sfx.click();
  });

  // ---------------- Simulation Tick ----------------
  function getTickInterval() {
    if (phase === 'menu') return 1 / 7.5;
    const cfg = DIFFICULTIES[store.difficulty];
    let tps = cfg.tps + (level - 1) * cfg.ramp * 2.2;
    tps = Math.min(tps, 22);
    if (frostTimerMs > 0) {
      tps *= 0.6;
    }
    return 1 / tps;
  }

  function maybeSpawnSpecial() {
    if (phase === 'menu' || special) return;
    if (foodEatenSinceSpecial < 4) return;
    if (Math.random() > 0.62) return;

    foodEatenSinceSpecial = 0;
    const pos = findFreeCell(3);
    const roll = Math.random();
    let type = 'star';
    if (roll < 0.25) type = 'shield';
    else if (roll < 0.54) type = 'frost';
    special = {
      x: pos.x,
      y: pos.y,
      type,
      age: 0,
      lifetime: BONUS_LIFETIME_MS,
    };
  }

  function endRun(reasonText) {
    dead = true;
    phase = 'gameover';
    sfx.gameOver();
    triggerShake();

    const head = snake[0];
    const pal = THEME_PALETTES[store.theme];
    spawnBurst(head.x, head.y, '#ff4d79', 26, 1.35);
    spawnRing(head.x, head.y, pal.accent, 3.1);

    if (score > store.highScore) {
      store.highScore = score;
      isNewRecord = true;
      saveState();
    }
    addLeaderboardEntry(score);
    syncUIControls();

    // Fill stats overlay
    newRecordBadge.classList.toggle('hidden', !isNewRecord);
    gameOverReason.textContent = reasonText;
    finalScoreEl.textContent = score;
    statApples.textContent = applesEaten;
    statMaxCombo.textContent = `x${maxCombo}`;
    statLength.textContent = snake.length;
    statTime.textContent = formatTime(runElapsedMs);

    setTimeout(() => {
      if (phase === 'gameover') setOverlay('gameover');
    }, 340);
  }

  function consumeShield(reason) {
    shieldCount -= 1;
    sfx.shieldBreak();
    shieldFlashTimer = 0.5;
    triggerShake();
    arenaFrame.classList.add('shield-flash');
    setTimeout(() => arenaFrame.classList.remove('shield-flash'), 420);
    spawnBurst(snake[0].x, snake[0].y, '#c4b5fd', 22, 1.2);
    spawnRing(snake[0].x, snake[0].y, '#a78bfa', 2.8);
    spawnPopup(snake[0].x, snake[0].y, 'SHIELD SAVED!', '#ddd6fe', 16);
    unlockAchievement('shield_save');
    updateHUD(false);

    // Pick a safe perpendicular/alternative turn so the player doesn't instantly re-hit
    const head = snake[0];
    const candidates = [
      { x: -dir.y, y: dir.x },
      { x: dir.y, y: -dir.x },
      { x: -dir.x, y: -dir.y },
    ];
    for (const c of candidates) {
      const nx = store.mode === 'wrap' ? (head.x + c.x + GRID) % GRID : head.x + c.x;
      const ny = store.mode === 'wrap' ? (head.y + c.y + GRID) % GRID : head.y + c.y;
      if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) continue;
      if (obstacles.some(o => o.x === nx && o.y === ny)) continue;
      if (snake.some((s, idx) => idx > 0 && s.x === nx && s.y === ny)) continue;
      dir = c;
      nextDirQueue = [];
      return true;
    }
    return false;
  }

  function stepSimulation() {
    prevSnake = cloneSnake(snake);

    if (phase === 'menu') {
      dir = chooseDemoDirection();
    } else if (nextDirQueue.length > 0) {
      dir = nextDirQueue.shift();
    }

    const head = snake[0];
    let nx = head.x + dir.x;
    let ny = head.y + dir.y;

    let hitWall = false;
    if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) {
      if (store.mode === 'wrap' || phase === 'menu') {
        nx = (nx + GRID) % GRID;
        ny = (ny + GRID) % GRID;
      } else {
        hitWall = true;
      }
    }

    const willEatFood = nx === food.x && ny === food.y;
    const hitObstacle = obstacles.some(o => o.x === nx && o.y === ny);
    const bodyCheckLen = willEatFood ? snake.length : snake.length - 1;
    let hitSelf = false;
    for (let i = 0; i < bodyCheckLen; i++) {
      if (snake[i].x === nx && snake[i].y === ny) {
        hitSelf = true;
        break;
      }
    }

    if (phase === 'menu' && hitSelf) {
      initWorld(true);
      return;
    }

    if (hitWall || hitObstacle || hitSelf) {
      const reason = hitWall
        ? 'You crashed into the arena wall!'
        : hitObstacle
          ? 'You smashed into an obstacle!'
          : 'You tangled into your own tail!';
      if (shieldCount > 0 && consumeShield(reason)) {
        return;
      }
      endRun(reason);
      return;
    }

    // Move snake
    snake.unshift({ x: nx, y: ny });

    if (willEatFood) {
      if (phase === 'menu') {
        food = findFreeCell(2);
        const pal = THEME_PALETTES[store.theme];
        spawnBurst(nx, ny, pal.accent, 10, 0.8);
      } else {
        applesEaten += 1;
        foodEatenSinceSpecial += 1;

        if (comboTimerMs > 0) {
          combo = Math.min(8, combo + 1);
        } else {
          combo = 1;
        }
        maxCombo = Math.max(maxCombo, combo);
        comboTimerMs = COMBO_WINDOW_MS;

        const pts = Math.round(10 * DIFFICULTIES[store.difficulty].mult * combo);
        score += pts;
        sfx.eat(combo);

        spawnBurst(nx, ny, '#ff4d79', 16, 1.0);
        spawnRing(nx, ny, '#ff4d79', 2.2);
        spawnPopup(nx, ny, combo > 1 ? `+${pts} x${combo}` : `+${pts}`, combo > 1 ? '#ffd166' : '#ffffff');

        // Level up every 5 apples
        const newLevel = 1 + Math.floor(applesEaten / 5);
        if (newLevel > level) {
          level = newLevel;
          sfx.levelUp();
          levelUpBanner = { text: `LEVEL ${level}!`, timer: 1.4 };
          spawnRing(nx, ny, THEME_PALETTES[store.theme].accent, 3.2);
        }

        // Check new record mid-run
        if (store.highScore > 0 && score > store.highScore && !recordToasted) {
          recordToasted = true;
          showToast('🏆', 'New Record!', `Passed ${store.highScore} points!`);
        }

        unlockAchievement('first_bite');
        if (combo >= 3) unlockAchievement('combo_3');
        if (score >= 100) unlockAchievement('score_100');
        if (score >= 300) unlockAchievement('score_300');

        food = findFreeCell(2);
        maybeSpawnSpecial();
        updateHUD(true);
      }
    } else {
      snake.pop();
    }

    // Check special item pickup
    if (special && nx === special.x && ny === special.y && phase === 'playing') {
      const sp = special;
      special = null;
      unlockAchievement('powerup');

      if (sp.type === 'star') {
        const pts = Math.round(50 * DIFFICULTIES[store.difficulty].mult);
        score += pts;
        sfx.bonus();
        spawnBurst(nx, ny, '#ffd166', 22, 1.25);
        spawnRing(nx, ny, '#ffd166', 2.8);
        spawnPopup(nx, ny, `+${pts} STAR!`, '#ffe66d', 17);
        if (score >= 100) unlockAchievement('score_100');
        if (score >= 300) unlockAchievement('score_300');
      } else if (sp.type === 'frost') {
        frostTimerMs = FROST_DURATION_MS;
        sfx.frost();
        spawnBurst(nx, ny, '#67e8f9', 20, 1.15);
        spawnRing(nx, ny, '#67e8f9', 2.8);
        spawnPopup(nx, ny, 'SLOW-MO!', '#a5f3fc', 16);
      } else if (sp.type === 'shield') {
        shieldCount = Math.min(2, shieldCount + 1);
        sfx.shieldGain();
        spawnBurst(nx, ny, '#c4b5fd', 20, 1.15);
        spawnRing(nx, ny, '#a78bfa', 2.8);
        spawnPopup(nx, ny, '+1 SHIELD!', '#ddd6fe', 16);
      }
      updateHUD(true);
    }

    // Keep demo snake from growing too huge
    if (phase === 'menu' && snake.length > 14) {
      snake.pop();
    }
  }

  // ---------------- Rendering ----------------
  function drawBackground(pal) {
    // Subtle checkerboard twilight arena
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? pal.boardA : pal.boardB;
        ctx.fillRect(x * cellSize, y * cellSize, cellSize + 0.5, cellSize + 0.5);
      }
    }

    // Subtle radial spotlight in center
    const grad = ctx.createRadialGradient(
      canvasPx * 0.5, canvasPx * 0.48, canvasPx * 0.05,
      canvasPx * 0.5, canvasPx * 0.5, canvasPx * 0.72
    );
    grad.addColorStop(0, 'rgba(255,255,255,0.035)');
    grad.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasPx, canvasPx);

    // Subtle intersection dots
    ctx.fillStyle = pal.gridDot;
    const dotR = Math.max(1, cellSize * 0.045);
    for (let y = 1; y < GRID; y++) {
      for (let x = 1; x < GRID; x++) {
        ctx.beginPath();
        ctx.arc(x * cellSize, y * cellSize, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Floating ambient motes
    ctx.fillStyle = pal.mote;
    for (const m of motes) {
      const alpha = 0.5 + 0.5 * Math.sin(visualTime * 1.8 + m.phase);
      ctx.globalAlpha = alpha * 0.55;
      ctx.beginPath();
      ctx.arc(m.x * canvasPx, m.y * canvasPx, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Frost overlay vignette when slow-mo is active
    if (frostTimerMs > 0) {
      const ig = ctx.createRadialGradient(
        canvasPx / 2, canvasPx / 2, canvasPx * 0.25,
        canvasPx / 2, canvasPx / 2, canvasPx * 0.7
      );
      ig.addColorStop(0, 'rgba(103, 232, 249, 0)');
      ig.addColorStop(1, 'rgba(103, 232, 249, 0.16)');
      ctx.fillStyle = ig;
      ctx.fillRect(0, 0, canvasPx, canvasPx);
    }

    // Portal wrap glowing edges indicator
    if (store.mode === 'wrap' && phase !== 'menu') {
      ctx.save();
      ctx.strokeStyle = pal.accent;
      ctx.globalAlpha = 0.35 + 0.15 * Math.sin(visualTime * 4);
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 10]);
      ctx.lineDashOffset = -visualTime * 28;
      ctx.strokeRect(2, 2, canvasPx - 4, canvasPx - 4);
      ctx.restore();
    }
  }

  function drawRoundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawObstacles(pal) {
    for (const o of obstacles) {
      const x = o.x * cellSize + 2;
      const y = o.y * cellSize + 2;
      const s = cellSize - 4;

      ctx.save();
      ctx.fillStyle = pal.obsFill;
      ctx.strokeStyle = pal.obsStroke;
      ctx.lineWidth = 1.6;
      drawRoundedRect(x, y, s, s, s * 0.26);
      ctx.fill();
      ctx.stroke();

      // Inner bevel highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      drawRoundedRect(x + 3, y + 3, s - 6, s - 6, s * 0.18);
      ctx.stroke();

      // Diagonal hazard stripe
      ctx.strokeStyle = pal.obsStroke;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.moveTo(x + s * 0.25, y + s * 0.75);
      ctx.lineTo(x + s * 0.75, y + s * 0.25);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawApple() {
    const cx = (food.x + 0.5) * cellSize;
    const cy = (food.y + 0.5) * cellSize + Math.sin(visualTime * 5) * (cellSize * 0.055);
    const pulse = 1 + Math.sin(visualTime * 6.5) * 0.06;
    const r = cellSize * 0.38 * pulse;

    ctx.save();
    // Soft shadow glow
    const glow = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 2.2);
    glow.addColorStop(0, 'rgba(255, 65, 110, 0.52)');
    glow.addColorStop(1, 'rgba(255, 65, 110, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Apple body
    const bodyGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    bodyGrad.addColorStop(0, '#ff9eb5');
    bodyGrad.addColorStop(0.45, '#ff3366');
    bodyGrad.addColorStop(1, '#9d1035');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.08, r, 0, Math.PI * 2);
    ctx.fill();

    // Glossy highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.32, cy - r * 0.22, r * 0.22, r * 0.13, -0.6, 0, Math.PI * 2);
    ctx.fill();

    // Stem + Leaf
    ctx.strokeStyle = '#6b3e26';
    ctx.lineWidth = Math.max(1.5, cellSize * 0.08);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.72);
    ctx.quadraticCurveTo(cx + r * 0.15, cy - r * 1.15, cx + r * 0.3, cy - r * 1.1);
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.38, cy - r * 0.85, r * 0.3, r * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSpecial() {
    if (!special) return;
    const cx = (special.x + 0.5) * cellSize;
    const cy = (special.y + 0.5) * cellSize + Math.sin(visualTime * 6) * (cellSize * 0.06);
    const remain = Math.max(0, 1 - special.age / special.lifetime);
    const r = cellSize * 0.39;

    const colorMap = {
      star:   { main: '#ffd166', glow: 'rgba(255, 209, 102, 0.55)', icon: '★' },
      frost:  { main: '#67e8f9', glow: 'rgba(103, 232, 249, 0.55)', icon: '❄' },
      shield: { main: '#c4b5fd', glow: 'rgba(167, 139, 250, 0.58)', icon: '◆' },
    };
    const cfg = colorMap[special.type];

    ctx.save();
    // Blink slightly when almost gone
    if (remain < 0.28 && Math.floor(visualTime * 14) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    // Aura
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 2.4);
    g.addColorStop(0, cfg.glow);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Shrinking timer ring
    ctx.strokeStyle = cfg.main;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remain);
    ctx.stroke();

    // Core badge
    ctx.fillStyle = 'rgba(10, 18, 32, 0.85)';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
    ctx.fill();

    // Crisp symbol
    ctx.fillStyle = cfg.main;
    ctx.font = `700 ${Math.round(cellSize * 0.56)}px "Segoe UI Symbol", "Outfit", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.icon, cx, cy + 1);
    ctx.restore();
  }

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const n = parseInt(clean, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function lerpColor(hexA, hexB, t) {
    const [r1, g1, b1] = hexToRgb(hexA);
    const [r2, g2, b2] = hexToRgb(hexB);
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    return `rgb(${r}, ${g}, ${b})`;
  }

  function getSegmentColor(i, total, pal) {
    const t = total > 1 ? i / (total - 1) : 0;
    if (store.skin === 'prism') {
      const hue = (visualTime * 95 + i * 24) % 360;
      return `hsl(${hue}, 92%, ${62 - t * 14}%)`;
    }
    if (store.skin === 'dragon') {
      const hue = 48 - t * 38;
      return `hsl(${hue}, 96%, ${62 - t * 18}%)`;
    }
    if (store.skin === 'scales') {
      return i % 2 === 0 ? pal.accent : pal.accent2;
    }
    // Neon pulse: silky smooth gradient from head accent to tail secondary accent
    return lerpColor(pal.accent, pal.accent2, t);
  }

  function getInterpPoint(i, alpha) {
    const cur = snake[i];
    const prev = prevSnake[i] || cur;
    let dx = cur.x - prev.x;
    let dy = cur.y - prev.y;
    // Handle portal wrap without streaking across canvas
    if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) {
      return { x: cur.x + 0.5, y: cur.y + 0.5, wrapped: true };
    }
    return {
      x: prev.x + dx * alpha + 0.5,
      y: prev.y + dy * alpha + 0.5,
      wrapped: false,
    };
  }

  function drawSnake(alpha, pal) {
    const len = snake.length;
    const pts = [];
    for (let i = 0; i < len; i++) {
      pts.push(getInterpPoint(i, alpha));
    }

    // Draw connecting capsule segments back-to-front so head sits cleanly on top
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Subtle body drop glow
    for (let i = len - 1; i >= 1; i--) {
      const p1 = pts[i];
      const p2 = pts[i - 1];
      const t = i / len;
      const radius = cellSize * (0.43 - t * 0.14);
      const color = getSegmentColor(i, len, pal);

      // Avoid drawing line across portal jump
      const distSq = (p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2;
      if (distSq < 2.2) {
        ctx.strokeStyle = color;
        ctx.lineWidth = radius * 2;
        ctx.beginPath();
        ctx.moveTo(p1.x * cellSize, p1.y * cellSize);
        ctx.lineTo(p2.x * cellSize, p2.y * cellSize);
        ctx.stroke();
      }

      // Segment cap
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p1.x * cellSize, p1.y * cellSize, radius, 0, Math.PI * 2);
      ctx.fill();

      // Scale diamond texture for 'scales' skin
      if (store.skin === 'scales' && i % 2 === 1) {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.arc(p1.x * cellSize, p1.y * cellSize, radius * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw head
    const hp = pts[0];
    const hx = hp.x * cellSize;
    const hy = hp.y * cellSize;
    const headR = cellSize * 0.48;

    // Flickering tongue when near food
    const distToFood = Math.abs(snake[0].x - food.x) + Math.abs(snake[0].y - food.y);
    if (!dead && distToFood <= 4 && Math.sin(visualTime * 18) > 0.25) {
      const tx = hx + dir.x * (headR + cellSize * 0.22);
      const ty = hy + dir.y * (headR + cellSize * 0.22);
      const px = -dir.y * cellSize * 0.08;
      const py = dir.x * cellSize * 0.08;
      ctx.strokeStyle = '#ff4d79';
      ctx.lineWidth = Math.max(1.6, cellSize * 0.07);
      ctx.beginPath();
      ctx.moveTo(hx + dir.x * headR * 0.8, hy + dir.y * headR * 0.8);
      ctx.lineTo(tx, ty);
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + dir.x * cellSize * 0.1 + px, ty + dir.y * cellSize * 0.1 + py);
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + dir.x * cellSize * 0.1 - px, ty + dir.y * cellSize * 0.1 - py);
      ctx.stroke();
    }

    // Head glow halo
    const hGlow = ctx.createRadialGradient(hx, hy, headR * 0.2, hx, hy, headR * 2.1);
    hGlow.addColorStop(0, shieldCount > 0 ? 'rgba(167, 139, 250, 0.55)' : pal.headGlow);
    hGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = hGlow;
    ctx.beginPath();
    ctx.arc(hx, hy, headR * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Head body fill
    ctx.fillStyle = store.skin === 'prism'
      ? `hsl(${(visualTime * 95) % 360}, 95%, 65%)`
      : store.skin === 'dragon'
        ? '#fde047'
        : pal.accent;
    ctx.beginPath();
    ctx.arc(hx, hy, headR, 0, Math.PI * 2);
    ctx.fill();

    // Head glossy specular highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(hx - headR * 0.2, hy - headR * 0.25, headR * 0.34, headR * 0.18, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Shield bubble around head when active
    if (shieldCount > 0) {
      ctx.strokeStyle = 'rgba(196, 181, 253, 0.9)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(hx, hy, headR * 1.38 + Math.sin(visualTime * 7) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Expressive eyes
    const perpX = -dir.y;
    const perpY = dir.x;
    const eyeOffsetFwd = headR * 0.28;
    const eyeOffsetSide = headR * 0.42;
    const eyeR = Math.max(2.6, cellSize * 0.13);

    const e1x = hx + dir.x * eyeOffsetFwd + perpX * eyeOffsetSide;
    const e1y = hy + dir.y * eyeOffsetFwd + perpY * eyeOffsetSide;
    const e2x = hx + dir.x * eyeOffsetFwd - perpX * eyeOffsetSide;
    const e2y = hy + dir.y * eyeOffsetFwd - perpY * eyeOffsetSide;

    if (dead) {
      // Dizzy X eyes
      ctx.strokeStyle = '#0a0f1c';
      ctx.lineWidth = 2.2;
      const xr = eyeR * 0.9;
      for (const [ex, ey] of [[e1x, e1y], [e2x, e2y]]) {
        ctx.beginPath();
        ctx.moveTo(ex - xr, ey - xr);
        ctx.lineTo(ex + xr, ey + xr);
        ctx.moveTo(ex + xr, ey - xr);
        ctx.lineTo(ex - xr, ey + xr);
        ctx.stroke();
      }
    } else {
      // Look subtly toward food
      const fdx = (food.x + 0.5) * cellSize - hx;
      const fdy = (food.y + 0.5) * cellSize - hy;
      const fd = Math.hypot(fdx, fdy) || 1;
      const lookX = (fdx / fd) * (eyeR * 0.34);
      const lookY = (fdy / fd) * (eyeR * 0.34);

      for (const [ex, ey] of [[e1x, e1y], [e2x, e2y]]) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex, ey, eyeR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#060c18';
        ctx.beginPath();
        ctx.arc(ex + lookX, ey + lookY, eyeR * 0.56, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(ex + lookX - eyeR * 0.16, ey + lookY - eyeR * 0.16, eyeR * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function drawFX(dt, pal) {
    // Shockwave rings
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.age += dt;
      if (r.age >= r.life) {
        rings.splice(i, 1);
        continue;
      }
      const p = r.age / r.life;
      const rad = r.r + (r.maxR - r.r) * (1 - (1 - p) ** 2);
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.8;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3 * (1 - p);
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.age += dt;
      if (pt.age >= pt.life) {
        particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      const p = pt.age / pt.life;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * (1 - p * 0.6), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating score popups
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.age += dt;
      if (pop.age >= pop.life) {
        popups.splice(i, 1);
        continue;
      }
      const p = pop.age / pop.life;
      const py = pop.y - p * cellSize * 1.4;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p ** 1.6);
      ctx.font = `800 ${pop.size}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000';
      ctx.fillText(pop.text, pop.x + 1, py + 1.5);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, py);
      ctx.restore();
    }

    // Level up banner
    if (levelUpBanner) {
      levelUpBanner.timer -= dt;
      if (levelUpBanner.timer <= 0) {
        levelUpBanner = null;
      } else {
        const p = 1 - levelUpBanner.timer / 1.4;
        const alpha = p < 0.18 ? p / 0.18 : p > 0.72 ? (1 - p) / 0.28 : 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.font = `800 ${Math.round(cellSize * 1.35)}px "Space Grotesk", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const y = canvasPx * 0.22 - p * 14;
        ctx.shadowColor = pal.accent;
        ctx.shadowBlur = 18;
        ctx.fillStyle = '#fff';
        ctx.fillText(levelUpBanner.text, canvasPx / 2, y);
        ctx.restore();
      }
    }
  }

  // ---------------- Main Loop ----------------
  function loop(now) {
    const rawDt = (now - lastFrameTime) / 1000;
    lastFrameTime = now;
    const dt = Math.min(rawDt, 0.05);
    visualTime += dt;

    // Move ambient motes even on menu/pause
    for (const m of motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      if (m.x < -0.02) m.x = 1.02;
      if (m.x > 1.02) m.x = -0.02;
    }

    const pal = THEME_PALETTES[store.theme];

    if (phase === 'playing' || phase === 'menu') {
      const interval = getTickInterval();
      tickAccum += dt;
      let steps = 0;
      while (tickAccum >= interval && steps < 3) {
        tickAccum -= interval;
        stepSimulation();
        steps++;
        if (dead) break;
      }

      if (phase === 'playing') {
        const dtMs = dt * 1000;
        runElapsedMs += dtMs;

        let hudDirty = false;
        if (combo > 1) {
          comboTimerMs -= dtMs;
          if (comboTimerMs <= 0) {
            combo = 1;
            comboTimerMs = 0;
          }
          hudDirty = true;
        }
        if (frostTimerMs > 0) {
          frostTimerMs = Math.max(0, frostTimerMs - dtMs);
          hudDirty = true;
        }
        if (special) {
          special.age += dtMs;
          if (special.age >= special.lifetime) {
            special = null;
          }
        }
        if (hudDirty) {
          updateHUD(false);
        }
      }
    }

    const alpha = (phase === 'paused' || dead)
      ? 1
      : Math.max(0, Math.min(1, tickAccum / getTickInterval()));

    // Render frame
    drawBackground(pal);
    drawObstacles(pal);
    drawApple();
    drawSpecial();
    drawSnake(alpha, pal);
    drawFX(dt, pal);

    requestAnimationFrame(loop);
  }

  // ---------------- Boot ----------------
  syncUIControls();
  renderLeaderboard();
  renderAchievements();
  resizeCanvas();
  initWorld(true);
  setOverlay('menu');
  requestAnimationFrame(loop);
})();
