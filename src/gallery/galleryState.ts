import {
  GALLERY_ROOMS,
  getGalleryExhibitById,
  type GalleryExhibitId,
  type GalleryRoomId,
  type GalleryViewId,
} from './galleryData';

export const GALLERY_TOUR_SEQUENCE: readonly GalleryViewId[] = [
  'overview',
  'animals',
  'human',
  'food-chain',
] as const;

export interface GalleryNavState {
  activeView: GalleryViewId;
  selectedExhibitId: GalleryExhibitId | null;
  tourActive: boolean;
  tourStepIndex: number;
}

export function createGalleryNavState(initialView: GalleryViewId = 'overview'): GalleryNavState {
  const idx = GALLERY_TOUR_SEQUENCE.indexOf(initialView);
  return {
    activeView: initialView,
    selectedExhibitId: null,
    tourActive: false,
    tourStepIndex: idx >= 0 ? idx : 0,
  };
}

export function selectGalleryView(
  state: GalleryNavState,
  view: GalleryViewId,
  stopTour = true,
): GalleryNavState {
  const idx = GALLERY_TOUR_SEQUENCE.indexOf(view);
  return {
    ...state,
    activeView: view,
    selectedExhibitId: null,
    tourActive: stopTour ? false : state.tourActive,
    tourStepIndex: idx >= 0 ? idx : state.tourStepIndex,
  };
}

export function selectGalleryExhibit(
  state: GalleryNavState,
  exhibitId: GalleryExhibitId,
): GalleryNavState {
  const exhibit = getGalleryExhibitById(exhibitId);
  const idx = GALLERY_TOUR_SEQUENCE.indexOf(exhibit.roomId);
  return {
    ...state,
    activeView: exhibit.roomId,
    selectedExhibitId: exhibitId,
    tourActive: false,
    tourStepIndex: idx >= 0 ? idx : state.tourStepIndex,
  };
}

export function stepGalleryRoom(state: GalleryNavState, delta: 1 | -1): GalleryNavState {
  const roomIds: GalleryRoomId[] = GALLERY_ROOMS.map((r) => r.id);
  const currentRoomIdx =
    state.activeView === 'overview' ? (delta > 0 ? -1 : 0) : roomIds.indexOf(state.activeView);
  const nextIdx = (currentRoomIdx + delta + roomIds.length) % roomIds.length;
  return selectGalleryView(state, roomIds[nextIdx]);
}

export function toggleGalleryTour(state: GalleryNavState): GalleryNavState {
  const nextActive = !state.tourActive;
  if (!nextActive) {
    return { ...state, tourActive: false };
  }
  const nextStep = (state.tourStepIndex + 1) % GALLERY_TOUR_SEQUENCE.length;
  return {
    ...state,
    tourActive: true,
    tourStepIndex: nextStep,
    activeView: GALLERY_TOUR_SEQUENCE[nextStep],
    selectedExhibitId: null,
  };
}

export function advanceGalleryTour(state: GalleryNavState): GalleryNavState {
  if (!state.tourActive) return state;
  const nextStep = (state.tourStepIndex + 1) % GALLERY_TOUR_SEQUENCE.length;
  return {
    ...state,
    tourStepIndex: nextStep,
    activeView: GALLERY_TOUR_SEQUENCE[nextStep],
    selectedExhibitId: null,
  };
}
