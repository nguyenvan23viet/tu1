import { describe, expect, it } from 'vitest';
import {
  PIGEON_CAMERA_PRESETS,
  PIGEON_CRAFT_STEPS,
  PIGEON_INTERNAL_ORGANS,
  PIGEON_OUTER_PARTS,
  PIGEON_PARTS,
  PIGEON_QUIZ_QUESTIONS,
  getPigeonOrganById,
  getPigeonPartById,
} from '../src/pigeon/pigeonData';

describe('pigeonData', () => {
  it('defines 6 external parts and 6 internal Velcro organs matching the prompt specification', () => {
    expect(PIGEON_OUTER_PARTS).toHaveLength(6);
    expect(PIGEON_INTERNAL_ORGANS).toHaveLength(6);
    expect(PIGEON_PARTS).toHaveLength(12);

    expect(PIGEON_INTERNAL_ORGANS.map((o) => o.name)).toEqual([
      'Diều',
      'Tim',
      'Phổi',
      'Gan',
      'Mề (dạ dày cơ)',
      'Ruột',
    ]);

    expect(getPigeonOrganById('crop').modelRepresentation).toBe('Túi vàng ở gốc cổ');
    expect(getPigeonOrganById('gizzard').modelRepresentation).toBe('Khối bầu dục màu tím');
    expect(getPigeonPartById('wing').functionDesc).toContain('bay');
  });

  it('defines 3 craft steps, 6 quiz questions (Q1 multi-target), and 4 camera presets', () => {
    expect(PIGEON_CRAFT_STEPS).toHaveLength(3);
    expect(PIGEON_QUIZ_QUESTIONS).toHaveLength(6);
    expect(PIGEON_QUIZ_QUESTIONS[0].question).toContain(
      'Chim bồ câu nuốt hạt mà không nhai. Bộ phận nào giữ hạt, bộ phận nào nghiền hạt?',
    );
    expect(PIGEON_QUIZ_QUESTIONS[0].targetPartIds).toEqual(['crop', 'gizzard']);
    expect(PIGEON_CAMERA_PRESETS).toHaveLength(4);
  });
});
