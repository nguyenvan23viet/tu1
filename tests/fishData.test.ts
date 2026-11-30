import { describe, expect, it } from 'vitest';
import {
  FISH_CAMERA_PRESETS,
  FISH_CLASSROOM_QUESTIONS,
  FISH_CRAFT_STEPS,
  FISH_INTERNAL_ORGANS,
  FISH_PARTS,
  getFishOrganById,
  getFishPartById,
} from '../src/fish/fishData';

describe('fishData', () => {
  it('defines all 7 fish STEM parts matching the Vietnamese specification table', () => {
    expect(FISH_PARTS).toHaveLength(7);
    expect(FISH_PARTS.map((p) => p.name)).toEqual([
      'Mắt và miệng',
      'Vảy',
      'Vây và đuôi',
      'Mang',
      'Tim',
      'Gan và ruột',
      'Bóng hơi',
    ]);
    for (const part of FISH_PARTS) {
      expect(part.modelRepresentation.length).toBeGreaterThan(5);
      expect(part.functionDesc.length).toBeGreaterThan(8);
    }
  });

  it('defines 4 Velcro-backed internal organs, 3 craft steps, and 6 classroom questions', () => {
    expect(FISH_INTERNAL_ORGANS).toHaveLength(4);
    expect(FISH_CRAFT_STEPS).toHaveLength(3);
    expect(FISH_CLASSROOM_QUESTIONS).toHaveLength(6);
    expect(FISH_CLASSROOM_QUESTIONS[0].question).toContain('Nước đi vào miệng cá');
    expect(FISH_CLASSROOM_QUESTIONS[0].targetPartId).toBe('gills');
  });

  it('resolves parts/organs by ID and exposes 4 camera presets', () => {
    expect(getFishPartById('swim_bladder').functionDesc).toContain('độ nổi');
    expect(getFishOrganById('liver_intestines').name).toBe('Gan và ruột');
    expect(FISH_CAMERA_PRESETS).toHaveLength(4);
  });
});
