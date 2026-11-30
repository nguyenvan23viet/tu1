import { describe, expect, it } from 'vitest';
import {
  GALLERY_TOUR_SEQUENCE,
  advanceGalleryTour,
  createGalleryNavState,
  selectGalleryExhibit,
  selectGalleryView,
  stepGalleryRoom,
  toggleGalleryTour,
} from '../src/gallery/galleryState';

describe('galleryState', () => {
  it('navigates between overview, themed rooms, and exhibit pedestals', () => {
    let state = createGalleryNavState();
    expect(state.activeView).toBe('overview');
    expect(state.selectedExhibitId).toBeNull();

    state = selectGalleryView(state, 'human');
    expect(state.activeView).toBe('human');

    state = stepGalleryRoom(state, 1);
    expect(state.activeView).toBe('food-chain');

    state = stepGalleryRoom(state, 1);
    expect(state.activeView).toBe('animals');

    state = selectGalleryExhibit(state, 'digestive');
    expect(state.activeView).toBe('human');
    expect(state.selectedExhibitId).toBe('digestive');
  });

  it('cycles through overview and all 3 exhibition rooms in guided tour mode', () => {
    let state = createGalleryNavState('overview');
    state = toggleGalleryTour(state);
    expect(state.tourActive).toBe(true);
    expect(state.activeView).toBe(GALLERY_TOUR_SEQUENCE[1]);

    state = advanceGalleryTour(state);
    expect(state.activeView).toBe('human');

    state = advanceGalleryTour(state);
    expect(state.activeView).toBe('food-chain');

    state = advanceGalleryTour(state);
    expect(state.activeView).toBe('overview');

    state = selectGalleryView(state, 'animals');
    expect(state.tourActive).toBe(false);
  });
});
