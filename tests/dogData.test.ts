import { describe, expect, it } from 'vitest';
import {
  DOG_CAMERA_PRESETS,
  DOG_CRAFT_STEPS,
  DOG_INTERNAL_ORGANS,
  DOG_OUTER_PARTS,
  DOG_PARTS,
  DOG_QUIZ_QUESTIONS,
  getDogOrganById,
  getDogPartById,
} from '../src/dog/dogData';

describe('dogData', () => {
  it('defines 5 outer parts and 5 internal Velcro organs matching the Vietnamese specification', () => {
    expect(DOG_OUTER_PARTS).toHaveLength(5);
    expect(DOG_INTERNAL_ORGANS).toHaveLength(5);
    expect(DOG_PARTS).toHaveLength(10);

    expect(DOG_INTERNAL_ORGANS.map((o) => o.name)).toEqual([
      'Phổi',
      'Tim',
      'Gan',
      'Dạ dày',
      'Ruột',
    ]);
    expect(getDogOrganById('lungs').modelRepresentation).toBe('Hai mảnh màu hồng ở vùng ngực');
    expect(getDogOrganById('stomach').modelRepresentation).toBe('Túi cong màu cam, gần gan');
    expect(getDogPartById('legs').name).toBe('Bốn chân');
  });

  it('defines 3 craft steps, 5 classroom questions (Q1 Lungs+Heart), and 4 camera presets', () => {
    expect(DOG_CRAFT_STEPS).toHaveLength(3);
    expect(DOG_QUIZ_QUESTIONS).toHaveLength(5);
    expect(DOG_QUIZ_QUESTIONS[0].question).toContain('Khi chú chó chạy theo quả bóng');
    expect(DOG_QUIZ_QUESTIONS[0].targetPartIds).toEqual(['lungs', 'heart']);
    expect(DOG_CAMERA_PRESETS).toHaveLength(4);
  });
});
