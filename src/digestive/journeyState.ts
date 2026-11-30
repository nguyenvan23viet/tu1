import { PATHWAY_STAGES, getPathwayStageById, type DigestivePathwayId } from './digestiveData';

export type JourneyStage =
  | 'idle'
  | 'mouth'
  | 'esophagus'
  | 'stomach'
  | 'small_intestine'
  | 'large_intestine'
  | 'rectum'
  | 'done';

export interface JourneyState {
  stage: JourneyStage;
  /** Number of esophagus squeezes performed (0..5). */
  esophagusSqueezes: number;
  /** Number of stomach churn squeezes performed (0..3). */
  stomachChurns: number;
  /** Normalized progress along the entire digestive pathway (0..1). */
  overallProgress: number;
  /** Pulse counter incremented on tactile actions to trigger visual squishes. */
  lastActionPulse: number;
}

export const ESOPHAGUS_MAX_SQUEEZES = 5;
export const STOMACH_MAX_CHURNS = 3;

// Canonical progress bands on the 0..1 overall digestive path
export const STAGE_BANDS = {
  mouthEnd: 0.07,
  esophagusEnd: 0.24,
  stomachEnd: 0.36,
  smallIntestineEnd: 0.68,
  largeIntestineEnd: 0.92,
  rectumEnd: 1.0,
} as const;

export function createJourneyState(): JourneyState {
  return {
    stage: 'idle',
    esophagusSqueezes: 0,
    stomachChurns: 0,
    overallProgress: 0,
    lastActionPulse: 0,
  };
}

export function resetJourney(): JourneyState {
  return createJourneyState();
}

export function insertFoodIntoMouth(state: JourneyState): JourneyState {
  return {
    ...state,
    stage: 'mouth',
    esophagusSqueezes: 0,
    stomachChurns: 0,
    overallProgress: STAGE_BANDS.mouthEnd,
    lastActionPulse: state.lastActionPulse + 1,
  };
}

export function squeezeEsophagus(state: JourneyState): JourneyState {
  if (state.stage === 'idle') {
    return insertFoodIntoMouth(state);
  }
  const nextSqueezes = Math.min(ESOPHAGUS_MAX_SQUEEZES, state.esophagusSqueezes + 1);
  const ratio = nextSqueezes / ESOPHAGUS_MAX_SQUEEZES;
  const progress = STAGE_BANDS.mouthEnd + ratio * (STAGE_BANDS.esophagusEnd - STAGE_BANDS.mouthEnd);

  return {
    ...state,
    stage: nextSqueezes >= ESOPHAGUS_MAX_SQUEEZES ? 'stomach' : 'esophagus',
    esophagusSqueezes: nextSqueezes,
    overallProgress:
      nextSqueezes >= ESOPHAGUS_MAX_SQUEEZES ? STAGE_BANDS.esophagusEnd + 0.03 : progress,
    lastActionPulse: state.lastActionPulse + 1,
  };
}

export function churnStomach(state: JourneyState): JourneyState {
  if (state.stage === 'idle' || state.stage === 'mouth' || state.stage === 'esophagus') {
    // Jump neatly into stomach if clicked directly
    return {
      ...state,
      stage: 'stomach',
      esophagusSqueezes: ESOPHAGUS_MAX_SQUEEZES,
      stomachChurns: 1,
      overallProgress: STAGE_BANDS.esophagusEnd + 0.04,
      lastActionPulse: state.lastActionPulse + 1,
    };
  }

  const nextChurns = Math.min(STOMACH_MAX_CHURNS, state.stomachChurns + 1);
  const ratio = nextChurns / STOMACH_MAX_CHURNS;
  const progress =
    STAGE_BANDS.esophagusEnd + ratio * (STAGE_BANDS.stomachEnd - STAGE_BANDS.esophagusEnd);

  return {
    ...state,
    stage: nextChurns >= STOMACH_MAX_CHURNS ? 'small_intestine' : 'stomach',
    stomachChurns: nextChurns,
    overallProgress: nextChurns >= STOMACH_MAX_CHURNS ? STAGE_BANDS.stomachEnd + 0.04 : progress,
    lastActionPulse: state.lastActionPulse + 1,
  };
}

export function advanceIntestineStep(state: JourneyState): JourneyState {
  switch (state.stage) {
    case 'idle':
      return insertFoodIntoMouth(state);
    case 'mouth':
    case 'esophagus':
      return squeezeEsophagus(state);
    case 'stomach':
      return churnStomach(state);
    case 'small_intestine':
      return {
        ...state,
        stage: 'large_intestine',
        overallProgress: (STAGE_BANDS.smallIntestineEnd + STAGE_BANDS.largeIntestineEnd) * 0.5,
        lastActionPulse: state.lastActionPulse + 1,
      };
    case 'large_intestine':
      return {
        ...state,
        stage: 'rectum',
        overallProgress: (STAGE_BANDS.largeIntestineEnd + STAGE_BANDS.rectumEnd) * 0.5,
        lastActionPulse: state.lastActionPulse + 1,
      };
    case 'rectum':
      return {
        ...state,
        stage: 'done',
        overallProgress: 1.0,
        lastActionPulse: state.lastActionPulse + 1,
      };
    case 'done':
      return createJourneyState();
  }
}

export function setOverallProgress(state: JourneyState, progress01: number): JourneyState {
  const p = Math.max(0, Math.min(1, progress01));
  let stage: JourneyStage = 'idle';
  if (p <= 0.01) {
    stage = 'idle';
  } else if (p <= STAGE_BANDS.mouthEnd) {
    stage = 'mouth';
  } else if (p <= STAGE_BANDS.esophagusEnd) {
    stage = 'esophagus';
  } else if (p <= STAGE_BANDS.stomachEnd) {
    stage = 'stomach';
  } else if (p <= STAGE_BANDS.smallIntestineEnd) {
    stage = 'small_intestine';
  } else if (p <= STAGE_BANDS.largeIntestineEnd) {
    stage = 'large_intestine';
  } else if (p < 0.99) {
    stage = 'rectum';
  } else {
    stage = 'done';
  }

  const esophRatio = Math.max(
    0,
    Math.min(1, (p - STAGE_BANDS.mouthEnd) / (STAGE_BANDS.esophagusEnd - STAGE_BANDS.mouthEnd)),
  );
  const stomRatio = Math.max(
    0,
    Math.min(
      1,
      (p - STAGE_BANDS.esophagusEnd) / (STAGE_BANDS.stomachEnd - STAGE_BANDS.esophagusEnd),
    ),
  );

  return {
    ...state,
    stage,
    esophagusSqueezes: Math.round(esophRatio * ESOPHAGUS_MAX_SQUEEZES),
    stomachChurns: Math.round(stomRatio * STOMACH_MAX_CHURNS),
    overallProgress: p,
  };
}

export function getJourneyPrimaryActionLabel(state: JourneyState): string {
  switch (state.stage) {
    case 'idle':
      return 'Đưa viên giấy vào miệng';
    case 'mouth':
      return `Bóp ống thực quản (1/${ESOPHAGUS_MAX_SQUEEZES})`;
    case 'esophagus':
      return `Bóp ống thực quản (${state.esophagusSqueezes + 1}/${ESOPHAGUS_MAX_SQUEEZES})`;
    case 'stomach':
      return `Bóp túi dạ dày nhào trộn (${state.stomachChurns + 1}/${STOMACH_MAX_CHURNS})`;
    case 'small_intestine':
      return 'Lần theo ruột non → ruột già';
    case 'large_intestine':
      return 'Lần theo ruột già → trực tràng';
    case 'rectum':
      return 'Đẩy chất thải ra hậu môn';
    case 'done':
      return 'Thực hành lại từ đầu';
  }
}

export function getJourneyNarration(state: JourneyState): {
  title: string;
  body: string;
} {
  switch (state.stage) {
    case 'idle':
      return {
        title: 'Sẵn sàng thực hành hành trình của thức ăn',
        body: 'Bấm nút bên dưới (hoặc bấm trực tiếp vào Miệng trên mô hình 3D) để đưa viên thức ăn giấy mềm vào miệng.',
      };
    case 'mouth':
      return {
        title: '1. Tại Miệng — Nhai nhỏ và nuốt',
        body: 'Răng nhai nhỏ thức ăn, lưỡi trộn thức ăn với nước bọt. Tiếp theo, hãy bóp ống vải ngay phía sau viên giấy để đẩy xuống thực quản.',
      };
    case 'esophagus':
      return {
        title: `2. Tại Thực quản — Nhu động co bóp (${state.esophagusSqueezes}/${ESOPHAGUS_MAX_SQUEEZES})`,
        body: 'Thao tác bóp ống ngay phía sau viên giấy và dịch tay dần xuống dưới minh họa thành thực quản co bóp lần lượt đẩy thức ăn xuống dạ dày.',
      };
    case 'stomach':
      return {
        title: `3. Tại Dạ dày — Nhào trộn với dịch vị (${state.stomachChurns}/${STOMACH_MAX_CHURNS})`,
        body: 'Viên thức ăn đã rơi vào túi zip dạ dày! Bóp nhẹ hai bên túi để mô phỏng dạ dày co bóp, nhào trộn thức ăn với dịch vị.',
      };
    case 'small_intestine':
      return {
        title: '4. Tại Ruột non — Tiêu hóa và hấp thụ dinh dưỡng',
        body: 'Ở ruột non (dây vải hồng uốn nhiều nếp), thức ăn tiếp tục được tiêu hóa và phần lớn chất dinh dưỡng được hấp thụ qua thành ruột non.',
      };
    case 'large_intestine':
      return {
        title: '5. Tại Ruột già — Hấp thụ nước, tạo phân',
        body: 'Phần còn lại đi theo ống nhún vàng lên phía trái người nhìn, ngang qua bụng rồi đi xuống — nơi cơ thể hấp thụ thêm nước, góp phần tạo thành phân.',
      };
    case 'rectum':
      return {
        title: '6. Tại Trực tràng — Chứa phân trước khi thải',
        body: 'Phân được chứa ở đoạn trực tràng ngắn cuối mô hình trước khi được thải ra ngoài qua hậu môn.',
      };
    case 'done':
      return {
        title: '7. Qua Hậu môn — Hoàn thành hành trình tiêu hóa!',
        body: 'Chất thải đã được thải ra ngoài qua hậu môn. Bạn có thể kéo thanh trượt bên trên để xem lại bất kỳ chặng nào hoặc mở khóa túi thực hành lại.',
      };
  }
}

// --- 7-STAGE PATHWAY ORDERING QUIZ ---
export type PathwaySlotStatus = 'correct' | 'wrong' | 'empty';

export interface PathwayQuizValidation {
  isComplete: boolean;
  allCorrect: boolean;
  placedCount: number;
  slotResults: PathwaySlotStatus[];
  feedback: string;
}

export interface PathwayQuizState {
  slots: (DigestivePathwayId | null)[];
  tray: (DigestivePathwayId | null)[];
  selectedCard: DigestivePathwayId | null;
  lastValidation: PathwayQuizValidation | null;
}

export const EXPECTED_PATHWAY_ORDER: readonly DigestivePathwayId[] = PATHWAY_STAGES.map(
  (s) => s.id,
);

export function shufflePathwayOrder(rng: () => number = Math.random): DigestivePathwayId[] {
  const items: DigestivePathwayId[] = [...EXPECTED_PATHWAY_ORDER];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  if (items.every((id, idx) => id === EXPECTED_PATHWAY_ORDER[idx])) {
    const first = items[0];
    items[0] = items[items.length - 1];
    items[items.length - 1] = first;
  }
  return items;
}

export function createPathwayQuiz(rng: () => number = Math.random): PathwayQuizState {
  return {
    slots: [null, null, null, null, null, null, null],
    tray: shufflePathwayOrder(rng),
    selectedCard: null,
    lastValidation: null,
  };
}

export function selectPathwayCard(
  state: PathwayQuizState,
  cardId: DigestivePathwayId | null,
): PathwayQuizState {
  if (cardId === null) {
    return { ...state, selectedCard: null };
  }
  return {
    ...state,
    selectedCard: state.selectedCard === cardId ? null : cardId,
  };
}

export function placePathwaySlot(state: PathwayQuizState, slotIndex: number): PathwayQuizState {
  if (slotIndex < 0 || slotIndex >= EXPECTED_PATHWAY_ORDER.length) {
    return state;
  }

  const nextSlots = [...state.slots];
  const nextTray = [...state.tray];
  const occupant = nextSlots[slotIndex];

  if (!state.selectedCard) {
    return occupant ? { ...state, selectedCard: occupant } : state;
  }

  const slotIdx = state.slots.indexOf(state.selectedCard);
  const trayIdx = state.tray.indexOf(state.selectedCard);

  if (slotIdx === slotIndex) {
    return { ...state, selectedCard: null };
  }

  if (trayIdx !== -1) {
    nextTray[trayIdx] = occupant;
    nextSlots[slotIndex] = state.selectedCard;
  } else if (slotIdx !== -1) {
    nextSlots[slotIdx] = occupant;
    nextSlots[slotIndex] = state.selectedCard;
  }

  return {
    ...state,
    slots: nextSlots,
    tray: nextTray,
    selectedCard: null,
    lastValidation: null,
  };
}

export function returnPathwayCardToTray(
  state: PathwayQuizState,
  cardId: DigestivePathwayId,
): PathwayQuizState {
  const slotIdx = state.slots.indexOf(cardId);
  if (slotIdx === -1) return state;
  const emptyTray = state.tray.indexOf(null);
  if (emptyTray === -1) return state;

  const nextSlots = [...state.slots];
  const nextTray = [...state.tray];
  nextSlots[slotIdx] = null;
  nextTray[emptyTray] = cardId;

  return {
    ...state,
    slots: nextSlots,
    tray: nextTray,
    selectedCard: state.selectedCard === cardId ? null : state.selectedCard,
    lastValidation: null,
  };
}

export function validatePathwayQuiz(state: PathwayQuizState): PathwayQuizValidation {
  const slotResults: PathwaySlotStatus[] = state.slots.map((id, idx) => {
    if (id === null) return 'empty';
    return id === EXPECTED_PATHWAY_ORDER[idx] ? 'correct' : 'wrong';
  });

  const placedCount = state.slots.filter((s) => s !== null).length;
  const allCorrect = slotResults.every((r) => r === 'correct');

  let feedback = '';
  if (allCorrect) {
    feedback =
      'Chính xác tuyệt đối! Đường đi của thức ăn: Miệng → Thực quản → Dạ dày → Ruột non → Ruột già → Trực tràng → Hậu môn.';
  } else if (placedCount < EXPECTED_PATHWAY_ORDER.length) {
    feedback = `Bạn đã xếp ${placedCount}/7 cơ quan. Hãy đặt đủ cả 7 thẻ vào đúng thứ tự đường đi của thức ăn nhé.`;
  } else {
    const wrongPos = slotResults
      .map((r, idx) => (r === 'wrong' ? idx + 1 : -1))
      .filter((n) => n !== -1);
    feedback = `Bước số ${wrongPos.join(', ')} chưa đúng thứ tự. Hãy đối chiếu lại với mô hình 3D ở phía trên!`;
  }

  return {
    isComplete: allCorrect,
    allCorrect,
    placedCount,
    slotResults,
    feedback,
  };
}

export function getPathwayHint(state: PathwayQuizState): string {
  for (let i = 0; i < EXPECTED_PATHWAY_ORDER.length; i++) {
    const expectedId = EXPECTED_PATHWAY_ORDER[i];
    const currentId = state.slots[i];
    if (currentId !== expectedId) {
      const expected = getPathwayStageById(expectedId);
      if (currentId === null) {
        return `Gợi ý bước ${i + 1}: ${expected.hint}`;
      }
      const current = getPathwayStageById(currentId);
      return `Bước ${i + 1} đang là "${current.label}" nhưng chưa đúng. ${expected.hint}`;
    }
  }
  return 'Tuyệt vời! Bạn đã xếp đúng tất cả 7 bước, hãy nhấn "Kiểm tra kết quả".';
}
