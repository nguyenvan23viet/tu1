import {
  PIGEON_INTERNAL_ORGANS,
  PIGEON_QUIZ_QUESTIONS,
  getPigeonOrganById,
  getPigeonPartById,
  type PigeonFlowType,
  type PigeonOrganId,
  type PigeonPartId,
} from './pigeonData';

// --- WING ROTATION STATE ---
export function clampWingAmount(amount: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(amount) ? amount : 0));
}

export function isWingConsideredOpen(wingAmount: number): boolean {
  return wingAmount >= 0.65;
}

export function toggleWingAmount(wingAmount: number): number {
  return isWingConsideredOpen(wingAmount) ? 0 : 1;
}

export function isPigeonPartExposed(partId: PigeonPartId, wingAmount: number): boolean {
  const info = getPigeonPartById(partId);
  return !info.requiresWingOpen || isWingConsideredOpen(wingAmount);
}

// --- CLASSROOM DISCOVERY QUIZ STATE (Supports single & 2-organ Q1 answers!) ---
export interface PigeonQuizState {
  questionIndex: number;
  foundTargets: PigeonPartId[];
  solved: boolean;
  score: number;
  activeFlow: PigeonFlowType | null;
  feedback: { kind: 'ok' | 'partial' | 'error'; text: string } | null;
}

export function createPigeonQuizState(): PigeonQuizState {
  return {
    questionIndex: 0,
    foundTargets: [],
    solved: false,
    score: 0,
    activeFlow: null,
    feedback: null,
  };
}

export function submitPigeonQuizChoice(
  state: PigeonQuizState,
  partId: PigeonPartId,
  wingAmount: number,
): PigeonQuizState {
  const q = PIGEON_QUIZ_QUESTIONS[state.questionIndex];
  if (!q) return state;

  if (q.requiresWingOpen && !isWingConsideredOpen(wingAmount)) {
    return {
      ...state,
      feedback: {
        kind: 'error',
        text: 'Cánh chim đang khép! Hãy xoay nâng cánh lên để nhìn thấy 6 cơ quan bên trong trước nhé.',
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

    const foundName = getPigeonPartById(partId).name;
    return {
      ...state,
      foundTargets: nextFound,
      feedback: {
        kind: 'partial',
        text: `Đã tìm đúng "${foundName}" (${nextFound.length}/${q.targetPartIds.length})! Hãy chọn thêm cơ quan còn lại nhé.`,
      },
    };
  }

  const chosenName = getPigeonPartById(partId).name;
  const hint = q.requiresWingOpen
    ? 'Hãy quan sát kỹ màu sắc và vị trí 6 cơ quan bên trong khi đã nâng cánh.'
    : 'Hãy quan sát các bộ phận bên ngoài thân chim bồ câu.';
  return {
    ...state,
    feedback: {
      kind: 'error',
      text: `Bạn vừa chọn "${chosenName}" nhưng chưa đúng câu hỏi này. ${hint}`,
    },
  };
}

export function nextPigeonQuizQuestion(state: PigeonQuizState): PigeonQuizState {
  return {
    ...state,
    questionIndex: (state.questionIndex + 1) % PIGEON_QUIZ_QUESTIONS.length,
    foundTargets: [],
    solved: false,
    activeFlow: null,
    feedback: null,
  };
}

// --- 6-ORGAN & 6-LABEL VELCRO ASSEMBLY STATE ---
export type PigeonSocketStatus = 'correct' | 'wrong' | 'empty';

export interface PigeonAssemblyValidation {
  allCorrect: boolean;
  organPlacedCount: number;
  labelPlacedCount: number;
  organResults: Record<PigeonOrganId, PigeonSocketStatus>;
  labelResults: Record<PigeonOrganId, PigeonSocketStatus>;
  feedback: string;
}

export interface PigeonAssemblyState {
  placedOrgans: Record<PigeonOrganId, PigeonOrganId | null>;
  placedLabels: Record<PigeonOrganId, PigeonOrganId | null>;
  organTray: PigeonOrganId[];
  labelTray: PigeonOrganId[];
  selectedOrgan: PigeonOrganId | null;
  selectedLabel: PigeonOrganId | null;
  lastValidation: PigeonAssemblyValidation | null;
}

export const ALL_PIGEON_ORGAN_IDS: readonly PigeonOrganId[] = PIGEON_INTERNAL_ORGANS.map(
  (o) => o.id,
);

export function shufflePigeonItems(rng: () => number = Math.random): PigeonOrganId[] {
  const items: PigeonOrganId[] = [...ALL_PIGEON_ORGAN_IDS];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  if (items.every((id, idx) => id === ALL_PIGEON_ORGAN_IDS[idx])) {
    const first = items[0];
    items[0] = items[items.length - 1];
    items[items.length - 1] = first;
  }
  return items;
}

function createEmptyRecord(): Record<PigeonOrganId, PigeonOrganId | null> {
  return {
    crop: null,
    heart: null,
    lungs: null,
    liver: null,
    gizzard: null,
    intestines: null,
  };
}

export function createPigeonAssemblyState(rng: () => number = Math.random): PigeonAssemblyState {
  return {
    placedOrgans: createEmptyRecord(),
    placedLabels: createEmptyRecord(),
    organTray: shufflePigeonItems(rng),
    labelTray: shufflePigeonItems(rng),
    selectedOrgan: null,
    selectedLabel: null,
    lastValidation: null,
  };
}

export function findPigeonSocket(
  placed: Record<PigeonOrganId, PigeonOrganId | null>,
  itemId: PigeonOrganId,
): PigeonOrganId | null {
  for (const sid of ALL_PIGEON_ORGAN_IDS) {
    if (placed[sid] === itemId) return sid;
  }
  return null;
}

export function selectPigeonOrgan(
  state: PigeonAssemblyState,
  organId: PigeonOrganId | null,
): PigeonAssemblyState {
  if (organId === null) return { ...state, selectedOrgan: null };
  return {
    ...state,
    selectedOrgan: state.selectedOrgan === organId ? null : organId,
    selectedLabel: null,
  };
}

export function selectPigeonLabel(
  state: PigeonAssemblyState,
  labelId: PigeonOrganId | null,
): PigeonAssemblyState {
  if (labelId === null) return { ...state, selectedLabel: null };
  return {
    ...state,
    selectedLabel: state.selectedLabel === labelId ? null : labelId,
    selectedOrgan: null,
  };
}

function placeInSlot(
  placed: Record<PigeonOrganId, PigeonOrganId | null>,
  tray: readonly PigeonOrganId[],
  selected: PigeonOrganId,
  socketId: PigeonOrganId,
): {
  placed: Record<PigeonOrganId, PigeonOrganId | null>;
  tray: PigeonOrganId[];
  changed: boolean;
} {
  const nextPlaced = { ...placed };
  const nextTray = [...tray];
  const occupant = nextPlaced[socketId];
  const existingSocket = findPigeonSocket(nextPlaced, selected);

  if (existingSocket === socketId) {
    return { placed: nextPlaced, tray: nextTray, changed: false };
  }

  if (existingSocket) {
    nextPlaced[existingSocket] = occupant;
    nextPlaced[socketId] = selected;
  } else {
    const idx = nextTray.indexOf(selected);
    if (idx !== -1) nextTray.splice(idx, 1);
    if (occupant) nextTray.push(occupant);
    nextPlaced[socketId] = selected;
  }
  return { placed: nextPlaced, tray: nextTray, changed: true };
}

export function placePigeonOrgan(
  state: PigeonAssemblyState,
  socketId: PigeonOrganId,
): PigeonAssemblyState {
  if (!state.selectedOrgan) {
    const occupant = state.placedOrgans[socketId];
    return occupant ? { ...state, selectedOrgan: occupant, selectedLabel: null } : state;
  }
  const res = placeInSlot(state.placedOrgans, state.organTray, state.selectedOrgan, socketId);
  return {
    ...state,
    placedOrgans: res.placed,
    organTray: res.tray,
    selectedOrgan: null,
    lastValidation: res.changed ? null : state.lastValidation,
  };
}

export function attachPigeonLabel(
  state: PigeonAssemblyState,
  socketId: PigeonOrganId,
): PigeonAssemblyState {
  if (!state.selectedLabel) {
    const occupant = state.placedLabels[socketId];
    return occupant ? { ...state, selectedLabel: occupant, selectedOrgan: null } : state;
  }
  const res = placeInSlot(state.placedLabels, state.labelTray, state.selectedLabel, socketId);
  return {
    ...state,
    placedLabels: res.placed,
    labelTray: res.tray,
    selectedLabel: null,
    lastValidation: res.changed ? null : state.lastValidation,
  };
}

export function returnPigeonOrgan(
  state: PigeonAssemblyState,
  organId: PigeonOrganId,
): PigeonAssemblyState {
  const sid = findPigeonSocket(state.placedOrgans, organId);
  if (!sid) return state;
  const nextPlaced = { ...state.placedOrgans, [sid]: null };
  const nextTray = state.organTray.includes(organId)
    ? [...state.organTray]
    : [...state.organTray, organId];
  return {
    ...state,
    placedOrgans: nextPlaced,
    organTray: nextTray,
    selectedOrgan: state.selectedOrgan === organId ? null : state.selectedOrgan,
    lastValidation: null,
  };
}

export function returnPigeonLabel(
  state: PigeonAssemblyState,
  labelId: PigeonOrganId,
): PigeonAssemblyState {
  const sid = findPigeonSocket(state.placedLabels, labelId);
  if (!sid) return state;
  const nextLabels = { ...state.placedLabels, [sid]: null };
  const nextTray = state.labelTray.includes(labelId)
    ? [...state.labelTray]
    : [...state.labelTray, labelId];
  return {
    ...state,
    placedLabels: nextLabels,
    labelTray: nextTray,
    selectedLabel: state.selectedLabel === labelId ? null : state.selectedLabel,
    lastValidation: null,
  };
}

export function validatePigeonAssembly(state: PigeonAssemblyState): PigeonAssemblyValidation {
  const organResults = {} as Record<PigeonOrganId, PigeonSocketStatus>;
  const labelResults = {} as Record<PigeonOrganId, PigeonSocketStatus>;
  let organPlacedCount = 0;
  let labelPlacedCount = 0;
  let organCorrectCount = 0;
  let labelCorrectCount = 0;

  for (const sid of ALL_PIGEON_ORGAN_IDS) {
    const po = state.placedOrgans[sid];
    if (po === null) {
      organResults[sid] = 'empty';
    } else {
      organPlacedCount++;
      if (po === sid) {
        organResults[sid] = 'correct';
        organCorrectCount++;
      } else {
        organResults[sid] = 'wrong';
      }
    }

    const pl = state.placedLabels[sid];
    if (pl === null) {
      labelResults[sid] = 'empty';
    } else {
      labelPlacedCount++;
      if (pl === sid) {
        labelResults[sid] = 'correct';
        labelCorrectCount++;
      } else {
        labelResults[sid] = 'wrong';
      }
    }
  }

  const total = ALL_PIGEON_ORGAN_IDS.length;
  const allCorrect = organCorrectCount === total && labelCorrectCount === total;

  let feedback = '';
  if (allCorrect) {
    feedback = 'Xuất sắc! Em đã ghép đúng toàn bộ 6 cơ quan và 6 thẻ tên của chim bồ câu.';
  } else if (organPlacedCount < total) {
    feedback = `Đã đặt ${organPlacedCount}/${total} mảnh cơ quan và ${labelPlacedCount}/${total} thẻ tên. Hãy gắn đủ 6 cặp vào khoang thân nhé!`;
  } else if (organCorrectCount === total && labelPlacedCount < total) {
    feedback = `6 mảnh cơ quan đều đúng vị trí! Em hãy gắn thêm đủ 6 thẻ tên rời (${labelPlacedCount}/${total}).`;
  } else {
    feedback = `Cơ quan đúng: ${organCorrectCount}/${total} • Thẻ tên đúng: ${labelCorrectCount}/${total}. Ô viền xanh là đúng, viền đỏ là chưa khớp.`;
  }

  return {
    allCorrect,
    organPlacedCount,
    labelPlacedCount,
    organResults,
    labelResults,
    feedback,
  };
}

export function getPigeonAssemblyHint(state: PigeonAssemblyState): string {
  for (const sid of ALL_PIGEON_ORGAN_IDS) {
    if (state.placedOrgans[sid] !== sid) {
      const info = getPigeonOrganById(sid);
      return `Gợi ý cơ quan "${info.name}": ${info.hint}`;
    }
  }
  for (const sid of ALL_PIGEON_ORGAN_IDS) {
    if (state.placedLabels[sid] !== sid) {
      const info = getPigeonOrganById(sid);
      return `Gợi ý thẻ tên: hãy gắn thẻ "${info.cardLabel}" vào đúng mảnh ${info.modelRepresentation.toLowerCase()}.`;
    }
  }
  return 'Tuyệt vời! Tất cả 6 mảnh cơ quan và 6 thẻ tên đều đã khớp chính xác.';
}
