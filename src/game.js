// Main Game Engine, UI Controller, Round Manager & Comic FX
import { CHARACTERS } from './characters.js';
import { STAGES } from './stages.js';
import { Fighter } from './fighter.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// DOM Elements
const selectScreen = document.getElementById('select-screen');
const hudEl = document.getElementById('hud');
const bannerOverlay = document.getElementById('banner-overlay');
const bannerText = document.getElementById('banner-text');
const bannerSub = document.getElementById('banner-sub');
const victoryOverlay = document.getElementById('victory-overlay');
const victoryTitle = document.getElementById('victory-title');
const victoryQuote = document.getElementById('victory-quote');
const controlsModal = document.getElementById('controls-modal');

const btnSound = document.getElementById('btn-sound');
const btnControls = document.getElementById('btn-controls');
const btnCloseControls = document.getElementById('btn-close-controls');
const btnMenu = document.getElementById('btn-menu');
const btnFight = document.getElementById('btn-fight');
const btnRematch = document.getElementById('btn-rematch');
const btnCharSelect = document.getElementById('btn-char-select');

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
let phase = 'select'; // select | intro | fighting | roundOver | matchOver
let roundNum = 1;
let roundTimer = 99;
let lastSecTick = 0;
let hitstopFrames = 0;
let shakeAmount = 0;
let bannerTimeout = null;

let f1 = null;
let f2 = null;
const effects = []; // Comic text & particles

// Keyboard tracking
const keysDown = new Set();
const keysJustPressed = new Set();

window.addEventListener('keydown', (e) => {
  const code = e.code;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
    e.preventDefault();
  }
  if (!keysDown.has(code)) {
    keysJustPressed.add(code);
  }
  keysDown.add(code);
});

window.addEventListener('keyup', (e) => {
  keysDown.delete(e.code);
});

function getP1Input() {
  return {
    left: keysDown.has('KeyA'),
    right: keysDown.has('KeyD'),
    up: keysJustPressed.has('KeyW'),
    down: keysDown.has('KeyS'),
    light: keysJustPressed.has('KeyF'),
    heavy: keysJustPressed.has('KeyG'),
    special: keysJustPressed.has('KeyH'),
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
      <div class="tile-avatar" style="background:${char.avatarBg}; overflow:hidden;">
        <img src="${char.spriteSrc}" alt="${char.name}" style="width:100%;height:100%;object-fit:cover;" />
      </div>
      <div class="tile-name">${char.name}</div>
      <div class="tile-world">${char.world}</div>
    `;
    tile.addEventListener('click', () => {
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
    selectedStageId = stageSelect.value;
  });

  p1Card.addEventListener('click', () => {
    activePickSlot = 1;
    refreshSelectUI();
  });

  p2Card.addEventListener('click', () => {
    activePickSlot = 2;
    refreshSelectUI();
  });

  // Re-render previews once chroma sprites finish loading
  const waitSprites = setInterval(() => {
    if (CHARACTERS.every((c) => c.sprite.ready)) {
      clearInterval(waitSprites);
    }
    if (phase === 'select') refreshSelectUI();
  }, 250);

  refreshSelectUI();
}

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
  renderMiniPreview('p1-preview-art', c1);

  document.getElementById('p2-preview-name').textContent = c2.name;
  document.getElementById('p2-preview-world').textContent = c2.world;
  document.getElementById('p2-preview-special').textContent = `Special: ${c2.specialName}`;
  renderMiniPreview('p2-preview-art', c2);

  p1Card.classList.toggle('picking', activePickSlot === 1);
  p2Card.classList.toggle('picking', activePickSlot === 2);

  p2BadgeLabel.textContent = gameMode === '1p' ? 'CPU' : 'P2';
  difficultyGroup.style.display = gameMode === '1p' ? 'flex' : 'none';
}

// Mode & Difficulty pills
document.querySelectorAll('[data-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    gameMode = btn.dataset.mode;
    document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b === btn));
    refreshSelectUI();
  });
});

document.querySelectorAll('[data-diff]').forEach((btn) => {
  btn.addEventListener('click', () => {
    cpuDifficulty = btn.dataset.diff;
    document.querySelectorAll('[data-diff]').forEach((b) => b.classList.toggle('active', b === btn));
  });
});

btnSound.addEventListener('click', () => {
  const on = sfx.toggle();
  btnSound.textContent = on ? '🔊 Sound ON' : '🔇 Sound OFF';
});

btnControls.addEventListener('click', () => controlsModal.classList.remove('hidden'));
btnCloseControls.addEventListener('click', () => controlsModal.classList.add('hidden'));

btnMenu.addEventListener('click', returnToSelect);
btnCharSelect.addEventListener('click', returnToSelect);
btnFight.addEventListener('click', startMatch);
btnRematch.addEventListener('click', startMatch);

function returnToSelect() {
  phase = 'select';
  selectScreen.classList.remove('hidden');
  hudEl.classList.add('hidden');
  victoryOverlay.classList.add('hidden');
  bannerOverlay.classList.add('hidden');
  btnMenu.classList.add('hidden');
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

function startMatch() {
  const stage = STAGES[selectedStageId] || STAGES.dholakpur_palace;
  const c1 = CHARACTERS[p1CharIdx];
  const c2 = CHARACTERS[p2CharIdx];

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
    isAI: gameMode === '1p',
    difficulty: cpuDifficulty
  });

  roundNum = 1;
  p1NameEl.textContent = c1.name.toUpperCase();
  p2NameEl.textContent = (gameMode === '1p' ? `${c2.name} (CPU)` : c2.name).toUpperCase();
  stageTag.textContent = stage.name.toUpperCase();

  selectScreen.classList.add('hidden');
  victoryOverlay.classList.add('hidden');
  hudEl.classList.remove('hidden');
  btnMenu.classList.remove('hidden');

  startRound();
}

function startRound() {
  f1.resetForRound(280, 1);
  f2.resetForRound(820, -1);
  roundTimer = 99;
  lastSecTick = performance.now();
  effects.length = 0;
  phase = 'intro';
  sfx.roundStart();

  const label = roundNum === 3 ? 'FINAL ROUND' : `ROUND ${roundNum}`;
  showBanner(label, STAGES[selectedStageId].name, 1100);
  setTimeout(() => {
    if (phase === 'intro') {
      showBanner('FIGHT!', '', 700);
      phase = 'fighting';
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
    life: 28,
    maxLife: 28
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
  // P1 hitting P2
  if (!f1.hitRegistered) {
    const atk1 = f1.getAttackBox();
    if (atk1 && rectsOverlap(atk1, f2.getHurtBox())) {
      f1.hitRegistered = true;
      f1.superMeter = Math.min(100, f1.superMeter + 12);
      f2.takeHit(atk1, f1.facing, spawnEffect);
    }
  }
  // P2 hitting P1
  if (!f2.hitRegistered) {
    const atk2 = f2.getAttackBox();
    if (atk2 && rectsOverlap(atk2, f1.getHurtBox())) {
      f2.hitRegistered = true;
      f2.superMeter = Math.min(100, f2.superMeter + 12);
      f1.takeHit(atk2, f2.facing, spawnEffect);
    }
  }

  // Push apart if overlapping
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
    showBanner('K.O.!', `${f1.char.name} takes the round!`, 1800);
  } else if (winner === f2) {
    f2.roundsWon++;
    f2.state = 'victory';
    showBanner('K.O.!', `${f2.char.name} takes the round!`, 1800);
  } else {
    showBanner('TIME UP!', 'Draw Round!', 1800);
  }
  sfx.ko();

  setTimeout(() => {
    if (f1.roundsWon >= 2 || f2.roundsWon >= 2) {
      const champ = f1.roundsWon >= 2 ? f1 : f2;
      phase = 'matchOver';
      sfx.victory();
      victoryTitle.textContent = `${champ.char.name.toUpperCase()} WINS!`;
      victoryQuote.textContent = champ.char.quote;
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
  p1LagEl.style.width = `${p1Pct}%`;
  p2LagEl.style.width = `${p2Pct}%`;

  p1SuperEl.style.width = `${f1.superMeter}%`;
  p2SuperEl.style.width = `${f2.superMeter}%`;
  timerBox.textContent = String(roundTimer).padStart(2, '0');

  [...p1RoundsEl.children].forEach((dot, i) => dot.classList.toggle('won', i < f1.roundsWon));
  [...p2RoundsEl.children].forEach((dot, i) => dot.classList.toggle('won', i < f2.roundsWon));
}

function loop(now) {
  const t = now / 1000;
  const stage = STAGES[selectedStageId] || STAGES.dholakpur_palace;

  ctx.save();
  if (shakeAmount > 0.2) {
    ctx.translate((Math.random() - 0.5) * shakeAmount, (Math.random() - 0.5) * shakeAmount);
    shakeAmount *= 0.82;
  }

  // Render Stage
  stage.render(ctx, canvas.width, canvas.height, t);

  if (phase !== 'select' && f1 && f2) {
    if (hitstopFrames > 0) {
      hitstopFrames--;
    } else if (phase === 'fighting') {
      if (now - lastSecTick >= 1000) {
        lastSecTick = now;
        roundTimer = Math.max(0, roundTimer - 1);
        if (roundTimer === 0) {
          endRound(f1.health > f2.health ? f1 : f2.health > f1.health ? f2 : null);
        }
      }

      f1.update(getP1Input(), f2, spawnEffect);
      f2.update(getP2Input(), f1, spawnEffect);
      checkCombat();

      if (f1.health <= 0) endRound(f2);
      else if (f2.health <= 0) endRound(f1);
    }

    f1.draw(ctx, t);
    f2.draw(ctx, t);

    // Draw Comic Impact Words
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
  requestAnimationFrame(loop);
}

initSelectUI();
requestAnimationFrame(loop);
