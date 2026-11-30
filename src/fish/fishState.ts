import {
  FISH_CLASSROOM_QUESTIONS,
  FISH_INTERNAL_ORGANS,
  getFishOrganById,
  getFishPartById,
  type FishFlowType,
  type FishOrganId,
  type FishPartId,
} from './fishData';

export interface FlapState {
  bodyOpen: boolean;
  gillOpen: boolean;
}

export function openBothFlaps(): FlapState {
  return { bodyOpen: true, gillOpen: true };
}

export function closeBothFlaps(): FlapState {
  return { bodyOpen: false, gillOpen: false };
}

export function toggleBodyFlap(flaps: FlapState): FlapState {
  return { ...flaps, bodyOpen: !flaps.bodyOpen };
}

export function toggleGillFlap(flaps: FlapState): FlapState {
  return { ...flaps, gillOpen: !flaps.gillOpen };
}

export function isPartExposed(partId: FishPartId, flaps: FlapState): boolean {
  const info = getFishPartById(partId);
  if (info.requiredFlap === 'none') return true;
  if (info.requiredFlap === 'gill') {
    return flaps.gillOpen || flaps.bodyOpen;
  }
  return flaps.bodyOpen;
}

// --- CLASSROOM FLIP-FLAP QUIZ STATE ---
export interface FishQuizState {
  questionIndex: number;
  score: number;
  answeredCurrent: boolean;
  activeFlow: FishFlowType | null;
  feedback: { ok: boolean; text: string } | null;
}

export function createFishQuizState(): FishQuizState {
  return {
    questionIndex: 0,
    score: 0,
    answeredCurrent: false,
    activeFlow: null,
    feedback: null,
  };
}

export function submitFishPartChoice(
  state: FishQuizState,
  partId: FishPartId,
  flaps: FlapState,
): FishQuizState {
  const q = FISH_CLASSROOM_QUESTIONS[state.questionIndex];
  if (!q) return state;

  // Enforce pedagogical rule: teacher closes both flaps, student must lift the right flap first!
  if (q.requiredFlap === 'gill' && !flaps.gillOpen && !flaps.bodyOpen) {
    return {
      ...state,
      feedback: {
        ok: false,
        text: 'Hai nắp đang đóng! Hãy bấm lật nắp mang (hoặc nắp thân) để quan sát cơ quan bên trong trước nhé.',
      },
    };
  }
  if (q.requiredFlap === 'body' && !flaps.bodyOpen) {
    return {
      ...state,
      feedback: {
        ok: false,
        text: 'Nắp thân đang đóng! Hãy nhấc nắp thân phủ vảy lên để tìm đúng cơ quan bên trong khoang bụng.',
      },
    };
  }

  if (partId === q.targetPartId) {
    const newScore = state.answeredCurrent ? state.score : state.score + 1;
    return {
      ...state,
      score: newScore,
      answeredCurrent: true,
      activeFlow: q.flowType,
      feedback: {
        ok: true,
        text: q.answerExplanation,
      },
    };
  }

  const chosenName = getFishPartById(partId).name;
  const flapHint =
    q.requiredFlap === 'gill'
      ? 'Hãy quan sát phần màu đỏ nằm ngay dưới nắp mang sau mắt.'
      : q.requiredFlap === 'body'
        ? 'Hãy quan sát kỹ các cơ quan nằm trong khoang thân khi nắp thân đã mở.'
        : 'Hãy quan sát bề mặt bên ngoài của cá.';
  return {
    ...state,
    feedback: {
      ok: false,
      text: `Bạn vừa chọn "${chosenName}" nhưng chưa khớp câu hỏi. ${flapHint}`,
    },
  };
}

export function nextFishQuestion(state: FishQuizState): FishQuizState {
  const nextIdx = (state.questionIndex + 1) % FISH_CLASSROOM_QUESTIONS.length;
  return {
    ...state,
    questionIndex: nextIdx,
    answeredCurrent: false,
    activeFlow: null,
    feedback: null,
  };
}

// --- VELCRO INTERNAL ORGAN ASSEMBLY STATE ---
export type FishSocketStatus = 'correct' | 'wrong' | 'empty';

export interface FishAssemblyValidation {
  isComplete: boolean;
  placedCount: number;
  results: Record<FishOrganId, FishSocketStatus>;
  feedback: string;
}

export interface FishAssemblyState {
  placed: Record<FishOrganId, FishOrganId | null>;
  tray: FishOrganId[];
  selectedOrgan: FishOrganId | null;
  lastValidation: FishAssemblyValidation | null;
}

export const ALL_FISH_ORGAN_IDS: readonly FishOrganId[] = FISH_INTERNAL_ORGANS.map((o) => o.id);

export function shuffleFishOrgans(rng: () => number = Math.random): FishOrganId[] {
  const items: FishOrganId[] = [...ALL_FISH_ORGAN_IDS];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  if (items.every((id, idx) => id === ALL_FISH_ORGAN_IDS[idx])) {
    const first = items[0];
    items[0] = items[items.length - 1];
    items[items.length - 1] = first;
  }
  return items;
}

export function createFishAssemblyState(rng: () => number = Math.random): FishAssemblyState {
  return {
    placed: {
      gills: null,
      heart: null,
      liver_intestines: null,
      swim_bladder: null,
    },
    tray: shuffleFishOrgans(rng),
    selectedOrgan: null,
    lastValidation: null,
  };
}

export function findFishOrganSocket(
  placed: Record<FishOrganId, FishOrganId | null>,
  organId: FishOrganId,
): FishOrganId | null {
  for (const sid of ALL_FISH_ORGAN_IDS) {
    if (placed[sid] === organId) return sid;
  }
  return null;
}

export function selectFishOrgan(
  state: FishAssemblyState,
  organId: FishOrganId | null,
): FishAssemblyState {
  if (organId === null) {
    return { ...state, selectedOrgan: null };
  }
  return {
    ...state,
    selectedOrgan: state.selectedOrgan === organId ? null : organId,
  };
}

export function placeFishOrganInSocket(
  state: FishAssemblyState,
  socketId: FishOrganId,
): FishAssemblyState {
  const nextPlaced = { ...state.placed };
  const nextTray = [...state.tray];
  const occupant = nextPlaced[socketId];

  if (!state.selectedOrgan) {
    return occupant ? { ...state, selectedOrgan: occupant } : state;
  }

  const chosen = state.selectedOrgan;
  const existingSocket = findFishOrganSocket(nextPlaced, chosen);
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

export function returnFishOrganToTray(
  state: FishAssemblyState,
  organId: FishOrganId,
): FishAssemblyState {
  const socketId = findFishOrganSocket(state.placed, organId);
  if (!socketId) return state;

  const nextPlaced = { ...state.placed };
  nextPlaced[socketId] = null;
  const nextTray = state.tray.includes(organId) ? [...state.tray] : [...state.tray, organId];

  return {
    ...state,
    placed: nextPlaced,
    tray: nextTray,
    selectedOrgan: state.selectedOrgan === organId ? null : state.selectedOrgan,
    lastValidation: null,
  };
}

export function validateFishAssembly(state: FishAssemblyState): FishAssemblyValidation {
  const results = {} as Record<FishOrganId, FishSocketStatus>;
  let placedCount = 0;
  let allCorrect = true;

  for (const sid of ALL_FISH_ORGAN_IDS) {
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
    feedback =
      'Chính xác tuyệt đối! Bạn đã gắn đúng cả 4 cơ quan bên trong cơ thể cá (Mang, Tim, Gan và ruột, Bóng hơi).';
  } else if (placedCount < ALL_FISH_ORGAN_IDS.length) {
    feedback = `Bạn mới gắn ${placedCount}/4 mảnh cơ quan lên bảng cá. Hãy đặt đủ cả 4 mảnh vào đúng vị trí nhé.`;
  } else {
    const wrong = ALL_FISH_ORGAN_IDS.filter((sid) => results[sid] === 'wrong').map(
      (sid) => getFishOrganById(sid).name,
    );
    feedback = `Mảnh tại vị trí ${wrong.join(', ')} chưa khớp. Hãy kiểm tra lại gợi ý từng cơ quan!`;
  }

  return {
    isComplete: allCorrect,
    placedCount,
    results,
    feedback,
  };
}

export function getFishAssemblyHint(state: FishAssemblyState): string {
  for (const sid of ALL_FISH_ORGAN_IDS) {
    if (state.placed[sid] !== sid) {
      const info = getFishOrganById(sid);
      return `Gợi ý cho vị trí "${info.name}": ${info.hint}`;
    }
  }
  return 'Tuyệt vời! Bạn đã đặt đúng cả 4 cơ quan, hãy nhấn "Kiểm tra kết quả".';
}
