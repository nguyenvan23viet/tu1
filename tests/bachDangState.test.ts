import { describe, expect, it } from 'vitest';
import { BACH_DANG_QUIZ_QUESTIONS } from '../src/bachdang/bachDangData';
import {
  clampTideLevel,
  computeStakeExposureRatio,
  createBachDangBattleState,
  createBachDangQuizState,
  getTideStatusLabel,
  nextBachDangPhase,
  nextBachDangQuizQuestion,
  prevBachDangPhase,
  resetBachDangQuiz,
  setBachDangPhase,
  submitBachDangQuizAnswer,
  toggleBachDangPlaying,
} from '../src/bachdang/bachDangState';

describe('bachDangState tide physics, phases & quiz', () => {
  it('computes tide level clamping, status descriptions, and stake exposure inverse', () => {
    expect(clampTideLevel(1.5)).toBe(1);
    expect(clampTideLevel(-0.3)).toBe(0);
    expect(getTideStatusLabel(0.95)).toContain('Triều cường');
    expect(getTideStatusLabel(0.5)).toContain('đang rút');
    expect(getTideStatusLabel(0.05)).toContain('Triều kiệt');
    expect(computeStakeExposureRatio(1)).toBe(0);
    expect(computeStakeExposureRatio(0)).toBe(1);
  });

  it('cycles 3 battle phases and scores tactical quiz cleanly', () => {
    let battle = createBachDangBattleState();
    battle = toggleBachDangPlaying(battle);
    expect(battle.isPlaying).toBe(true);
    battle = prevBachDangPhase(battle);
    expect(battle.phaseIndex).toBe(2);
    battle = nextBachDangPhase(battle);
    expect(battle.phaseIndex).toBe(0);
    battle = setBachDangPhase(battle, 1);
    expect(battle.phaseIndex).toBe(1);

    let quiz = createBachDangQuizState();
    const q0 = BACH_DANG_QUIZ_QUESTIONS[0];
    quiz = submitBachDangQuizAnswer(quiz, q0.correctPartId, BACH_DANG_QUIZ_QUESTIONS);
    expect(quiz.answeredCorrectly).toBe(true);
    expect(quiz.score).toBe(1);

    quiz = nextBachDangQuizQuestion(quiz, BACH_DANG_QUIZ_QUESTIONS.length);
    expect(quiz.currentIndex).toBe(1);
    quiz = resetBachDangQuiz();
    expect(quiz.score).toBe(0);
    expect(quiz.finished).toBe(false);
  });
});
