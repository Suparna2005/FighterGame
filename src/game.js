
// Main Game Engine, FightKaro-inspired Commentary, Combo System, Touch & Pause Controls
import { CHARACTERS } from './characters.js';
import { STAGES, renderStageAtmosphere } from './stages.js';
import { Fighter } from './fighter.js';
import { sfx, TRACK_TITLES } from './audio.js';
import { ICONS, setBtnContent } from './icons.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// DOM Elements
const landingScreen = document.getElementById('landing-screen');
const selectScreen = document.getElementById('select-screen');
const hudEl = document.getElementById('hud');
const newsTicker = document.getElementById('news-ticker');
const tickerText = document.getElementById('ticker-text');
const touchControls = document.getElementById('touch-controls');
const bannerOverlay = document.getElementById('banner-overlay');
const bannerText = document.getElementById('banner-text');
const bannerSub = document.getElementById('banner-sub');
const victoryOverlay = document.getElementById('victory-overlay');
const victoryTitle = document.getElementById('victory-title');
const victoryQuote = document.getElementById('victory-quote');
const pauseOverlay = document.getElementById('pause-overlay');
const controlsModal = document.getElementById('controls-modal');
const controlsStrip = document.getElementById('controls-strip');

const btnTouch = document.getElementById('btn-touch');
const btnTheme = document.getElementById('btn-theme');
const btnPause = document.getElementById('btn-pause');
const btnSound = document.getElementById('btn-sound');
const btnCloseControls = document.getElementById('btn-close-controls');
const btnEnterGame = document.getElementById('btn-enter-game');
const btnLandingControls = document.getElementById('btn-landing-controls');
const btnLandingMusic = document.getElementById('btn-landing-music');
const btnMenu = document.getElementById('btn-menu');
const btnHome = document.getElementById('btn-home');
const btnHudBoost = document.getElementById('btn-hud-boost');
const coinPill = document.getElementById('coin-pill');
const btnRandom = document.getElementById('btn-random');
const btnFight = document.getElementById('btn-fight');
const btnNextLadder = document.getElementById('btn-next-ladder');
const btnRematch = document.getElementById('btn-rematch');
const ladderBadge = document.getElementById('ladder-badge');
const btnCharSelect = document.getElementById('btn-char-select');
const btnResume = document.getElementById('btn-resume');
const btnPauseRestart = document.getElementById('btn-pause-restart');
const btnPauseMenu = document.getElementById('btn-pause-menu');

const rosterGrid = document.getElementById('roster-grid');
const stageSelect = document.getElementById('stage-select');
const p1Card = document.getElementById('p1-card');
const p2Card = document.getElementById('p2-card');
const p2BadgeLabel = document.getElementById('p2-badge-label');
const difficultyGroup = document.getElementById('difficulty-group');

// HUD refs
const p1NameEl = document.getElementById('p1-name');
const p2NameEl = document.getElementById('p2-name');
const p1HealthEl = document.getElementById('p1-health');
const p2HealthEl = document.getElementById('p2-health');
const p1LagEl = document.getElementById('p1-health-lag');
const p2LagEl = document.getElementById('p2-health-lag');
const p1SuperEl = document.getElementById('p1-super');
const p2SuperEl = document.getElementById('p2-super');
const p1ComboEl = document.getElementById('p1-combo');
const p2ComboEl = document.getElementById('p2-combo');
const p1RoundsEl = document.getElementById('p1-rounds');
const p2RoundsEl = document.getElementById('p2-rounds');
const timerBox = document.getElementById('timer-box');
const stageTag = document.getElementById('stage-tag');

// Selection state
let gameMode = '1p'; // '1p' | '2p'
let cpuDifficulty = 'medium';
let p1CharIdx = 0; // Bheem
let p2CharIdx = 1; // Kalia
let activePickSlot = 1;
let selectedStageId = 'dholakpur_palace';

// Match state
let phase = 'landing'; // landing | select | intro | fighting | paused | roundOver | matchOver
let roundNum = 1;
let roundTimer = 60;
let lastSecTick = 0;
let lastTickerSwap = 0;
let hitstopFrames = 0;
let shakeAmount = 0;
let firstHitClaimed = false;
let bannerTimeout = null;
let touchEnabled = false;
const THEME_MODES = ['day', 'dark', 'night'];
let themeMode = localStorage.getItem('cartoonClashTheme') || 'day';
if (!THEME_MODES.includes(themeMode)) themeMode = 'day';

let f1 = null;
let f2 = null;
const effects = [];
const pickups = [];
let nextPickupAt = 0;
let ladderOpponents = [];
let ladderStageIdx = 0;

// Coin & Comeback Power Boost State
const BOOST_COST = 25;
let coins = Number(localStorage.getItem('cartoonClashCoins'));
if (!Number.isFinite(coins) || coins < 0) coins = 100;
let totalWins = Number(localStorage.getItem('cartoonClashWins')) || 0;
let totalMatches = Number(localStorage.getItem('cartoonClashMatches')) || 0;
let bestCombo = Number(localStorage.getItem('cartoonClashBestCombo')) || 0;

function canUseComebackBoost() {
  if (!f1 || !f2 || phase !== 'fighting') return false;
  return f1.health < f2.health || f1.health <= 45 || f2.roundsWon > f1.roundsWon;
}

let lastBoostBtnState = '';

function updateBoostButtonState() {
  if (!btnHudBoost || !f1) return;
  const visible = canUseComebackBoost() && coins >= BOOST_COST;
  const label = `${f1.char.boostItem} (${BOOST_COST}) [B]`;
  const key = `${visible}|${label}`;
  if (key !== lastBoostBtnState) {
    lastBoostBtnState = key;
    btnHudBoost.classList.toggle('hidden', !visible);
    if (visible) {
      setBtnContent(btnHudBoost, 'bolt', label);
      btnHudBoost.disabled = false;
    }
  }
}

function syncCoinsUI() {
  localStorage.setItem('cartoonClashCoins', String(coins));
  setBtnContent(coinPill, 'coin', String(coins));
  if (coinPill) {
    coinPill.title = `Coins: ${coins} | Wins: ${totalWins}/${totalMatches} | Best Combo: ${bestCombo}x`;
  }
  updateBoostButtonState();
}

function addCoins(amount) {
  coins += amount;
  syncCoinsUI();
}

function activatePowerBoost(fighter) {
  if (!fighter || coins < BOOST_COST || !canUseComebackBoost()) return false;
  coins -= BOOST_COST;
  fighter.health = Math.min(fighter.maxHealth, fighter.health + 25);
  fighter.superMeter = Math.min(100, fighter.superMeter + 35);
  fighter.boostTimer = 480; // 8 seconds of 1.5x power aura
  sfx.powerup();
  spawnEffect(`${fighter.char.boostItem.toUpperCase()}!`, fighter.x, fighter.y - 145, '#facc15', true);
  setTicker(`${fighter.char.name} used ${fighter.char.boostItem} (-${BOOST_COST} Coins)!`);
  syncCoinsUI();
  return true;
}

// Live Cartoon Breaking News Headlines
const AMBIENT_HEADLINES = [
  'Tuntun Aunty warns: Ladoo prices surging due to heavy arena demand!',
  'Dholu-Bholu spotted placing bets on who lands the next DHISHUM!',
  'Chaiwala in Furfuri Nagar reports record samosa sales during Round 1!',
  'Cockroaches Joey, Dee Dee & Marky cheering wildly from the sidelines!',
  'Jerry spotted stealing cheese while everyone is busy fighting!',
  'Shinchan refuses to eat capsicum even after taking a Heavy Kick!',
  'Crowd chanting: "ASLI SHAKTI DIKHAO!" as Shakti meters climb!',
  'Grandpa Max parked the Rustbucket RV right outside Bellwood Arena!',
  'Ninja Hattori spotted throwing shurikens at 100 MPH on the rooftops!',
  'Perman flying overhead—Copy-Robot cheering from the stands!',
  'Kris plays a cool flute solo mid-round while dodging heavy kicks!'
];

function setTicker(msg) {
  tickerText.textContent = msg;
  lastTickerSwap = performance.now();
}

// Keyboard & Touch tracking
const keysDown = new Set();
const keysJustPressed = new Set();
const touchDown = new Set();
const touchJustPressed = new Set();

window.addEventListener('keydown', (e) => {
  const code = e.code;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
    e.preventDefault();
  }
  if (code === 'Escape' && !controlsModal.classList.contains('hidden')) {
    controlsModal.classList.add('hidden');
    return;
  }
  if ((code === 'Escape' || code === 'KeyP') && (phase === 'fighting' || phase === 'paused')) {
    togglePause();
    return;
  }
  if (code === 'KeyB' && phase === 'fighting' && f1) {
    activatePowerBoost(f1);
    return;
  }
  if (code === 'KeyM') {
    sfx.ensureCtx();
    syncMusicButtons(sfx.toggleMusic());
    return;
  }
  if (code === 'KeyN') {
    const on = sfx.toggle();
    setBtnContent(btnSound, on ? 'sfxOn' : 'sfxOff', on ? 'SFX ON' : 'SFX OFF');
    return;
  }
  if (code === 'Enter') {
    if (phase === 'landing') { btnEnterGame.click(); return; }
    if (phase === 'select') { startMatch(false); return; }
    if (phase === 'matchOver') {
      if (!btnNextLadder.classList.contains('hidden')) btnNextLadder.click();
      else btnRematch.click();
      return;
    }
  }
  if (code === 'KeyR' && phase === 'select') {
    btnRandom.click();
    return;
  }
  if (!keysDown.has(code)) {
    keysJustPressed.add(code);
  }
  keysDown.add(code);
});

window.addEventListener('keyup', (e) => {
  keysDown.delete(e.code);
});

window.addEventListener('blur', () => {
  keysDown.clear();
  touchDown.clear();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && phase === 'fighting') {
    togglePause();
  }
});

// Wire touch buttons
document.querySelectorAll('.t-btn').forEach((btn) => {
  const key = btn.dataset.key;
  const press = (e) => {
    e.preventDefault();
    if (!touchDown.has(key)) touchJustPressed.add(key);
    touchDown.add(key);
  };
  const release = (e) => {
    e.preventDefault();
    touchDown.delete(key);
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointerleave', release);
  btn.addEventListener('pointercancel', release);
});

function getP1Input() {
  const is1P = gameMode !== '2p';
  return {
    left: keysDown.has('KeyA') || (is1P && keysDown.has('ArrowLeft')) || touchDown.has('left'),
    right: keysDown.has('KeyD') || (is1P && keysDown.has('ArrowRight')) || touchDown.has('right'),
    up: keysJustPressed.has('KeyW') || (is1P && keysJustPressed.has('ArrowUp')) || touchJustPressed.has('up'),
    down: keysDown.has('KeyS') || (is1P && keysDown.has('ArrowDown')) || touchDown.has('down'),
    light: keysJustPressed.has('KeyF') || (is1P && keysJustPressed.has('KeyJ')) || touchJustPressed.has('light'),
    heavy: keysJustPressed.has('KeyG') || (is1P && keysJustPressed.has('KeyK')) || touchJustPressed.has('heavy'),
    grab: keysJustPressed.has('KeyE') || (is1P && keysJustPressed.has('KeyI')) || touchJustPressed.has('grab'),
    special: keysJustPressed.has('KeyH') || keysJustPressed.has('Space') || (is1P && keysJustPressed.has('KeyL')) || touchJustPressed.has('special'),
    dash: keysJustPressed.has('KeyR')
  };
}

function getP2Input() {
  return {
    left: keysDown.has('ArrowLeft'),
    right: keysDown.has('ArrowRight'),
    up: keysJustPressed.has('ArrowUp'),
    down: keysDown.has('ArrowDown'),
    light: keysJustPressed.has('KeyJ'),
    heavy: keysJustPressed.has('KeyK'),
    grab: keysJustPressed.has('KeyI'),
    special: keysJustPressed.has('KeyL'),
    dash: keysJustPressed.has('KeyU')
  };
}

// Build Select UI
function initSelectUI() {
  rosterGrid.innerHTML = '';
  CHARACTERS.forEach((char, idx) => {
    const tile = document.createElement('div');
    tile.className = 'char-tile';
    tile.innerHTML = `
      <div class="tile-avatar" style="background:radial-gradient(circle, ${char.avatarBg}55, #0f172a); overflow:hidden;">
        <img data-char="${char.id}" alt="${char.name}" style="width:100%;height:100%;object-fit:contain;padding:3px;" />
      </div>
      <div class="tile-name">${char.name}</div>
    `;
    tile.addEventListener('click', () => {
      sfx.uiClick();
      if (activePickSlot === 1) {
        p1CharIdx = idx;
        activePickSlot = 2;
      } else {
        p2CharIdx = idx;
        selectedStageId = char.homeStage;
        stageSelect.value = selectedStageId;
        activePickSlot = 1;
      }
      refreshSelectUI();
    });
    rosterGrid.appendChild(tile);
  });

  stageSelect.innerHTML = '';
  Object.values(STAGES).forEach((st) => {
    const opt = document.createElement('option');
    opt.value = st.id;
    opt.textContent = `${st.name} — ${st.subtitle}`;
    stageSelect.appendChild(opt);
  });
  stageSelect.value = selectedStageId;
  stageSelect.addEventListener('change', () => {
    sfx.uiClick();
    selectedStageId = stageSelect.value;
  });

  p1Card.addEventListener('click', () => {
    sfx.uiClick();
    activePickSlot = 1;
    refreshSelectUI();
  });

  p2Card.addEventListener('click', () => {
    sfx.uiClick();
    activePickSlot = 2;
    refreshSelectUI();
  });

  applyCleanPortraits();
  refreshSelectUI();
}

function applyCleanPortraits() {
  CHARACTERS.forEach((c) => {
    if (c.sprite.ready && c.sprite.dataUrl) {
      document.querySelectorAll(`img[data-char="${c.id}"]`).forEach((img) => {
        if (img.src !== c.sprite.dataUrl) img.src = c.sprite.dataUrl;
        img.classList.add('ready');
      });
    }
  });
}

window.addEventListener('cartoonSpriteReady', () => {
  applyCleanPortraits();
  if (phase === 'select') refreshSelectUI();
});

function renderMiniPreview(containerId, char) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  const mini = document.createElement('canvas');
  mini.width = 140;
  mini.height = 170;
  const mctx = mini.getContext('2d');
  mctx.translate(70, 162);
  mctx.scale(0.85, 0.85);
  char.draw(mctx, 'idle', 0.5);
  container.appendChild(mini);
}

function renderStatBars(containerId, stats) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const spd = Math.min(100, Math.round((stats.speed / 7.2) * 100));
  const pwr = Math.min(100, Math.round((stats.power / 1.3) * 100));
  const wgt = Math.min(100, Math.round((stats.weight / 1.3) * 100));
  el.innerHTML = `
    <div class="stat-row"><span>SPD</span><div class="stat-track"><div class="stat-fill" style="width:${spd}%"></div></div></div>
    <div class="stat-row"><span>PWR</span><div class="stat-track"><div class="stat-fill" style="width:${pwr}%"></div></div></div>
    <div class="stat-row"><span>DEF</span><div class="stat-track"><div class="stat-fill" style="width:${wgt}%"></div></div></div>
  `;
}

function refreshSelectUI() {
  const tiles = rosterGrid.querySelectorAll('.char-tile');
  tiles.forEach((t, i) => {
    t.classList.toggle('sel-p1', i === p1CharIdx);
    t.classList.toggle('sel-p2', i === p2CharIdx);
  });

  const c1 = CHARACTERS[p1CharIdx];
  const c2 = CHARACTERS[p2CharIdx];

  document.getElementById('p1-preview-name').textContent = c1.name;
  document.getElementById('p1-preview-world').textContent = c1.world;
  document.getElementById('p1-preview-special').textContent = `Special: ${c1.specialName}`;
  renderStatBars('p1-stats', c1.stats);
  renderMiniPreview('p1-preview-art', c1);

  document.getElementById('p2-preview-name').textContent = c2.name;
  document.getElementById('p2-preview-world').textContent = c2.world;
  document.getElementById('p2-preview-special').textContent = `Special: ${c2.specialName}`;
  renderStatBars('p2-stats', c2.stats);
  renderMiniPreview('p2-preview-art', c2);

  p1Card.classList.toggle('picking', activePickSlot === 1);
  p2Card.classList.toggle('picking', activePickSlot === 2);

  p2BadgeLabel.textContent = gameMode === '2p' ? 'P2' : 'CPU';
  difficultyGroup.style.display = gameMode === '1p' ? 'flex' : 'none';
  syncCoinsUI();
}

document.querySelectorAll('[data-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.uiClick();
    gameMode = btn.dataset.mode;
    document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b === btn));
    refreshSelectUI();
  });
});

document.querySelectorAll('[data-diff]').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.uiClick();
    cpuDifficulty = btn.dataset.diff;
    document.querySelectorAll('[data-diff]').forEach((b) => b.classList.toggle('active', b === btn));
  });
});

function initRealisticIcons() {
  setBtnContent(btnTouch, 'touch', 'Touch');
  setBtnContent(btnPause, 'pause', 'Pause');
  setBtnContent(btnSound, 'sfxOn', 'SFX ON');
  setBtnContent(btnMenu, 'gamepad', 'Select');
  setBtnContent(btnHome, 'home', 'Home');
  setBtnContent(btnEnterGame, 'play', 'PLAY NOW');
  setBtnContent(btnLandingControls, 'gamepad', 'CONTROLS');
  setBtnContent(btnLandingMusic, 'musicOn', 'MUSIC: ON');

  const crown = document.getElementById('victory-crown');
  if (crown) crown.innerHTML = ICONS.trophy;
  const pauseH = document.getElementById('pause-heading');
  if (pauseH) pauseH.innerHTML = `${ICONS.pause}<span>MATCH PAUSED</span>`;
  const ctrlH = document.getElementById('controls-heading');
  if (ctrlH) ctrlH.innerHTML = `${ICONS.gamepad}<span>Fighter Controls</span>`;

  const touchMap = { left: ICONS.arrowLeft, right: ICONS.arrowRight, up: ICONS.arrowUp, down: ICONS.shield };
  Object.entries(touchMap).forEach(([k, svg]) => {
    const b = document.querySelector(`.t-btn[data-key="${k}"]`);
    if (b) b.innerHTML = svg;
  });
}

function applyThemeMode() {
  document.body.classList.remove('mode-dark', 'mode-night');
  if (themeMode === 'dark') document.body.classList.add('mode-dark');
  else if (themeMode === 'night') document.body.classList.add('mode-night');
  localStorage.setItem('cartoonClashTheme', themeMode);
  const iconKey = themeMode === 'day' ? 'sun' : themeMode === 'dark' ? 'moon' : 'night';
  const label = themeMode === 'day' ? 'Day' : themeMode === 'dark' ? 'Dark' : 'Night';
  setBtnContent(btnTheme, iconKey, label);
}

btnTheme.addEventListener('click', () => {
  sfx.uiClick();
  const nextIdx = (THEME_MODES.indexOf(themeMode) + 1) % THEME_MODES.length;
  themeMode = THEME_MODES[nextIdx];
  applyThemeMode();
});

btnTouch.addEventListener('click', () => {
  touchEnabled = !touchEnabled;
  setBtnContent(btnTouch, 'touch', touchEnabled ? 'Touch ON' : 'Touch');
  if (phase !== 'select' && phase !== 'landing') {
    touchControls.classList.toggle('hidden', !touchEnabled);
  }
});

btnPause.addEventListener('click', togglePause);
btnResume.addEventListener('click', togglePause);
btnPauseRestart.addEventListener('click', () => {
  pauseOverlay.classList.add('hidden');
  startMatch();
});
btnPauseMenu.addEventListener('click', returnToSelect);

function syncMusicButtons(on) {
  if (btnLandingMusic) {
    setBtnContent(btnLandingMusic, on ? 'musicOn' : 'musicOff', on ? 'MUSIC: ON' : 'MUSIC: OFF');
  }
}

btnLandingMusic.addEventListener('click', () => {
  const ctx = sfx.ensureCtx();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().then(() => {
      if (!sfx.currentTrack) sfx.playMusic('menu');
    });
    syncMusicButtons(true);
    return;
  }
  const on = sfx.toggleMusic();
  syncMusicButtons(on);
});

btnSound.addEventListener('click', () => {
  const on = sfx.toggle();
  setBtnContent(btnSound, on ? 'sfxOn' : 'sfxOff', on ? 'SFX ON' : 'SFX OFF');
});

btnEnterGame.addEventListener('click', () => {
  sfx.ensureCtx();
  sfx.playMusic('menu');
  landingScreen.classList.add('hidden');
  selectScreen.classList.remove('hidden');
  btnHome.classList.remove('hidden');
  phase = 'select';
  applyCleanPortraits();
  refreshSelectUI();
});

btnLandingControls.addEventListener('click', () => {
  sfx.ensureCtx();
  if (!sfx.currentTrack) sfx.playMusic('menu');
  controlsModal.classList.remove('hidden');
});

// Start landing page music immediately & unlock AudioContext on first user gesture
sfx.playMusic('menu');
const unlockLandingAudio = () => {
  const ctx = sfx.ensureCtx();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => { });
  }
  if (!sfx.currentTrack && (phase === 'landing' || phase === 'select')) {
    sfx.playMusic('menu');
  }
};
window.addEventListener('pointerdown', unlockLandingAudio, { once: true });
window.addEventListener('keydown', unlockLandingAudio, { once: true });

btnCloseControls.addEventListener('click', () => controlsModal.classList.add('hidden'));

btnMenu.addEventListener('click', () => { sfx.uiClick(); returnToSelect(); });
btnHome.addEventListener('click', () => { sfx.uiClick(); returnToLanding(); });
btnCharSelect.addEventListener('click', () => { sfx.uiClick(); returnToSelect(); });

btnHudBoost.addEventListener('click', () => {
  if (phase === 'fighting' && f1) activatePowerBoost(f1);
});

btnRandom.addEventListener('click', () => {
  sfx.uiClick();
  p1CharIdx = Math.floor(Math.random() * CHARACTERS.length);
  do {
    p2CharIdx = Math.floor(Math.random() * CHARACTERS.length);
  } while (p2CharIdx === p1CharIdx);
  selectedStageId = CHARACTERS[p2CharIdx].homeStage;
  stageSelect.value = selectedStageId;
  applyCleanPortraits();
  refreshSelectUI();
});

btnNextLadder.addEventListener('click', () => {
  ladderStageIdx++;
  p2CharIdx = ladderOpponents[ladderStageIdx];
  selectedStageId = CHARACTERS[p2CharIdx].homeStage;
  stageSelect.value = selectedStageId;
  startMatch(true);
});

btnFight.addEventListener('click', () => startMatch(false));
btnRematch.addEventListener('click', () => startMatch(gameMode === 'arcade'));

function togglePause() {
  if (phase === 'fighting') {
    phase = 'paused';
    sfx.stopMusic(false);
    pauseOverlay.classList.remove('hidden');
  } else if (phase === 'paused') {
    phase = 'fighting';
    lastSecTick = performance.now();
    sfx.playMusic(selectedStageId);
    pauseOverlay.classList.add('hidden');
  }
}

function returnToLanding() {
  phase = 'landing';
  sfx.playMusic('menu');
  landingScreen.classList.remove('hidden');
  selectScreen.classList.add('hidden');
  hudEl.classList.add('hidden');
  newsTicker.classList.add('hidden');
  touchControls.classList.add('hidden');
  victoryOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  bannerOverlay.classList.add('hidden');
  btnMenu.classList.add('hidden');
  btnHome.classList.add('hidden');
  btnPause.classList.add('hidden');
  controlsStrip.classList.add('hidden');
}

function returnToSelect() {
  phase = 'select';
  sfx.playMusic('menu');
  landingScreen.classList.add('hidden');
  selectScreen.classList.remove('hidden');
  btnHome.classList.remove('hidden');
  hudEl.classList.add('hidden');
  newsTicker.classList.add('hidden');
  touchControls.classList.add('hidden');
  victoryOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  bannerOverlay.classList.add('hidden');
  btnMenu.classList.add('hidden');
  btnPause.classList.add('hidden');
  controlsStrip.classList.add('hidden');
}

function showBanner(text, sub = '', durationMs = 1200) {
  bannerText.textContent = text;
  bannerSub.textContent = sub;
  bannerOverlay.classList.remove('hidden');
  if (bannerTimeout) clearTimeout(bannerTimeout);
  if (durationMs > 0) {
    bannerTimeout = setTimeout(() => {
      bannerOverlay.classList.add('hidden');
    }, durationMs);
  }
}

function startMatch(keepLadder = false) {
  if (gameMode === 'arcade' && !keepLadder) {
    const pool = CHARACTERS.map((_, i) => i).filter((i) => i !== p1CharIdx);
    pool.sort(() => Math.random() - 0.5);
    ladderOpponents = pool.slice(0, 3);
    ladderStageIdx = 0;
    p2CharIdx = ladderOpponents[0];
    selectedStageId = CHARACTERS[p2CharIdx].homeStage;
    stageSelect.value = selectedStageId;
  }

  const stage = STAGES[selectedStageId] || STAGES.dholakpur_palace;
  const c1 = CHARACTERS[p1CharIdx];
  const c2 = CHARACTERS[p2CharIdx];
  const ladderDiff = ladderStageIdx === 0 ? 'easy' : ladderStageIdx === 1 ? 'medium' : 'hard';

  f1 = new Fighter({
    id: 'p1',
    charDef: c1,
    x: 280,
    groundY: stage.groundY,
    facing: 1,
    isAI: false
  });

  f2 = new Fighter({
    id: 'p2',
    charDef: c2,
    x: 820,
    groundY: stage.groundY,
    facing: -1,
    isAI: gameMode !== '2p',
    difficulty: gameMode === 'arcade' ? ladderDiff : cpuDifficulty
  });

  roundNum = 1;
  p1NameEl.textContent = c1.name.toUpperCase();
  p2NameEl.textContent = (gameMode !== '2p' ? `${c2.name} (CPU)` : c2.name).toUpperCase();
  stageTag.textContent = stage.name.toUpperCase();
  if (gameMode === 'arcade') {
    ladderBadge.textContent = `ARCADE ${ladderStageIdx + 1}/3`;
    ladderBadge.classList.remove('hidden');
  } else {
    ladderBadge.classList.add('hidden');
  }
  btnNextLadder.classList.add('hidden');

  selectScreen.classList.add('hidden');
  victoryOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  hudEl.classList.remove('hidden');
  newsTicker.classList.remove('hidden');
  btnMenu.classList.remove('hidden');
  btnPause.classList.remove('hidden');
  controlsStrip.classList.remove('hidden');
  touchControls.classList.toggle('hidden', !touchEnabled);

  setTicker(`LIVE FROM ${stage.name.toUpperCase()}: ${c1.name} vs ${c2.name} — Now Playing: ${TRACK_TITLES[selectedStageId] || 'Stage Theme'}`);
  sfx.playMusic(selectedStageId);
  startRound();
}

function startRound() {
  f1.resetForRound(280, 1);
  f2.resetForRound(820, -1);
  roundTimer = 60;
  lastSecTick = performance.now();
  nextPickupAt = performance.now() + 9000;
  effects.length = 0;
  pickups.length = 0;
  firstHitClaimed = false;
  phase = 'intro';
  sfx.roundStart();

  const label = roundNum === 3 ? 'FINAL ROUND' : `ROUND ${roundNum}`;
  showBanner(label, STAGES[selectedStageId].name, 1100);
  setTimeout(() => {
    if (phase === 'intro') {
      showBanner('FIGHT!', '', 700);
      phase = 'fighting';
      syncCoinsUI();
    }
  }, 1150);
}

function spawnEffect(word, x, y, color, shake) {
  effects.push({
    word,
    x,
    y,
    vy: -1.6,
    color,
    life: 30,
    maxLife: 30
  });
  if (shake) {
    hitstopFrames = 4;
    shakeAmount = 10;
  }
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function checkCombat() {
  if (!f1.hitRegistered) {
    const atk1 = f1.getAttackBox();
    if (atk1 && rectsOverlap(atk1, f2.getHurtBox())) {
      f1.hitRegistered = true;
      f1.superMeter = Math.min(100, f1.superMeter + 14);
      const landed = f2.takeHit(atk1, f1.facing, spawnEffect);
      if (landed) {
        f1.registerLandedHit();
        if (f1.comboCount > bestCombo) {
          bestCombo = f1.comboCount;
          localStorage.setItem('cartoonClashBestCombo', String(bestCombo));
        }
        if (!firstHitClaimed) {
          firstHitClaimed = true;
          f1.superMeter = Math.min(100, f1.superMeter + 5);
          spawnEffect('FIRST HIT!', f1.x, f1.y - 160, '#38bdf8', false);
        }
        if (f1.comboCount >= 3) {
          addCoins(5);
          setTicker(`UNBELIEVABLE! ${f1.char.name} lands a ${f1.comboCount}-HIT COMBO (+5 Coins)!`);
        } else if (atk1.word === 'SUPER!!') {
          setTicker(`MEGA HIT! ${f1.char.name} unleashes ${f1.char.specialName}!!`);
        }
      }
    }
  }

  if (!f2.hitRegistered) {
    const atk2 = f2.getAttackBox();
    if (atk2 && rectsOverlap(atk2, f1.getHurtBox())) {
      f2.hitRegistered = true;
      f2.superMeter = Math.min(100, f2.superMeter + 14);
      const landed = f1.takeHit(atk2, f2.facing, spawnEffect);
      if (landed) {
        f2.registerLandedHit();
        if (!firstHitClaimed) {
          firstHitClaimed = true;
          f2.superMeter = Math.min(100, f2.superMeter + 5);
          spawnEffect('FIRST HIT!', f2.x, f2.y - 160, '#f43f5e', false);
        }
        if (f2.comboCount >= 3) {
          setTicker(`CROWD GOES WILD! ${f2.char.name} chains ${f2.comboCount} hits!`);
        } else if (atk2.word === 'SUPER!!') {
          setTicker(`SHAKTI SURGE! ${f2.char.name} connects with ${f2.char.specialName}!!`);
        }
      }
    }
  }

  const dist = Math.abs(f1.x - f2.x);
  if (dist < 48) {
    const push = (48 - dist) / 2;
    if (f1.x <= f2.x) {
      f1.x -= push;
      f2.x += push;
    } else {
      f1.x += push;
      f2.x -= push;
    }
  }
}

function endRound(winner) {
  phase = 'roundOver';
  if (winner === f1) {
    f1.roundsWon++;
    f1.state = 'victory';
    const isPerfect = f1.health === f1.maxHealth;
    const bonus = isPerfect ? 30 : 10;
    addCoins(bonus);
    showBanner(isPerfect ? 'PERFECT!' : 'K.O.!', `${f1.char.name} takes the round! (+${bonus} Coins)`, 1800);
    setTicker(`BREAKING: ${f1.char.name} flattens ${f2.char.name} in ${STAGES[selectedStageId].name}!`);
  } else if (winner === f2) {
    f2.roundsWon++;
    f2.state = 'victory';
    const isPerfect = f2.health === f2.maxHealth;
    showBanner(isPerfect ? 'PERFECT!' : 'K.O.!', `${f2.char.name} takes the round!`, 1800);
    setTicker(`BREAKING: ${f2.char.name} knocks out ${f1.char.name} to thunderous applause!`);
  } else {
    showBanner('DRAW!', 'Double K.O. / Time Up!', 1800);
  }
  sfx.ko();

  setTimeout(() => {
    if (f1.roundsWon >= 2 || f2.roundsWon >= 2) {
      const champ = f1.roundsWon >= 2 ? f1 : f2;
      phase = 'matchOver';
      sfx.victory();
      totalMatches++;
      if (champ === f1) totalWins++;
      localStorage.setItem('cartoonClashMatches', String(totalMatches));
      localStorage.setItem('cartoonClashWins', String(totalWins));
      if (gameMode === 'arcade' && champ === f1 && ladderStageIdx < 2) {
        addCoins(30);
        victoryTitle.textContent = `${champ.char.name.toUpperCase()} ADVANCES!`;
        btnNextLadder.classList.remove('hidden');
      } else if (gameMode === 'arcade' && champ === f1 && ladderStageIdx === 2) {
        addCoins(60);
        victoryTitle.textContent = `GRAND CHAMPION: ${champ.char.name.toUpperCase()}!`;
        btnNextLadder.classList.add('hidden');
      } else {
        if (champ === f1) addCoins(30);
        victoryTitle.textContent = `${champ.char.name.toUpperCase()} WINS!`;
        btnNextLadder.classList.add('hidden');
      }
      victoryQuote.textContent = `${champ.char.quote}  •  Wins: ${totalWins}/${totalMatches}  •  Best Combo: ${bestCombo}x`;
      victoryOverlay.classList.remove('hidden');
    } else {
      roundNum++;
      startRound();
    }
  }, 2100);
}

function updateHUD() {
  const p1Pct = Math.max(0, (f1.health / f1.maxHealth) * 100);
  const p2Pct = Math.max(0, (f2.health / f2.maxHealth) * 100);
  p1HealthEl.style.width = `${p1Pct}%`;
  p2HealthEl.style.width = `${p2Pct}%`;
  p1HealthEl.classList.toggle('low-hp', p1Pct > 0 && p1Pct <= 25);
  p2HealthEl.classList.toggle('low-hp', p2Pct > 0 && p2Pct <= 25);
  p1LagEl.style.width = `${p1Pct}%`;
  p2LagEl.style.width = `${p2Pct}%`;

  p1SuperEl.style.width = `${f1.superMeter}%`;
  p2SuperEl.style.width = `${f2.superMeter}%`;
  p1SuperEl.parentElement.classList.toggle('super-ready', f1.superMeter >= 50);
  p2SuperEl.parentElement.classList.toggle('super-ready', f2.superMeter >= 50);
  timerBox.textContent = String(roundTimer).padStart(2, '0');
  timerBox.classList.toggle('urgent', roundTimer <= 15 && phase === 'fighting');

  if (f1.comboCount >= 2) {
    p1ComboEl.textContent = `${f1.comboCount} HIT COMBO!`;
    p1ComboEl.classList.remove('hidden');
  } else {
    p1ComboEl.classList.add('hidden');
  }

  if (f2.comboCount >= 2) {
    p2ComboEl.textContent = `${f2.comboCount} HIT COMBO!`;
    p2ComboEl.classList.remove('hidden');
  } else {
    p2ComboEl.classList.add('hidden');
  }

  [...p1RoundsEl.children].forEach((dot, i) => dot.classList.toggle('won', i < f1.roundsWon));
  [...p2RoundsEl.children].forEach((dot, i) => dot.classList.toggle('won', i < f2.roundsWon));
  updateBoostButtonState();
}

function loop(now) {
  const t = now / 1000;
  const stage = STAGES[selectedStageId] || STAGES.dholakpur_palace;

  ctx.save();
  if (shakeAmount > 0.2) {
    ctx.translate((Math.random() - 0.5) * shakeAmount, (Math.random() - 0.5) * shakeAmount);
    shakeAmount *= 0.82;
  }

  stage.render(ctx, canvas.width, canvas.height, t);
  renderStageAtmosphere(ctx, canvas.width, canvas.height, t, themeMode);

  if (phase !== 'select' && phase !== 'landing' && f1 && f2) {
    if (phase === 'fighting') {
      if (hitstopFrames > 0) {
        hitstopFrames--;
      } else {
        if (now - lastSecTick >= 1000) {
          lastSecTick = now;
          roundTimer = Math.max(0, roundTimer - 1);
          if (roundTimer === 0) {
            endRound(f1.health > f2.health ? f1 : f2.health > f1.health ? f2 : null);
          }
        }
        if (now - lastTickerSwap > 6500) {
          const msg = AMBIENT_HEADLINES[Math.floor(Math.random() * AMBIENT_HEADLINES.length)];
          setTicker(msg);
        }

        // Spawn mid-match Arena Power-Up every ~11 seconds
        if (now >= nextPickupAt && pickups.length < 2) {
          nextPickupAt = now + 11000;
          const types = [
            { kind: 'heal', label: 'LADOO +20HP', color: '#facc15' },
            { kind: 'super', label: 'SHAKTI +35%', color: '#38bdf8' },
            { kind: 'boost', label: '1.5x POWER!', color: '#f97316' }
          ];
          const pick = types[Math.floor(Math.random() * types.length)];
          pickups.push({
            ...pick,
            x: 240 + Math.random() * 620,
            y: stage.groundY - 26
          });
          setTicker(`ARENA DROP: A ${pick.label} power-up appeared in the ring!`);
        }

        // Check pickup collection
        for (let i = pickups.length - 1; i >= 0; i--) {
          const p = pickups[i];
          const collector = [f1, f2].find((f) => Math.abs(f.x - p.x) < 42 && Math.abs(f.y - stage.groundY) < 60);
          if (collector) {
            if (p.kind === 'heal') collector.health = Math.min(collector.maxHealth, collector.health + 20);
            else if (p.kind === 'super') collector.superMeter = Math.min(100, collector.superMeter + 35);
            else if (p.kind === 'boost') collector.boostTimer = 360;
            sfx.powerup();
            spawnEffect(p.label, collector.x, collector.y - 135, p.color, false);
            pickups.splice(i, 1);
          }
        }

        f1.update(getP1Input(), f2, spawnEffect);
        f2.update(getP2Input(), f1, spawnEffect);
        checkCombat();

        if (f1.health <= 0 && f2.health <= 0) endRound(null);
        else if (f1.health <= 0) endRound(f2);
        else if (f2.health <= 0) endRound(f1);
      }
    }

    f1.draw(ctx, t);
    f2.draw(ctx, t);

    // Draw Arena Power-Up Pickups
    pickups.forEach((p) => {
      const bob = Math.sin(t * 6) * 5;
      ctx.save();
      ctx.translate(p.x, p.y + bob);
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 3;
      ctx.strokeText(p.label, 0, -22);
      ctx.fillText(p.label, 0, -22);
      ctx.restore();
    });

    for (let i = effects.length - 1; i >= 0; i--) {
      const ef = effects[i];
      ef.y += ef.vy;
      ef.life--;
      const alpha = ef.life / ef.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 5;
      ctx.strokeText(ef.word, ef.x, ef.y);
      ctx.fillStyle = ef.color;
      ctx.fillText(ef.word, ef.x, ef.y);
      ctx.restore();
      if (ef.life <= 0) effects.splice(i, 1);
    }

    updateHUD();
  }

  ctx.restore();
  keysJustPressed.clear();
  touchJustPressed.clear();
  requestAnimationFrame(loop);
}

initRealisticIcons();
applyThemeMode();
initSelectUI();
syncCoinsUI();
requestAnimationFrame(loop);
