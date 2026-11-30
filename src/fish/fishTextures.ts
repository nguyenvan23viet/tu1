import * as THREE from 'three';

export interface FishTextureBundle {
  feltSkyBoard: THREE.CanvasTexture;
  feltBump: THREE.CanvasTexture;
  woodDesk: THREE.CanvasTexture;
  cloudTitle: THREE.CanvasTexture;
  scalesTexture: THREE.CanvasTexture;
  finCobaltTexture: THREE.CanvasTexture;
  velcroTexture: THREE.CanvasTexture;
  regionLabels: Map<'head' | 'body' | 'tail', THREE.CanvasTexture>;
  refreshTextTextures: () => void;
  dispose: () => void;
}

interface TextEntry {
  texture: THREE.CanvasTexture;
  draw: () => void;
}

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
  wrap: THREE.Wrapping = THREE.ClampToEdgeWrapping,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 8;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createFeltBoardAndBump(): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const cAlb = makeCanvas(size, size);
  const cBump = makeCanvas(size, size);
  const ctxA = cAlb.getContext('2d')!;
  const ctxB = cBump.getContext('2d')!;

  const grad = ctxA.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#82cbf2');
  grad.addColorStop(1, '#71bee9');
  ctxA.fillStyle = grad;
  ctxA.fillRect(0, 0, size, size);

  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  const rand = seededRand(121);
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 2 + rand() * 5;
    const ang = rand() * Math.PI * 2;
    ctxA.strokeStyle = rand() > 0.5 ? 'rgba(255, 255, 255, 0.16)' : 'rgba(28, 92, 148, 0.08)';
    ctxA.lineWidth = 1.2;
    ctxA.beginPath();
    ctxA.moveTo(x, y);
    ctxA.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctxA.stroke();

    ctxB.strokeStyle = rand() > 0.5 ? 'rgba(185,185,185,0.35)' : 'rgba(65,65,65,0.35)';
    ctxB.lineWidth = 1.2;
    ctxB.beginPath();
    ctxB.moveTo(x, y);
    ctxB.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctxB.stroke();
  }

  return {
    albedo: configureTexture(cAlb, true, 2, 1.5, THREE.RepeatWrapping),
    bump: configureTexture(cBump, false, 3, 2, THREE.RepeatWrapping),
  };
}

function createWoodDeskTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;

  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, '#e3c7a2');
  base.addColorStop(0.5, '#d9b98f');
  base.addColorStop(1, '#dfc099');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  const rand = seededRand(303);
  for (let i = 0; i < 220; i++) {
    const y0 = rand() * h;
    const amp = 2 + rand() * 5;
    const freq = 0.008 + rand() * 0.012;
    const phase = rand() * Math.PI * 2;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(148, 102, 58, 0.13)' : 'rgba(255, 238, 212, 0.14)';
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const y = y0 + Math.sin(x * freq + phase) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return configureTexture(c, true, 2, 2, THREE.RepeatWrapping);
}

/**
 * Overlapping 3-tone blue scalloped felt fish scales with dashed craft-stitch outlines.
 */
function createScalesTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#1b78d6';
  ctx.fillRect(0, 0, w, h);

  const blues = ['#1b78d6', '#3ca5f0', '#63c6f9', '#258be4'];
  const cols = 12;
  const rows = 6;
  const cellW = w / cols;
  const cellH = h / rows;
  const radius = cellW * 0.56;

  // Draw from left (x = 0) to right or top-to-bottom overlapping cleanly like reference photo
  for (let r = -1; r <= rows; r++) {
    for (let col = -1; col <= cols; col++) {
      const cx = (col + (r % 2 === 0 ? 0.5 : 0)) * cellW;
      const cy = r * cellH;
      const shade = blues[(col + r * 2 + 12) % blues.length];

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = shade;
      ctx.fill();

      // Soft drop shadow along rim + delicate stitched highlight
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(12, 58, 118, 0.36)';
      ctx.stroke();

      ctx.save();
      ctx.setLineDash([7, 5]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(225, 244, 255, 0.5)';
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 6, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      ctx.restore();
    }
  }

  return configureTexture(c, true, 1, 1, THREE.RepeatWrapping);
}

/**
 * Cobalt-blue felt with crisp white dashed radiating fin-ray stitch lines.
 */
function createFinCobaltTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#1467c0';
  ctx.fillRect(0, 0, w, h);

  const rand = seededRand(444);
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(8,36,80,0.08)';
    ctx.fillRect(rand() * w, rand() * h, 3, 2);
  }

  ctx.save();
  ctx.strokeStyle = 'rgba(244, 250, 255, 0.88)';
  ctx.lineWidth = 6;
  ctx.setLineDash([16, 12]);
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const angle = -0.5 + (i / 7) * 1.0;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w * 0.96, h * 0.5 + Math.sin(angle) * h * 0.55);
    ctx.stroke();
  }
  ctx.restore();

  return configureTexture(c, true);
}

function createVelcroTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#252932';
  ctx.fillRect(0, 0, size, size);

  const rand = seededRand(902);
  for (let y = 0; y < size; y += 8) {
    for (let x = 0; x < size; x += 8) {
      ctx.fillStyle = rand() > 0.45 ? '#3a4150' : '#181b22';
      ctx.beginPath();
      ctx.arc(x + 4, y + 4, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return configureTexture(c, true, 2, 2, THREE.RepeatWrapping);
}

function createCloudTitleEntry(): TextEntry {
  const w = 1600;
  const h = 380;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  const texture = configureTexture(c, true);

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fbf5e0';
    ctx.fillRect(0, 0, w, h);

    // Subtle red felt letter shadow + crisp plump red letters
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 132px "Baloo 2", "Be Vietnam Pro", system-ui, sans-serif';

    ctx.fillStyle = 'rgba(130, 12, 18, 0.22)';
    ctx.fillText('CẤU TẠO CƠ THỂ CÁ', w / 2 + 4, h / 2 + 12);

    ctx.fillStyle = '#d41b24';
    ctx.fillText('CẤU TẠO CƠ THỂ CÁ', w / 2, h / 2 + 6);
    texture.needsUpdate = true;
  };

  draw();
  return { texture, draw };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function createRegionBadgeEntry(label: string): TextEntry {
  const w = 440;
  const h = 140;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  const texture = configureTexture(c, true);

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#1567bd';
    ctx.fillRect(0, 0, w, h);

    drawRoundedRect(ctx, 8, 8, w - 16, h - 16, 48);
    ctx.fillStyle = '#fdf8e4';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#f5c724';
    ctx.stroke();

    ctx.fillStyle = '#172b40';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 56px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(label, w / 2, h / 2 + 3);
    texture.needsUpdate = true;
  };

  draw();
  return { texture, draw };
}

export function createFishTextures(): FishTextureBundle {
  const felt = createFeltBoardAndBump();
  const woodDesk = createWoodDeskTexture();
  const scalesTexture = createScalesTexture();
  const finCobaltTexture = createFinCobaltTexture();
  const velcroTexture = createVelcroTexture();
  const cloudEntry = createCloudTitleEntry();

  const textEntries: TextEntry[] = [cloudEntry];
  const regionLabels = new Map<'head' | 'body' | 'tail', THREE.CanvasTexture>();

  const regionDefs: { key: 'head' | 'body' | 'tail'; label: string }[] = [
    { key: 'head', label: 'Phần đầu' },
    { key: 'body', label: 'Phần thân' },
    { key: 'tail', label: 'Phần đuôi' },
  ];
  for (const def of regionDefs) {
    const entry = createRegionBadgeEntry(def.label);
    textEntries.push(entry);
    regionLabels.set(def.key, entry.texture);
  }

  return {
    feltSkyBoard: felt.albedo,
    feltBump: felt.bump,
    woodDesk,
    cloudTitle: cloudEntry.texture,
    scalesTexture,
    finCobaltTexture,
    velcroTexture,
    regionLabels,
    refreshTextTextures: () => {
      for (const entry of textEntries) {
        entry.draw();
      }
    },
    dispose: () => {
      felt.albedo.dispose();
      felt.bump.dispose();
      woodDesk.dispose();
      scalesTexture.dispose();
      finCobaltTexture.dispose();
      velcroTexture.dispose();
      cloudEntry.texture.dispose();
      regionLabels.forEach((tex) => tex.dispose());
    },
  };
}
