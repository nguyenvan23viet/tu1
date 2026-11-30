import { HOME_HERO_SLIDES, type HomeViewId } from './homeData';

export interface HomeState {
  activeView: HomeViewId;
  activeSlideIndex: number;
}

export function createInitialHomeState(initialView: HomeViewId = 'landing'): HomeState {
  return {
    activeView: initialView,
    activeSlideIndex: 0,
  };
}

export function normalizeSlideIndex(
  index: number,
  slideCount: number = HOME_HERO_SLIDES.length,
): number {
  if (slideCount <= 0) return 0;
  return ((Math.trunc(index) % slideCount) + slideCount) % slideCount;
}

export function stepSlideIndex(
  current: number,
  delta: number,
  slideCount: number = HOME_HERO_SLIDES.length,
): number {
  return normalizeSlideIndex(current + delta, slideCount);
}

export function getHomeHashForView(view: HomeViewId): string {
  if (view === 'tu-nhien') return '#tu-nhien';
  if (view === 'xa-hoi') return '#xa-hoi';
  return '#trang-chu';
}

export function parseHomeViewFromHash(hash: string): HomeViewId | null {
  if (hash === '' || hash === '#' || hash === '#trang-chu') return 'landing';
  if (hash === '#tu-nhien') return 'tu-nhien';
  if (hash === '#xa-hoi') return 'xa-hoi';
  return null;
}
