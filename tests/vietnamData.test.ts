import { describe, expect, it } from 'vitest';
import {
  VIETNAM_CAMERA_PRESETS,
  VIETNAM_PROVINCES,
  VIETNAM_QUIZ_QUESTIONS,
  VIETNAM_REGIONS,
  getProvincesByRegion,
  getVietnamProvinceById,
  searchVietnamProvinces,
} from '../src/vietnam/vietnamData';

describe('vietnamData', () => {
  it('contains all 63 Vietnamese provinces plus Hoàng Sa and Trường Sa with valid geometry', () => {
    expect(VIETNAM_PROVINCES).toHaveLength(65);
    expect(VIETNAM_REGIONS).toHaveLength(8);
    expect(VIETNAM_CAMERA_PRESETS).toHaveLength(5);

    const uniqueIds = new Set(VIETNAM_PROVINCES.map((p) => p.id));
    expect(uniqueIds.size).toBe(65);

    for (const p of VIETNAM_PROVINCES) {
      expect(p.polygons.length).toBeGreaterThan(0);
      expect(p.polygons[0].length).toBeGreaterThanOrEqual(3);
      expect(p.depth).toBeGreaterThan(0.1);
    }

    expect(getVietnamProvinceById('ha-noi').regionId).toBe('dong-bang-hong');
    expect(getVietnamProvinceById('hoang-sa').regionId).toBe('bien-dao');
    expect(getVietnamProvinceById('truong-sa').regionId).toBe('bien-dao');
  });

  it('filters regions and supports accent-insensitive Vietnamese search cleanly', () => {
    expect(getProvincesByRegion('tay-nguyen')).toHaveLength(5);
    expect(getProvincesByRegion('dbscl')).toHaveLength(13);
    expect(getProvincesByRegion('bien-dao')).toHaveLength(2);

    expect(searchVietnamProvinces('da nang').some((p) => p.id === 'da-nang')).toBe(true);
    expect(searchVietnamProvinces('Đà Lạt').some((p) => p.id === 'lam-dong')).toBe(true);

    const validIds = new Set(VIETNAM_PROVINCES.map((p) => p.id));
    for (const q of VIETNAM_QUIZ_QUESTIONS) {
      expect(validIds.has(q.correctProvinceId)).toBe(true);
    }
  });
});
