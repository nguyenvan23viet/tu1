import {
  DOG_INTERNAL_ORGANS,
  DOG_QUIZ_QUESTIONS,
  getDogOrganById,
  getDogPartById,
  type DogFlowType,
  type DogOrganId,
  type DogPartId,
} from './dogData';

// --- DORSAL BODY FLAP STATE ---
export function clampDogFlapAmount(amount: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(amount) ? amount : 0));
}

export function isDogFlapOpen(flapAmount: number): boolean {
  return flapAmount >= 0.65;
}

export function toggleDogFlapAmount(flapAmount: number): number {
  return isDogFlapOpen(flapAmount) ? 0 : 1;
}

export function isDogPartExposed(partId: DogPartId, flapAmount: number): boolean {
  const info = getDogPartById(partId);
  return !info.requiresFlapOpen || isDogFlapOpen(flapAmount);
}

// --- CLASSROOM ACTIVITY STATE (Supports 2-organ O2 + Heart Q1) ---
export interface DogQuizState {
  questionIndex: number;
  foundTargets: DogPartId[];
  solved: boolean;
  score: number;
  activeFlow: DogFlowType | null;
  feedback: { kind: 'ok' | 'partial' | 'error'; text: string } | null;
}

export function createDogQuizState(): DogQuizState {
  return {
    questionIndex: 0,
    foundTargets: [],
    solved: false,
    score: 0,
    activeFlow: null,
    feedback: null,
  };
}

export function submitDogQuizChoice(
  state: DogQuizState,
  partId: DogPartId,
  flapAmount: number,
): DogQuizState {
  const q = DOG_QUIZ_QUESTIONS[state.questionIndex];
  if (!q) return state;

  if (q.requiresFlapOpen && !isDogFlapOpen(flapAmount)) {
    return {
      ...state,
      feedback: {
        kind: 'error',
        text: 'Nắp thân đang khép! Hãy lật nắp dọc theo lưng chó lên để quan sát vùng ngực và vùng bụng trước nhé.',
      },
    };
  }

  if (q.targetPartIds.includes(partId)) {
    const nextFound = state.foundTargets.includes(partId)
      ? state.foundTargets
      : [...state.foundTargets, partId];
    const allFound = q.targetPartIds.every((id) => nextFound.includes(id));

    if (allFound) {
      const nextScore = state.solved ? state.score : state.score + 1;
      return {
        ...state,
        foundTargets: nextFound,
        solved: true,
        score: nextScore,
        activeFlow: q.flowType,
        feedback: {
          kind: 'ok',
          text: q.answerExplanation,
        },
      };
    }

    const foundName = getDogPartById(partId).name;
    return {
      ...state,
      foundTargets: nextFound,
      feedback: {
        kind: 'partial',
        text: `Đã chọn đúng "${foundName}" (${nextFound.length}/${q.targetPartIds.length})! Hãy chọn thêm bộ phận còn lại nhé.`,
      },
    };
  }

  const chosenName = getDogPartById(partId).name;
  const hint = q.requiresFlapOpen
    ? 'Hãy quan sát kỹ hai mảnh ở vùng ngực và vùng bụng bên trong khoang thân.'
    : 'Hãy quan sát các bộ phận bên ngoài của chú chó.';
  return {
    ...state,
    feedback: {
      kind: 'error',
      text: `Bạn vừa chọn "${chosenName}" nhưng chưa đúng câu hỏi này. ${hint}`,
    },
  };
}

export function nextDogQuizQuestion(state: DogQuizState): DogQuizState {
  return {
    ...state,
    questionIndex: (state.questionIndex + 1) % DOG_QUIZ_QUESTIONS.length,
    foundTargets: [],
    solved: false,
    activeFlow: null,
    feedback: null,
  };
}

// --- 5-ORGAN VELCRO ASSEMBLY STATE ---
export type DogSocketStatus = 'correct' | 'wrong' | 'empty';

export interface DogAssemblyValidation {
  isComplete: boolean;
  placedCount: number;
  results: Record<DogOrganId, DogSocketStatus>;
  feedback: string;
}

export interface DogAssemblyState {
  placed: Record<DogOrganId, DogOrganId | null>;
  tray: DogOrganId[];
  selectedOrgan: DogOrganId | null;
  lastValidation: DogAssemblyValidation | null;
}

export const ALL_DOG_ORGAN_IDS: readonly DogOrganId[] = DOG_INTERNAL_ORGANS.map((o) => o.id);

export function shuffleDogOrgans(rng: () => number = Math.random): DogOrganId[] {
  const items: DogOrganId[] = [...ALL_DOG_ORGAN_IDS];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  if (items.every((id, idx) => id === ALL_DOG_ORGAN_IDS[idx])) {
    const first = items[0];
    items[0] = items[items.length - 1];
    items[items.length - 1] = first;
  }
  return items;
}

export function createDogAssemblyState(rng: () => number = Math.random): DogAssemblyState {
  return {
    placed: {
      lungs: null,
      heart: null,
      liver: null,
      stomach: null,
      intestines: null,
    },
    tray: shuffleDogOrgans(rng),
    selectedOrgan: null,
    lastValidation: null,
  };
}

export function findDogOrganSocket(
  placed: Record<DogOrganId, DogOrganId | null>,
  organId: DogOrganId,
): DogOrganId | null {
  for (const sid of ALL_DOG_ORGAN_IDS) {
    if (placed[sid] === organId) return sid;
  }
  return null;
}

export function selectDogOrgan(
  state: DogAssemblyState,
  organId: DogOrganId | null,
): DogAssemblyState {
  if (organId === null) return { ...state, selectedOrgan: null };
  return {
    ...state,
    selectedOrgan: state.selectedOrgan === organId ? null : organId,
  };
}

export function placeDogOrganInSocket(
  state: DogAssemblyState,
  socketId: DogOrganId,
): DogAssemblyState {
  const nextPlaced = { ...state.placed };
  const nextTray = [...state.tray];
  const occupant = nextPlaced[socketId];

  if (!state.selectedOrgan) {
    return occupant ? { ...state, selectedOrgan: occupant } : state;
  }

  const chosen = state.selectedOrgan;
  const existingSocket = findDogOrganSocket(nextPlaced, chosen);
  if (existingSocket === socketId) {
    return { ...state, selectedOrgan: null };
  }

  if (existingSocket) {
    nextPlaced[existingSocket] = occupant;
    nextPlaced[socketId] = chosen;
  } else {
    const trayIdx = nextTray.indexOf(chosen);
    if (trayIdx !== -1) nextTray.splice(trayIdx, 1);
    if (occupant) nextTray.push(occupant);
    nextPlaced[socketId] = chosen;
  }

  return {
    ...state,
    placed: nextPlaced,
    tray: nextTray,
    selectedOrgan: null,
    lastValidation: null,
  };
}

export function returnDogOrganToTray(
  state: DogAssemblyState,
  organId: DogOrganId,
): DogAssemblyState {
  const sid = findDogOrganSocket(state.placed, organId);
  if (!sid) return state;

  const nextPlaced = { ...state.placed, [sid]: null };
  const nextTray = state.tray.includes(organId) ? [...state.tray] : [...state.tray, organId];
  return {
    ...state,
    placed: nextPlaced,
    tray: nextTray,
    selectedOrgan: state.selectedOrgan === organId ? null : state.selectedOrgan,
    lastValidation: null,
  };
}

export function validateDogAssembly(state: DogAssemblyState): DogAssemblyValidation {
  const results = {} as Record<DogOrganId, DogSocketStatus>;
  let placedCount = 0;
  let allCorrect = true;

  for (const sid of ALL_DOG_ORGAN_IDS) {
    const p = state.placed[sid];
    if (p === null) {
      results[sid] = 'empty';
      allCorrect = false;
    } else {
      placedCount++;
      if (p === sid) {
        results[sid] = 'correct';
      } else {
        results[sid] = 'wrong';
        allCorrect = false;
      }
    }
  }

  let feedback = '';
  if (allCorrect) {
    feedback = 'Tuyệt vời! Em đã ghép đúng cả 5 mảnh cơ quan vào vùng ngực và vùng bụng của chó.';
  } else if (placedCount < ALL_DOG_ORGAN_IDS.length) {
    feedback = `Đã gắn ${placedCount}/${ALL_DOG_ORGAN_IDS.length} mảnh cơ quan. Hãy đặt đủ 5 mảnh vào khoang thân chó nhé!`;
  } else {
    const correctCount = ALL_DOG_ORGAN_IDS.filter((id) => results[id] === 'correct').length;
    feedback = `Đúng ${correctCount}/${ALL_DOG_ORGAN_IDS.length} vị trí. Ô viền đỏ là chưa khớp — bấm để chọn và đổi lại vị trí.`;
  }

  return { isComplete: allCorrect, placedCount, results, feedback };
}

export function getDogAssemblyHint(state: DogAssemblyState): string {
  for (const sid of ALL_DOG_ORGAN_IDS) {
    if (state.placed[sid] !== sid) {
      const info = getDogOrganById(sid);
      return `Gợi ý "${info.name}": ${info.hint}`;
    }
  }
  return 'Tuyệt vời! Tất cả 5 mảnh cơ quan của chó đều đã ở đúng vị trí.';
}
