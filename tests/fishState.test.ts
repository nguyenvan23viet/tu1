import { describe, expect, it } from 'vitest';
import {
  ALL_FISH_ORGAN_IDS,
  closeBothFlaps,
  createFishAssemblyState,
  createFishQuizState,
  getFishAssemblyHint,
  isPartExposed,
  nextFishQuestion,
  openBothFlaps,
  placeFishOrganInSocket,
  returnFishOrganToTray,
  selectFishOrgan,
  shuffleFishOrgans,
  submitFishPartChoice,
  toggleBodyFlap,
  toggleGillFlap,
  validateFishAssembly,
} from '../src/fish/fishState';

describe('fishState', () => {
  it('controls two hinged flaps and evaluates organ visibility accurately', () => {
    let flaps = closeBothFlaps();
    expect(isPartExposed('eye_mouth', flaps)).toBe(true);
    expect(isPartExposed('gills', flaps)).toBe(false);
    expect(isPartExposed('heart', flaps)).toBe(false);

    flaps = toggleGillFlap(flaps);
    expect(isPartExposed('gills', flaps)).toBe(true);
    expect(isPartExposed('heart', flaps)).toBe(false);

    flaps = toggleBodyFlap(flaps);
    expect(isPartExposed('heart', flaps)).toBe(true);
    expect(openBothFlaps()).toEqual({ bodyOpen: true, gillOpen: true });
  });

  it('requires opening the appropriate flap before answering classroom flip-flap questions', () => {
    let quiz = createFishQuizState();
    const closed = closeBothFlaps();

    // Closed flaps -> prompts student to lift flap first
    const blocked = submitFishPartChoice(quiz, 'gills', closed);
    expect(blocked.feedback?.ok).toBe(false);
    expect(blocked.feedback?.text).toContain('nắp');

    // Open gill flap and pick gills -> passes & starts respiration flow
    quiz = submitFishPartChoice(quiz, 'gills', toggleGillFlap(closed));
    expect(quiz.feedback?.ok).toBe(true);
    expect(quiz.score).toBe(1);
    expect(quiz.activeFlow).toBe('respiration');

    const q2 = nextFishQuestion(quiz);
    expect(q2.questionIndex).toBe(1);
    expect(q2.answeredCurrent).toBe(false);
  });

  it('shuffles, places, swaps, returns, and validates 4 removable Velcro organs', () => {
    const order = shuffleFishOrgans(() => 0.9999);
    expect(order).not.toEqual(ALL_FISH_ORGAN_IDS);
    expect(new Set(order).size).toBe(4);

    let state = createFishAssemblyState(() => 0.3);
    state = selectFishOrgan(state, 'heart');
    state = placeFishOrganInSocket(state, 'gills');
    expect(validateFishAssembly(state).isComplete).toBe(false);

    state = returnFishOrganToTray(state, 'heart');
    expect(state.tray).toContain('heart');

    for (const id of ALL_FISH_ORGAN_IDS) {
      state = selectFishOrgan(state, id);
      state = placeFishOrganInSocket(state, id);
    }
    const res = validateFishAssembly(state);
    expect(res.isComplete).toBe(true);
    expect(res.placedCount).toBe(4);
    expect(getFishAssemblyHint(state)).toContain('Tuyệt vời');
  });
});
