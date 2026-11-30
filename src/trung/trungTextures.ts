import * as THREE from 'three';

export interface TrungTextureBundle {
  woodDesk: THREE.CanvasTexture;
  plywoodEdge: THREE.CanvasTexture;
  terrainGround: THREE.CanvasTexture;
  riverWater: THREE.CanvasTexture;
  cardboardCorrugated: THREE.CanvasTexture;
  frontPlaque: THREE.CanvasTexture;
  backdropChalkboard: THREE.CanvasTexture;
  hanSign: THREE.CanvasTexture;
  hanSectorSign: THREE.CanvasTexture;
  rebelFlag: THREE.CanvasTexture;
  hanFlag: THREE.CanvasTexture;
  caparisonCloth: THREE.CanvasTexture;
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
  const rand = seededRandom(4043);

  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#d8aa6e');
  grad.addColorStop(0.5, '#e2b980');
  grad.addColorStop(1, '#ce9d60');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 240; i++) {
    const y = rand() * size;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(138, 86, 36, 0.14)' : 'rgba(255, 240, 208, 0.16)';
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

function createPlywoodEdgeTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(1122);

  ctx.fillStyle = '#c59b65';
  ctx.fillRect(0, 0, w, h);

  const layerColors = ['#dcb884', '#9e7342', '#d2ab74', '#8b6136', '#d8b482'];
  const layerH = h / layerColors.length;
  layerColors.forEach((col, idx) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, idx * layerH, w, layerH);
  });

  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(70, 44, 18, 0.12)' : 'rgba(255, 246, 224, 0.1)';
    ctx.fillRect(rand() * w, rand() * h, 14 + rand() * 54, 2);
  }

  return configureTexture(canvas, 4, 1, THREE.RepeatWrapping);
}

function createTerrainGroundTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(8841);

  ctx.fillStyle = '#8b6c46';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 3 + rand() * 14;
    const roll = rand();
    if (roll < 0.45) {
      ctx.fillStyle = 'rgba(116, 146, 62, 0.24)';
    } else if (roll < 0.78) {
      ctx.fillStyle = 'rgba(154, 114, 70, 0.28)';
    } else {
      ctx.fillStyle = 'rgba(76, 98, 42, 0.22)';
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
  const rand = seededRandom(3399);

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#5ac1e8');
  grad.addColorStop(0.5, '#3aa5d6');
  grad.addColorStop(1, '#4db6e2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 28 + rand() * 68;
    ctx.strokeStyle = rand() > 0.3 ? 'rgba(255, 255, 255, 0.65)' : 'rgba(210, 245, 255, 0.52)';
    ctx.lineWidth = 2 + rand() * 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len * 0.5, y - 5 + rand() * 10, x + len, y + (rand() - 0.5) * 4);
    ctx.stroke();
  }

  return configureTexture(canvas, 2.5, 1, THREE.RepeatWrapping);
}

function createCardboardCorrugatedTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(5510);

  ctx.fillStyle = '#b98d5c';
  ctx.fillRect(0, 0, size, size);

  // Vertical corrugated ridges mimicking corrugated kraft fortress walls
  for (let x = 0; x < size; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? 'rgba(84, 52, 24, 0.16)' : 'rgba(244, 219, 180, 0.14)';
    ctx.fillRect(x, 0, 3, size);
  }

  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(92, 58, 28, 0.12)' : 'rgba(255, 236, 200, 0.1)';
    ctx.fillRect(rand() * size, rand() * size, 2 + rand() * 8, 2 + rand() * 8);
  }

  return configureTexture(canvas, 2, 1, THREE.RepeatWrapping);
}

function createCaparisonClothTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c41c24';
  ctx.fillRect(0, 0, size, size);

  // Gold woven border frame
  ctx.strokeStyle = '#f5c038';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, size - 24, size - 24);

  ctx.strokeStyle = '#991218';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, size - 48, size - 48);

  // Central golden diamond crest
  ctx.fillStyle = '#f8cc46';
  ctx.beginPath();
  ctx.moveTo(size / 2, 54);
  ctx.lineTo(size - 54, size / 2);
  ctx.lineTo(size / 2, size - 54);
  ctx.lineTo(54, size / 2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 24, 0, Math.PI * 2);
  ctx.fill();

  // Bottom fringe gold beads
  ctx.fillStyle = '#fde047';
  for (let x = 18; x <= size - 18; x += 22) {
    ctx.beginPath();
    ctx.arc(x, size - 12, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  return configureTexture(canvas);
}

function createFrontPlaqueEntry(): TextTextureEntry {
  const w = 2048;
  const h = 160;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f8f6f0';
    ctx.fillRect(0, 0, w, h);

    // Subtle paper edge outline & section divider matching the reference photo
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);

    const splitX = 1495;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(splitX, 8);
    ctx.lineTo(splitX, h - 8);
    ctx.stroke();

    // Main title line with crimson STEM accent matching photo
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const fontTitle = '800 38px "Be Vietnam Pro", sans-serif';
    ctx.font = fontTitle;

    const p1 = 'MÔ HÌNH ';
    const p2 = 'STEM';
    const p3 = ' - CUỘC KHỞI NGHĨA HAI BÀ TRƯNG (40–43 SCN)';
    const w1 = ctx.measureText(p1).width;
    const w2 = ctx.measureText(p2).width;
    const startX = 48;

    ctx.fillStyle = '#18181b';
    ctx.fillText(p1, startX, 50);
    ctx.fillStyle = '#dc2626';
    ctx.fillText(p2, startX + w1, 50);
    ctx.fillStyle = '#18181b';
    ctx.fillText(p3, startX + w1 + w2, 50);

    ctx.font = '700 30px "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = '#27272a';
    ctx.fillText('TÁC GIẢ : NHÓM HỌC SINH LỚP 5A – TRƯỜNG TIỂU HỌC', 280, 114);

    // Right legend sub-panel comparing both opposing armies
    ctx.textAlign = 'center';
    const rightCenterX = splitX + (w - splitX) / 2;
    ctx.font = '800 31px "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = '#18181b';
    ctx.fillText('ĐỘI QUÂN VỆ QUỐC', rightCenterX, 50);
    ctx.fillStyle = '#991b1b';
    ctx.fillText('QUÂN HÁN XÂM LƯỢC', rightCenterX, 112);
  };

  draw();
  return { texture: configureTexture(canvas), draw };
}

function createBackdropChalkboardEntry(): TextTextureEntry {
  const w = 1408;
  const h = 896;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(4040);

  const draw = () => {
    ctx.clearRect(0, 0, w, h);

    // Forest-green classroom chalkboard surface
    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 90, w * 0.5, h * 0.5, w * 0.72);
    bgGrad.addColorStop(0, '#2c5b43');
    bgGrad.addColorStop(1, '#1d3f2e');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle chalk eraser smudge texture
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = 'rgba(235, 248, 238, 0.03)';
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, 6 + rand() * 34, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chalk mountains on top-left & right backdrop
    ctx.strokeStyle = 'rgba(218, 242, 224, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(40, 320);
    ctx.lineTo(135, 225);
    ctx.lineTo(220, 290);
    ctx.lineTo(315, 210);
    ctx.lineTo(420, 310);
    ctx.stroke();

    // Sky-blue hand-drawn Sông Hát Giang flowing across board center
    ctx.strokeStyle = '#60c5f1';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(45, 420);
    ctx.bezierCurveTo(320, 315, 490, 245, 760, 255);
    ctx.bezierCurveTo(960, 260, 1140, 215, 1345, 285);
    ctx.stroke();

    // River tributary down-center
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.78)';
    ctx.beginPath();
    ctx.moveTo(570, 285);
    ctx.bezierCurveTo(540, 440, 620, 580, 680, 740);
    ctx.stroke();

    // Chalk temple / ancestral roof sketch below Sông Hát Giang label
    ctx.strokeStyle = '#f1d382';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(545, 345);
    ctx.lineTo(620, 292);
    ctx.lineTo(695, 345);
    ctx.closePath();
    ctx.stroke();
    ctx.strokeRect(568, 345, 104, 62);

    // Chalk Thành Mê Linh citadel battlements icon on upper-right side (clear of 3D elephants)
    ctx.strokeStyle = '#fcd34d';
    ctx.lineWidth = 4.5;
    ctx.strokeRect(1020, 260, 175, 76);
    for (let bx = 1020; bx <= 1170; bx += 36) {
      ctx.fillStyle = '#fcd34d';
      ctx.fillRect(bx, 242, 22, 18);
    }

    // Chalk dashed march trajectory arrows across upper-center
    ctx.save();
    ctx.setLineDash([14, 10]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(310, 395);
    ctx.quadraticCurveTo(640, 325, 995, 310);
    ctx.stroke();
    ctx.restore();

    // Board Headings & Place Labels
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 56px "Be Vietnam Pro", sans-serif';
    ctx.fillText('CÁC TRẬN ĐÁNH CỦA HAI BÀ TRƯNG', w / 2, 74);

    ctx.fillStyle = '#bae6fd';
    ctx.font = '800 44px "Be Vietnam Pro", sans-serif';
    ctx.fillText('SÔNG HÁT GIANG', w / 2, 166);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 38px "Be Vietnam Pro", sans-serif';
    ctx.fillText('TRƯNG TRẮC', 220, 318);

    ctx.fillStyle = '#fef08a';
    ctx.font = '800 42px "Be Vietnam Pro", sans-serif';
    ctx.fillText('THÀNH MÊ LINH', 1125, 382);

    ctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
    ctx.font = '700 28px "Be Vietnam Pro", sans-serif';
    ctx.fillText('KHỞI NGHĨA MÙA XUÂN NĂM 40 SCN', 1125, 430);
  };

  draw();
  return { texture: configureTexture(canvas), draw };
}

function createHanSignEntry(subtitle = ''): TextTextureEntry {
  const w = 256;
  const h = 128;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;

  const draw = () => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#b91c1c';
    ctx.font = subtitle
      ? '800 54px "Be Vietnam Pro", sans-serif'
      : '800 68px "Be Vietnam Pro", sans-serif';
    ctx.fillText('HÁN', w / 2, subtitle ? 48 : h / 2 + 2);

    if (subtitle) {
      ctx.fillStyle = '#334155';
      ctx.font = '700 22px "Be Vietnam Pro", sans-serif';
      ctx.fillText(subtitle, w / 2, 98);
    }
  };

  draw();
  return { texture: configureTexture(canvas), draw };
}

function createRebelFlagTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;

  // Crimson-red outer ceremonial banner with yellow decorative border
  ctx.fillStyle = '#c81e1e';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 18;
  ctx.strokeRect(18, 18, size - 36, size - 36);

  // Inner golden-yellow battle emblem square
  ctx.fillStyle = '#fde047';
  ctx.fillRect(58, 58, size - 116, size - 116);

  // Crimson center diamond accent
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(size / 2, 86);
  ctx.lineTo(size - 86, size / 2);
  ctx.lineTo(size / 2, size - 86);
  ctx.lineTo(86, size / 2);
  ctx.closePath();
  ctx.fill();

  return configureTexture(canvas);
}

function createHanFlagTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 192;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  // Golden 5-point command emblem
  const cx = 86;
  const cy = 84;
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 34 : 14;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Four small accent stars
  for (const [sx, sy] of [
    [138, 44],
    [152, 72],
    [148, 104],
    [130, 126],
  ]) {
    ctx.beginPath();
    ctx.arc(sx, sy, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  return configureTexture(canvas);
}

export function createTrungTextures(): TrungTextureBundle {
  const woodDesk = createWoodDeskTexture();
  const plywoodEdge = createPlywoodEdgeTexture();
  const terrainGround = createTerrainGroundTexture();
  const riverWater = createRiverWaterTexture();
  const cardboardCorrugated = createCardboardCorrugatedTexture();
  const caparisonCloth = createCaparisonClothTexture();
  const rebelFlag = createRebelFlagTexture();
  const hanFlag = createHanFlagTexture();

  const frontPlaqueEntry = createFrontPlaqueEntry();
  const backdropEntry = createBackdropChalkboardEntry();
  const hanSignEntry = createHanSignEntry();
  const hanSectorSignEntry = createHanSignEntry('PHÒNG TUYẾN');

  const textEntries: TextTextureEntry[] = [
    frontPlaqueEntry,
    backdropEntry,
    hanSignEntry,
    hanSectorSignEntry,
  ];

  const allTextures: THREE.CanvasTexture[] = [
    woodDesk,
    plywoodEdge,
    terrainGround,
    riverWater,
    cardboardCorrugated,
    caparisonCloth,
    rebelFlag,
    hanFlag,
    frontPlaqueEntry.texture,
    backdropEntry.texture,
    hanSignEntry.texture,
    hanSectorSignEntry.texture,
  ];

  return {
    woodDesk,
    plywoodEdge,
    terrainGround,
    riverWater,
    cardboardCorrugated,
    frontPlaque: frontPlaqueEntry.texture,
    backdropChalkboard: backdropEntry.texture,
    hanSign: hanSignEntry.texture,
    hanSectorSign: hanSectorSignEntry.texture,
    rebelFlag,
    hanFlag,
    caparisonCloth,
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
