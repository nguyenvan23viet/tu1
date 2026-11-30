import * as THREE from 'three';
import { VIETNAM_PROVINCES } from './vietnamData';
import type { WoodTone } from './vietnamGeoData';

export interface VietnamTextureBundle {
  woods: Record<WoodTone, THREE.CanvasTexture>;
  laserEdge: THREE.CanvasTexture;
  galleryWall: THREE.CanvasTexture;
  compassLetterTextures: Record<'N' | 'E' | 'S' | 'W', THREE.CanvasTexture>;
  seaLabelTextures: {
    bienDong: THREE.CanvasTexture;
    hoangSa: THREE.CanvasTexture;
    truongSa: THREE.CanvasTexture;
  };
  provinceLabels: Map<string, THREE.CanvasTexture>;
  socketHintLabels: Map<string, THREE.CanvasTexture>;
  refreshTextTextures: () => void;
  dispose: () => void;
}

interface TextTextureEntry {
  texture: THREE.CanvasTexture;
  draw: () => void;
}

function makeCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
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

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function createWoodGrainTexture(
  baseHex: string,
  grainHex: string,
  highlightHex: string,
  seed: number,
  grainStrength = 0.22,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Fine horizontal cathedral wood grain fibers
  for (let i = 0; i < 340; i++) {
    const y = rand() * size;
    const isHighlight = rand() > 0.62;
    ctx.strokeStyle = isHighlight ? highlightHex : grainHex;
    ctx.globalAlpha = grainStrength * (0.35 + rand() * 0.65);
    ctx.lineWidth = 0.8 + rand() * 2.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    const amp = 4 + rand() * 14;
    ctx.bezierCurveTo(
      size * 0.33,
      y + (rand() - 0.5) * amp,
      size * 0.67,
      y + (rand() - 0.5) * amp,
      size,
      y,
    );
    ctx.stroke();
  }

  // Subtle growth knot rings
  for (let k = 0; k < 4; k++) {
    const kx = 80 + rand() * (size - 160);
    const ky = 60 + rand() * (size - 120);
    for (let r = 6; r < 42; r += 6) {
      ctx.strokeStyle = grainHex;
      ctx.globalAlpha = grainStrength * 0.28;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(kx, ky, r * 2.4, r * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  return configureTexture(canvas, 1, 1, THREE.RepeatWrapping);
}

function createLaserEdgeTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#331d10';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(110, 68, 38, 0.2)';
    ctx.fillRect(0, y, size, 3);
  }
  return configureTexture(canvas, 1, 1, THREE.RepeatWrapping);
}

function createGalleryWallTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 40, size / 2, size / 2, size * 0.72);
  grad.addColorStop(0, '#fcfbf8');
  grad.addColorStop(1, '#f1efe9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return configureTexture(canvas);
}

function createCutoutPlaqueEntry(
  text: string,
  fillHex: string,
  strokeHex: string,
  w = 384,
  h = 112,
  fontPx = 56,
): TextTextureEntry {
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${fontPx}px "Be Vietnam Pro", sans-serif`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 8;
    ctx.strokeStyle = strokeHex;
    ctx.strokeText(text, w / 2, h / 2 + 2, w - 24);
    ctx.fillStyle = fillHex;
    ctx.fillText(text, w / 2, h / 2 + 2, w - 24);
  };

  draw();
  return { texture: configureTexture(canvas), draw };
}

function createProvinceLabelEntry(
  shortLabel: string,
  tone: WoodTone,
  isHint = false,
): TextTextureEntry {
  const w = 256;
  const h = 84;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;
  const isDark = tone === 'walnut' || tone === 'maple' || tone === 'ash';

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 34px "Be Vietnam Pro", sans-serif`;

    if (isHint) {
      ctx.fillStyle = 'rgba(71, 85, 105, 0.72)';
      ctx.fillText(shortLabel, w / 2, h / 2, w - 16);
      return;
    }

    ctx.lineJoin = 'round';
    ctx.lineWidth = 5;
    ctx.strokeStyle = isDark ? 'rgba(34, 18, 9, 0.72)' : 'rgba(255, 250, 240, 0.85)';
    ctx.strokeText(shortLabel, w / 2, h / 2, w - 16);

    ctx.fillStyle = isDark ? '#fff7e6' : '#24140b';
    ctx.fillText(shortLabel, w / 2, h / 2, w - 16);
  };

  draw();
  return { texture: configureTexture(canvas), draw };
}

export function createVietnamTextures(): VietnamTextureBundle {
  const woods: Record<WoodTone, THREE.CanvasTexture> = {
    walnut: createWoodGrainTexture('#5b361f', '#361c0e', '#7c4c2e', 101, 0.34),
    oak: createWoodGrainTexture('#c48c50', '#96632e', '#deb078', 202, 0.28),
    maple: createWoodGrainTexture('#9e6637', '#73441e', '#bd824e', 303, 0.28),
    birch: createWoodGrainTexture('#f3f1eb', '#d6cfc1', '#ffffff', 404, 0.16),
    ash: createWoodGrainTexture('#8b9398', '#626a70', '#aab2b8', 505, 0.22),
    amber: createWoodGrainTexture('#ddb983', '#b58d54', '#eed2a4', 606, 0.24),
  };

  const laserEdge = createLaserEdgeTexture();
  const galleryWall = createGalleryWallTexture();

  const textEntries: TextTextureEntry[] = [];

  const compassN = createCutoutPlaqueEntry('N', '#6b4024', '#f8fafc', 128, 128, 86);
  const compassE = createCutoutPlaqueEntry('E', '#6b4024', '#f8fafc', 128, 128, 86);
  const compassS = createCutoutPlaqueEntry('S', '#6b4024', '#f8fafc', 128, 128, 86);
  const compassW = createCutoutPlaqueEntry('W', '#6b4024', '#f8fafc', 128, 128, 86);
  textEntries.push(compassN, compassE, compassS, compassW);

  const bienDong = createCutoutPlaqueEntry('Biển Đông', '#9c6238', '#42220f', 440, 120, 74);
  const hoangSa = createCutoutPlaqueEntry('Hoàng Sa', '#8a542d', '#3e200d', 360, 108, 62);
  const truongSa = createCutoutPlaqueEntry('Trường Sa', '#8a542d', '#3e200d', 360, 108, 62);
  textEntries.push(bienDong, hoangSa, truongSa);

  const provinceLabels = new Map<string, THREE.CanvasTexture>();
  const socketHintLabels = new Map<string, THREE.CanvasTexture>();

  for (const prov of VIETNAM_PROVINCES) {
    const labelEntry = createProvinceLabelEntry(prov.shortLabel, prov.woodTone, false);
    const hintEntry = createProvinceLabelEntry(prov.shortLabel, prov.woodTone, true);
    provinceLabels.set(prov.id, labelEntry.texture);
    socketHintLabels.set(prov.id, hintEntry.texture);
    textEntries.push(labelEntry, hintEntry);
  }

  const allTextures: THREE.CanvasTexture[] = [
    ...Object.values(woods),
    laserEdge,
    galleryWall,
    ...textEntries.map((e) => e.texture),
  ];

  return {
    woods,
    laserEdge,
    galleryWall,
    compassLetterTextures: {
      N: compassN.texture,
      E: compassE.texture,
      S: compassS.texture,
      W: compassW.texture,
    },
    seaLabelTextures: {
      bienDong: bienDong.texture,
      hoangSa: hoangSa.texture,
      truongSa: truongSa.texture,
    },
    provinceLabels,
    socketHintLabels,
    refreshTextTextures: () => {
      for (const entry of textEntries) {
        entry.draw();
        entry.texture.needsUpdate = true;
      }
    },
    dispose: () => {
      for (const tex of allTextures) {
        tex.dispose();
      }
    },
  };
}
