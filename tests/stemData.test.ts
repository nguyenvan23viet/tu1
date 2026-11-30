import { describe, expect, it } from 'vitest';
import {
  CAMERA_PRESETS,
  ENERGY_FLOW_STEPS,
  FOOD_CHAIN_LINKS,
  STEM_PARTS,
  WORLD_LAYOUT,
  getLinkById,
  getStemPartById,
} from '../src/data/stemData';

describe('stemData', () => {
  it('defines all 10 STEM parts matching STT 1..10', () => {
    expect(STEM_PARTS).toHaveLength(10);
    STEM_PARTS.forEach((part, index) => {
      expect(part.stt).toBe(index + 1);
      expect(part.id).toBe(`part-${index + 1}`);
      expect(part.name.length).toBeGreaterThan(5);
      expect(part.functionDesc.length).toBeGreaterThan(10);
    });
  });

  it('defines the 6 food chain links in exact ecological order', () => {
    expect(FOOD_CHAIN_LINKS.map((l) => l.id)).toEqual([
      'rice',
      'grasshopper',
      'frog',
      'snake',
      'eagle',
      'decomposers',
    ]);
    expect(FOOD_CHAIN_LINKS[5].labelLine1).toBe('Vi sinh vật');
    expect(FOOD_CHAIN_LINKS[5].labelLine2).toBe('Phân giải xác đại bàng');
  });

  it('defines 6 energy flow steps including photosynthesis and mineral cycle return', () => {
    expect(ENERGY_FLOW_STEPS).toHaveLength(6);
    expect(ENERGY_FLOW_STEPS[0].isPhotosynthesis).toBe(true);
    expect(ENERGY_FLOW_STEPS[5].isCycleReturn).toBe(true);
    const arrowSteps = ENERGY_FLOW_STEPS.filter((s) => s.arrowIndex !== undefined);
    expect(arrowSteps.map((s) => s.arrowIndex)).toEqual([0, 1, 2, 3, 4]);
  });

  it('aligns world coordinates for 6 stands and 5 arrows symmetrically inside the box', () => {
    expect(WORLD_LAYOUT.slotX).toHaveLength(6);
    expect(WORLD_LAYOUT.arrowX).toHaveLength(5);
    for (let i = 0; i < 5; i++) {
      const midpoint = (WORLD_LAYOUT.slotX[i] + WORLD_LAYOUT.slotX[i + 1]) / 2;
      expect(WORLD_LAYOUT.arrowX[i]).toBeCloseTo(midpoint, 6);
    }
    expect(WORLD_LAYOUT.organismBaseY).toBeCloseTo(
      WORLD_LAYOUT.floorY + WORLD_LAYOUT.standHeight,
      6,
    );
  });

  it('resolves parts and links by ID and exposes 4 camera presets', () => {
    expect(getStemPartById('part-8').name).toContain('vi khuẩn và nấm');
    expect(getLinkById('eagle').displayName).toBe('Đại bàng');
    expect(CAMERA_PRESETS).toHaveLength(4);
  });
});
