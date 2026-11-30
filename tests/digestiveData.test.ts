import { describe, expect, it } from 'vitest';
import {
  ASSEMBLY_STEPS,
  DIGESTIVE_CAMERA_PRESETS,
  DIGESTIVE_ORGANS,
  PATHWAY_STAGES,
  getDigestiveOrganById,
  getPathwayStageById,
} from '../src/digestive/digestiveData';

describe('digestiveData', () => {
  it('defines all 6 digestive organs matching the Vietnamese STEM table', () => {
    expect(DIGESTIVE_ORGANS).toHaveLength(6);
    expect(DIGESTIVE_ORGANS.map((o) => o.name)).toEqual([
      'Miệng',
      'Thực quản',
      'Dạ dày',
      'Ruột non',
      'Ruột già',
      'Trực tràng và hậu môn',
    ]);
    for (const organ of DIGESTIVE_ORGANS) {
      expect(organ.materialDesc.length).toBeGreaterThan(5);
      expect(organ.functionDesc.length).toBeGreaterThan(10);
    }
  });

  it('defines 4 assembly steps and 7 ordered pathway stages', () => {
    expect(ASSEMBLY_STEPS).toHaveLength(4);
    expect(PATHWAY_STAGES.map((s) => s.label)).toEqual([
      'Miệng',
      'Thực quản',
      'Dạ dày',
      'Ruột non',
      'Ruột già',
      'Trực tràng',
      'Hậu môn',
    ]);
  });

  it('resolves organs, pathway stages, and 4 camera presets', () => {
    expect(getDigestiveOrganById('stomach').materialDesc).toContain('Túi zip');
    expect(getPathwayStageById('anus').organId).toBe('rectum_anus');
    expect(DIGESTIVE_CAMERA_PRESETS).toHaveLength(4);
  });
});
