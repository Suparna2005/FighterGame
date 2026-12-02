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
  }
};
