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
      window.dispatchEvent(new CustomEvent('cartoonSpriteReady', { detail: { sprite } }));
    }
  };
  sprite.rawImg.src = src;
  return sprite;
}

function easeOutCubic(x) {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
}

function attackCurve(timer, total, peakAt = 0.3) {
  const p = Math.max(0, Math.min(1, timer / total));
  if (p < peakAt) {
    // Wind-up anticipation (-0.25) -> explosive snap to 1.0
    const w = p / peakAt;
    return w < 0.45 ? -0.28 * (w / 0.45) : -0.28 + 1.28 * easeOutCubic((w - 0.45) / 0.55);
  }
  // Smooth follow-through back to 0
  return 1 - easeOutCubic((p - peakAt) / (1 - peakAt));
}

function drawSlicedPose(ctx, img, drawW, drawH, {
  lowerX = 0, lowerY = 0, lowerRot = 0, lowerSkew = 0,
  upperX = 0, upperY = 0, upperRot = 0, upperSkew = 0
}) {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const splitSrcY = Math.round(srcH * 0.56);
  const splitDrawY = -drawH * 0.44; // 0 is feet, -drawH is top of head

  // Lower body (legs & feet, anchored at ground)
  ctx.save();
  ctx.translate(lowerX, lowerY);
  ctx.rotate(lowerRot);
  ctx.transform(1, 0, lowerSkew, 1, 0, 0);
  ctx.drawImage(
    img,
    0, splitSrcY, srcW, srcH - splitSrcY,
    -drawW / 2, splitDrawY, drawW, -splitDrawY
  );
  ctx.restore();

  // Upper body (torso, arms, head — pivots independently at waist!)
  ctx.save();
  ctx.translate(upperX, splitDrawY + upperY);
  ctx.rotate(upperRot);
  ctx.transform(1, 0, upperSkew, 1, 0, 0);
  ctx.drawImage(
    img,
    0, 0, srcW, splitSrcY + Math.round(srcH * 0.05),
    -drawW / 2, -drawH - splitDrawY, drawW, drawH + splitDrawY + drawH * 0.05
  );
  ctx.restore();
}

function drawCharacterSprite(ctx, sprite, state, t, targetHeight, auraColor, stateTimer = 0, vy = 0) {
  if (!sprite.ready) return;

  const aspect = sprite.width / sprite.height;
  const drawH = targetHeight;
  const drawW = drawH * aspect;

  let lowerX = 0, lowerY = 0, lowerRot = 0, lowerSkew = 0;
  let upperX = 0, upperY = 0, upperRot = 0, upperSkew = 0;
  let scaleX = 1, scaleY = 1;
  let drawGhost = false;

  if (state === 'idle') {
    const breath = Math.sin(t * 4.5);
    upperY = breath * 2.5;
    upperSkew = breath * 0.025;
    scaleY = 1 + breath * 0.02;
    scaleX = 1 - breath * 0.015;
  } else if (state === 'walk') {
    const stride = Math.sin(t * 15);
    const bounce = Math.abs(Math.cos(t * 15));
    lowerY = -bounce * 6;
    lowerSkew = stride * 0.11;
    upperY = -bounce * 9;
    upperX = 4;
    upperSkew = -0.09 + stride * 0.04;
    upperRot = 0.05;
  } else if (state === 'jump') {
    const stretch = Math.max(-0.1, Math.min(0.14, -vy * 0.008));
    scaleY = 1 + stretch;
    scaleX = 1 - stretch * 0.6;
    upperRot = vy < 0 ? -0.08 : 0.08;
    lowerRot = vy < 0 ? 0.06 : -0.06;
  } else if (state === 'crouch' || state === 'block') {
    scaleY = 0.86;
    scaleX = 1.07;
    upperY = 8;
    upperSkew = 0.1;
  } else if (state === 'dash') {
    const c = attackCurve(stateTimer, 12, 0.35);
    upperX = 18 * c;
    upperSkew = -0.24 * c;
    lowerSkew = -0.14 * c;
    drawGhost = true;
  } else if (state === 'light') {
    const c = attackCurve(stateTimer, 14, 0.28);
    upperX = 28 * c;
    upperRot = 0.16 * c;
    upperSkew = -0.22 * c;
    lowerX = 6 * c;
    scaleX = 1 + 0.08 * Math.max(0, c);
  } else if (state === 'heavy') {
    const c = attackCurve(stateTimer, 22, 0.32);
    upperX = 38 * c;
    upperY = -6 * Math.max(0, c);
    upperRot = 0.24 * c;
    upperSkew = -0.28 * c;
    lowerX = 12 * c;
    lowerRot = -0.08 * c;
    scaleX = 1 + 0.12 * Math.max(0, c);
    drawGhost = c > 0.45;
  } else if (state === 'sweep') {
    const c = attackCurve(stateTimer, 22, 0.3);
    lowerX = 26 * c;
    lowerRot = 0.32 * c;
    upperX = -8 * c;
    upperY = 18 * Math.max(0, c);
    upperRot = -0.22 * c;
    scaleY = 1 - 0.18 * Math.max(0, c);
  } else if (state === 'grab') {
    const c = attackCurve(stateTimer, 22, 0.3);
    upperX = 34 * c;
    upperRot = 0.18 * c;
    upperSkew = -0.2 * c;
    lowerX = 10 * c;
  } else if (state === 'special') {
    const c = attackCurve(stateTimer, 30, 0.28);
    upperX = 46 * c;
    upperY = -10 * Math.max(0, c);
    upperRot = 0.2 * c;
    upperSkew = -0.3 * c;
    lowerX = 16 * c;
    scaleX = 1 + 0.15 * Math.max(0, c);
    scaleY = 1 + 0.05 * Math.max(0, c);
    drawGhost = true;
  } else if (state === 'hit') {
    const c = 1 - easeOutCubic(stateTimer / 18);
    upperX = -20 * c;
    upperRot = -0.28 * c;
    upperSkew = 0.22 * c;
    lowerX = -8 * c;
  } else if (state === 'ko') {
    const fall = easeOutCubic(stateTimer / 22);
    lowerY = -18 * fall;
    upperY = -18 * fall;
    lowerRot = (-Math.PI / 2) * fall;
    upperRot = (-Math.PI / 2) * fall;
  } else if (state === 'victory') {
    const jump = Math.abs(Math.sin(t * 7));
    lowerY = -jump * 16;
    upperY = -jump * 20;
    upperSkew = Math.sin(t * 7) * 0.06;
  }

  ctx.save();
  ctx.scale(scaleX, scaleY);

  // Super aura behind character during special
  if (state === 'special') {
    ctx.save();
    ctx.shadowColor = auraColor;
    ctx.shadowBlur = 28;
    ctx.fillStyle = auraColor;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(upperX * 0.5, -drawH * 0.5, drawW * 0.62, drawH * 0.54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Motion-blur afterimage ghost
  if (drawGhost) {
    ctx.save();
    ctx.globalAlpha = 0.26;
    ctx.translate(-18, 0);
    drawSlicedPose(ctx, sprite.canvas, drawW, drawH, {
      lowerX: lowerX * 0.5, lowerY, lowerRot, lowerSkew,
      upperX: upperX * 0.5, upperY, upperRot, upperSkew
    });
    ctx.restore();
  }

  // Hit flash tint
  if (state === 'hit' && stateTimer < 5) {
    ctx.filter = 'brightness(1.65) saturate(1.4)';
  }

  drawSlicedPose(ctx, sprite.canvas, drawW, drawH, {
    lowerX, lowerY, lowerRot, lowerSkew,
    upperX, upperY, upperRot, upperSkew
  });

  // Dynamic motion slash arc on attacks
  if (['light', 'heavy', 'sweep', 'special'].includes(state) && stateTimer >= 3 && stateTimer <= 16) {
    ctx.strokeStyle = state === 'special' ? auraColor : '#ffffff';
    ctx.lineWidth = state === 'special' ? 7 : 4;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(drawW * 0.35 + upperX * 0.5, -drawH * 0.55 + upperY, state === 'special' ? 54 : 36, -0.9, 0.9);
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
    boostItem: 'Golden Ladoo',
    quote: '"Dholakpur ki shaan — Ladoo Power!"',
    avatarBg: '#f97316',
    spriteSrc: 'assets/chars/bheem.jpg',
    sprite: loadChromaSprite('assets/chars/bheem.jpg'),
    targetHeight: 162,
    auraColor: '#facc15',
    stats: { speed: 6.2, jump: 15.5, power: 1.08, weight: 1.0 },
    draw(ctx, state, t, st, vy) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor, st, vy);
    }
  },
  {
    id: 'kalia',
    name: 'Kalia',
    shortName: 'KALIA',
    world: 'Dholakpur Akhada',
    homeStage: 'dholakpur_akhada',
    specialName: 'Gada Earthquake',
    boostItem: 'Akhada Gada Tonic',
    quote: '"Akhade ka asli pehlwan kaun?!"',
    avatarBg: '#dc2626',
    spriteSrc: 'assets/chars/kalia.jpg',
    sprite: loadChromaSprite('assets/chars/kalia.jpg'),
    targetHeight: 176,
    auraColor: '#ef4444',
    stats: { speed: 4.9, jump: 14.0, power: 1.24, weight: 1.25 },
    draw(ctx, state, t, st, vy) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor, st, vy);
    }
  },
  {
    id: 'motu',
    name: 'Motu',
    shortName: 'MOTU',
    world: 'Furfuri Nagar',
    homeStage: 'furfuri_nagar',
    specialName: 'Samosa Spin Tornado',
    boostItem: 'Hot Samosa Plate',
    quote: '"Khaali pet dimaag ki batti nahi jalti!"',
    avatarBg: '#e11d48',
    spriteSrc: 'assets/chars/motu.jpg',
    sprite: loadChromaSprite('assets/chars/motu.jpg'),
    targetHeight: 174,
    auraColor: '#fb923c',
    stats: { speed: 5.1, jump: 14.2, power: 1.18, weight: 1.2 },
    draw(ctx, state, t, st, vy) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor, st, vy);
    }
  },
  {
    id: 'oggy',
    name: 'Oggy',
    shortName: 'OGGY',
    world: "Oggy's House",
    homeStage: 'oggy_house',
    specialName: 'Swatter Barrage',
    boostItem: 'Super Flyswatter',
    quote: '"Meow! Stay out of my kitchen!"',
    avatarBg: '#3b82f6',
    spriteSrc: 'assets/chars/oggy.jpg',
    sprite: loadChromaSprite('assets/chars/oggy.jpg'),
    targetHeight: 172,
    auraColor: '#38bdf8',
    stats: { speed: 6.6, jump: 16.0, power: 0.98, weight: 0.92 },
    draw(ctx, state, t, st, vy) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor, st, vy);
    }
  },
  {
    id: 'tom',
    name: 'Tom',
    shortName: 'TOM',
    world: 'Classic Living Room',
    homeStage: 'living_room',
    specialName: 'Anvil Drop Bonk',
    boostItem: 'Giant Cartoon Mallet',
    quote: '"Classic slapstick never goes out of style!"',
    avatarBg: '#64748b',
    spriteSrc: 'assets/chars/tom.jpg',
    sprite: loadChromaSprite('assets/chars/tom.jpg'),
    targetHeight: 172,
    auraColor: '#a855f7',
    stats: { speed: 6.3, jump: 15.6, power: 1.04, weight: 0.96 },
    draw(ctx, state, t, st, vy) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor, st, vy);
    }
  },
  {
    id: 'shinchan',
    name: 'Shinchan',
    shortName: 'SHINCHAN',
    world: 'Kasukabe Street',
    homeStage: 'kasukabe',
    specialName: 'Action Kamen Beam',
    boostItem: 'Chocobi Box',
    quote: '"Action Beeeeam! Hehe!"',
    avatarBg: '#facc15',
    spriteSrc: 'assets/chars/shinchan.jpg',
    sprite: loadChromaSprite('assets/chars/shinchan.jpg'),
    targetHeight: 146,
    auraColor: '#facc15',
    stats: { speed: 6.9, jump: 16.2, power: 0.96, weight: 0.85 },
    draw(ctx, state, t, st, vy) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor, st, vy);
    }
  },
  {
    id: 'dholu_bholu',
    name: 'Dholu-Bholu',
    shortName: 'DHOLU-BHOLU',
    world: 'Dholakpur Akhada',
    homeStage: 'dholakpur_akhada',
    specialName: 'Twin Tackle Smash',
    boostItem: 'Twin Ladoo Share',
    quote: '"Double trouble from Dholakpur!"',
    avatarBg: '#16a34a',
    spriteSrc: 'assets/chars/dholu_bholu.jpg',
    sprite: loadChromaSprite('assets/chars/dholu_bholu.jpg'),
    targetHeight: 160,
    auraColor: '#4ade80',
    stats: { speed: 5.8, jump: 14.8, power: 1.06, weight: 1.08 },
    draw(ctx, state, t, st, vy) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor, st, vy);
    }
  },
  {
    id: 'mr_bean',
    name: 'Mr. Bean',
    shortName: 'MR. BEAN',
    world: 'London Street',
    homeStage: 'london_street',
    specialName: 'Teddy Tornado',
    boostItem: 'Teddy Bear Hug',
    quote: '"Teddy says... goodnight!"',
    avatarBg: '#84cc16',
    spriteSrc: 'assets/chars/mr_bean.jpg',
    sprite: loadChromaSprite('assets/chars/mr_bean.jpg'),
    targetHeight: 174,
    auraColor: '#a3e635',
    stats: { speed: 6.1, jump: 15.8, power: 1.02, weight: 0.94 },
    draw(ctx, state, t, st, vy) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor, st, vy);
    }
  },
  {
    id: 'doraemon',
    name: 'Doraemon',
    shortName: 'DORAEMON',
    world: 'Tokyo Park',
    homeStage: 'tokyo_park',
    specialName: '4D Air Cannon',
    boostItem: 'Dorayaki Fuel',
    quote: '"Gadget power from the 22nd century!"',
    avatarBg: '#0ea5e9',
    spriteSrc: 'assets/chars/doraemon.jpg',
    sprite: loadChromaSprite('assets/chars/doraemon.jpg'),
    targetHeight: 158,
    auraColor: '#38bdf8',
    stats: { speed: 6.0, jump: 15.2, power: 1.12, weight: 1.05 },
    draw(ctx, state, t, st, vy) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor, st, vy);
    }
  },
  {
    id: 'patlu',
    name: 'Patlu',
    shortName: 'PATLU',
    world: 'Furfuri Nagar',
    homeStage: 'furfuri_nagar',
    specialName: 'Genius Idea Blast',
    boostItem: 'Hot Chai & Samosa',
    quote: '"Aaj toh dimaag ki batti jal gayi!"',
    avatarBg: '#eab308',
    spriteSrc: 'assets/chars/patlu.jpg',
    sprite: loadChromaSprite('assets/chars/patlu.jpg'),
    targetHeight: 174,
    auraColor: '#fde047',
    stats: { speed: 6.5, jump: 15.6, power: 1.0, weight: 0.88 },
    draw(ctx, state, t, st, vy) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor, st, vy);
    }
  },
  {
    id: 'chutki',
    name: 'Chutki',
    shortName: 'CHUTKI',
    world: 'Dholakpur Palace',
    homeStage: 'dholakpur_palace',
    specialName: 'Ladoo Whirlwind',
    boostItem: 'Sweet Ladoo Power',
    quote: '"Girls of Dholakpur never back down!"',
    avatarBg: '#ec4899',
    spriteSrc: 'assets/chars/chutki.jpg',
    sprite: loadChromaSprite('assets/chars/chutki.jpg'),
    targetHeight: 156,
    auraColor: '#f472b6',
    stats: { speed: 6.7, jump: 16.1, power: 1.02, weight: 0.86 },
    draw(ctx, state, t, st, vy) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor, st, vy);
    }
  },
  {
    id: 'jerry',
    name: 'Jerry',
    shortName: 'JERRY',
    world: 'Classic Living Room',
    homeStage: 'living_room',
    specialName: 'Cheese Trap Mallet',
    boostItem: 'Mega Swiss Cheese',
    quote: '"Too fast for any cat!"',
    avatarBg: '#d97706',
    spriteSrc: 'assets/chars/jerry.jpg',
    sprite: loadChromaSprite('assets/chars/jerry.jpg'),
    targetHeight: 142,
    auraColor: '#fbbf24',
    stats: { speed: 7.1, jump: 16.5, power: 0.95, weight: 0.8 },
    draw(ctx, state, t, st, vy) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor, st, vy);
    }
  },
  {
    id: 'ben10',
    name: 'Ben 10',
    shortName: 'BEN 10',
    world: 'Bellwood City',
    homeStage: 'bellwood',
    specialName: 'Omnitrix Energy Blast',
    boostItem: 'Mr. Smoothy Cup',
    quote: '"It\'s hero time!"',
    avatarBg: '#22c55e',
    spriteSrc: 'assets/chars/ben10.jpg',
    sprite: loadChromaSprite('assets/chars/ben10.jpg'),
    targetHeight: 164,
    auraColor: '#4ade80',
    stats: { speed: 6.5, jump: 15.8, power: 1.12, weight: 0.96 },
    draw(ctx, state, t, st, vy) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor, st, vy);
    }
  },
  {
    id: 'hattori',
    name: 'Ninja Hattori',
    shortName: 'HATTORI',
    world: 'Iga Ninja Rooftops',
    homeStage: 'ninja_rooftops',
    specialName: 'Shuriken Whirlwind',
    boostItem: 'Ninja Rice Ball',
    quote: '"Ding-ding! True ninja speed!"',
    avatarBg: '#2563eb',
    spriteSrc: 'assets/chars/hattori.jpg',
    sprite: loadChromaSprite('assets/chars/hattori.jpg'),
    targetHeight: 158,
    auraColor: '#38bdf8',
    stats: { speed: 7.2, jump: 16.6, power: 1.04, weight: 0.88 },
    draw(ctx, state, t, st, vy) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor, st, vy);
    }
  },
  {
    id: 'perman',
    name: 'Perman',
    shortName: 'PERMAN',
    world: 'Tokyo Park',
    homeStage: 'tokyo_park',
    specialName: 'Super Sonic Punch',
    boostItem: 'Copy-Robot Badge',
    quote: '"Perman to the rescue!"',
    avatarBg: '#0ea5e9',
    spriteSrc: 'assets/chars/perman.jpg',
    sprite: loadChromaSprite('assets/chars/perman.jpg'),
    targetHeight: 160,
    auraColor: '#ef4444',
    stats: { speed: 6.8, jump: 16.4, power: 1.1, weight: 0.94 },
    draw(ctx, state, t, st, vy) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor, st, vy);
    }
  },
  {
    id: 'kris',
    name: 'Kris (Roll No. 21)',
    shortName: 'KRIS',
    world: 'Dholakpur Palace',
    homeStage: 'dholakpur_palace',
    specialName: 'Flute Wave Smash',
    boostItem: 'Magic Flute Tune',
    quote: '"Coolness wins every battle!"',
    avatarBg: '#f59e0b',
    spriteSrc: 'assets/chars/kris.jpg',
    sprite: loadChromaSprite('assets/chars/kris.jpg'),
    targetHeight: 162,
    auraColor: '#facc15',
    stats: { speed: 6.4, jump: 15.9, power: 1.08, weight: 0.95 },
    draw(ctx, state, t, st, vy) {
      drawCharacterSprite(ctx, this.sprite, state, t, this.targetHeight, this.auraColor, st, vy);
    }
  }
];
