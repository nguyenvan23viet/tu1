import { describe, expect, it } from 'vitest';
import {
  getHomeModelsByCategory,
  HOME_CATEGORIES,
  HOME_HERO_SLIDES,
  HOME_MODELS,
  HOME_SCHOOL_INFO,
} from '../src/home/homeData';
import {
  createInitialHomeState,
  getHomeHashForView,
  normalizeSlideIndex,
  parseHomeViewFromHash,
  stepSlideIndex,
} from '../src/home/homeState';
import { MODEL_SWITCHER_ITEMS } from '../src/modelTypes';

describe('UED homepage catalog & state', () => {
  it('assigns exactly 6 STEM models to Tự Nhiên and 3 to Xã Hội', () => {
    const tuNhien = getHomeModelsByCategory('tu-nhien');
    const xaHoi = getHomeModelsByCategory('xa-hoi');

    expect(HOME_MODELS).toHaveLength(9);
    expect(tuNhien.map((m) => m.id)).toEqual([
      'dog',
      'fish',
      'pigeon',
      'body',
      'digestive',
      'food-chain',
    ]);
    expect(xaHoi.map((m) => m.id)).toEqual(['vietnam-map', 'hai-ba-trung', 'bach-dang']);
  });

  it('keeps UED academic report metadata and hero carousel intact', () => {
    expect(HOME_SCHOOL_INFO.parentUniversity).toBe('ĐẠI HỌC ĐÀ NẴNG');
    expect(HOME_SCHOOL_INFO.universityName).toBe('TRƯỜNG ĐẠI HỌC SƯ PHẠM');
    expect(HOME_SCHOOL_INFO.topicLabel).toContain('môn TNXH');
    expect(HOME_SCHOOL_INFO.footerAddress).toContain('459 Tôn Đức Thắng');
    expect(HOME_CATEGORIES['tu-nhien'].title).toBe('Tự Nhiên');
    expect(HOME_CATEGORIES['xa-hoi'].title).toBe('Xã Hội');
    expect(HOME_HERO_SLIDES).toHaveLength(5);
    expect(HOME_HERO_SLIDES[0].image).toBe('./images/ued-campus.jpg');
  });

  it('cycles hero carousel indices cleanly in both directions', () => {
    expect(normalizeSlideIndex(-1, 5)).toBe(4);
    expect(normalizeSlideIndex(5, 5)).toBe(0);
    expect(stepSlideIndex(0, -1, 5)).toBe(4);
    expect(stepSlideIndex(4, 1, 5)).toBe(0);
  });

  it('maps landing and category hashes symmetrically', () => {
    expect(createInitialHomeState('tu-nhien').activeView).toBe('tu-nhien');
    expect(getHomeHashForView('landing')).toBe('#trang-chu');
    expect(getHomeHashForView('tu-nhien')).toBe('#tu-nhien');
    expect(getHomeHashForView('xa-hoi')).toBe('#xa-hoi');

    expect(parseHomeViewFromHash('')).toBe('landing');
    expect(parseHomeViewFromHash('#trang-chu')).toBe('landing');
    expect(parseHomeViewFromHash('#tu-nhien')).toBe('tu-nhien');
    expect(parseHomeViewFromHash('#xa-hoi')).toBe('xa-hoi');
    expect(parseHomeViewFromHash('#ban-do-viet-nam')).toBeNull();
  });

  it('places Trang chủ first in MODEL_SWITCHER_ITEMS', () => {
    expect(MODEL_SWITCHER_ITEMS[0]).toEqual({ id: 'home', label: 'Trang chủ' });
    expect(MODEL_SWITCHER_ITEMS).toHaveLength(11);
  });
});
