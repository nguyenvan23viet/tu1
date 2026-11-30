import { describe, expect, it } from 'vitest';
import {
  ALL_PIGEON_ORGAN_IDS,
  attachPigeonLabel,
  clampWingAmount,
  createPigeonAssemblyState,
  createPigeonQuizState,
  getPigeonAssemblyHint,
  isPigeonPartExposed,
  nextPigeonQuizQuestion,
  placePigeonOrgan,
  returnPigeonLabel,
  returnPigeonOrgan,
  selectPigeonLabel,
  selectPigeonOrgan,
  shufflePigeonItems,
  submitPigeonQuizChoice,
  toggleWingAmount,
  validatePigeonAssembly,
} from '../src/pigeon/pigeonState';

describe('pigeonState', () => {
  it('toggles pivoting wing amount and determines internal organ visibility', () => {
    expect(clampWingAmount(-0.4)).toBe(0);
    expect(clampWingAmount(1.6)).toBe(1);
    expect(isPigeonPartExposed('wing', 0)).toBe(true);
    expect(isPigeonPartExposed('crop', 0)).toBe(false);
    expect(isPigeonPartExposed('gizzard', 0)).toBe(false);

    const raised = toggleWingAmount(0);
    expect(raised).toBe(1);
    expect(isPigeonPartExposed('crop', raised)).toBe(true);
    expect(isPigeonPartExposed('gizzard', raised)).toBe(true);
  });

  it('enforces opening the wing and handles 2-part crop + gizzard answer on Q1', () => {
    let quiz = createPigeonQuizState();

    // Wing closed -> blocked with instruction
    const blocked = submitPigeonQuizChoice(quiz, 'crop', 0);
    expect(blocked.feedback?.kind).toBe('error');

    // Open wing & pick yellow crop -> partial credit
    quiz = submitPigeonQuizChoice(quiz, 'crop', 1);
    expect(quiz.feedback?.kind).toBe('partial');
    expect(quiz.solved).toBe(false);
    expect(quiz.foundTargets).toEqual(['crop']);

    // Pick purple gizzard -> solves Q1 & triggers seeds simulation
    quiz = submitPigeonQuizChoice(quiz, 'gizzard', 1);
    expect(quiz.feedback?.kind).toBe('ok');
    expect(quiz.solved).toBe(true);
    expect(quiz.score).toBe(1);
    expect(quiz.activeFlow).toBe('seeds');

    const q2 = nextPigeonQuizQuestion(quiz);
    expect(q2.questionIndex).toBe(1);
    expect(q2.solved).toBe(false);
    expect(q2.foundTargets).toEqual([]);
  });

  it('manages 6 Velcro organs and 6 loose name-card labels through placement & validation', () => {
    const order = shufflePigeonItems(() => 0.9999);
    expect(order).not.toEqual(ALL_PIGEON_ORGAN_IDS);
    expect(new Set(order).size).toBe(6);

    let state = createPigeonAssemblyState(() => 0.25);
    state = selectPigeonOrgan(state, 'liver');
    state = placePigeonOrgan(state, 'crop');
    expect(validatePigeonAssembly(state).allCorrect).toBe(false);

    state = returnPigeonOrgan(state, 'liver');
    expect(state.organTray).toContain('liver');

    // Place all 6 organs + 6 labels correctly
    for (const id of ALL_PIGEON_ORGAN_IDS) {
      state = selectPigeonOrgan(state, id);
      state = placePigeonOrgan(state, id);
      state = selectPigeonLabel(state, id);
      state = attachPigeonLabel(state, id);
    }
    const check = validatePigeonAssembly(state);
    expect(check.allCorrect).toBe(true);
    expect(check.organPlacedCount).toBe(6);
    expect(check.labelPlacedCount).toBe(6);
    expect(getPigeonAssemblyHint(state)).toContain('Tuyệt vời');

    state = returnPigeonLabel(state, 'gizzard');
    expect(validatePigeonAssembly(state).allCorrect).toBe(false);
  });
});
