import { describe, expect, it } from 'vitest';
import { VIETNAM_QUIZ_QUESTIONS } from '../src/vietnam/vietnamData';
import {
  autoCompleteAssembly,
  createVietnamAssemblyState,
  createVietnamQuizState,
  nextVietnamQuizQuestion,
  placeProvinceOnSocket,
  removeProvinceToTray,
  requestAssemblyHint,
  resetVietnamQuiz,
  selectTrayProvince,
  submitVietnamQuizAnswer,
} from '../src/vietnam/vietnamState';

describe('vietnamState puzzle assembly & geography quiz', () => {
  it('handles selecting, snapping, removing, hinting, and auto-completing regions cleanly', () => {
    let state = createVietnamAssemblyState('tay-nguyen', () => 0.5);
    expect(state.targetIds).toHaveLength(5);
    expect(state.placedIds).toHaveLength(0);
    expect(state.trayOrder).toHaveLength(5);

    const first = state.trayOrder[0];
    const second = state.trayOrder[1];

    // Wrong socket increments mistakes
    state = selectTrayProvince(state, first);
    state = placeProvinceOnSocket(state, second);
    expect(state.mistakes).toBe(1);
    expect(state.placedIds).toHaveLength(0);

    // Matching socket snaps into placedIds
    state = placeProvinceOnSocket(state, first);
    expect(state.placedIds).toEqual([first]);
    expect(state.trayOrder).not.toContain(first);

    // Remove back to tray works cleanly
    state = removeProvinceToTray(state, first);
    expect(state.placedIds).toHaveLength(0);
    expect(state.trayOrder).toContain(first);

    // Hint sets hintProvinceId
    state = requestAssemblyHint(state);
    expect(state.hintProvinceId).toBe(state.selectedProvinceId);

    // Auto-complete completes all targets
    state = autoCompleteAssembly(state);
    expect(state.completed).toBe(true);
    expect(state.placedIds).toHaveLength(5);
    expect(state.trayOrder).toHaveLength(0);
  });

  it('tracks geography quiz progress and scoring accurately', () => {
    let quiz = createVietnamQuizState();
    const q0 = VIETNAM_QUIZ_QUESTIONS[0];
    quiz = submitVietnamQuizAnswer(quiz, q0.correctProvinceId, VIETNAM_QUIZ_QUESTIONS);
    expect(quiz.answeredCorrectly).toBe(true);
    expect(quiz.score).toBe(1);

    quiz = nextVietnamQuizQuestion(quiz, VIETNAM_QUIZ_QUESTIONS.length);
    expect(quiz.currentIndex).toBe(1);
    quiz = resetVietnamQuiz();
    expect(quiz.score).toBe(0);
    expect(quiz.finished).toBe(false);
  });
});
