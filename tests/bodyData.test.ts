import { describe, expect, it } from 'vitest';
import {
  BODY_CAMERA_VIEWS,
  BODY_ORGANS,
  COORDINATION_SCENARIOS,
  getBodyOrganById,
} from '../src/body/bodyData';

describe('bodyData', () => {
  it('defines all 7 organs matching the STEM table', () => {
    expect(BODY_ORGANS).toHaveLength(7);
    expect(BODY_ORGANS.map((o) => o.name)).toEqual([
      'Não',
      'Phổi',
      'Tim',
      'Gan',
      'Dạ dày',
      'Ruột non',
      'Ruột già',
    ]);
    for (const organ of BODY_ORGANS) {
      expect(organ.locationDesc.length).toBeGreaterThan(4);
      expect(organ.functionDesc.length).toBeGreaterThan(8);
    }
  });

  it('enforces anatomical mirror coordinates (viewer left -X = character right)', () => {
    const liver = getBodyOrganById('liver');
    const heart = getBodyOrganById('heart');
    const stomach = getBodyOrganById('stomach');

    // Liver is on character's right => viewer's left (-X)
    expect(liver.targetPos.x).toBeLessThan(0);
    // Heart and stomach lean toward character's left => viewer's right (+X)
    expect(heart.targetPos.x).toBeGreaterThan(0);
    expect(stomach.targetPos.x).toBeGreaterThan(0);
  });

  it('defines 4 camera views matching the studio viewer and 3 coordination scenarios', () => {
    expect(BODY_CAMERA_VIEWS.map((v) => v.label)).toEqual([
      'Mặt trước',
      'Mặt sau',
      'Mặt bên',
      'Phối cảnh',
    ]);
    expect(COORDINATION_SCENARIOS).toHaveLength(3);
    expect(COORDINATION_SCENARIOS[0].involvedOrgans).toEqual(['lungs', 'heart']);
  });
});
