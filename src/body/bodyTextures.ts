import * as THREE from 'three';
import { BODY_ORGANS, type BodyOrganId } from './bodyData';

export interface BodyTextureBundle {
  muscleAlbedo: THREE.CanvasTexture;
  muscleBump: THREE.CanvasTexture;
  brainAlbedo: THREE.CanvasTexture;
  brainBump: THREE.CanvasTexture;
  lungAlbedo: THREE.CanvasTexture;
  lungBump: THREE.CanvasTexture;
  boneAlbedo: THREE.CanvasTexture;
  boneBump: THREE.CanvasTexture;
  velcroTexture: THREE.CanvasTexture;
  nameCards: Map<BodyOrganId, THREE.CanvasTexture>;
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

/**
 * High-res striated anatomical muscle fascicles (along V = 0..1) that fade smoothly
 * into silvery-white fibrous tendons at both origin (v < 0.14) and insertion (v > 0.86).
 */
function createMuscleTextures(): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 512;
  const cAlb = makeCanvas(w, h);
  const cBump = makeCanvas(w, h);
  const ctxA = cAlb.getContext('2d')!;
  const ctxB = cBump.getContext('2d')!;

  // Base rich crimson-terracotta muscle body
  const baseGrad = ctxA.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0.0, '#e9dfd8');
  baseGrad.addColorStop(0.11, '#cbb1a9');
  baseGrad.addColorStop(0.22, '#b64f44');
  baseGrad.addColorStop(0.5, '#be584b');
  baseGrad.addColorStop(0.78, '#b64f44');
  baseGrad.addColorStop(0.89, '#cbb1a9');
  baseGrad.addColorStop(1.0, '#e9dfd8');
  ctxA.fillStyle = baseGrad;
  ctxA.fillRect(0, 0, w, h);

  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, w, h);

  // Fine parallel muscle fascicle bundles along vertical V axis
  const rand = seededRand(811);
  for (let x = 0; x < w; x += 6) {
    const shade = rand();
    const wavePhase = rand() * Math.PI * 2;
    ctxA.strokeStyle =
      shade > 0.55
        ? 'rgba(242, 165, 148, 0.22)'
        : shade > 0.22
          ? 'rgba(116, 30, 24, 0.28)'
          : 'rgba(245, 226, 220, 0.18)';
    ctxA.lineWidth = 2 + rand() * 2.5;

    ctxB.strokeStyle = shade > 0.5 ? 'rgba(220,220,220,0.45)' : 'rgba(50,50,50,0.45)';
    ctxB.lineWidth = 2.5;

    ctxA.beginPath();
    ctxB.beginPath();
    for (let y = 0; y <= h; y += 16) {
      const dx = Math.sin(y * 0.025 + wavePhase) * 2.2;
      if (y === 0) {
        ctxA.moveTo(x + dx, y);
        ctxB.moveTo(x + dx, y);
      } else {
        ctxA.lineTo(x + dx, y);
        ctxB.lineTo(x + dx, y);
      }
    }
    ctxA.stroke();
    ctxB.stroke();
  }

  // Silvery-white tendon aponeurosis sheen near top & bottom ends (v < 0.16 and v > 0.84)
  const topTendon = ctxA.createLinearGradient(0, 0, 0, h * 0.18);
  topTendon.addColorStop(0, 'rgba(240, 234, 226, 0.96)');
  topTendon.addColorStop(0.55, 'rgba(232, 218, 210, 0.58)');
  topTendon.addColorStop(1, 'rgba(232, 218, 210, 0)');
  ctxA.fillStyle = topTendon;
  ctxA.fillRect(0, 0, w, h * 0.18);

  const botTendon = ctxA.createLinearGradient(0, h * 0.82, 0, h);
  botTendon.addColorStop(0, 'rgba(232, 218, 210, 0)');
  botTendon.addColorStop(0.45, 'rgba(232, 218, 210, 0.58)');
  botTendon.addColorStop(1, 'rgba(240, 234, 226, 0.96)');
  ctxA.fillStyle = botTendon;
  ctxA.fillRect(0, h * 0.82, w, h * 0.18);

  // Fine silvery fascia lines inside tendon zones
  for (let i = 0; i < 160; i++) {
    const x = rand() * w;
    ctxA.strokeStyle = 'rgba(255, 250, 245, 0.36)';
    ctxA.lineWidth = 1.5;
    ctxA.beginPath();
    ctxA.moveTo(x, 0);
    ctxA.lineTo(x + (rand() - 0.5) * 6, h * (0.08 + rand() * 0.1));
    ctxA.stroke();

    ctxA.beginPath();
    ctxA.moveTo(x, h);
    ctxA.lineTo(x + (rand() - 0.5) * 6, h * (0.82 + rand() * 0.1));
    ctxA.stroke();
  }

  return {
    albedo: configureTexture(cAlb, true, 1, 1, THREE.ClampToEdgeWrapping),
    bump: configureTexture(cBump, false, 1, 1, THREE.ClampToEdgeWrapping),
  };
}

function createBrainTextures(): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const cAlb = makeCanvas(size, size);
  const cBump = makeCanvas(size, size);
  const ctxA = cAlb.getContext('2d')!;
  const ctxB = cBump.getContext('2d')!;

  ctxA.fillStyle = '#f2a4ae';
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#a0a0a0';
  ctxB.fillRect(0, 0, size, size);

  const rand = seededRand(412);
  ctxA.lineCap = 'round';
  ctxB.lineCap = 'round';

  // Sinuous cerebral sulci grooves + fine capillary vessels
  for (let i = 0; i < 54; i++) {
    let x = rand() * size;
    let y = rand() * size;
    ctxA.strokeStyle = 'rgba(176, 82, 96, 0.48)';
    ctxA.lineWidth = 5 + rand() * 4;
    ctxB.strokeStyle = 'rgba(28, 28, 28, 0.65)';
    ctxB.lineWidth = 6 + rand() * 4;

    ctxA.beginPath();
    ctxB.beginPath();
    ctxA.moveTo(x, y);
    ctxB.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.5) * 90;
      y += (rand() - 0.5) * 90;
      ctxA.lineTo(x, y);
      ctxB.lineTo(x, y);
    }
    ctxA.stroke();
    ctxB.stroke();
  }

  // Fine pale capillary highlights
  for (let i = 0; i < 40; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctxA.strokeStyle = 'rgba(210, 48, 66, 0.25)';
    ctxA.lineWidth = 1.2;
    ctxA.beginPath();
    ctxA.moveTo(x, y);
    ctxA.quadraticCurveTo(
      x + (rand() - 0.5) * 60,
      y + (rand() - 0.5) * 60,
      x + (rand() - 0.5) * 90,
      y + (rand() - 0.5) * 90,
    );
    ctxA.stroke();
  }

  return {
    albedo: configureTexture(cAlb, true, 1, 1, THREE.RepeatWrapping),
    bump: configureTexture(cBump, false, 1, 1, THREE.RepeatWrapping),
  };
}

function createLungTextures(): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const cAlb = makeCanvas(size, size);
  const cBump = makeCanvas(size, size);
  const ctxA = cAlb.getContext('2d')!;
  const ctxB = cBump.getContext('2d')!;

  ctxA.fillStyle = '#f18c9b';
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#909090';
  ctxB.fillRect(0, 0, size, size);

  const rand = seededRand(523);
  // Subtle polygonal pulmonary lobule network
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 14;
    ctxA.fillStyle = rand() > 0.5 ? 'rgba(255, 198, 206, 0.24)' : 'rgba(206, 108, 122, 0.18)';
    ctxA.strokeStyle = 'rgba(165, 86, 98, 0.22)';
    ctxA.lineWidth = 1.5;
    ctxA.beginPath();
    ctxA.arc(x, y, r, 0, Math.PI * 2);
    ctxA.fill();
    ctxA.stroke();

    ctxB.fillStyle = 'rgba(180, 180, 180, 0.35)';
    ctxB.strokeStyle = 'rgba(60, 60, 60, 0.3)';
    ctxB.beginPath();
    ctxB.arc(x, y, r, 0, Math.PI * 2);
    ctxB.fill();
    ctxB.stroke();
  }

  return {
    albedo: configureTexture(cAlb, true, 1, 1, THREE.RepeatWrapping),
    bump: configureTexture(cBump, false, 1, 1, THREE.RepeatWrapping),
  };
}

function createBoneTextures(): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 256;
  const cAlb = makeCanvas(size, size);
  const cBump = makeCanvas(size, size);
  const ctxA = cAlb.getContext('2d')!;
  const ctxB = cBump.getContext('2d')!;

  ctxA.fillStyle = '#ece5d5';
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  const rand = seededRand(634);
  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctxA.fillStyle = rand() > 0.5 ? 'rgba(255,252,245,0.22)' : 'rgba(178,162,140,0.16)';
    ctxA.fillRect(x, y, 2, 4);
    ctxB.fillStyle = rand() > 0.5 ? 'rgba(155,155,155,0.3)' : 'rgba(95,95,95,0.3)';
    ctxB.fillRect(x, y, 2, 4);
  }

  return {
    albedo: configureTexture(cAlb, true, 1, 1, THREE.RepeatWrapping),
    bump: configureTexture(cBump, false, 1, 1, THREE.RepeatWrapping),
  };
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

function createNameCardEntry(name: string, accentHex: number): TextEntry {
  const w = 512;
  const h = 164;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  const texture = configureTexture(c, true);
  const accentCss = `#${accentHex.toString(16).padStart(6, '0')}`;

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#181d25';
    ctx.fillRect(0, 0, w, h);

    drawRoundedRect(ctx, 8, 8, w - 16, h - 16, 28);
    ctx.fillStyle = '#faf8f2';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = accentCss;
    ctx.stroke();

    ctx.fillStyle = accentCss;
    ctx.beginPath();
    ctx.arc(54, h / 2, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#161b22';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 62px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(name, w * 0.56, h / 2 + 3);

    texture.needsUpdate = true;
  };

  draw();
  return { texture, draw };
}

export function createBodyTextures(): BodyTextureBundle {
  const muscle = createMuscleTextures();
  const brain = createBrainTextures();
  const lung = createLungTextures();
  const bone = createBoneTextures();
  const velcroTexture = createVelcroTexture();

  const textEntries: TextEntry[] = [];
  const nameCards = new Map<BodyOrganId, THREE.CanvasTexture>();

  for (const organ of BODY_ORGANS) {
    const entry = createNameCardEntry(organ.name, organ.colorHex);
    textEntries.push(entry);
    nameCards.set(organ.id, entry.texture);
  }

  return {
    muscleAlbedo: muscle.albedo,
    muscleBump: muscle.bump,
    brainAlbedo: brain.albedo,
    brainBump: brain.bump,
    lungAlbedo: lung.albedo,
    lungBump: lung.bump,
    boneAlbedo: bone.albedo,
    boneBump: bone.bump,
    velcroTexture,
    nameCards,
    refreshTextTextures: () => {
      for (const entry of textEntries) {
        entry.draw();
      }
    },
    dispose: () => {
      muscle.albedo.dispose();
      muscle.bump.dispose();
      brain.albedo.dispose();
      brain.bump.dispose();
      lung.albedo.dispose();
      lung.bump.dispose();
      bone.albedo.dispose();
      bone.bump.dispose();
      velcroTexture.dispose();
      nameCards.forEach((tex) => tex.dispose());
    },
  };
}
