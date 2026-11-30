import * as THREE from 'three';

export interface TextureBundle {
  corrugatedEdge: THREE.CanvasTexture;
  kraftSurface: THREE.CanvasTexture;
  woodDesk: THREE.CanvasTexture;
  backdrop: THREE.CanvasTexture;
  floor: THREE.CanvasTexture;
  waterShimmer: THREE.CanvasTexture;
  titleBanner: THREE.CanvasTexture;
  standLabels: Map<string, THREE.CanvasTexture>;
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

function configureColorTexture(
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

/**
 * 3-layer corrugated kraft cardboard edge texture showing outer liners and sinusoidal flute wave.
 */
function createCorrugatedEdgeTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;

  // Dark corrugated cavity background
  ctx.fillStyle = '#4e3319';
  ctx.fillRect(0, 0, w, h);

  // Outer kraft paper liners (top and bottom of edge thickness)
  ctx.fillStyle = '#b48756';
  ctx.fillRect(0, 0, w, 18);
  ctx.fillRect(0, h - 18, w, 18);

  ctx.fillStyle = '#976c40';
  ctx.fillRect(0, 18, w, 6);
  ctx.fillRect(0, h - 24, w, 6);

  // Inner sinusoidal corrugated flute medium
  ctx.beginPath();
  for (let x = 0; x <= w; x += 2) {
    const t = (x / w) * Math.PI * 16;
    const y = h * 0.5 + Math.sin(t) * (h * 0.27);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#c89b68';
  ctx.stroke();

  ctx.lineWidth = 4;
  ctx.strokeStyle = '#dfba88';
  ctx.stroke();

  // Subtle paper fibers on liners
  const rand = seededRandom(101);
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(65,42,20,0.22)' : 'rgba(235,205,165,0.16)';
    const rx = rand() * w;
    const ry = rand() > 0.5 ? rand() * 18 : h - 18 + rand() * 18;
    ctx.fillRect(rx, ry, 2 + rand() * 5, 1.5);
  }

  return configureColorTexture(canvas, 6, 1, THREE.RepeatWrapping);
}

/**
 * Fibrous kraft cardboard flat face texture with faint internal flute ribs.
 */
function createKraftSurfaceTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#b68957';
  ctx.fillRect(0, 0, size, size);

  // Faint vertical rib shadows from internal fluting
  for (let x = 0; x < size; x += 16) {
    const grad = ctx.createLinearGradient(x, 0, x + 16, 0);
    grad.addColorStop(0, 'rgba(85, 55, 25, 0.08)');
    grad.addColorStop(0.5, 'rgba(235, 200, 155, 0.05)');
    grad.addColorStop(1, 'rgba(85, 55, 25, 0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 16, size);
  }

  // Organic kraft paper flecks
  const rand = seededRandom(202);
  for (let i = 0; i < 2200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 1 + rand() * 6;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(82, 54, 24, 0.14)' : 'rgba(240, 212, 175, 0.12)';
    ctx.fillRect(x, y, len, 1.2);
  }

  return configureColorTexture(canvas, 3, 1.5, THREE.RepeatWrapping);
}

/**
 * Warm natural classroom wood tabletop grain.
 */
function createWoodDeskTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;

  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, '#e3c7a2');
  base.addColorStop(0.5, '#d9b98f');
  base.addColorStop(1, '#dfc099');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // Plank seams
  ctx.strokeStyle = 'rgba(130, 88, 48, 0.24)';
  ctx.lineWidth = 2;
  for (const py of [128, 256, 384]) {
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(w, py);
    ctx.stroke();
  }

  // Flowing wood grain waves
  const rand = seededRandom(303);
  for (let i = 0; i < 240; i++) {
    const y0 = rand() * h;
    const amp = 2 + rand() * 6;
    const freq = 0.008 + rand() * 0.012;
    const phase = rand() * Math.PI * 2;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(148, 102, 58, 0.13)' : 'rgba(255, 238, 212, 0.14)';
    ctx.lineWidth = 1 + rand() * 2.2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const y = y0 + Math.sin(x * freq + phase) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return configureColorTexture(canvas, 2, 2, THREE.RepeatWrapping);
}

/**
 * Diorama painted backdrop: bright sky blue, double scalloped green foliage hills, and subtle paper grain.
 */
function createBackdropTexture(): THREE.CanvasTexture {
  const w = 2048;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;

  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.85);
  sky.addColorStop(0, '#139be2');
  sky.addColorStop(0.65, '#27b0ef');
  sky.addColorStop(1, '#58c9f8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Soft sunlit sky glow behind banner
  const sunGlow = ctx.createRadialGradient(w * 0.5, h * 0.28, 30, w * 0.5, h * 0.28, w * 0.45);
  sunGlow.addColorStop(0, 'rgba(255, 252, 232, 0.22)');
  sunGlow.addColorStop(1, 'rgba(255, 252, 232, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h);

  // Far darker scalloped tree/bush silhouette
  ctx.fillStyle = '#18883b';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.62);
  const farCount = 26;
  for (let i = 0; i < farCount; i++) {
    const x1 = (i / farCount) * w;
    const x2 = ((i + 1) / farCount) * w;
    const xm = (x1 + x2) * 0.5;
    const peak = h * (0.43 + Math.sin(i * 1.9 + 0.5) * 0.08);
    ctx.quadraticCurveTo(xm, peak, x2, h * 0.61);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Foreground brighter scalloped bush line
  ctx.fillStyle = '#2ca94b';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.72);
  const nearCount = 30;
  for (let i = 0; i < nearCount; i++) {
    const x1 = (i / nearCount) * w;
    const x2 = ((i + 1) / nearCount) * w;
    const xm = (x1 + x2) * 0.5;
    const peak = h * (0.56 + Math.cos(i * 2.1) * 0.065);
    ctx.quadraticCurveTo(xm, peak, x2, h * 0.72);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Subtle construction paper texture
  const rand = seededRandom(404);
  for (let i = 0; i < 3200; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.03)';
    ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }

  return configureColorTexture(canvas);
}

/**
 * Diorama rice-field grass floor with horizontal cerulean water canal and crisp white ripples.
 */
function createFloorTexture(): THREE.CanvasTexture {
  const w = 2048;
  const h = 768;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;

  // Vibrant rice-field grass green
  const grassGrad = ctx.createLinearGradient(0, 0, 0, h);
  grassGrad.addColorStop(0, '#3ca942');
  grassGrad.addColorStop(0.5, '#4bb949');
  grassGrad.addColorStop(1, '#3aa43e');
  ctx.fillStyle = grassGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle darker grass bank shading near canal (z in [-1.65, -0.65] maps roughly y in [0.19..0.38])
  const canalTop = h * 0.19;
  const canalBottom = h * 0.38;

  ctx.fillStyle = '#2d8d35';
  ctx.fillRect(0, canalTop - 16, w, 20);
  ctx.fillStyle = '#33993b';
  ctx.fillRect(0, canalBottom - 4, w, 16);

  // Water canal gradient
  const canalGrad = ctx.createLinearGradient(0, canalTop, 0, canalBottom);
  canalGrad.addColorStop(0, '#1896db');
  canalGrad.addColorStop(0.5, '#25b0f0');
  canalGrad.addColorStop(1, '#1999df');
  ctx.fillStyle = canalGrad;
  ctx.fillRect(0, canalTop, w, canalBottom - canalTop);

  // Crisp white stylized water ripples matching photo
  const rand = seededRandom(505);
  ctx.lineCap = 'round';
  for (let i = 0; i < 72; i++) {
    const rx = rand() * (w - 80) + 20;
    const ry = canalTop + 14 + rand() * (canalBottom - canalTop - 28);
    const rw = 28 + rand() * 68;
    ctx.strokeStyle = 'rgba(232, 249, 255, 0.72)';
    ctx.lineWidth = 2.5 + rand() * 2;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + rw * 0.5, ry - 4 + rand() * 8, rx + rw, ry);
    ctx.stroke();
  }

  // Subtle mottled grass speckles
  for (let i = 0; i < 3800; i++) {
    const x = rand() * w;
    const y = rand() * h;
    if (y >= canalTop && y <= canalBottom) continue;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(18,75,24,0.08)';
    ctx.fillRect(x, y, 3, 2);
  }

  return configureColorTexture(canvas);
}

/**
 * Transparent scrolling water shimmer overlay placed slightly above the canal.
 */
function createWaterShimmerTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 128;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const rand = seededRandom(606);
  ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const rx = rand() * (w - 90);
    const ry = 18 + rand() * (h - 36);
    const rw = 36 + rand() * 64;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + rw * 0.5, ry + 4, rx + rw, ry);
    ctx.stroke();
  }

  const tex = configureColorTexture(canvas, 2, 1, THREE.RepeatWrapping);
  return tex;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function createTitleBannerEntry(): TextTextureEntry {
  const w = 2048;
  const h = 384;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;
  const texture = configureColorTexture(canvas);

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f6e388';
    ctx.fillRect(0, 0, w, h);

    // Subtle paper border inner inset
    drawRoundedRectPath(ctx, 14, 14, w - 28, h - 28, 175);
    ctx.strokeStyle = 'rgba(155, 122, 32, 0.35)';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = '#1b241d';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 112px "Be Vietnam Pro", "Baloo 2", system-ui, sans-serif';
    ctx.fillText('CHUỖI THỨC ĂN TRÊN ĐỒNG LÚA', w / 2, h / 2 + 6);
    texture.needsUpdate = true;
  };

  draw();
  return { texture, draw };
}

function createStandLabelEntry(line1: string, line2?: string): TextTextureEntry {
  const w = 768;
  const h = 256;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;
  const texture = configureColorTexture(canvas);

  const draw = () => {
    ctx.clearRect(0, 0, w, h);

    // Outer dark green margin matching photo plaque backing
    ctx.fillStyle = '#255c2b';
    ctx.fillRect(0, 0, w, h);

    // Cream-yellow rounded card
    drawRoundedRectPath(ctx, 14, 14, w - 28, h - 28, 42);
    ctx.fillStyle = '#f9edb2';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#3c6e3b';
    ctx.stroke();

    ctx.fillStyle = '#1b241d';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (line2) {
      ctx.font = '700 72px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.fillText(line1, w / 2, h * 0.38);
      ctx.font = '600 40px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.fillStyle = '#263829';
      ctx.fillText(line2, w / 2, h * 0.72);
    } else {
      ctx.font = '700 84px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.fillText(line1, w / 2, h * 0.52);
    }

    texture.needsUpdate = true;
  };

  draw();
  return { texture, draw };
}

export function createSceneTextures(
  labelSpecs: readonly { key: string; line1: string; line2?: string }[],
): TextureBundle {
  const corrugatedEdge = createCorrugatedEdgeTexture();
  const kraftSurface = createKraftSurfaceTexture();
  const woodDesk = createWoodDeskTexture();
  const backdrop = createBackdropTexture();
  const floor = createFloorTexture();
  const waterShimmer = createWaterShimmerTexture();
  const bannerEntry = createTitleBannerEntry();

  const textEntries: TextTextureEntry[] = [bannerEntry];
  const standLabels = new Map<string, THREE.CanvasTexture>();

  for (const spec of labelSpecs) {
    const entry = createStandLabelEntry(spec.line1, spec.line2);
    textEntries.push(entry);
    standLabels.set(spec.key, entry.texture);
  }

  return {
    corrugatedEdge,
    kraftSurface,
    woodDesk,
    backdrop,
    floor,
    waterShimmer,
    titleBanner: bannerEntry.texture,
    standLabels,
    refreshTextTextures: () => {
      for (const entry of textEntries) {
        entry.draw();
      }
    },
    dispose: () => {
      corrugatedEdge.dispose();
      kraftSurface.dispose();
      woodDesk.dispose();
      backdrop.dispose();
      floor.dispose();
      waterShimmer.dispose();
      bannerEntry.texture.dispose();
      standLabels.forEach((tex) => tex.dispose());
    },
  };
}
