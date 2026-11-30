import { describe, expect, it } from 'vitest';
import {
  GALLERY_EXHIBITS,
  GALLERY_OVERVIEW_CAMERA,
  GALLERY_ROOMS,
  getExhibitsForRoom,
  getGalleryExhibitById,
  getGalleryRoomById,
} from '../src/gallery/galleryData';

describe('galleryData', () => {
  it('defines the 3 requested exhibition rooms with exact Vietnamese titles', () => {
    expect(GALLERY_ROOMS).toHaveLength(3);
    expect(GALLERY_ROOMS.map((r) => r.title)).toEqual([
      'Cơ thể động vật',
      'Cơ thể con người',
      'Chuỗi thức ăn',
    ]);
    expect(GALLERY_OVERVIEW_CAMERA.position.z).toBeGreaterThan(30);
    expect(getGalleryRoomById('animals').upperTitle).toBe('CƠ THỂ ĐỘNG VẬT');
  });

  it('distributes all 6 STEM 3D models accurately across the 3 themed rooms', () => {
    expect(GALLERY_EXHIBITS).toHaveLength(6);

    const animalExhibits = getExhibitsForRoom('animals');
    expect(animalExhibits.map((e) => e.id)).toEqual(['fish', 'dog', 'pigeon']);

    const humanExhibits = getExhibitsForRoom('human');
    expect(humanExhibits.map((e) => e.id)).toEqual(['body', 'digestive']);

    const foodExhibits = getExhibitsForRoom('food-chain');
    expect(foodExhibits.map((e) => e.id)).toEqual(['food-chain']);

    expect(getGalleryExhibitById('dog').modelId).toBe('dog');
    expect(getGalleryExhibitById('food-chain').title).toContain('đồng lúa');
  });
});
