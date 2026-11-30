import * as THREE from 'three';
import type { DigestivePathwayId } from './digestiveData';

export interface DigestiveTextureBundle {
  mintBoard: THREE.CanvasTexture;
  woodDesk: THREE.CanvasTexture;
  cloudTitle: THREE.CanvasTexture;
  fabricBeige: THREE.CanvasTexture;
  braidPink: THREE.CanvasTexture;
  organLabels: Map<DigestivePathwayId, THREE.CanvasTexture>;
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
  repeatX = 1,
  repeatY = 1,
  wrap: THREE.Wrapping = THREE.ClampToEdgeWrapping,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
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

function createMintBoardTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#a8e3bd');
  grad.addColorStop(1, '#98d9b0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const rand = seededRand(701);
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(25,75,45,0.04)';
    ctx.fillRect(rand() * size, rand() * size, 2, 2);
  }
  return configureTexture(c, 2, 2, THREE.RepeatWrapping);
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
  return configureTexture(c, 2, 2, THREE.RepeatWrapping);
}

function createFabricBeigeTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#e5c69c';
  ctx.fillRect(0, 0, size, size);

  // Fine knitted vertical wales + soft horizontal wrinkles
  for (let x = 0; x < size; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? 'rgba(160, 118, 72, 0.12)' : 'rgba(255, 244, 224, 0.1)';
    ctx.fillRect(x, 0, 3, size);
  }
  for (let y = 0; y < size; y += 16) {
    ctx.fillStyle = 'rgba(145, 102, 58, 0.14)';
    ctx.fillRect(0, y, size, 3);
  }
  return configureTexture(c, 2, 5, THREE.RepeatWrapping);
}

function createBraidPinkTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f480a2';
  ctx.fillRect(0, 0, size, size);

  // Diagonal braided yarn pattern matching the photo's pink textile cord
  ctx.lineCap = 'round';
  for (let y = -size; y < size * 2; y += 20) {
    ctx.strokeStyle = 'rgba(255, 205, 222, 0.52)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y + 60);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(185, 58, 98, 0.34)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, y + 10);
    ctx.lineTo(size, y - 50);
    ctx.stroke();
  }
  return configureTexture(c, 16, 1, THREE.RepeatWrapping);
}

function createCloudTitleEntry(): TextEntry {
  const w = 1536;
  const h = 420;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  const texture = configureTexture(c);

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#faf6ea';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#991b2e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 176px "Baloo 2", "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText('HỆ TIÊU HÓA', w / 2, h / 2 + 12);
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

function createOrganLabelEntry(label: string): TextEntry {
  const w = 512;
  const h = 170;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  const texture = configureTexture(c);

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#e5e2d8';
    ctx.fillRect(0, 0, w, h);

    drawRoundedRect(ctx, 8, 8, w - 16, h - 16, 26);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#c8c3b8';
    ctx.stroke();

    ctx.fillStyle = '#1d2226';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 66px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(label, w / 2, h / 2 + 4);
    texture.needsUpdate = true;
  };

  draw();
  return { texture, draw };
}

export function createDigestiveTextures(
  labels: readonly { id: DigestivePathwayId; label: string }[],
): DigestiveTextureBundle {
  const mintBoard = createMintBoardTexture();
  const woodDesk = createWoodDeskTexture();
  const fabricBeige = createFabricBeigeTexture();
  const braidPink = createBraidPinkTexture();
  const cloudEntry = createCloudTitleEntry();

  const textEntries: TextEntry[] = [cloudEntry];
  const organLabels = new Map<DigestivePathwayId, THREE.CanvasTexture>();

  for (const item of labels) {
    const entry = createOrganLabelEntry(item.label);
    textEntries.push(entry);
    organLabels.set(item.id, entry.texture);
  }

  return {
    mintBoard,
    woodDesk,
    cloudTitle: cloudEntry.texture,
    fabricBeige,
    braidPink,
    organLabels,
    refreshTextTextures: () => {
      for (const entry of textEntries) {
        entry.draw();
      }
    },
    dispose: () => {
      mintBoard.dispose();
      woodDesk.dispose();
      fabricBeige.dispose();
      braidPink.dispose();
      cloudEntry.texture.dispose();
      organLabels.forEach((tex) => tex.dispose());
    },
  };
}
