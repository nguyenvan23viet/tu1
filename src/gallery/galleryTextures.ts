import * as THREE from 'three';
import {
  GALLERY_EXHIBITS,
  GALLERY_ROOMS,
  type GalleryExhibitId,
  type GalleryRoomId,
} from './galleryData';

export interface GalleryTextureBundle {
  concourseFloor: THREE.CanvasTexture;
  roomFloors: Map<GalleryRoomId, THREE.CanvasTexture>;
  roomSigns: Map<GalleryRoomId, THREE.CanvasTexture>;
  exhibitPlaques: Map<GalleryExhibitId, THREE.CanvasTexture>;
  humanPoster: THREE.CanvasTexture;
  foodChainPoster: THREE.CanvasTexture;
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

function createConcourseFloorTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#dfe5e2';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(130, 145, 140, 0.22)';
  ctx.lineWidth = 2;
  const step = 128;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  return configureTexture(c, 14, 7, THREE.RepeatWrapping);
}

function createRoomFloorTexture(roomId: GalleryRoomId): THREE.CanvasTexture {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;

  if (roomId === 'animals') {
    ctx.fillStyle = '#d9eadf';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(31, 122, 76, 0.08)';
    for (let y = 0; y < size; y += 64) {
      ctx.fillRect(0, y, size, 30);
    }
    ctx.strokeStyle = 'rgba(31, 122, 76, 0.16)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= size; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }
  } else if (roomId === 'human') {
    ctx.fillStyle = '#dde8f8';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.18)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= size; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#efe2c2';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(180, 120, 40, 0.18)';
    ctx.lineWidth = 2.5;
    for (let y = 0; y <= size; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
  }

  return configureTexture(c, 4, 3, THREE.RepeatWrapping);
}

function createRoomSignEntry(
  number: number,
  upperTitle: string,
  subtitle: string,
  accentHex: string,
): TextEntry {
  const w = 1360;
  const h = 240;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  const texture = configureTexture(c, 1, 1);

  const draw = () => {
    ctx.clearRect(0, 0, w, h);

    // Architectural dark museum fascia header + bright accent top bar
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(10, 10, w - 20, h - 20, 26);
    ctx.fillStyle = '#15202b';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = accentHex;
    ctx.stroke();
    ctx.restore();

    // Accent pill ("PHÒNG 1" / "PHÒNG 2" / "PHÒNG 3")
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(w / 2 - 125, 22, 250, 40, 20);
    ctx.fillStyle = accentHex;
    ctx.fill();
    ctx.font = '800 24px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`PHÒNG ${number}`, w / 2, 43);
    ctx.restore();

    // Main title
    ctx.save();
    ctx.font = '800 76px "Baloo 2", "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(upperTitle, w / 2, 118);

    // Subtitle
    ctx.font = '600 28px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = '#d4e2ec';
    ctx.fillText(subtitle, w / 2, 186);
    ctx.restore();

    texture.needsUpdate = true;
  };

  draw();
  return { texture, draw };
}

function createPlaqueEntry(title: string, badgeText: string, accentHex: string): TextEntry {
  const w = 640;
  const h = 160;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  const texture = configureTexture(c, 1, 1);

  const draw = () => {
    ctx.fillStyle = '#fdfaf2';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.font = '700 24px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText.toUpperCase(), w / 2, 44);

    ctx.font = '800 40px "Baloo 2", "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = '#1d2922';
    ctx.fillText(title, w / 2, 108);

    texture.needsUpdate = true;
  };

  draw();
  return { texture, draw };
}

function createWallPosterEntry(
  heading: string,
  accentHex: string,
  bullets: readonly string[],
): TextEntry {
  const w = 760;
  const h = 440;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  const texture = configureTexture(c, 1, 1);

  const draw = () => {
    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, w, 78);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    ctx.font = '800 32px "Baloo 2", "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(heading, w / 2, 40);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1e293b';
    ctx.font = '600 22px "Be Vietnam Pro", sans-serif';
    bullets.forEach((line, idx) => {
      const y = 132 + idx * 56;
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.arc(46, y, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1e293b';
      ctx.fillText(line, 68, y, w - 96);
    });

    texture.needsUpdate = true;
  };

  draw();
  return { texture, draw };
}

export function createGalleryTextures(): GalleryTextureBundle {
  const concourseFloor = createConcourseFloorTexture();
  const roomFloors = new Map<GalleryRoomId, THREE.CanvasTexture>();
  const roomSigns = new Map<GalleryRoomId, THREE.CanvasTexture>();
  const exhibitPlaques = new Map<GalleryExhibitId, THREE.CanvasTexture>();
  const textEntries: TextEntry[] = [];

  for (const room of GALLERY_ROOMS) {
    roomFloors.set(room.id, createRoomFloorTexture(room.id));
    const signEntry = createRoomSignEntry(
      room.number,
      room.upperTitle,
      room.subtitle,
      room.accentHex,
    );
    textEntries.push(signEntry);
    roomSigns.set(room.id, signEntry.texture);
  }

  for (const ex of GALLERY_EXHIBITS) {
    const room = GALLERY_ROOMS.find((r) => r.id === ex.roomId)!;
    const plaqueEntry = createPlaqueEntry(ex.shortLabel, ex.badgeText, room.accentHex);
    textEntries.push(plaqueEntry);
    exhibitPlaques.set(ex.id, plaqueEntry.texture);
  }

  const humanPosterEntry = createWallPosterEntry('HỆ CƠ QUAN CON NGƯỜI', '#2563eb', [
    'Não & Tim: Điều khiển và bơm máu tuần hoàn',
    'Phổi: Trao đổi khí Ôxy và Các-bô-níc',
    'Gan & Dạ dày: Tiêu hóa thức ăn',
    'Ruột non & Ruột già: Hấp thụ dinh dưỡng & nước',
    'Bấm vào mô hình bên dưới để mở thực hành 3D',
  ]);
  const foodChainPosterEntry = createWallPosterEntry('DÒNG NĂNG LƯỢNG ĐỒNG LÚA', '#d97706', [
    '1. Cây lúa (Sản xuất) → 2. Châu chấu (Bậc 1)',
    '3. Ếch (Bậc 2) → 4. Rắn (Bậc 3) → 5. Đại bàng (Bậc 4)',
    '6. Vi khuẩn & Nấm: Phân giải xác → Khoáng cho đất',
    '5 mũi tên cam chỉ chiều truyền năng lượng',
    'Bấm vào sa bàn để mô phỏng & tự sắp xếp',
  ]);
  textEntries.push(humanPosterEntry, foodChainPosterEntry);

  return {
    concourseFloor,
    roomFloors,
    roomSigns,
    exhibitPlaques,
    humanPoster: humanPosterEntry.texture,
    foodChainPoster: foodChainPosterEntry.texture,
    refreshTextTextures: () => {
      for (const entry of textEntries) {
        entry.draw();
      }
    },
    dispose: () => {
      concourseFloor.dispose();
      roomFloors.forEach((t) => t.dispose());
      roomSigns.forEach((t) => t.dispose());
      exhibitPlaques.forEach((t) => t.dispose());
      humanPosterEntry.texture.dispose();
      foodChainPosterEntry.texture.dispose();
    },
  };
}
