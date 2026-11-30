import { TRUNG_BATTLE_STEPS, type TrungPartId, type TrungQuizQuestion } from './trungData';

export interface TrungBattleState {
  stepIndex: number;
  totalSteps: number;
  isPlaying: boolean;
}

export interface TrungQuizState {
  currentIndex: number;
  score: number;
  answeredCorrectly: boolean | null;
  selectedPartId: TrungPartId | null;
  attempts: number;
  finished: boolean;
}

export function createTrungBattleState(): TrungBattleState {
  return {
    stepIndex: 0,
    totalSteps: TRUNG_BATTLE_STEPS.length,
    isPlaying: false,
  };
}

export function setTrungBattleStep(state: TrungBattleState, stepIndex: number): TrungBattleState {
  const clamped = Math.max(0, Math.min(state.totalSteps - 1, stepIndex));
  return {
    ...state,
    stepIndex: clamped,
  };
}

export function nextTrungBattleStep(state: TrungBattleState): TrungBattleState {
  const nextIdx = (state.stepIndex + 1) % state.totalSteps;
  return {
    ...state,
    stepIndex: nextIdx,
  };
}

export function prevTrungBattleStep(state: TrungBattleState): TrungBattleState {
  const prevIdx = (state.stepIndex - 1 + state.totalSteps) % state.totalSteps;
  return {
    ...state,
    stepIndex: prevIdx,
  };
}

export function toggleTrungBattlePlaying(state: TrungBattleState): TrungBattleState {
  return {
    ...state,
    isPlaying: !state.isPlaying,
  };
}

export function createTrungQuizState(): TrungQuizState {
  return {
    currentIndex: 0,
    score: 0,
    answeredCorrectly: null,
    selectedPartId: null,
    attempts: 0,
    finished: false,
  };
}

export function submitTrungQuizAnswer(
  state: TrungQuizState,
  partId: TrungPartId,
  questions: readonly TrungQuizQuestion[],
): TrungQuizState {
  if (state.finished || state.answeredCorrectly === true) {
    return state;
  }

  const question = questions[state.currentIndex];
  if (!question) {
    return state;
  }

  const isCorrect = question.correctPartId === partId;
  const firstTryBonus = isCorrect && state.attempts === 0 ? 1 : 0;

  return {
    ...state,
    selectedPartId: partId,
    answeredCorrectly: isCorrect,
    attempts: state.attempts + 1,
    score: state.score + firstTryBonus,
  };
}

export function nextTrungQuizQuestion(
  state: TrungQuizState,
  totalQuestions: number,
): TrungQuizState {
  const nextIndex = state.currentIndex + 1;
  if (nextIndex >= totalQuestions) {
    return {
      ...state,
      finished: true,
    };
  }
  return {
    ...state,
    currentIndex: nextIndex,
    answeredCorrectly: null,
    selectedPartId: null,
    attempts: 0,
  };
}

export function resetTrungQuiz(): TrungQuizState {
  return createTrungQuizState();
}
