import { FOOD_CHAIN_LINKS, getLinkById, type LinkId } from '../data/stemData';

export type SlotResultStatus = 'correct' | 'wrong' | 'empty';

export interface PracticeValidation {
  isComplete: boolean;
  allLinksCorrect: boolean;
  allArrowsPlaced: boolean;
  placedCount: number;
  arrowCount: number;
  slotResults: SlotResultStatus[];
  arrowResults: boolean[];
  feedback: string;
}

export interface PracticeState {
  /** 6 diorama slots from left (0) to right (5). Null means empty slot. */
  slots: (LinkId | null)[];
  /** Unplaced links waiting on the front staging tray (6 slots; null when placed in box). */
  tray: (LinkId | null)[];
  /** 5 orange arrows between slots [0-1, 1-2, 2-3, 3-4, 4-5]. */
  arrows: boolean[];
  /** Currently selected link either from tray or from a placed diorama slot. */
  selectedLink: LinkId | null;
  /** Result from the latest explicit check, cleared upon any modification. */
  lastValidation: PracticeValidation | null;
}

export const EXPECTED_ORDER: readonly LinkId[] = FOOD_CHAIN_LINKS.map((l) => l.id);

function isAlreadyOrdered(order: readonly LinkId[]): boolean {
  return order.every((id, index) => id === EXPECTED_ORDER[index]);
}

export function shuffleOrder(rng: () => number = Math.random): LinkId[] {
  const items: LinkId[] = [...EXPECTED_ORDER];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  if (isAlreadyOrdered(items)) {
    const first = items[0];
    items[0] = items[items.length - 1];
    items[items.length - 1] = first;
  }
  return items;
}

export function createPracticeState(rng: () => number = Math.random): PracticeState {
  return {
    slots: [null, null, null, null, null, null],
    tray: shuffleOrder(rng),
    arrows: [false, false, false, false, false],
    selectedLink: null,
    lastValidation: null,
  };
}

export function shufflePractice(rng: () => number = Math.random): PracticeState {
  return createPracticeState(rng);
}

export function findLinkLocation(
  state: PracticeState,
  linkId: LinkId,
): { zone: 'slot'; index: number } | { zone: 'tray'; index: number } {
  const slotIdx = state.slots.indexOf(linkId);
  if (slotIdx !== -1) {
    return { zone: 'slot', index: slotIdx };
  }
  const trayIdx = state.tray.indexOf(linkId);
  if (trayIdx !== -1) {
    return { zone: 'tray', index: trayIdx };
  }
  throw new Error(`Không tìm thấy mắt xích "${linkId}" trong trạng thái thực hành.`);
}

export function selectLink(state: PracticeState, linkId: LinkId | null): PracticeState {
  if (linkId === null) {
    return { ...state, selectedLink: null };
  }
  return {
    ...state,
    selectedLink: state.selectedLink === linkId ? null : linkId,
  };
}

export function placeOrSwapInSlot(state: PracticeState, slotIndex: number): PracticeState {
  if (slotIndex < 0 || slotIndex >= 6) {
    return state;
  }

  const nextSlots = [...state.slots];
  const nextTray = [...state.tray];
  const targetLink = nextSlots[slotIndex];

  if (!state.selectedLink) {
    if (!targetLink) {
      return state;
    }
    return {
      ...state,
      selectedLink: targetLink,
    };
  }

  const source = findLinkLocation(state, state.selectedLink);

  if (source.zone === 'slot' && source.index === slotIndex) {
    // Clicking the already selected slot again deselects it
    return {
      ...state,
      selectedLink: null,
    };
  }

  if (source.zone === 'tray') {
    nextTray[source.index] = targetLink;
    nextSlots[slotIndex] = state.selectedLink;
  } else {
    nextSlots[source.index] = targetLink;
    nextSlots[slotIndex] = state.selectedLink;
  }

  return {
    ...state,
    slots: nextSlots,
    tray: nextTray,
    selectedLink: null,
    lastValidation: null,
  };
}

export function returnToTray(state: PracticeState, linkId: LinkId): PracticeState {
  const slotIdx = state.slots.indexOf(linkId);
  if (slotIdx === -1) {
    return state;
  }
  const emptyTrayIndex = state.tray.indexOf(null);
  if (emptyTrayIndex === -1) {
    return state;
  }
  const nextSlots = [...state.slots];
  const nextTray = [...state.tray];
  nextSlots[slotIdx] = null;
  nextTray[emptyTrayIndex] = linkId;

  return {
    ...state,
    slots: nextSlots,
    tray: nextTray,
    selectedLink: state.selectedLink === linkId ? null : state.selectedLink,
    lastValidation: null,
  };
}

export function toggleArrow(state: PracticeState, arrowIndex: number): PracticeState {
  if (arrowIndex < 0 || arrowIndex >= 5) {
    return state;
  }
  const nextArrows = [...state.arrows];
  nextArrows[arrowIndex] = !nextArrows[arrowIndex];
  return {
    ...state,
    arrows: nextArrows,
    lastValidation: null,
  };
}

export function placeAllArrows(state: PracticeState): PracticeState {
  return {
    ...state,
    arrows: [true, true, true, true, true],
    lastValidation: null,
  };
}

export function validatePractice(state: PracticeState): PracticeValidation {
  const slotResults: SlotResultStatus[] = state.slots.map((link, idx) => {
    if (link === null) {
      return 'empty';
    }
    return link === EXPECTED_ORDER[idx] ? 'correct' : 'wrong';
  });

  const placedCount = state.slots.filter((s) => s !== null).length;
  const arrowCount = state.arrows.filter(Boolean).length;
  const allLinksCorrect = slotResults.every((status) => status === 'correct');
  const allArrowsPlaced = arrowCount === 5;
  const isComplete = allLinksCorrect && allArrowsPlaced;

  let feedback = '';
  if (isComplete) {
    feedback =
      'Chính xác tuyệt đối! Bạn đã xếp đúng 6 mắt xích (Cây lúa → Châu chấu → Ếch → Rắn → Đại bàng → Vi sinh vật phân giải) và 5 mũi tên chỉ chiều truyền năng lượng.';
  } else if (placedCount < 6) {
    feedback = `Bạn mới đặt ${placedCount}/6 mắt xích lên sa bàn. Hãy xếp đủ cả 6 mắt xích từ khay vào các ô trên sa bàn nhé.`;
  } else if (!allLinksCorrect) {
    const wrongPositions = slotResults
      .map((status, idx) => (status === 'wrong' ? idx + 1 : -1))
      .filter((n) => n !== -1);
    feedback = `Vị trí số ${wrongPositions.join(', ')} chưa đúng thứ tự truyền năng lượng. Hãy nhớ mũi tên đi từ sinh vật làm thức ăn sang sinh vật ăn nó!`;
  } else {
    feedback = `6 mắt xích đã đúng thứ tự! Hãy bấm đặt đủ ${5 - arrowCount} mũi tên màu cam còn lại để hoàn tất chiều truyền năng lượng.`;
  }

  return {
    isComplete,
    allLinksCorrect,
    allArrowsPlaced,
    placedCount,
    arrowCount,
    slotResults,
    arrowResults: [...state.arrows],
    feedback,
  };
}

export function getNextHint(state: PracticeState): string {
  for (let i = 0; i < 6; i++) {
    const expectedId = EXPECTED_ORDER[i];
    const currentId = state.slots[i];
    if (currentId !== expectedId) {
      const expected = getLinkById(expectedId);
      if (currentId === null) {
        return `Gợi ý cho ô số ${i + 1}: ${expected.practiceHint}`;
      }
      const current = getLinkById(currentId);
      return `Ô số ${i + 1} đang đặt "${current.displayName}" nhưng chưa phù hợp. ${expected.practiceHint}`;
    }
  }

  const missingArrowIdx = state.arrows.findIndex((placed) => !placed);
  if (missingArrowIdx !== -1) {
    const from = getLinkById(EXPECTED_ORDER[missingArrowIdx]);
    const to = getLinkById(EXPECTED_ORDER[missingArrowIdx + 1]);
    return `Gợi ý: Hãy bấm vào khe trống giữa "${from.displayName}" và "${to.displayName}" để đặt mũi tên màu cam số ${missingArrowIdx + 1}.`;
  }

  return 'Tuyệt vời! Chuỗi thức ăn và 5 mũi tên đã đầy đủ, hãy nhấn "Kiểm tra kết quả".';
}
