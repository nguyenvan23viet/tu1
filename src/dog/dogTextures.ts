import * as THREE from 'three';
import { DOG_OUTER_PARTS, type DogOuterPartId } from './dogData';

export interface DogTextureBundle {
  feltMintBoard: THREE.CanvasTexture;
  feltBump: THREE.CanvasTexture;
  woodDesk: THREE.CanvasTexture;
  cloudTitle: THREE.CanvasTexture;
  caramelFelt: THREE.CanvasTexture;
  creamFelt: THREE.CanvasTexture;
  tanLiningFelt: THREE.CanvasTexture;
  velcroTexture: THREE.CanvasTexture;
  outerBadges: Map<DogOuterPartId, THREE.CanvasTexture>;
  regionBadges: Map<'thorax' | 'abdomen', THREE.CanvasTexture>;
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
    const len = 2 + rand() * 5.2;
    const ang = rand() * Math.PI * 2;
    ctx.strokeStyle = rand() > 0.5 ? lightColor : darkColor;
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
  grad.addColorStop(0, '#86e3b0');
  grad.addColorStop(0.5, '#79dba5');
  grad.addColorStop(1, '#6ed39c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  drawFeltFibers(ctx, w, h, 8600, 'rgba(255,255,255,0.18)', 'rgba(22, 108, 66, 0.1)', 811);

  // Dark-emerald dashed stitch border around edges (matching photo!)
  const pad = 20;
  const rad = 28;
  ctx.save();
  ctx.strokeStyle = '#329864';
  ctx.lineWidth = 4.2;
  ctx.setLineDash([14, 9]);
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
  drawFeltFibers(ctx, size, size, 4800, 'rgba(188,188,188,0.34)', 'rgba(66,66,66,0.34)', 309);
  return configureTexture(c, false, 3, 2, THREE.RepeatWrapping);
}

function createSolidFeltTexture(
  hexA: string,
  hexB: string,
  lightFiber: string,
  darkFiber: string,
  seed: number,
): THREE.CanvasTexture {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, hexA);
  grad.addColorStop(1, hexB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  drawFeltFibers(ctx, size, size, 4800, lightFiber, darkFiber, seed);
  return configureTexture(c, true, 1, 1, THREE.ClampToEdgeWrapping);
}

function createWoodDeskTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e7d5b8';
  ctx.fillRect(0, 0, w, h);

  const rand = seededRand(99);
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
  const w = 1280;
  const h = 216;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const traceCloud = (inset: number) => {
    const xL = 82 + inset;
    const xR = w - 82 - inset;
    const yT = 44 + inset * 0.6;
    const yB = h - 44 - inset * 0.6;
    ctx.beginPath();
    ctx.moveTo(xL, yT);
    const scallops = 14;
    const step = (xR - xL) / scallops;
    for (let i = 0; i < scallops; i++) {
      const mx = xL + (i + 0.5) * step;
      const nx = xL + (i + 1) * step;
      ctx.quadraticCurveTo(mx, yT - 26 + inset * 0.2, nx, yT);
    }
    ctx.bezierCurveTo(w - 18 - inset, yT + 10, w - 18 - inset, yB - 10, xR, yB);
    for (let i = scallops; i > 0; i--) {
      const mx = xL + (i - 0.5) * step;
      const px = xL + (i - 1) * step;
      ctx.quadraticCurveTo(mx, yB + 26 - inset * 0.2, px, yB);
    }
    ctx.bezierCurveTo(18 + inset, yB - 10, 18 + inset, yT + 10, xL, yT);
    ctx.closePath();
  };

  ctx.save();
  ctx.shadowColor = 'rgba(26, 76, 52, 0.22)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;
  traceCloud(0);
  ctx.fillStyle = '#fdf4de';
  ctx.fill();
  ctx.restore();

  // Mint dashed embroidery stitch inside cloud title (matching reference photo!)
  ctx.save();
  traceCloud(10);
  ctx.strokeStyle = '#38a169';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.stroke();
  ctx.restore();

  // Crimson bold title text
  ctx.save();
  ctx.font = '800 72px "Baloo 2", "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(130, 14, 24, 0.24)';
  ctx.fillText('CẤU TẠO CƠ THỂ CHÓ', w / 2 + 2, h / 2 + 5);
  ctx.fillStyle = '#ca1924';
  ctx.fillText('CẤU TẠO CƠ THỂ CHÓ', w / 2, h / 2 + 2);
  ctx.restore();

  return configureTexture(c, true, 1, 1);
}

function createVelcroTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#252933';
  ctx.fillRect(0, 0, size, size);

  const rand = seededRand(615);
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? '#15181f' : '#3b4150';
    ctx.beginPath();
    ctx.arc(x, y, 1 + rand() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  return configureTexture(c, true, 1, 1);
}

function createBadgeTexture(
  text: string,
  borderHex = '#2d8a5b',
  bgHex = '#fdf7e7',
): THREE.CanvasTexture {
  const w = 340;
  const h = 104;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(8, 8, w - 16, h - 16, 22);
  ctx.fillStyle = bgHex;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = borderHex;
  ctx.stroke();
  ctx.restore();

  ctx.font = '700 36px "Be Vietnam Pro", sans-serif';
  ctx.fillStyle = '#1d2d24';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 2);

  return configureTexture(c, true, 1, 1);
}

export function createDogTextures(): DogTextureBundle {
  const feltMintBoard = createMintFeltBoardTexture();
  const feltBump = createFeltBump();
  const woodDesk = createWoodDeskTexture();
  const cloudTitle = createCloudTitleTexture();
  const caramelFelt = createSolidFeltTexture(
    '#ca8943',
    '#bf7e3a',
    'rgba(255, 240, 210, 0.16)',
    'rgba(92, 52, 16, 0.12)',
    511,
  );
  const creamFelt = createSolidFeltTexture(
    '#f5eee1',
    '#ede4d4',
    'rgba(255, 255, 255, 0.25)',
    'rgba(160, 142, 114, 0.12)',
    519,
  );
  const tanLiningFelt = createSolidFeltTexture(
    '#c79c63',
    '#b48952',
    'rgba(255, 244, 224, 0.16)',
    'rgba(98, 66, 30, 0.12)',
    523,
  );
  const velcroTexture = createVelcroTexture();

  const outerBadges = new Map<DogOuterPartId, THREE.CanvasTexture>();
  for (const part of DOG_OUTER_PARTS) {
    outerBadges.set(part.id as DogOuterPartId, createBadgeTexture(part.cardLabel));
  }

  const regionBadges = new Map<'thorax' | 'abdomen', THREE.CanvasTexture>([
    ['thorax', createBadgeTexture('Vùng ngực', '#e11d48', '#fff5f7')],
    ['abdomen', createBadgeTexture('Vùng bụng', '#c2410c', '#fff7ed')],
  ]);

  return {
    feltMintBoard,
    feltBump,
    woodDesk,
    cloudTitle,
    caramelFelt,
    creamFelt,
    tanLiningFelt,
    velcroTexture,
    outerBadges,
    regionBadges,
    dispose: () => {
      feltMintBoard.dispose();
      feltBump.dispose();
      woodDesk.dispose();
      cloudTitle.dispose();
      caramelFelt.dispose();
      creamFelt.dispose();
      tanLiningFelt.dispose();
      velcroTexture.dispose();
      outerBadges.forEach((t) => t.dispose());
      regionBadges.forEach((t) => t.dispose());
    },
  };
}
