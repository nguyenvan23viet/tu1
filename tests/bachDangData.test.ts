import { describe, expect, it } from 'vitest';
import {
  BACH_DANG_CAMERA_PRESETS,
  BACH_DANG_LABELS,
  BACH_DANG_PARTS,
  BACH_DANG_PHASES,
  BACH_DANG_QUIZ_QUESTIONS,
  getBachDangPartById,
  getBachDangPhase,
} from '../src/bachdang/bachDangData';

describe('bachDangData', () => {
  it('defines all 6 diorama tactical parts and 7 callout labels', () => {
    expect(BACH_DANG_PARTS).toHaveLength(6);
    expect(BACH_DANG_LABELS).toHaveLength(7);
    expect(getBachDangPartById('river-stakes').shortLabel).toContain('Bãi cọc');
    expect(getBachDangPartById('nam-han-fleet').name).toContain('Lưu Hoằng Thao');
  });

  it('orders the 3 battle phases from high tide trap to receding tide counterattack', () => {
    expect(BACH_DANG_PHASES).toHaveLength(3);
    expect(BACH_DANG_PHASES[0].targetTide).toBe(1.0);
    expect(BACH_DANG_PHASES[1].targetTide).toBeGreaterThan(0.8);
    expect(BACH_DANG_PHASES[2].targetTide).toBeLessThan(0.1);
    expect(getBachDangPhase(99).phaseNumber).toBe(3);

    expect(BACH_DANG_CAMERA_PRESETS).toHaveLength(6);
    expect(BACH_DANG_QUIZ_QUESTIONS).toHaveLength(6);
    const validIds = new Set(BACH_DANG_PARTS.map((p) => p.id));
    for (const q of BACH_DANG_QUIZ_QUESTIONS) {
      expect(validIds.has(q.correctPartId)).toBe(true);
    }
  });
});
