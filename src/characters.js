// Cartoon Character Roster with Real Cartoon Sprites, Smart Chroma-Keying & Combat Animations

function loadChromaSprite(src) {
  const sprite = { ready: false, canvas: null, width: 0, height: 0, rawImg: new Image() };
  sprite.rawImg.onload = () => {
    const img = sprite.rawImg;
    if (src.endsWith('.svg')) {
      sprite.canvas = img;
      sprite.width = img.naturalWidth || 240;
      sprite.height = img.naturalHeight || 300;
      sprite.ready = true;
      return;
    }
    const w = img.naturalWidth;
    const h = img.naturalHeight;

    const work = document.createElement('canvas');
    work.width = w;
    work.height = h;
    const wctx = work.getContext('2d', { willReadFrequently: true });
    wctx.drawImage(img, 0, 0);

    const imgData = wctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // Sample top-left pixel as background reference
    const bgR = data[0];
    const bgG = data[1];
    const bgB = data[2];

    const isBgPixel = (idx) => {
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      // Close to sampled corner color
      const dist = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
      if (dist < 135) return true;
      // Strong neon-green chroma key (handles JPEG compression fringes)
      if (g > 130 && g > r * 1.28 && g > b * 1.28) return true;
      return false;
    };

    // Edge-connected BFS flood-fill so interior colors are never accidentally erased
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const pushIfBg = (x, y) => {
      const p = y * w + x;
      if (visited[p]) return;
      if (isBgPixel(p * 4)) {
        visited[p] = 1;
        queue[tail++] = p;
      }
    };

    for (let x = 0; x < w; x++) {
      pushIfBg(x, 0);
      pushIfBg(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      pushIfBg(0, y);
      pushIfBg(w - 1, y);
    }

    while (head < tail) {
      const p = queue[head++];
      data[p * 4 + 3] = 0;
      const x = p % w;
      const y = (p - x) / w;
      if (x > 0) pushIfBg(x - 1, y);
      if (x < w - 1) pushIfBg(x + 1, y);
      if (y > 0) pushIfBg(x, y - 1);
      if (y < h - 1) pushIfBg(x, y + 1);
    }

    // De-fringe green spill on edge pixels adjacent to transparent pixels
    for (let i = 0; i < w * h; i++) {
      const idx = i * 4;
      if (data[idx + 3] > 0) {
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        if (g > r * 1.15 && g > b * 1.15 && g > 110) {
          data[idx + 1] = Math.min(g, Math.max(r, b));
        }
      }
    }

    wctx.putImageData(imgData, 0, 0);

    // Compute tight bounding box of visible character pixels
    let minX = w, minY = h, maxX = 0, maxY = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX > minX && maxY > minY) {
      const cw = maxX - minX + 1;
      const ch = maxY - minY + 1;
      const cropped = document.createElement('canvas');
      cropped.width = cw;
      cropped.height = ch;
      cropped.getContext('2d').drawImage(work, minX, minY, cw, ch, 0, 0, cw, ch);
      sprite.canvas = cropped;
      sprite.dataUrl = cropped.toDataURL('image/png');
      sprite.width = cw;
      sprite.height = ch;
      sprite.ready = true;
    }
  };
  sprite.rawImg.src = src;
  return sprite;
}

function drawCharacterSprite(ctx, sprite, state, t, targetHeight, auraColor) {
  if (!sprite.ready) return;

  const aspect = sprite.width / sprite.height;
  const drawH = targetHeight;
  const drawW = drawH * aspect;

  let offsetX = 0;
  let offsetY = 0;
  let scaleX = 1;
  let scaleY = 1;
  let rot = 0;

  if (state === 'idle') {
    const breath = Math.sin(t * 5) * 0.025;
    scaleY = 1 + breath;
    scaleX = 1 - breath * 0.6;
  } else if (state === 'walk') {
    offsetY = -Math.abs(Math.sin(t * 14)) * 10;
    rot = Math.sin(t * 14) * 0.06;
  } else if (state === 'jump') {
    scaleY = 1.07;
    scaleX = 0.94;
    rot = -0.06;
  } else if (state === 'crouch' || state === 'block') {
    scaleY = 0.84;
    scaleX = 1.08;
  } else if (state === 'light') {
    offsetX = 24;
    rot = 0.12;
    scaleX = 1.08;
  } else if (state === 'heavy') {
    offsetX = 34;
    rot = 0.18;
    scaleX = 1.14;
    scaleY = 0.96;
  } else if (state === 'sweep') {
    offsetX = 28;
    offsetY = 12;
    rot = 0.35;
    scaleY = 0.78;
    scaleX = 1.18;
  } else if (state === 'grab') {
    offsetX = 30;
    rot = 0.14;
    scaleX = 1.12;
  } else if (state === 'special') {
    offsetX = 40;
    scaleX = 1.16 + Math.sin(t * 30) * 0.04;
    scaleY = 1.06;
    rot = 0.1;
  } else if (state === 'hit') {
    offsetX = -14;
    rot = -0.22;
  } else if (state === 'ko') {
    offsetY = -20;
    rot = -Math.PI / 2;
  } else if (state === 'victory') {
    offsetY = -Math.abs(Math.sin(t * 8)) * 16;
    scaleY = 1.04;
  }

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.rotate(rot);
  ctx.scale(scaleX, scaleY);

  // Super aura behind character during special
  if (state === 'special') {
    ctx.save();
    ctx.shadowColor = auraColor;
    ctx.shadowBlur = 28;
    ctx.fillStyle = auraColor;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(0, -drawH * 0.5, drawW * 0.6, drawH * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Hit flash tint
  if (state === 'hit') {
    ctx.filter = 'brightness(1.45) saturate(1.4)';
  }

  ctx.drawImage(sprite.canvas, -drawW / 2, -drawH, drawW, drawH);

  // Motion slash arc on attacks
  if (state === 'light' || state === 'heavy' || state === 'special') {
    ctx.strokeStyle = state === 'special' ? auraColor : '#ffffff';
    ctx.lineWidth = state === 'special' ? 7 : 4;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.arc(drawW * 0.35, -drawH * 0.55, state === 'special' ? 52 : 34, -0.9, 0.9);
    ctx.stroke();
  }

  // Dizzy stars on KO
  if (state === 'ko') {
    ctx.fillStyle = '#facc15';
    for (let s = 0; s < 3; s++) {
      const sx = Math.cos(t * 7 + s * 2.1) * 28;
      const sy = -drawH - 12 + Math.sin(t * 7 + s * 2.1) * 8;
      ctx.beginPath();
      ctx.arc(sx, sy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export const CHARACTERS = [
  {
    id: 'bheem',
    name: 'Chhota Bheem',
    shortName: 'BHEEM',
    world: 'Dholakpur Palace',
    homeStage: 'dholakpur_palace',
    specialName: 'Ladoo Power Smash',
    quote: '"Dholakpur ki shaan — Ladoo Power!"',
    avatarBg: '#f97316',
    spriteSrc: 'assets/chars/bheem.jpg',
    sprite: loadChromaSprite('assets/chars/bheem.jpg'),
    targetHeight: 162,
    auraColor: '#facc15',
    stats: { speed: 6.2, jump: 15.5, power: 1.08, weight: 1.0 },
    draw(ctx, state, t) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor);
    }
  },
  {
    id: 'kalia',
    name: 'Kalia',
    shortName: 'KALIA',
    world: 'Dholakpur Akhada',
    homeStage: 'dholakpur_akhada',
    specialName: 'Gada Earthquake',
    quote: '"Akhade ka asli pehlwan kaun?!"',
    avatarBg: '#dc2626',
    spriteSrc: 'assets/chars/kalia.jpg',
    sprite: loadChromaSprite('assets/chars/kalia.jpg'),
    targetHeight: 176,
    auraColor: '#ef4444',
    stats: { speed: 4.9, jump: 14.0, power: 1.24, weight: 1.25 },
    draw(ctx, state, t) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor);
    }
  },
  {
    id: 'motu',
    name: 'Motu',
    shortName: 'MOTU',
    world: 'Furfuri Nagar',
    homeStage: 'furfuri_nagar',
    specialName: 'Samosa Spin Tornado',
    quote: '"Khaali pet dimaag ki batti nahi jalti!"',
    avatarBg: '#e11d48',
    spriteSrc: 'assets/chars/motu.jpg',
    sprite: loadChromaSprite('assets/chars/motu.jpg'),
    targetHeight: 174,
    auraColor: '#fb923c',
    stats: { speed: 5.1, jump: 14.2, power: 1.18, weight: 1.2 },
    draw(ctx, state, t) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor);
    }
  },
  {
    id: 'oggy',
    name: 'Oggy',
    shortName: 'OGGY',
    world: "Oggy's House",
    homeStage: 'oggy_house',
    specialName: 'Swatter Barrage',
    quote: '"Meow! Stay out of my kitchen!"',
    avatarBg: '#3b82f6',
    spriteSrc: 'assets/chars/oggy.jpg',
    sprite: loadChromaSprite('assets/chars/oggy.jpg'),
    targetHeight: 172,
    auraColor: '#38bdf8',
    stats: { speed: 6.6, jump: 16.0, power: 0.98, weight: 0.92 },
    draw(ctx, state, t) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor);
    }
  },
  {
    id: 'tom',
    name: 'Tom',
    shortName: 'TOM',
    world: 'Classic Living Room',
    homeStage: 'living_room',
    specialName: 'Anvil Drop Bonk',
    quote: '"Classic slapstick never goes out of style!"',
    avatarBg: '#64748b',
    spriteSrc: 'assets/chars/tom.jpg',
    sprite: loadChromaSprite('assets/chars/tom.jpg'),
    targetHeight: 172,
    auraColor: '#a855f7',
    stats: { speed: 6.3, jump: 15.6, power: 1.04, weight: 0.96 },
    draw(ctx, state, t) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor);
    }
  },
  {
    id: 'shinchan',
    name: 'Shinchan',
    shortName: 'SHINCHAN',
    world: 'Kasukabe Street',
    homeStage: 'kasukabe',
    specialName: 'Action Kamen Beam',
    quote: '"Action Beeeeam! Hehe!"',
    avatarBg: '#facc15',
    spriteSrc: 'assets/chars/shinchan.jpg',
    sprite: loadChromaSprite('assets/chars/shinchan.jpg'),
    targetHeight: 146,
    auraColor: '#facc15',
    stats: { speed: 6.9, jump: 16.2, power: 0.96, weight: 0.85 },
    draw(ctx, state, t) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor);
    }
  },
  {
    id: 'dholu_bholu',
    name: 'Dholu-Bholu',
    shortName: 'DHOLU-BHOLU',
    world: 'Dholakpur Akhada',
    homeStage: 'dholakpur_akhada',
    specialName: 'Twin Tackle Smash',
    quote: '"Double trouble from Dholakpur!"',
    avatarBg: '#16a34a',
    spriteSrc: 'assets/chars/dholu_bholu.jpg',
    sprite: loadChromaSprite('assets/chars/dholu_bholu.jpg'),
    targetHeight: 160,
    auraColor: '#4ade80',
    stats: { speed: 5.8, jump: 14.8, power: 1.06, weight: 1.08 },
    draw(ctx, state, t) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor);
    }
  },
  {
    id: 'mr_bean',
    name: 'Mr. Bean',
    shortName: 'MR. BEAN',
    world: 'London Street',
    homeStage: 'london_street',
    specialName: 'Teddy Tornado',
    quote: '"Teddy says... goodnight!"',
    avatarBg: '#84cc16',
    spriteSrc: 'assets/chars/mr_bean.jpg',
    sprite: loadChromaSprite('assets/chars/mr_bean.jpg'),
    targetHeight: 174,
    auraColor: '#a3e635',
    stats: { speed: 6.1, jump: 15.8, power: 1.02, weight: 0.94 },
    draw(ctx, state, t) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor);
    }
  },
  {
    id: 'doraemon',
    name: 'Doraemon',
    shortName: 'DORAEMON',
    world: 'Tokyo Park',
    homeStage: 'tokyo_park',
    specialName: '4D Air Cannon',
    quote: '"Gadget power from the 22nd century!"',
    avatarBg: '#0ea5e9',
    spriteSrc: 'assets/chars/doraemon.jpg',
    sprite: loadChromaSprite('assets/chars/doraemon.jpg'),
    targetHeight: 158,
    auraColor: '#38bdf8',
    stats: { speed: 6.0, jump: 15.2, power: 1.12, weight: 1.05 },
    draw(ctx, state, t) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor);
    }
  },
  {
    id: 'patlu',
    name: 'Patlu',
    shortName: 'PATLU',
    world: 'Furfuri Nagar',
    homeStage: 'furfuri_nagar',
    specialName: 'Genius Idea Blast',
    quote: '"Aaj toh dimaag ki batti jal gayi!"',
    avatarBg: '#eab308',
    spriteSrc: 'assets/chars/patlu.jpg',
    sprite: loadChromaSprite('assets/chars/patlu.jpg'),
    targetHeight: 174,
    auraColor: '#fde047',
    stats: { speed: 6.5, jump: 15.6, power: 1.0, weight: 0.88 },
    draw(ctx, state, t) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor);
    }
  },
  {
    id: 'chutki',
    name: 'Chutki',
    shortName: 'CHUTKI',
    world: 'Dholakpur Palace',
    homeStage: 'dholakpur_palace',
    specialName: 'Ladoo Whirlwind',
    quote: '"Girls of Dholakpur never back down!"',
    avatarBg: '#ec4899',
    spriteSrc: 'assets/chars/chutki.jpg',
    sprite: loadChromaSprite('assets/chars/chutki.jpg'),
    targetHeight: 156,
    auraColor: '#f472b6',
    stats: { speed: 6.7, jump: 16.1, power: 1.02, weight: 0.86 },
    draw(ctx, state, t) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor);
    }
  },
  {
    id: 'jerry',
    name: 'Jerry',
    shortName: 'JERRY',
    world: 'Classic Living Room',
    homeStage: 'living_room',
    specialName: 'Cheese Trap Mallet',
    quote: '"Too fast for any cat!"',
    avatarBg: '#d97706',
    spriteSrc: 'assets/chars/jerry.jpg',
    sprite: loadChromaSprite('assets/chars/jerry.jpg'),
    targetHeight: 142,
    auraColor: '#fbbf24',
    stats: { speed: 7.1, jump: 16.5, power: 0.95, weight: 0.8 },
    draw(ctx, state, t) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor);
    }
  }
];
