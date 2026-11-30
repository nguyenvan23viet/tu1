import { describe, expect, it } from 'vitest';
import {
  TRUNG_BATTLE_STEPS,
  TRUNG_CAMERA_PRESETS,
  TRUNG_GRAVITY_ANCHORS,
  TRUNG_PARTS,
  TRUNG_QUIZ_QUESTIONS,
  TRUNG_STEM_PRINCIPLES,
  getTrungBattleStep,
  getTrungPartById,
} from '../src/trung/trungData';

describe('trungData', () => {
  it('defines all 7 diorama parts matching the classroom STEM specification', () => {
    expect(TRUNG_PARTS).toHaveLength(7);
    expect(TRUNG_PARTS.map((p) => p.id)).toEqual([
      'base-frame',
      'backdrop-board',
      'terrain-hills',
      'river-fields',
      'hai-ba-trung',
      'rebel-army',
      'han-fortress',
    ]);
    expect(getTrungPartById('hai-ba-trung').elevationTier).toContain('Tầng 3');
    expect(getTrungPartById('han-fortress').name).toContain('Quân Hán');
  });

  it('provides 6 camera presets, 5 battle steps, 2 STEM principles, gravity anchors, and 6 quiz items', () => {
    expect(TRUNG_CAMERA_PRESETS).toHaveLength(6);
    expect(TRUNG_BATTLE_STEPS).toHaveLength(5);
    expect(getTrungBattleStep(99).stepNumber).toBe(5);
    expect(TRUNG_STEM_PRINCIPLES).toHaveLength(2);
    expect(TRUNG_GRAVITY_ANCHORS).toHaveLength(4);
    expect(TRUNG_QUIZ_QUESTIONS).toHaveLength(6);

    const validPartIds = new Set(TRUNG_PARTS.map((p) => p.id));
    for (const q of TRUNG_QUIZ_QUESTIONS) {
      expect(validPartIds.has(q.correctPartId)).toBe(true);
    }
  });
});
