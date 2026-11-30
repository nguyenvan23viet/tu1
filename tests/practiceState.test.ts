import { describe, expect, it } from 'vitest';
import {
  EXPECTED_ORDER,
  createPracticeState,
  getNextHint,
  placeAllArrows,
  placeOrSwapInSlot,
  returnToTray,
  selectLink,
  shuffleOrder,
  toggleArrow,
  validatePractice,
} from '../src/logic/practiceState';

describe('practiceState', () => {
  it('never starts in already-sorted order even with deterministic rng returning 0.999', () => {
    const order = shuffleOrder(() => 0.9999);
    expect(order).not.toEqual(EXPECTED_ORDER);
    expect(new Set(order).size).toBe(6);
  });

  it('places a link from tray into an empty slot and clears selection', () => {
    let state = createPracticeState(() => 0.25);
    state = selectLink(state, 'rice');
    expect(state.selectedLink).toBe('rice');

    state = placeOrSwapInSlot(state, 0);
    expect(state.slots[0]).toBe('rice');
    expect(state.tray.includes('rice')).toBe(false);
    expect(state.selectedLink).toBeNull();
  });

  it('swaps links smoothly between occupied slots or returns link to tray', () => {
    let state = createPracticeState(() => 0.4);
    state = selectLink(state, 'frog');
    state = placeOrSwapInSlot(state, 0);
    state = selectLink(state, 'rice');
    state = placeOrSwapInSlot(state, 2);

    // Select slot 0 ('frog') then click slot 2 ('rice') to swap
    state = placeOrSwapInSlot(state, 0);
    expect(state.selectedLink).toBe('frog');
    state = placeOrSwapInSlot(state, 2);
    expect(state.slots[0]).toBe('rice');
    expect(state.slots[2]).toBe('frog');

    // Return frog back to tray
    state = returnToTray(state, 'frog');
    expect(state.slots[2]).toBeNull();
    expect(state.tray.includes('frog')).toBe(true);
  });

  it('toggles arrows and validates incomplete vs complete solutions accurately', () => {
    let state = createPracticeState(() => 0.3);

    // Place all 6 links in correct order
    EXPECTED_ORDER.forEach((linkId, idx) => {
      state = selectLink(state, linkId);
      state = placeOrSwapInSlot(state, idx);
    });

    // Missing arrows -> not yet complete
    let check = validatePractice(state);
    expect(check.allLinksCorrect).toBe(true);
    expect(check.allArrowsPlaced).toBe(false);
    expect(check.isComplete).toBe(false);
    expect(getNextHint(state)).toContain('mũi tên');

    // Toggle arrow 0..4
    state = toggleArrow(state, 0);
    expect(state.arrows[0]).toBe(true);
    state = placeAllArrows(state);
    check = validatePractice(state);
    expect(check.isComplete).toBe(true);
    expect(check.arrowCount).toBe(5);
    expect(check.feedback).toContain('Chính xác');
  });

  it('reports wrong slots and returns helpful hint for misplaced link', () => {
    let state = createPracticeState(() => 0.5);
    state = selectLink(state, 'eagle');
    state = placeOrSwapInSlot(state, 0);
    expect(getNextHint(state)).toContain('Ô số 1');

    // Fill remaining slots wrongly
    const wrongOrder = ['eagle', 'snake', 'frog', 'grasshopper', 'rice', 'decomposers'] as const;
    state = createPracticeState(() => 0.5);
    wrongOrder.forEach((id, idx) => {
      state = selectLink(state, id);
      state = placeOrSwapInSlot(state, idx);
    });
    const check = validatePractice(state);
    expect(check.allLinksCorrect).toBe(false);
    expect(check.slotResults[5]).toBe('correct');
    expect(check.slotResults[0]).toBe('wrong');
  });
});
