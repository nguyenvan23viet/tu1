import { describe, expect, it } from 'vitest';
import { TRUNG_QUIZ_QUESTIONS } from '../src/trung/trungData';
import {
  createTrungBattleState,
  createTrungQuizState,
  nextTrungBattleStep,
  nextTrungQuizQuestion,
  prevTrungBattleStep,
  resetTrungQuiz,
  setTrungBattleStep,
  submitTrungQuizAnswer,
  toggleTrungBattlePlaying,
} from '../src/trung/trungState';

describe('trungState battle timeline & STEM quiz', () => {
  it('steps through battle narration cleanly and wraps around', () => {
    let battle = createTrungBattleState();
    expect(battle.stepIndex).toBe(0);
    expect(battle.isPlaying).toBe(false);

    battle = toggleTrungBattlePlaying(battle);
    expect(battle.isPlaying).toBe(true);

    battle = prevTrungBattleStep(battle);
    expect(battle.stepIndex).toBe(battle.totalSteps - 1);

    battle = nextTrungBattleStep(battle);
    expect(battle.stepIndex).toBe(0);

    battle = setTrungBattleStep(battle, 3);
    expect(battle.stepIndex).toBe(3);
  });

  it('tracks first-try quiz score and completes cleanly at final question', () => {
    let quiz = createTrungQuizState();
    const firstQuestion = TRUNG_QUIZ_QUESTIONS[0];
    const wrongPart = firstQuestion.correctPartId === 'base-frame' ? 'river-fields' : 'base-frame';

    // Wrong answer increments attempts but adds 0 score
    quiz = submitTrungQuizAnswer(quiz, wrongPart, TRUNG_QUIZ_QUESTIONS);
    expect(quiz.answeredCorrectly).toBe(false);
    expect(quiz.score).toBe(0);

    // Correcting on second attempt still adds 0 first-try score, allows advancing
    quiz = submitTrungQuizAnswer(quiz, firstQuestion.correctPartId, TRUNG_QUIZ_QUESTIONS);
    expect(quiz.answeredCorrectly).toBe(true);
    expect(quiz.score).toBe(0);

    quiz = nextTrungQuizQuestion(quiz, TRUNG_QUIZ_QUESTIONS.length);
    expect(quiz.currentIndex).toBe(1);

    // First-try correct increments score
    quiz = submitTrungQuizAnswer(quiz, TRUNG_QUIZ_QUESTIONS[1].correctPartId, TRUNG_QUIZ_QUESTIONS);
    expect(quiz.score).toBe(1);

    quiz = resetTrungQuiz();
    expect(quiz.currentIndex).toBe(0);
    expect(quiz.score).toBe(0);
    expect(quiz.finished).toBe(false);
  });
});
