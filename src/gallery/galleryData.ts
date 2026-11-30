import type { UnifiedModelId } from '../modelTypes';

export type GalleryRoomId = 'animals' | 'human' | 'food-chain';

export type GalleryViewId = 'overview' | GalleryRoomId;

export type GalleryExhibitId = 'fish' | 'dog' | 'pigeon' | 'body' | 'digestive' | 'food-chain';

export interface GalleryVec3 {
  x: number;
  y: number;
  z: number;
}

export interface GalleryCameraPose {
  position: GalleryVec3;
  target: GalleryVec3;
}

export interface GalleryRoomInfo {
  id: GalleryRoomId;
  number: 1 | 2 | 3;
  title: string;
  upperTitle: string;
  subtitle: string;
  description: string;
  accentHex: string;
  accentColor: number;
  carpetColor: number;
  centerX: number;
  camera: GalleryCameraPose;
}

export interface GalleryExhibitInfo {
  id: GalleryExhibitId;
  roomId: GalleryRoomId;
  modelId: UnifiedModelId;
  title: string;
  shortLabel: string;
  summary: string;
  badgeText: string;
  plinthPos: GalleryVec3;
  plinthSize: { width: number; height: number; depth: number };
  modelRotY: number;
  modelScale: number;
  focusCamera: GalleryCameraPose;
}

export const GALLERY_OVERVIEW_CAMERA: GalleryCameraPose = {
  position: { x: 0.0, y: 9.8, z: 53.5 },
  target: { x: 0.0, y: 3.3, z: -1.5 },
};

export const GALLERY_ROOMS: readonly GalleryRoomInfo[] = [
  {
    id: 'animals',
    number: 1,
    title: 'Cơ thể động vật',
    upperTitle: 'CƠ THỂ ĐỘNG VẬT',
    subtitle: 'Mô hình vải nỉ 2 lớp lật mở: Cá, Chó & Chim bồ câu',
    description:
      'Trưng bày ba mô hình STEM tương tác khám phá cấu tạo ngoài và các cơ quan nội tạng của cá, chó và chim bồ câu.',
    accentHex: '#1f7a4c',
    accentColor: 0x1f7a4c,
    carpetColor: 0xd8efe1,
    centerX: -19.0,
    camera: {
      position: { x: -19.0, y: 4.9, z: 12.6 },
      target: { x: -19.0, y: 3.2, z: -2.4 },
    },
  },
  {
    id: 'human',
    number: 2,
    title: 'Cơ thể con người',
    upperTitle: 'CƠ THỂ CON NGƯỜI',
    subtitle: 'Giải phẫu cơ – xương – 7 cơ quan & Hành trình hệ tiêu hóa',
    description:
      'Gồm mô hình giải phẫu cơ thể người toàn thân 3 lớp cùng bảng mô phỏng hành trình tiêu hóa thức ăn từ miệng tới hậu môn.',
    accentHex: '#2563eb',
    accentColor: 0x2563eb,
    carpetColor: 0xdbeafe,
    centerX: 0.0,
    camera: {
      position: { x: 0.0, y: 5.1, z: 13.8 },
      target: { x: 0.0, y: 3.5, z: -2.2 },
    },
  },
  {
    id: 'food-chain',
    number: 3,
    title: 'Chuỗi thức ăn',
    upperTitle: 'CHUỖI THỨC ĂN',
    subtitle: 'Sa bàn đồng lúa 6 mắt xích & tuần hoàn vật chất',
    description:
      'Sa bàn sinh thái đồng lúa gồm cây lúa, châu chấu, ếch, rắn, đại bàng và vi sinh vật phân giải nối bằng 5 mũi tên năng lượng.',
    accentHex: '#d97706',
    accentColor: 0xd97706,
    carpetColor: 0xfef3c7,
    centerX: 19.0,
    camera: {
      position: { x: 19.0, y: 5.2, z: 15.2 },
      target: { x: 19.0, y: 3.3, z: -1.8 },
    },
  },
] as const;

export const GALLERY_EXHIBITS: readonly GalleryExhibitInfo[] = [
  {
    id: 'fish',
    roomId: 'animals',
    modelId: 'fish',
    title: 'Khám phá cơ thể cá',
    shortLabel: 'Cơ thể cá',
    summary:
      'Bảng vải nỉ 2 lớp lật nắp mang và nắp thân, quan sát mang, tim, gan ruột và bóng hơi.',
    badgeText: 'Lật nắp mang & thân',
    plinthPos: { x: -24.0, y: 0.0, z: -1.4 },
    plinthSize: { width: 4.8, height: 1.45, depth: 2.2 },
    modelRotY: 0.42,
    modelScale: 0.29,
    focusCamera: {
      position: { x: -22.2, y: 3.6, z: 5.2 },
      target: { x: -24.0, y: 2.8, z: -1.4 },
    },
  },
  {
    id: 'dog',
    roomId: 'animals',
    modelId: 'dog',
    title: 'Khám phá cơ thể chó',
    shortLabel: 'Cơ thể chó',
    summary:
      'Mô hình chú chó có nắp lưng lật mở để khám phá phổi, tim ở vùng ngực và gan, dạ dày, ruột.',
    badgeText: 'Lật nắp dọc lưng',
    plinthPos: { x: -19.0, y: 0.0, z: -3.2 },
    plinthSize: { width: 5.2, height: 1.45, depth: 2.2 },
    modelRotY: 0.0,
    modelScale: 0.32,
    focusCamera: {
      position: { x: -19.0, y: 3.7, z: 4.4 },
      target: { x: -19.0, y: 2.9, z: -3.2 },
    },
  },
  {
    id: 'pigeon',
    roomId: 'animals',
    modelId: 'pigeon',
    title: 'Khám phá cơ thể chim bồ câu',
    shortLabel: 'Chim bồ câu',
    summary: 'Chiếc cánh xoay quanh đinh giấy để lộ 6 mảnh ghép: diều, tim, phổi, gan, mề và ruột.',
    badgeText: 'Xoay cánh khám phá',
    plinthPos: { x: -14.0, y: 0.0, z: -1.4 },
    plinthSize: { width: 4.8, height: 1.45, depth: 2.2 },
    modelRotY: -0.42,
    modelScale: 0.29,
    focusCamera: {
      position: { x: -15.8, y: 3.6, z: 5.2 },
      target: { x: -14.0, y: 2.8, z: -1.4 },
    },
  },
  {
    id: 'body',
    roomId: 'human',
    modelId: 'body',
    title: 'Khám phá cơ thể người',
    shortLabel: 'Cơ thể người',
    summary: 'Giải phẫu toàn thân chi tiết từ hệ cơ – xương đến 7 cơ quan tháo ghép và thẻ tên.',
    badgeText: 'Giải phẫu 3 lớp',
    plinthPos: { x: -3.8, y: 0.0, z: -2.2 },
    plinthSize: { width: 3.8, height: 1.15, depth: 3.0 },
    modelRotY: 0.16,
    modelScale: 0.3,
    focusCamera: {
      position: { x: -2.9, y: 3.9, z: 6.4 },
      target: { x: -3.8, y: 3.1, z: -2.2 },
    },
  },
  {
    id: 'digestive',
    roomId: 'human',
    modelId: 'digestive',
    title: 'Hành trình của thức ăn (Hệ tiêu hóa)',
    shortLabel: 'Hệ tiêu hóa',
    summary: 'Mô phỏng ống thực quản co bóp đẩy thức ăn qua dạ dày túi zip, ruột non và ruột già.',
    badgeText: 'Đường đi tiêu hóa',
    plinthPos: { x: 3.8, y: 0.0, z: -2.2 },
    plinthSize: { width: 4.4, height: 1.15, depth: 2.2 },
    modelRotY: -0.22,
    modelScale: 0.33,
    focusCamera: {
      position: { x: 2.9, y: 4.0, z: 6.4 },
      target: { x: 3.8, y: 3.3, z: -2.2 },
    },
  },
  {
    id: 'food-chain',
    roomId: 'food-chain',
    modelId: 'food-chain',
    title: 'Chuỗi thức ăn trên đồng lúa',
    shortLabel: 'Chuỗi thức ăn',
    summary:
      'Sa bàn đồng lúa với 6 mắt xích, 5 mũi tên truyền năng lượng và chu trình phân giải vật chất.',
    badgeText: 'Sa bàn 6 mắt xích',
    plinthPos: { x: 19.0, y: 0.0, z: -1.8 },
    plinthSize: { width: 9.2, height: 1.35, depth: 3.4 },
    modelRotY: 0.0,
    modelScale: 0.45,
    focusCamera: {
      position: { x: 19.0, y: 4.5, z: 6.8 },
      target: { x: 19.0, y: 2.2, z: -1.8 },
    },
  },
] as const;

export function getGalleryRoomById(id: GalleryRoomId): GalleryRoomInfo {
  const found = GALLERY_ROOMS.find((r) => r.id === id);
  if (!found) {
    throw new Error(`Không tìm thấy phòng trưng bày: ${id}`);
  }
  return found;
}

export function getGalleryExhibitById(id: GalleryExhibitId): GalleryExhibitInfo {
  const found = GALLERY_EXHIBITS.find((e) => e.id === id);
  if (!found) {
    throw new Error(`Không tìm thấy sản phẩm trưng bày: ${id}`);
  }
  return found;
}

export function getExhibitsForRoom(roomId: GalleryRoomId): readonly GalleryExhibitInfo[] {
  return GALLERY_EXHIBITS.filter((e) => e.roomId === roomId);
}
