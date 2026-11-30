import { BODY_ORGANS, getBodyOrganById, type BodyOrganId } from './bodyData';

export type BodySocketStatus = 'correct' | 'wrong' | 'empty';

export interface BodyAssemblyValidation {
  isComplete: boolean;
  allOrgansCorrect: boolean;
  allLabelsCorrect: boolean;
  organsPlacedCount: number;
  labelsPlacedCount: number;
  organResults: Record<BodyOrganId, BodySocketStatus>;
  labelResults: Record<BodyOrganId, BodySocketStatus>;
  feedback: string;
}

export interface BodyAssemblyState {
  /** Which organ piece is placed in each anatomical socket (null if empty). */
  placedOrgans: Record<BodyOrganId, BodyOrganId | null>;
  /** Which detachable name card is attached to each socket (null if empty). */
  attachedLabels: Record<BodyOrganId, BodyOrganId | null>;
  /** Organ pieces waiting on the staging rack. */
  organTray: BodyOrganId[];
  /** Detachable name cards waiting in the label tray. */
  labelTray: BodyOrganId[];
  selectedOrgan: BodyOrganId | null;
  selectedLabel: BodyOrganId | null;
  lastValidation: BodyAssemblyValidation | null;
}

export const ALL_BODY_ORGAN_IDS: readonly BodyOrganId[] = BODY_ORGANS.map((o) => o.id);

function createEmptyRecord(): Record<BodyOrganId, BodyOrganId | null> {
  return {
    brain: null,
    lungs: null,
    heart: null,
    liver: null,
    stomach: null,
    small_intestine: null,
    large_intestine: null,
  };
}

export function shuffleOrganIds(rng: () => number = Math.random): BodyOrganId[] {
  const items: BodyOrganId[] = [...ALL_BODY_ORGAN_IDS];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  if (items.every((id, idx) => id === ALL_BODY_ORGAN_IDS[idx])) {
    const first = items[0];
    items[0] = items[items.length - 1];
    items[items.length - 1] = first;
  }
  return items;
}

export function createAssemblyState(rng: () => number = Math.random): BodyAssemblyState {
  return {
    placedOrgans: createEmptyRecord(),
    attachedLabels: createEmptyRecord(),
    organTray: shuffleOrganIds(rng),
    labelTray: shuffleOrganIds(rng),
    selectedOrgan: null,
    selectedLabel: null,
    lastValidation: null,
  };
}

export function selectOrganPiece(
  state: BodyAssemblyState,
  organId: BodyOrganId | null,
): BodyAssemblyState {
  if (organId === null) {
    return { ...state, selectedOrgan: null };
  }
  return {
    ...state,
    selectedOrgan: state.selectedOrgan === organId ? null : organId,
    selectedLabel: null,
  };
}

export function selectLabelCard(
  state: BodyAssemblyState,
  labelId: BodyOrganId | null,
): BodyAssemblyState {
  if (labelId === null) {
    return { ...state, selectedLabel: null };
  }
  return {
    ...state,
    selectedLabel: state.selectedLabel === labelId ? null : labelId,
    selectedOrgan: null,
  };
}

export function findOrganSocket(
  placedOrgans: Record<BodyOrganId, BodyOrganId | null>,
  organId: BodyOrganId,
): BodyOrganId | null {
  for (const socketId of ALL_BODY_ORGAN_IDS) {
    if (placedOrgans[socketId] === organId) {
      return socketId;
    }
  }
  return null;
}

export function placeOrganInSocket(
  state: BodyAssemblyState,
  socketId: BodyOrganId,
): BodyAssemblyState {
  const nextPlaced = { ...state.placedOrgans };
  const nextTray = [...state.organTray];
  const occupant = nextPlaced[socketId];

  if (!state.selectedOrgan) {
    return occupant ? { ...state, selectedOrgan: occupant, selectedLabel: null } : state;
  }

  const chosen = state.selectedOrgan;
  const existingSocket = findOrganSocket(nextPlaced, chosen);

  if (existingSocket === socketId) {
    return { ...state, selectedOrgan: null };
  }

  if (existingSocket) {
    nextPlaced[existingSocket] = occupant;
    nextPlaced[socketId] = chosen;
  } else {
    const trayIdx = nextTray.indexOf(chosen);
    if (trayIdx !== -1) {
      nextTray.splice(trayIdx, 1);
    }
    if (occupant) {
      nextTray.push(occupant);
    }
    nextPlaced[socketId] = chosen;
  }

  return {
    ...state,
    placedOrgans: nextPlaced,
    organTray: nextTray,
    selectedOrgan: null,
    lastValidation: null,
  };
}

export function returnOrganToTray(
  state: BodyAssemblyState,
  organId: BodyOrganId,
): BodyAssemblyState {
  const socketId = findOrganSocket(state.placedOrgans, organId);
  if (!socketId) return state;

  const nextPlaced = { ...state.placedOrgans };
  nextPlaced[socketId] = null;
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

export function attachLabelToSocket(
  state: BodyAssemblyState,
  socketId: BodyOrganId,
): BodyAssemblyState {
  const nextLabels = { ...state.attachedLabels };
  const nextTray = [...state.labelTray];
  const occupant = nextLabels[socketId];

  if (!state.selectedLabel) {
    return occupant ? { ...state, selectedLabel: occupant, selectedOrgan: null } : state;
  }

  const chosen = state.selectedLabel;
  const existingSocket = findOrganSocket(nextLabels, chosen);

  if (existingSocket === socketId) {
    return { ...state, selectedLabel: null };
  }

  if (existingSocket) {
    nextLabels[existingSocket] = occupant;
    nextLabels[socketId] = chosen;
  } else {
    const trayIdx = nextTray.indexOf(chosen);
    if (trayIdx !== -1) {
      nextTray.splice(trayIdx, 1);
    }
    if (occupant) {
      nextTray.push(occupant);
    }
    nextLabels[socketId] = chosen;
  }

  return {
    ...state,
    attachedLabels: nextLabels,
    labelTray: nextTray,
    selectedLabel: null,
    lastValidation: null,
  };
}

export function returnLabelToTray(
  state: BodyAssemblyState,
  labelId: BodyOrganId,
): BodyAssemblyState {
  const socketId = findOrganSocket(state.attachedLabels, labelId);
  if (!socketId) return state;
  const nextLabels = { ...state.attachedLabels };
  nextLabels[socketId] = null;
  const nextTray = state.labelTray.includes(labelId)
    ? [...state.labelTray]
    : [...state.labelTray, labelId];

  return {
    ...state,
    attachedLabels: nextLabels,
    labelTray: nextTray,
    selectedLabel: state.selectedLabel === labelId ? null : state.selectedLabel,
    lastValidation: null,
  };
}

export function validateAssembly(state: BodyAssemblyState): BodyAssemblyValidation {
  const organResults = {} as Record<BodyOrganId, BodySocketStatus>;
  const labelResults = {} as Record<BodyOrganId, BodySocketStatus>;

  let organsPlacedCount = 0;
  let labelsPlacedCount = 0;
  let allOrgansCorrect = true;
  let allLabelsCorrect = true;

  for (const socketId of ALL_BODY_ORGAN_IDS) {
    const placed = state.placedOrgans[socketId];
    if (placed === null) {
      organResults[socketId] = 'empty';
      allOrgansCorrect = false;
    } else {
      organsPlacedCount++;
      if (placed === socketId) {
        organResults[socketId] = 'correct';
      } else {
        organResults[socketId] = 'wrong';
        allOrgansCorrect = false;
      }
    }

    const lbl = state.attachedLabels[socketId];
    if (lbl === null) {
      labelResults[socketId] = 'empty';
      allLabelsCorrect = false;
    } else {
      labelsPlacedCount++;
      if (lbl === socketId) {
        labelResults[socketId] = 'correct';
      } else {
        labelResults[socketId] = 'wrong';
        allLabelsCorrect = false;
      }
    }
  }

  const isComplete = allOrgansCorrect && allLabelsCorrect;
  let feedback = '';
  if (isComplete) {
    feedback =
      'Xuất sắc! Bạn đã ghép đúng cả 7 cơ quan và 7 thẻ tên theo đúng giải phẫu (trái người nhìn = phải cơ thể nhân vật).';
  } else if (organsPlacedCount < 7) {
    feedback = `Bạn đã gắn ${organsPlacedCount}/7 mảnh ghép cơ quan lên cơ thể. Hãy đặt đủ cả 7 cơ quan vào đúng vị trí nhé.`;
  } else if (!allOrgansCorrect) {
    const wrongNames = ALL_BODY_ORGAN_IDS.filter((id) => organResults[id] === 'wrong').map(
      (id) => getBodyOrganById(id).name,
    );
    feedback = `Vị trí ${wrongNames.join(', ')} chưa khớp với hình mẫu. Lưu ý bên trái người nhìn là bên phải cơ thể nhân vật!`;
  } else if (labelsPlacedCount < 7) {
    feedback = `Cả 7 cơ quan đã đúng vị trí! Hãy ghép nốt ${7 - labelsPlacedCount} thẻ tên rời còn lại.`;
  } else {
    feedback =
      '7 cơ quan đã đúng vị trí nhưng một số thẻ tên chưa khớp với cơ quan tương ứng. Hãy kiểm tra lại thẻ tên nhé!';
  }

  return {
    isComplete,
    allOrgansCorrect,
    allLabelsCorrect,
    organsPlacedCount,
    labelsPlacedCount,
    organResults,
    labelResults,
    feedback,
  };
}

export function getAssemblyHint(state: BodyAssemblyState): string {
  for (const socketId of ALL_BODY_ORGAN_IDS) {
    if (state.placedOrgans[socketId] !== socketId) {
      const info = getBodyOrganById(socketId);
      return `Gợi ý vị trí "${info.name}": ${info.locationDesc}. (${info.riddleHint})`;
    }
  }
  for (const socketId of ALL_BODY_ORGAN_IDS) {
    if (state.attachedLabels[socketId] !== socketId) {
      const info = getBodyOrganById(socketId);
      return `Hãy ghép thẻ tên "${info.name}" vào vị trí: ${info.locationDesc}.`;
    }
  }
  return 'Tuyệt vời! Cả 7 mảnh ghép và 7 thẻ tên đã đầy đủ, hãy nhấn "Kiểm tra kết quả".';
}

// --- RIDDLE CHALLENGE STATE ("Câu đố cơ quan") ---
export interface RiddleState {
  queue: BodyOrganId[];
  currentIndex: number;
  selectedOrgan: BodyOrganId | null;
  selectedSocket: BodyOrganId | null;
  selectedLabel: BodyOrganId | null;
  solvedCount: number;
  lastFeedback: { ok: boolean; text: string } | null;
}

export function createRiddleState(rng: () => number = Math.random): RiddleState {
  // Always lead with the prompt's signature riddle ("Cơ quan nào bơm máu đi khắp cơ thể?" -> Tim)
  const others = ALL_BODY_ORGAN_IDS.filter((id) => id !== 'heart');
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = others[i];
    others[i] = others[j];
    others[j] = tmp;
  }
  return {
    queue: ['heart', ...others],
    currentIndex: 0,
    selectedOrgan: null,
    selectedSocket: null,
    selectedLabel: null,
    solvedCount: 0,
    lastFeedback: null,
  };
}

export function getCurrentRiddleOrgan(state: RiddleState): BodyOrganId | null {
  return state.currentIndex < state.queue.length ? state.queue[state.currentIndex] : null;
}

export function submitRiddleAnswer(
  state: RiddleState,
  organId: BodyOrganId | null,
  socketId: BodyOrganId | null,
  labelId: BodyOrganId | null,
): RiddleState {
  const targetId = getCurrentRiddleOrgan(state);
  if (!targetId) return state;

  if (!organId || !socketId || !labelId) {
    return {
      ...state,
      lastFeedback: {
        ok: false,
        text: 'Hãy chọn đủ 3 bước: (1) Mảnh cơ quan, (2) Vị trí trên cơ thể, và (3) Thẻ tên tương ứng.',
      },
    };
  }

  const target = getBodyOrganById(targetId);
  if (organId === targetId && socketId === targetId && labelId === targetId) {
    const nextIdx = state.currentIndex + 1;
    const isFinished = nextIdx >= state.queue.length;
    return {
      ...state,
      currentIndex: nextIdx,
      selectedOrgan: null,
      selectedSocket: null,
      selectedLabel: null,
      solvedCount: state.solvedCount + 1,
      lastFeedback: {
        ok: true,
        text: isFinished
          ? `Hoàn thành 7/7 câu đố! Chính xác: ${target.name} (${target.locationDesc}).`
          : `Chính xác! Đó là ${target.name} (${target.locationDesc}) — ${target.functionDesc}`,
      },
    };
  }

  const issues: string[] = [];
  if (organId !== targetId) issues.push('mảnh cơ quan chưa đúng');
  if (socketId !== targetId) issues.push('vị trí trên cơ thể chưa đúng');
  if (labelId !== targetId) issues.push('thẻ tên chưa khớp');

  return {
    ...state,
    lastFeedback: {
      ok: false,
      text: `Chưa chính xác (${issues.join(', ')}). Gợi ý: ${target.riddleHint}`,
    },
  };
}
