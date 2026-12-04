// Canonical Cartoon World Stages using real painted cartoon backgrounds

function loadStageImage(src) {
  const img = new Image();
  img.src = src;
  return img;
}

function drawCoverImage(ctx, img, w, h) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const canvasRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = 0;
  let offsetY = 0;

  if (imgRatio > canvasRatio) {
    drawH = h;
    drawW = h * imgRatio;
    offsetX = (w - drawW) / 2;
  } else {
    drawW = w;
    drawH = w / imgRatio;
    offsetY = (h - drawH) / 2;
  }
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

export function renderStageAtmosphere(ctx, w, h, t, themeMode) {
  if (themeMode === 'dark') {
    ctx.fillStyle = 'rgba(6, 8, 18, 0.36)';
    ctx.fillRect(0, 0, w, h);
    return;
  }
  if (themeMode !== 'night') return;

  // Deep midnight-blue night overlay
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(4, 10, 36, 0.62)');
  grad.addColorStop(0.65, 'rgba(8, 16, 48, 0.48)');
  grad.addColorStop(1, 'rgba(4, 8, 24, 0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Twinkling stars
  for (let i = 0; i < 28; i++) {
    const sx = (i * 137 + 40) % w;
    const sy = 24 + ((i * 73) % 210);
    const alpha = 0.35 + 0.55 * Math.abs(Math.sin(t * 2.2 + i));
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 3 === 0 ? 2 : 1.3), 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing Moon
  ctx.save();
  ctx.shadowColor = '#bae6fd';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.arc(960, 88, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Floating Fireflies
  for (let f = 0; f < 10; f++) {
    const fx = (f * 115 + Math.sin(t * 1.4 + f) * 35) % w;
    const fy = 330 + (f * 23) % 170 + Math.cos(t * 2 + f) * 12;
    const glow = 0.4 + 0.6 * Math.abs(Math.sin(t * 4 + f * 1.7));
    ctx.fillStyle = `rgba(253, 224, 71, ${glow.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export const STAGES = {
  dholakpur_palace: {
    id: 'dholakpur_palace',
    name: 'Dholakpur Palace',
    subtitle: "Raja Indraverma's Courtyard & Ladoo Stall",
    groundY: 515,
    img: loadStageImage('assets/stages/dholakpur_palace.jpg'),
    render(ctx, w, h, t) {
      if (this.img.complete && this.img.naturalWidth > 0) {
        drawCoverImage(ctx, this.img, w, h);
      } else {
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(0, 0, w, h);
      }
      // Subtle warm sunlight shimmer
      ctx.fillStyle = `rgba(255, 220, 100, ${0.04 + Math.sin(t * 2) * 0.02})`;
      ctx.fillRect(0, 0, w, h);
    }
  },

  dholakpur_akhada: {
    id: 'dholakpur_akhada',
    name: 'Dholakpur Akhada',
    subtitle: 'Traditional Mud Wrestling Arena',
    groundY: 515,
    img: loadStageImage('assets/stages/dholakpur_akhada.jpg'),
    render(ctx, w, h, t) {
      if (this.img.complete && this.img.naturalWidth > 0) {
        drawCoverImage(ctx, this.img, w, h);
      } else {
        ctx.fillStyle = '#fed7aa';
        ctx.fillRect(0, 0, w, h);
      }
    }
  },

  furfuri_nagar: {
    id: 'furfuri_nagar',
    name: 'Furfuri Nagar',
    subtitle: "Chaiwala's Hot Samosa Corner",
    groundY: 515,
    img: loadStageImage('assets/stages/furfuri_nagar.jpg'),
    render(ctx, w, h, t) {
      if (this.img.complete && this.img.naturalWidth > 0) {
        drawCoverImage(ctx, this.img, w, h);
      } else {
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(0, 0, w, h);
      }
    }
  },

  oggy_house: {
    id: 'oggy_house',
    name: "Oggy's House",
    subtitle: 'Suburban Front Yard & Picket Fence',
    groundY: 515,
    img: loadStageImage('assets/stages/oggy_house.jpg'),
    render(ctx, w, h, t) {
      if (this.img.complete && this.img.naturalWidth > 0) {
        drawCoverImage(ctx, this.img, w, h);
      } else {
        ctx.fillStyle = '#bbf7d0';
        ctx.fillRect(0, 0, w, h);
      }
    }
  },

  living_room: {
    id: 'living_room',
    name: 'Classic Living Room',
    subtitle: 'Fireplace, Armchair & Mousehole',
    groundY: 515,
    img: loadStageImage('assets/stages/living_room.jpg'),
    render(ctx, w, h, t) {
      if (this.img.complete && this.img.naturalWidth > 0) {
        drawCoverImage(ctx, this.img, w, h);
      } else {
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(0, 0, w, h);
      }
      // Subtle warm fireplace glow
      ctx.fillStyle = `rgba(249, 115, 22, ${0.05 + Math.sin(t * 10) * 0.025})`;
      ctx.fillRect(0, 0, w, h);
    }
  },

  kasukabe: {
    id: 'kasukabe',
    name: 'Kasukabe Street',
    subtitle: "Nohara Family House & Shiro's Doghouse",
    groundY: 515,
    img: loadStageImage('assets/stages/kasukabe.jpg'),
    render(ctx, w, h, t) {
      if (this.img.complete && this.img.naturalWidth > 0) {
        drawCoverImage(ctx, this.img, w, h);
      } else {
        ctx.fillStyle = '#dbeafe';
        ctx.fillRect(0, 0, w, h);
      }
      // Drifting cherry blossom petals overlay
      ctx.fillStyle = 'rgba(251, 207, 232, 0.85)';
      for (let i = 0; i < 16; i++) {
        const px = ((i * 97 + t * 48) % (w + 40)) - 20;
        const py = (i * 63 + t * 28) % 490;
        ctx.beginPath();
        ctx.ellipse(px, py, 6, 3.5, t + i, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },

  london_street: {
    id: 'london_street',
    name: 'London Street',
    subtitle: "Mr. Bean's Flat & Lime-Green Mini Cooper",
    groundY: 515,
    img: loadStageImage('assets/stages/london_street.jpg'),
    render(ctx, w, h) {
      if (this.img.complete && this.img.naturalWidth > 0) {
        drawCoverImage(ctx, this.img, w, h);
      } else {
        ctx.fillStyle = '#dbeafe';
        ctx.fillRect(0, 0, w, h);
      }
    }
  },

  tokyo_park: {
    id: 'tokyo_park',
    name: 'Tokyo Park',
    subtitle: "Doraemon & Nobita's Concrete Pipes Lot",
    groundY: 515,
    img: loadStageImage('assets/stages/tokyo_park.jpg'),
    render(ctx, w, h) {
      if (this.img.complete && this.img.naturalWidth > 0) {
        drawCoverImage(ctx, this.img, w, h);
      } else {
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(0, 0, w, h);
      }
    }
  },

  bellwood: {
    id: 'bellwood',
    name: 'Bellwood City',
    subtitle: "Rustbucket RV & Mr. Smoothy Street",
    groundY: 515,
    img: loadStageImage('assets/stages/bellwood.jpg'),
    render(ctx, w, h) {
      if (this.img.complete && this.img.naturalWidth > 0) {
        drawCoverImage(ctx, this.img, w, h);
      } else {
        ctx.fillStyle = '#dcfce7';
        ctx.fillRect(0, 0, w, h);
      }
    }
  },

  ninja_rooftops: {
    id: 'ninja_rooftops',
    name: 'Iga Ninja Rooftops',
    subtitle: "Edo Rooftops & Mount Fuji Horizon",
    groundY: 515,
    img: loadStageImage('assets/stages/ninja_rooftops.jpg'),
    render(ctx, w, h) {
      if (this.img.complete && this.img.naturalWidth > 0) {
        drawCoverImage(ctx, this.img, w, h);
      } else {
        ctx.fillStyle = '#dbeafe';
        ctx.fillRect(0, 0, w, h);
      }
    }
  }
};
