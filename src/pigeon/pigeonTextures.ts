import * as THREE from 'three';
import {
  PIGEON_INTERNAL_ORGANS,
  PIGEON_OUTER_PARTS,
  type PigeonOrganId,
  type PigeonOuterPartId,
} from './pigeonData';

export interface PigeonTextureBundle {
  feltMintBoard: THREE.CanvasTexture;
  feltBump: THREE.CanvasTexture;
  woodDesk: THREE.CanvasTexture;
  cloudTitle: THREE.CanvasTexture;
  iridescentNeck: THREE.CanvasTexture;
  greyFelt: THREE.CanvasTexture;
  velcroTexture: THREE.CanvasTexture;
  outerBadges: Map<PigeonOuterPartId, THREE.CanvasTexture>;
  organLabelCards: Map<PigeonOrganId, THREE.CanvasTexture>;
  dispose: () => void;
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

function drawFeltFibers(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  count: number,
  lightColor: string,
  darkColor: string,
  seed: number,
): void {
  const rand = seededRand(seed);
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const len = 2 + rand() * 5.5;
    const ang = rand() * Math.PI * 2;
    ctx.strokeStyle = rand() > 0.48 ? lightColor : darkColor;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
}

function createMintFeltBoardTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 670;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#9ae8bf');
  grad.addColorStop(0.55, '#8ee0b5');
  grad.addColorStop(1, '#84d8ac');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  drawFeltFibers(ctx, w, h, 8500, 'rgba(255,255,255,0.2)', 'rgba(34, 118, 76, 0.1)', 707);

  // Dark emerald dashed perimeter stitch (matching reference photo!)
  const pad = 22;
  const rad = 28;
  ctx.save();
  ctx.strokeStyle = '#38a169';
  ctx.lineWidth = 4.2;
  ctx.setLineDash([14, 10]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pad + rad, pad);
  ctx.lineTo(w - pad - rad, pad);
  ctx.quadraticCurveTo(w - pad, pad, w - pad, pad + rad);
  ctx.lineTo(w - pad, h - pad - rad);
  ctx.quadraticCurveTo(w - pad, h - pad, w - pad - rad, h - pad);
  ctx.lineTo(pad + rad, h - pad);
  ctx.quadraticCurveTo(pad, h - pad, pad, h - pad - rad);
  ctx.lineTo(pad, pad + rad);
  ctx.quadraticCurveTo(pad, pad, pad + rad, pad);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  return configureTexture(c, true, 1, 1);
}

function createFeltBump(): THREE.CanvasTexture {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  drawFeltFibers(ctx, size, size, 4800, 'rgba(190,190,190,0.34)', 'rgba(65,65,65,0.34)', 303);
  return configureTexture(c, false, 3, 2, THREE.RepeatWrapping);
}

function createGreyFeltTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#989ea8');
  grad.addColorStop(1, '#858b95');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  drawFeltFibers(ctx, size, size, 5200, 'rgba(255,255,255,0.16)', 'rgba(40,44,54,0.12)', 409);
  return configureTexture(c, true, 2, 2, THREE.RepeatWrapping);
}

function createWoodDeskTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e7d5b8';
  ctx.fillRect(0, 0, w, h);

  const rand = seededRand(88);
  for (let i = 0; i < 95; i++) {
    const y = rand() * h;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(176, 140, 96, 0.16)' : 'rgba(250, 240, 224, 0.25)';
    ctx.lineWidth = 1 + rand() * 3.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(w * 0.35, y + (rand() - 0.5) * 14, w * 0.7, y + (rand() - 0.5) * 14, w, y);
    ctx.stroke();
  }
  return configureTexture(c, true, 3, 2, THREE.RepeatWrapping);
}

function createCloudTitleTexture(): THREE.CanvasTexture {
  const w = 1360;
  const h = 230;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Scalloped cream felt pill banner
  const traceCloud = (inset: number) => {
    const xL = 85 + inset;
    const xR = w - 85 - inset;
    const yT = 44 + inset * 0.6;
    const yB = h - 44 - inset * 0.6;
    ctx.beginPath();
    ctx.moveTo(xL, yT);
    const scallopsTop = 14;
    const step = (xR - xL) / scallopsTop;
    for (let i = 0; i < scallopsTop; i++) {
      const mx = xL + (i + 0.5) * step;
      const nx = xL + (i + 1) * step;
      ctx.quadraticCurveTo(mx, yT - 28 + inset * 0.2, nx, yT);
    }
    ctx.bezierCurveTo(w - 18 - inset, yT + 10, w - 18 - inset, yB - 10, xR, yB);
    for (let i = scallopsTop; i > 0; i--) {
      const mx = xL + (i - 0.5) * step;
      const px = xL + (i - 1) * step;
      ctx.quadraticCurveTo(mx, yB + 28 - inset * 0.2, px, yB);
    }
    ctx.bezierCurveTo(18 + inset, yB - 10, 18 + inset, yT + 10, xL, yT);
    ctx.closePath();
  };

  ctx.save();
  ctx.shadowColor = 'rgba(28, 72, 48, 0.22)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;
  traceCloud(0);
  ctx.fillStyle = '#fcf2da';
  ctx.fill();
  ctx.restore();

  // Purple-magenta dashed embroidery outline inside banner (matching photo!)
  ctx.save();
  traceCloud(10);
  ctx.strokeStyle = '#9c4c86';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.stroke();
  ctx.restore();

  // Bold crimson felt letters
  ctx.save();
  ctx.font = '800 64px "Baloo 2", "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(130, 14, 24, 0.24)';
  ctx.fillText('CẤU TẠO CƠ THỂ CHIM BỒ CÂU', w / 2 + 2, h / 2 + 5);
  ctx.fillStyle = '#bf1826';
  ctx.fillText('CẤU TẠO CƠ THỂ CHIM BỒ CÂU', w / 2, h / 2 + 2);
  ctx.restore();

  return configureTexture(c, true, 1, 1);
}

function createIridescentNeckTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 384;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#7358b8';
  ctx.fillRect(0, 0, w, h);

  // Scalloped horizontal bands: upper emerald-teal row, lower royal-violet row (photo faithful)
  const rows = [
    { y: 120, color: '#55be98', border: '#dff8ef' },
    { y: 215, color: '#4db397', border: '#d6f5ec' },
    { y: 310, color: '#8f4ec3', border: '#ecdcfc' },
    { y: 400, color: '#7d3fb4', border: '#e3cdf7' },
  ];

  for (let r = rows.length - 1; r >= 0; r--) {
    const row = rows[r];
    const cols = 7;
    const rad = w / (cols - 1);
    for (let col = 0; col <= cols; col++) {
      const cx = col * (w / cols) + (r % 2 === 0 ? 0 : rad * 0.45);
      ctx.beginPath();
      ctx.arc(cx, row.y - 68, rad * 0.62, 0, Math.PI * 2);
      ctx.fillStyle = row.color;
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, row.y - 68, rad * 0.56, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.strokeStyle = row.border;
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawFeltFibers(ctx, w, h, 2600, 'rgba(255,255,255,0.12)', 'rgba(24,18,52,0.1)', 502);
  return configureTexture(c, true, 1, 1);
}

function createVelcroTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#252933';
  ctx.fillRect(0, 0, size, size);

  const rand = seededRand(612);
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? '#15181f' : '#3a404f';
    ctx.beginPath();
    ctx.arc(x, y, 1 + rand() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  return configureTexture(c, true, 1, 1);
}

function createTagTexture(text: string, dotColorHex: number | null): THREE.CanvasTexture {
  const w = 360;
  const h = 112;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Cream card pill with forest-emerald or slate border
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(8, 8, w - 16, h - 16, 22);
  ctx.fillStyle = '#fdf7e7';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = dotColorHex !== null ? '#3b82f6' : '#2d8a5b';
  ctx.stroke();
  ctx.restore();

  if (dotColorHex !== null) {
    const hexStr = `#${dotColorHex.toString(16).padStart(6, '0')}`;
    ctx.beginPath();
    ctx.arc(46, h / 2, 16, 0, Math.PI * 2);
    ctx.fillStyle = hexStr;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }

  ctx.font = '700 36px "Be Vietnam Pro", sans-serif';
  ctx.fillStyle = '#1d2d24';
  ctx.textBaseline = 'middle';
  if (dotColorHex !== null) {
    ctx.textAlign = 'left';
    ctx.fillText(text, 76, h / 2 + 2);
  } else {
    ctx.textAlign = 'center';
    ctx.fillText(text, w / 2, h / 2 + 2);
  }

  return configureTexture(c, true, 1, 1);
}

export function createPigeonTextures(): PigeonTextureBundle {
  const feltMintBoard = createMintFeltBoardTexture();
  const feltBump = createFeltBump();
  const woodDesk = createWoodDeskTexture();
  const cloudTitle = createCloudTitleTexture();
  const iridescentNeck = createIridescentNeckTexture();
  const greyFelt = createGreyFeltTexture();
  const velcroTexture = createVelcroTexture();

  const outerBadges = new Map<PigeonOuterPartId, THREE.CanvasTexture>();
  for (const part of PIGEON_OUTER_PARTS) {
    outerBadges.set(part.id as PigeonOuterPartId, createTagTexture(part.cardLabel, null));
  }

  const organLabelCards = new Map<PigeonOrganId, THREE.CanvasTexture>();
  for (const org of PIGEON_INTERNAL_ORGANS) {
    organLabelCards.set(org.id, createTagTexture(org.cardLabel, org.colorHex));
  }

  return {
    feltMintBoard,
    feltBump,
    woodDesk,
    cloudTitle,
    iridescentNeck,
    greyFelt,
    velcroTexture,
    outerBadges,
    organLabelCards,
    dispose: () => {
      feltMintBoard.dispose();
      feltBump.dispose();
      woodDesk.dispose();
      cloudTitle.dispose();
      iridescentNeck.dispose();
      greyFelt.dispose();
      velcroTexture.dispose();
      outerBadges.forEach((t) => t.dispose());
      organLabelCards.forEach((t) => t.dispose());
    },
  };
}
