import * as THREE from 'three';
import { BACH_DANG_LABELS } from './bachDangData';

export interface BachDangTextureBundle {
  woodDesk: THREE.CanvasTexture;
  woodBark: THREE.CanvasTexture;
  riverbedMud: THREE.CanvasTexture;
  riverWater: THREE.CanvasTexture;
  frontTitlePlaque: THREE.CanvasTexture;
  backdropPanorama: THREE.CanvasTexture;
  vietFlag: THREE.CanvasTexture;
  hanFlag: THREE.CanvasTexture;
  namVietBanner: THREE.CanvasTexture;
  hanPennant: THREE.CanvasTexture;
  tacticalLabels: Map<string, THREE.CanvasTexture>;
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

function createWoodDeskTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(9380);

  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#d7a86b');
  grad.addColorStop(0.5, '#e2b87e');
  grad.addColorStop(1, '#ce9d5f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 220; i++) {
    const y = rand() * size;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(132, 82, 34, 0.14)' : 'rgba(255, 240, 206, 0.16)';
    ctx.lineWidth = 1 + rand() * 2.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      size * 0.35,
      y + (rand() - 0.5) * 14,
      size * 0.65,
      y + (rand() - 0.5) * 14,
      size,
      y,
    );
    ctx.stroke();
  }

  return configureTexture(canvas, 3, 2, THREE.RepeatWrapping);
}

function createWoodBarkTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(7731);

  ctx.fillStyle = '#5c4028';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = rand() > 0.45 ? 'rgba(42, 26, 12, 0.25)' : 'rgba(146, 108, 72, 0.22)';
    ctx.fillRect(rand() * size, rand() * size, 3 + rand() * 8, 12 + rand() * 36);
  }

  return configureTexture(canvas, 2, 2, THREE.RepeatWrapping);
}

function createRiverbedMudTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(6138);

  ctx.fillStyle = '#9a825f';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 3 + rand() * 14;
    const roll = rand();
    if (roll < 0.42) {
      ctx.fillStyle = 'rgba(196, 174, 132, 0.24)';
    } else if (roll < 0.78) {
      ctx.fillStyle = 'rgba(104, 86, 62, 0.24)';
    } else {
      ctx.fillStyle = 'rgba(72, 92, 54, 0.2)';
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return configureTexture(canvas, 3, 2, THREE.RepeatWrapping);
}

function createRiverWaterTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(9389);

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#0ea5e9');
  grad.addColorStop(0.5, '#0284c7');
  grad.addColorStop(1, '#0369a1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Hand-painted glossy river foam streaks & tidal eddy swirls
  for (let i = 0; i < 95; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 30 + rand() * 72;
    ctx.strokeStyle = rand() > 0.35 ? 'rgba(255, 255, 255, 0.56)' : 'rgba(186, 230, 253, 0.48)';
    ctx.lineWidth = 2 + rand() * 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len * 0.45, y - 6 + rand() * 12, x + len, y + (rand() - 0.5) * 6);
    ctx.stroke();
  }

  return configureTexture(canvas, 3, 2, THREE.RepeatWrapping);
}

function createFrontTitlePlaqueEntry(): TextTextureEntry {
  const w = 1024;
  const h = 340;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 50px "Be Vietnam Pro", sans-serif';
    ctx.fillText('MÔ HÌNH STEM: CHIẾN THUẬT', w / 2, 74, w - 56);

    ctx.font = '800 50px "Be Vietnam Pro", sans-serif';
    ctx.fillText('TRẬN BẠCH ĐẰNG (938) -', w / 2, 152, w - 56);

    ctx.fillStyle = '#111827';
    ctx.font = '900 72px "Be Vietnam Pro", sans-serif';
    ctx.fillText('NƯỚC RÚT, ĐỊCH TAN', w / 2, 246, w - 56);
  };

  draw();
  return { texture: configureTexture(canvas), draw };
}

function createBackdropPanoramaEntry(): TextTextureEntry {
  const w = 1536;
  const h = 560;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(4938);

  const draw = () => {
    ctx.clearRect(0, 0, w, h);

    // Misty morning estuary sky
    const sky = ctx.createLinearGradient(0, 0, 0, 260);
    sky.addColorStop(0, '#dbeafe');
    sky.addColorStop(0.65, '#f0f9ff');
    sky.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, 260);

    // Distant blue-sage hills
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(0, 175);
    ctx.quadraticCurveTo(220, 88, 460, 150);
    ctx.quadraticCurveTo(720, 96, 980, 145);
    ctx.quadraticCurveTo(1260, 82, w, 155);
    ctx.lineTo(w, 250);
    ctx.lineTo(0, 250);
    ctx.closePath();
    ctx.fill();

    // Central wide estuary channel fading into distance
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 165, w, h - 165);

    ctx.fillStyle = '#a89f8d';
    ctx.beginPath();
    ctx.moveTo(490, 180);
    ctx.lineTo(950, 180);
    ctx.lineTo(1060, h);
    ctx.lineTo(380, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#60a5fa';
    ctx.beginPath();
    ctx.moveTo(640, 185);
    ctx.lineTo(790, 185);
    ctx.bezierCurveTo(840, 320, 880, 440, 930, h);
    ctx.lineTo(540, h);
    ctx.bezierCurveTo(600, 420, 625, 310, 640, 185);
    ctx.closePath();
    ctx.fill();

    // Left painted dense mangrove woods matching photo
    for (let i = 0; i < 65; i++) {
      const cx = rand() * 580;
      const cy = 95 + rand() * 260;
      const rx = 38 + rand() * 56;
      ctx.fillStyle = i % 3 === 0 ? '#166534' : i % 3 === 1 ? '#15803d' : '#22c55e';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, rx * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Right hillside earthen camp, thatched huts & wooden stockade wall
    ctx.fillStyle = '#a3895e';
    ctx.beginPath();
    ctx.moveTo(860, 205);
    ctx.quadraticCurveTo(1180, 130, w, 165);
    ctx.lineTo(w, h);
    ctx.lineTo(920, h);
    ctx.closePath();
    ctx.fill();

    // Thatched camp huts in painted rear fort
    for (const [hx, hy] of [
      [1155, 195],
      [1270, 175],
      [1385, 190],
    ]) {
      ctx.fillStyle = '#854d0e';
      ctx.fillRect(hx - 26, hy, 52, 34);
      ctx.fillStyle = '#d4a359';
      ctx.beginPath();
      ctx.moveTo(hx - 36, hy + 2);
      ctx.lineTo(hx, hy - 28);
      ctx.lineTo(hx + 36, hy + 2);
      ctx.closePath();
      ctx.fill();
    }

    // Painted stockade stakes along right hill
    for (let sx = 930; sx <= 1480; sx += 16) {
      const topY = 235 + Math.sin(sx * 0.015) * 14;
      ctx.fillStyle = '#784820';
      ctx.fillRect(sx, topY, 11, 86);
      ctx.beginPath();
      ctx.moveTo(sx, topY);
      ctx.lineTo(sx + 5.5, topY - 12);
      ctx.lineTo(sx + 11, topY);
      ctx.closePath();
      ctx.fill();
    }

    // Red pennants on painted hillside
    for (const [fx, fy] of [
      [1015, 225],
      [1135, 185],
      [1330, 170],
    ]) {
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx, fy - 42);
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(fx, fy - 42, 28, 18);
    }
  };

  draw();
  return { texture: configureTexture(canvas), draw };
}

function createVietFlagTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 192;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Golden star centered cleanly
  const cx = w / 2;
  const cy = h / 2;
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 48 : 19;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  return configureTexture(canvas);
}

function createHanFlagTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c81e1e';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 18;
  ctx.strokeRect(18, 18, size - 36, size - 36);

  ctx.fillStyle = '#facc15';
  ctx.fillRect(58, 58, size - 116, size - 116);

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 42, 0, Math.PI * 2);
  ctx.fill();

  // Small gold emblem inside circle
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 24 : 10;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = size / 2 + Math.cos(angle) * r;
    const py = size / 2 + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  return configureTexture(canvas);
}

function createNamVietBannerEntry(): TextTextureEntry {
  const w = 192;
  const h = 320;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;

  const draw = () => {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 44px "Be Vietnam Pro", sans-serif';
    ctx.fillText('QUÂN', w / 2, 86, w - 28);
    ctx.fillText('NAM', w / 2, 162, w - 28);
    ctx.fillText('VIỆT', w / 2, 238, w - 28);
  };

  draw();
  return { texture: configureTexture(canvas), draw };
}

function createHanPennantEntry(): TextTextureEntry {
  const w = 256;
  const h = 160;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;

  const draw = () => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#991b1b';
    ctx.font = '900 78px "Be Vietnam Pro", sans-serif';
    ctx.fillText('HÁN', w / 2, h / 2 + 2, w - 32);
  };

  draw();
  return { texture: configureTexture(canvas), draw };
}

function createLabelCardEntry(label: string): TextTextureEntry {
  const w = 448;
  const h = 112;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;

  const draw = () => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 32px "Be Vietnam Pro", sans-serif';
    ctx.fillText(label, w / 2, h / 2 + 1, w - 28);
  };

  draw();
  return { texture: configureTexture(canvas), draw };
}

export function createBachDangTextures(): BachDangTextureBundle {
  const woodDesk = createWoodDeskTexture();
  const woodBark = createWoodBarkTexture();
  const riverbedMud = createRiverbedMudTexture();
  const riverWater = createRiverWaterTexture();
  const vietFlag = createVietFlagTexture();
  const hanFlag = createHanFlagTexture();

  const frontEntry = createFrontTitlePlaqueEntry();
  const backdropEntry = createBackdropPanoramaEntry();
  const namVietEntry = createNamVietBannerEntry();
  const hanPennantEntry = createHanPennantEntry();

  const tacticalLabels = new Map<string, THREE.CanvasTexture>();
  const textEntries: TextTextureEntry[] = [
    frontEntry,
    backdropEntry,
    namVietEntry,
    hanPennantEntry,
  ];

  for (const spec of BACH_DANG_LABELS) {
    const entry = createLabelCardEntry(spec.text);
    tacticalLabels.set(spec.id, entry.texture);
    textEntries.push(entry);
  }

  const allTextures: THREE.CanvasTexture[] = [
    woodDesk,
    woodBark,
    riverbedMud,
    riverWater,
    vietFlag,
    hanFlag,
    frontEntry.texture,
    backdropEntry.texture,
    namVietEntry.texture,
    hanPennantEntry.texture,
    ...tacticalLabels.values(),
  ];

  return {
    woodDesk,
    woodBark,
    riverbedMud,
    riverWater,
    frontTitlePlaque: frontEntry.texture,
    backdropPanorama: backdropEntry.texture,
    vietFlag,
    hanFlag,
    namVietBanner: namVietEntry.texture,
    hanPennant: hanPennantEntry.texture,
    tacticalLabels,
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
