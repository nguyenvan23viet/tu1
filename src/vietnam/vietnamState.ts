import {
  VIETNAM_PROVINCES,
  VIETNAM_QUIZ_QUESTIONS,
  getProvincesByRegion,
  getVietnamProvinceById,
  type VietnamRegionId,
} from './vietnamData';

export interface VietnamAssemblyState {
  scope: VietnamRegionId | 'all';
  targetIds: string[];
  placedIds: string[];
  trayOrder: string[];
  selectedProvinceId: string | null;
  attempts: number;
  mistakes: number;
  hintProvinceId: string | null;
  lastFeedback: string | null;
  lastFeedbackIsError: boolean;
  completed: boolean;
}

export interface VietnamQuizState {
  currentIndex: number;
  score: number;
  answeredCorrectly: boolean | null;
  selectedProvinceId: string | null;
  attempts: number;
  finished: boolean;
}

function deterministicShuffle(ids: readonly string[], rng: () => number = Math.random): string[] {
  const copy = [...ids];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createVietnamAssemblyState(
  scope: VietnamRegionId | 'all' = 'tay-nguyen',
  rng: () => number = Math.random,
): VietnamAssemblyState {
  const targetIds = getProvincesByRegion(scope).map((p) => p.id);
  const trayOrder = deterministicShuffle(targetIds, rng);
  return {
    scope,
    targetIds,
    placedIds: [],
    trayOrder,
    selectedProvinceId: trayOrder[0] ?? null,
    attempts: 0,
    mistakes: 0,
    hintProvinceId: null,
    lastFeedback: null,
    lastFeedbackIsError: false,
    completed: false,
  };
}

export function selectTrayProvince(
  state: VietnamAssemblyState,
  provinceId: string,
): VietnamAssemblyState {
  if (!state.trayOrder.includes(provinceId)) {
    return state;
  }
  return {
    ...state,
    selectedProvinceId: provinceId,
    hintProvinceId: null,
  };
}

export function placeProvinceOnSocket(
  state: VietnamAssemblyState,
  socketId: string,
): VietnamAssemblyState {
  if (state.completed) {
    return state;
  }

  if (!state.targetIds.includes(socketId)) {
    return {
      ...state,
      lastFeedback: `"${getVietnamProvinceById(socketId).shortLabel}" thuộc vùng khác đang khóa cố định.`,
      lastFeedbackIsError: true,
    };
  }

  if (state.placedIds.includes(socketId)) {
    return {
      ...state,
      lastFeedback: `Mảnh "${getVietnamProvinceById(socketId).shortLabel}" đã được lắp vào bản đồ rồi.`,
      lastFeedbackIsError: false,
    };
  }

  if (!state.selectedProvinceId) {
    return {
      ...state,
      lastFeedback: 'Hãy chọn một mảnh gỗ từ khay hoặc bấm mảnh gỗ đang xếp bên cạnh trước nhé.',
      lastFeedbackIsError: false,
    };
  }

  const chosenId = state.selectedProvinceId;
  const chosenMeta = getVietnamProvinceById(chosenId);

  if (chosenId === socketId) {
    const nextPlaced = [...state.placedIds, socketId];
    const nextTray = state.trayOrder.filter((id) => id !== socketId);
    const done = nextPlaced.length === state.targetIds.length;
    return {
      ...state,
      placedIds: nextPlaced,
      trayOrder: nextTray,
      selectedProvinceId: nextTray[0] ?? null,
      attempts: state.attempts + 1,
      hintProvinceId: null,
      lastFeedback: done
        ? `Hoàn thành xuất sắc! Đã ghép trọn ${state.targetIds.length} mảnh vào bản đồ.`
        : `Chính xác! Đã lắp "${chosenMeta.name}" đúng vị trí.`,
      lastFeedbackIsError: false,
      completed: done,
    };
  }

  const slotMeta = getVietnamProvinceById(socketId);
  return {
    ...state,
    attempts: state.attempts + 1,
    mistakes: state.mistakes + 1,
    lastFeedback: `Chưa khớp! Mảnh đang cầm là "${chosenMeta.shortLabel}", còn ô vừa bấm là vị trí của "${slotMeta.shortLabel}".`,
    lastFeedbackIsError: true,
  };
}

export function removeProvinceToTray(
  state: VietnamAssemblyState,
  provinceId: string,
): VietnamAssemblyState {
  if (!state.targetIds.includes(provinceId) || !state.placedIds.includes(provinceId)) {
    return state;
  }
  const nextPlaced = state.placedIds.filter((id) => id !== provinceId);
  const nextTray = [...state.trayOrder, provinceId];
  return {
    ...state,
    placedIds: nextPlaced,
    trayOrder: nextTray,
    selectedProvinceId: provinceId,
    completed: false,
    lastFeedback: `Đã tháo "${getVietnamProvinceById(provinceId).shortLabel}" ra khỏi bản đồ.`,
    lastFeedbackIsError: false,
  };
}

export function requestAssemblyHint(state: VietnamAssemblyState): VietnamAssemblyState {
  if (state.completed) return state;
  const hintId = state.selectedProvinceId ?? state.trayOrder[0] ?? null;
  if (!hintId) return state;
  const meta = getVietnamProvinceById(hintId);
  return {
    ...state,
    selectedProvinceId: hintId,
    hintProvinceId: hintId,
    lastFeedback: `Gợi ý: Ô trống phát sáng xanh trên bản đồ là vị trí của "${meta.name}" (${meta.capital}).`,
    lastFeedbackIsError: false,
  };
}

export function shuffleAssemblyTray(
  state: VietnamAssemblyState,
  rng: () => number = Math.random,
): VietnamAssemblyState {
  const nextTray = deterministicShuffle(state.trayOrder, rng);
  return {
    ...state,
    trayOrder: nextTray,
    selectedProvinceId: state.selectedProvinceId ?? nextTray[0] ?? null,
  };
}

export function autoCompleteAssembly(state: VietnamAssemblyState): VietnamAssemblyState {
  return {
    ...state,
    placedIds: [...state.targetIds],
    trayOrder: [],
    selectedProvinceId: null,
    hintProvinceId: null,
    completed: true,
    lastFeedback: `Đã lắp hoàn chỉnh ${state.targetIds.length}/${state.targetIds.length} mảnh gỗ vào bản đồ!`,
    lastFeedbackIsError: false,
  };
}

export function isProvinceActiveInScope(state: VietnamAssemblyState, provinceId: string): boolean {
  return !state.targetIds.includes(provinceId) || state.placedIds.includes(provinceId);
}

export function getTotalVietnamPieceCount(): number {
  return VIETNAM_PROVINCES.length;
}

export function createVietnamQuizState(): VietnamQuizState {
  return {
    currentIndex: 0,
    score: 0,
    answeredCorrectly: null,
    selectedProvinceId: null,
    attempts: 0,
    finished: false,
  };
}

export function submitVietnamQuizAnswer(
  state: VietnamQuizState,
  provinceId: string,
  questions = VIETNAM_QUIZ_QUESTIONS,
): VietnamQuizState {
  if (state.finished || state.answeredCorrectly === true) {
    return state;
  }

  const question = questions[state.currentIndex];
  if (!question) {
    return state;
  }

  const isCorrect = question.correctProvinceId === provinceId;
  const firstTryBonus = isCorrect && state.attempts === 0 ? 1 : 0;

  return {
    ...state,
    selectedProvinceId: provinceId,
    answeredCorrectly: isCorrect,
    attempts: state.attempts + 1,
    score: state.score + firstTryBonus,
  };
}

export function nextVietnamQuizQuestion(
  state: VietnamQuizState,
  totalQuestions = VIETNAM_QUIZ_QUESTIONS.length,
): VietnamQuizState {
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
    selectedProvinceId: null,
    attempts: 0,
  };
}

export function resetVietnamQuiz(): VietnamQuizState {
  return createVietnamQuizState();
}
