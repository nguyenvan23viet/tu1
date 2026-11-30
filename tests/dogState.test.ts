import { describe, expect, it } from 'vitest';
import {
  ALL_DOG_ORGAN_IDS,
  clampDogFlapAmount,
  createDogAssemblyState,
  createDogQuizState,
  getDogAssemblyHint,
  isDogPartExposed,
  nextDogQuizQuestion,
  placeDogOrganInSocket,
  returnDogOrganToTray,
  selectDogOrgan,
  shuffleDogOrgans,
  submitDogQuizChoice,
  toggleDogFlapAmount,
  validateDogAssembly,
} from '../src/dog/dogState';

describe('dogState', () => {
  it('controls dorsal body flap state and evaluates internal organ visibility', () => {
    expect(clampDogFlapAmount(-0.3)).toBe(0);
    expect(clampDogFlapAmount(1.4)).toBe(1);
    expect(isDogPartExposed('legs', 0)).toBe(true);
    expect(isDogPartExposed('lungs', 0)).toBe(false);
    expect(isDogPartExposed('heart', 0)).toBe(false);

    const lifted = toggleDogFlapAmount(0);
    expect(lifted).toBe(1);
    expect(isDogPartExposed('lungs', lifted)).toBe(true);
    expect(isDogPartExposed('intestines', lifted)).toBe(true);
  });

  it('enforces lifting dorsal flap and validates 2-organ Lungs + Heart Q1 answer', () => {
    let quiz = createDogQuizState();

    // Flap closed -> blocked
    const blocked = submitDogQuizChoice(quiz, 'lungs', 0);
    expect(blocked.feedback?.kind).toBe('error');

    // Open flap, select Lungs -> partial progress
    quiz = submitDogQuizChoice(quiz, 'lungs', 1);
    expect(quiz.feedback?.kind).toBe('partial');
    expect(quiz.solved).toBe(false);
    expect(quiz.foundTargets).toEqual(['lungs']);

    // Select Heart -> solves Q1 & activates running_oxygen flow
    quiz = submitDogQuizChoice(quiz, 'heart', 1);
    expect(quiz.feedback?.kind).toBe('ok');
    expect(quiz.solved).toBe(true);
    expect(quiz.score).toBe(1);
    expect(quiz.activeFlow).toBe('running_oxygen');

    const q2 = nextDogQuizQuestion(quiz);
    expect(q2.questionIndex).toBe(1);
    expect(q2.solved).toBe(false);
    expect(q2.foundTargets).toEqual([]);
  });

  it('shuffles, places, swaps, returns, and validates all 5 Velcro organs', () => {
    const order = shuffleDogOrgans(() => 0.9999);
    expect(order).not.toEqual(ALL_DOG_ORGAN_IDS);
    expect(new Set(order).size).toBe(5);

    let state = createDogAssemblyState(() => 0.35);
    state = selectDogOrgan(state, 'heart');
    state = placeDogOrganInSocket(state, 'liver');
    expect(validateDogAssembly(state).isComplete).toBe(false);

    state = returnDogOrganToTray(state, 'heart');
    expect(state.tray).toContain('heart');

    for (const id of ALL_DOG_ORGAN_IDS) {
      state = selectDogOrgan(state, id);
      state = placeDogOrganInSocket(state, id);
    }
    const check = validateDogAssembly(state);
    expect(check.isComplete).toBe(true);
    expect(check.placedCount).toBe(5);
    expect(getDogAssemblyHint(state)).toContain('Tuyệt vời');
  });
});
