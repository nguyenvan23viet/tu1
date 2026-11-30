import { describe, expect, it } from 'vitest';
import {
  ALL_BODY_ORGAN_IDS,
  attachLabelToSocket,
  createAssemblyState,
  createRiddleState,
  getAssemblyHint,
  getCurrentRiddleOrgan,
  placeOrganInSocket,
  returnLabelToTray,
  returnOrganToTray,
  selectLabelCard,
  selectOrganPiece,
  shuffleOrganIds,
  submitRiddleAnswer,
  validateAssembly,
} from '../src/body/bodyAssemblyState';

describe('bodyAssemblyState', () => {
  it('never starts pre-sorted in tray', () => {
    const order = shuffleOrganIds(() => 0.9999);
    expect(order).not.toEqual(ALL_BODY_ORGAN_IDS);
    expect(new Set(order).size).toBe(7);
  });

  it('places, swaps, returns organs and labels, and validates completion', () => {
    let state = createAssemblyState(() => 0.35);

    // Place liver wrongly into stomach socket first
    state = selectOrganPiece(state, 'liver');
    state = placeOrganInSocket(state, 'stomach');
    expect(state.placedOrgans.stomach).toBe('liver');

    // Swap back or return
    state = returnOrganToTray(state, 'liver');
    expect(state.placedOrgans.stomach).toBeNull();
    expect(state.organTray).toContain('liver');

    // Place all 7 organs correctly, missing labels
    for (const id of ALL_BODY_ORGAN_IDS) {
      state = selectOrganPiece(state, id);
      state = placeOrganInSocket(state, id);
    }
    let check = validateAssembly(state);
    expect(check.allOrgansCorrect).toBe(true);
    expect(check.allLabelsCorrect).toBe(false);
    expect(check.isComplete).toBe(false);
    expect(getAssemblyHint(state)).toContain('thẻ tên');

    // Attach all 7 name cards correctly
    for (const id of ALL_BODY_ORGAN_IDS) {
      state = selectLabelCard(state, id);
      state = attachLabelToSocket(state, id);
    }
    check = validateAssembly(state);
    expect(check.isComplete).toBe(true);
    expect(check.organsPlacedCount).toBe(7);
    expect(check.labelsPlacedCount).toBe(7);

    // Returning one label drops completion
    state = returnLabelToTray(state, 'heart');
    expect(validateAssembly(state).isComplete).toBe(false);
  });

  it('leads riddle mode with heart question and validates organ + socket + label', () => {
    let riddle = createRiddleState(() => 0.4);
    expect(getCurrentRiddleOrgan(riddle)).toBe('heart');

    // Wrong organ
    riddle = submitRiddleAnswer(riddle, 'liver', 'heart', 'heart');
    expect(riddle.lastFeedback?.ok).toBe(false);
    expect(riddle.solvedCount).toBe(0);

    // Correct organ, socket, and name card
    riddle = submitRiddleAnswer(riddle, 'heart', 'heart', 'heart');
    expect(riddle.lastFeedback?.ok).toBe(true);
    expect(riddle.solvedCount).toBe(1);
    expect(riddle.currentIndex).toBe(1);
  });
});
