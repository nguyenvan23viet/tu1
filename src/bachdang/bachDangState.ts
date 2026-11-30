import { BACH_DANG_PHASES, type BachDangPartId, type BachDangQuizQuestion } from './bachDangData';

export interface BachDangBattleState {
  phaseIndex: number;
  totalPhases: number;
  isPlaying: boolean;
}

export interface BachDangQuizState {
  currentIndex: number;
  score: number;
  answeredCorrectly: boolean | null;
  selectedPartId: BachDangPartId | null;
  attempts: number;
  finished: boolean;
}

export function clampTideLevel(level: number): number {
  return Math.max(0, Math.min(1, level));
}

export function getTideStatusLabel(level: number): string {
  const clamped = clampTideLevel(level);
  if (clamped >= 0.72) {
    return 'Triều cường – Bãi cọc chìm dưới nước';
  }
  if (clamped <= 0.28) {
    return 'Triều kiệt – Bãi cọc lộ diện, địch tan';
  }
  return 'Thủy triều đang rút dần';
}

export function computeStakeExposureRatio(level: number): number {
  return Math.max(0, Math.min(1, 1 - clampTideLevel(level)));
}

export function createBachDangBattleState(): BachDangBattleState {
  return {
    phaseIndex: 0,
    totalPhases: BACH_DANG_PHASES.length,
    isPlaying: false,
  };
}

export function setBachDangPhase(
  state: BachDangBattleState,
  phaseIndex: number,
): BachDangBattleState {
  const clamped = Math.max(0, Math.min(state.totalPhases - 1, phaseIndex));
  return {
    ...state,
    phaseIndex: clamped,
  };
}

export function nextBachDangPhase(state: BachDangBattleState): BachDangBattleState {
  return {
    ...state,
    phaseIndex: (state.phaseIndex + 1) % state.totalPhases,
  };
}

export function prevBachDangPhase(state: BachDangBattleState): BachDangBattleState {
  return {
    ...state,
    phaseIndex: (state.phaseIndex - 1 + state.totalPhases) % state.totalPhases,
  };
}

export function toggleBachDangPlaying(state: BachDangBattleState): BachDangBattleState {
  return {
    ...state,
    isPlaying: !state.isPlaying,
  };
}

export function createBachDangQuizState(): BachDangQuizState {
  return {
    currentIndex: 0,
    score: 0,
    answeredCorrectly: null,
    selectedPartId: null,
    attempts: 0,
    finished: false,
  };
}

export function submitBachDangQuizAnswer(
  state: BachDangQuizState,
  partId: BachDangPartId,
  questions: readonly BachDangQuizQuestion[],
): BachDangQuizState {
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

export function nextBachDangQuizQuestion(
  state: BachDangQuizState,
  totalQuestions: number,
): BachDangQuizState {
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

export function resetBachDangQuiz(): BachDangQuizState {
  return createBachDangQuizState();
}
