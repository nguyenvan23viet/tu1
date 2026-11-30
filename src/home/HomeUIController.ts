import type { UnifiedModelId } from '../modelTypes';
import {
  getHomeModelsByCategory,
  HOME_CATEGORIES,
  HOME_GALLERY_SHORTCUT,
  HOME_HERO_SLIDES,
  HOME_SCHOOL_INFO,
  type HomeCategoryId,
  type HomeModelCard,
  type HomeViewId,
} from './homeData';
import {
  createInitialHomeState,
  getHomeHashForView,
  normalizeSlideIndex,
  stepSlideIndex,
  type HomeState,
} from './homeState';

/**
 * Điều khiển trang chủ báo cáo STEM UED và giao diện chọn danh mục Tự Nhiên / Xã Hội.
 */
export class HomeUIController {
  private readonly appContainer: HTMLElement;
  private readonly canvasHost: HTMLElement;
  private readonly onSelectModel: (model: UnifiedModelId) => void;
  private state: HomeState;
  private rootEl: HTMLDivElement;
  private slideTimer: number | null = null;
  private heroImgEl: HTMLImageElement | null = null;
  private heroCaptionEl: HTMLDivElement | null = null;
  private heroDotsEls: HTMLButtonElement[] = [];

  constructor(
    appContainer: HTMLElement,
    canvasHost: HTMLElement,
    initialView: HomeViewId,
    onSelectModel: (model: UnifiedModelId) => void,
  ) {
    this.appContainer = appContainer;
    this.canvasHost = canvasHost;
    this.onSelectModel = onSelectModel;
    this.state = createInitialHomeState(initialView);

    this.canvasHost.hidden = true;
    this.canvasHost.style.display = 'none';

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'home-shell';
    this.appContainer.appendChild(this.rootEl);

    this.render();
    this.syncSlideTimer();
  }

  public setView(view: HomeViewId, updateHash: boolean = true): void {
    if (this.state.activeView === view) return;
    this.state.activeView = view;
    if (updateHash) {
      window.history.replaceState(null, '', getHomeHashForView(view));
    }
    this.render();
    this.rootEl.scrollTo({ top: 0, behavior: 'auto' });
    this.syncSlideTimer();
  }

  public dispose(): void {
    this.stopSlideTimer();
    this.rootEl.remove();
    this.canvasHost.hidden = false;
    this.canvasHost.style.display = '';
  }

  private syncSlideTimer(): void {
    this.stopSlideTimer();
    if (this.state.activeView !== 'landing') return;
    this.slideTimer = window.setInterval(() => {
      this.goToSlide(stepSlideIndex(this.state.activeSlideIndex, 1));
    }, 5500);
  }

  private stopSlideTimer(): void {
    if (this.slideTimer !== null) {
      window.clearInterval(this.slideTimer);
      this.slideTimer = null;
    }
  }

  private goToSlide(index: number): void {
    this.state.activeSlideIndex = normalizeSlideIndex(index);
    this.updateCarouselDOM();
  }

  private render(): void {
    this.rootEl.innerHTML = '';
    this.heroImgEl = null;
    this.heroCaptionEl = null;
    this.heroDotsEls = [];

    this.rootEl.appendChild(this.buildHeader());
    if (this.state.activeView === 'landing') {
      this.rootEl.appendChild(this.buildLandingMain());
      this.updateCarouselDOM();
    } else {
      this.rootEl.appendChild(this.buildCatalogMain(this.state.activeView));
    }
    this.rootEl.appendChild(this.buildFooter());
  }

  private buildHeader(): HTMLElement {
    const header = document.createElement('header');
    header.className = 'ued-header';

    const inner = document.createElement('div');
    inner.className = 'ued-header-inner';

    const brandBtn = document.createElement('button');
    brandBtn.type = 'button';
    brandBtn.className = 'ued-brand';
    brandBtn.setAttribute('aria-label', 'Trường Đại học Sư phạm - Đại học Đà Nẵng, về trang chủ');
    brandBtn.addEventListener('click', () => this.setView('landing'));

    const logo = document.createElement('img');
    logo.className = 'ued-logo';
    logo.src = HOME_SCHOOL_INFO.logoSrc;
    logo.alt = 'Logo Trường Đại học Sư phạm - ĐHĐN';

    const brandText = document.createElement('div');
    brandText.className = 'ued-brand-text';
    const parentLine = document.createElement('span');
    parentLine.className = 'ued-parent-uni';
    parentLine.textContent = HOME_SCHOOL_INFO.parentUniversity;
    const uniLine = document.createElement('span');
    uniLine.className = 'ued-uni-name';
    uniLine.textContent = HOME_SCHOOL_INFO.universityName;
    brandText.append(parentLine, uniLine);
    brandBtn.append(logo, brandText);

    const reportMeta = document.createElement('div');
    reportMeta.className = 'ued-report-meta';
    const reportTitle = document.createElement('div');
    reportTitle.className = 'ued-report-title';
    reportTitle.textContent = HOME_SCHOOL_INFO.reportLabel;
    const topicTitle = document.createElement('h1');
    topicTitle.className = 'ued-report-topic';
    topicTitle.textContent = HOME_SCHOOL_INFO.topicLabel;
    reportMeta.append(reportTitle, topicTitle);

    const nav = document.createElement('nav');
    nav.className = 'ued-top-nav';
    nav.setAttribute('aria-label', 'Điều hướng trang chủ và chủ đề');

    const navItems: Array<{
      label: string;
      active: boolean;
      onClick: () => void;
    }> = [
      {
        label: 'Trang chủ',
        active: this.state.activeView === 'landing',
        onClick: () => this.setView('landing'),
      },
      {
        label: 'Tự Nhiên',
        active: this.state.activeView === 'tu-nhien',
        onClick: () => this.setView('tu-nhien'),
      },
      {
        label: 'Xã Hội',
        active: this.state.activeView === 'xa-hoi',
        onClick: () => this.setView('xa-hoi'),
      },
      {
        label: 'Phòng trưng bày',
        active: false,
        onClick: () => this.onSelectModel('gallery'),
      },
    ];

    for (const item of navItems) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = item.active ? 'ued-nav-btn active' : 'ued-nav-btn';
      btn.textContent = item.label;
      btn.addEventListener('click', item.onClick);
      nav.appendChild(btn);
    }

    inner.append(brandBtn, reportMeta, nav);
    header.appendChild(inner);
    return header;
  }

  private buildLandingMain(): HTMLElement {
    const main = document.createElement('main');
    main.className = 'ued-landing-main';

    const heroFrame = document.createElement('section');
    heroFrame.className = 'ued-hero-frame';
    heroFrame.setAttribute('aria-label', 'Hình ảnh khuôn viên và sản phẩm STEM nổi bật');
    heroFrame.addEventListener('mouseenter', () => this.stopSlideTimer());
    heroFrame.addEventListener('mouseleave', () => this.syncSlideTimer());

    const viewport = document.createElement('div');
    viewport.className = 'ued-hero-viewport';

    const img = document.createElement('img');
    img.className = 'ued-hero-img';
    this.heroImgEl = img;

    const captionBar = document.createElement('div');
    captionBar.className = 'ued-hero-caption hidden';
    this.heroCaptionEl = captionBar;

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'ued-carousel-arrow prev';
    prevBtn.setAttribute('aria-label', 'Ảnh trước');
    prevBtn.textContent = '‹';
    prevBtn.addEventListener('click', () =>
      this.goToSlide(stepSlideIndex(this.state.activeSlideIndex, -1)),
    );

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'ued-carousel-arrow next';
    nextBtn.setAttribute('aria-label', 'Ảnh tiếp theo');
    nextBtn.textContent = '›';
    nextBtn.addEventListener('click', () =>
      this.goToSlide(stepSlideIndex(this.state.activeSlideIndex, 1)),
    );

    const dots = document.createElement('div');
    dots.className = 'ued-carousel-dots';
    dots.setAttribute('role', 'tablist');
    dots.setAttribute('aria-label', 'Chọn ảnh trình chiếu');

    HOME_HERO_SLIDES.forEach((slide, index) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'ued-carousel-dot';
      dot.setAttribute('aria-label', `Ảnh ${index + 1}: ${slide.captionTitle}`);
      dot.addEventListener('click', () => this.goToSlide(index));
      this.heroDotsEls.push(dot);
      dots.appendChild(dot);
    });

    viewport.append(img, captionBar, prevBtn, nextBtn, dots);
    heroFrame.appendChild(viewport);

    const ctaRow = document.createElement('div');
    ctaRow.className = 'ued-category-cta-row';

    const leftBtn = this.buildPrimaryCategoryButton('tu-nhien');
    const rightBtn = this.buildPrimaryCategoryButton('xa-hoi');
    ctaRow.append(leftBtn, rightBtn);

    main.append(heroFrame, ctaRow);
    return main;
  }

  private buildPrimaryCategoryButton(categoryId: HomeCategoryId): HTMLButtonElement {
    const meta = HOME_CATEGORIES[categoryId];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ued-category-cta';
    btn.dataset.category = categoryId;
    btn.setAttribute('aria-label', `Mở danh mục ${meta.title} (${meta.badgeText})`);

    const label = document.createElement('span');
    label.className = 'ued-category-cta-label';
    label.textContent = meta.title;

    const count = document.createElement('span');
    count.className = 'ued-category-cta-sub';
    count.textContent = `${meta.badgeText} →`;

    btn.append(label, count);
    btn.addEventListener('click', () => this.setView(categoryId));
    return btn;
  }

  private updateCarouselDOM(): void {
    const slide =
      HOME_HERO_SLIDES[normalizeSlideIndex(this.state.activeSlideIndex, HOME_HERO_SLIDES.length)];
    if (!slide || !this.heroImgEl || !this.heroCaptionEl) return;

    this.heroImgEl.src = slide.image;
    this.heroImgEl.alt = slide.alt;

    if (slide.targetModel) {
      const targetModel = slide.targetModel;
      this.heroCaptionEl.innerHTML = '';
      this.heroCaptionEl.classList.remove('hidden');

      const textWrap = document.createElement('div');
      textWrap.className = 'ued-hero-caption-text';
      const title = document.createElement('strong');
      title.textContent = slide.captionTitle;
      const sub = document.createElement('span');
      sub.textContent = slide.captionSubtitle;
      textWrap.append(title, sub);

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'ued-hero-open-btn';
      openBtn.textContent = 'Mở mô hình 3D →';
      openBtn.addEventListener('click', () => this.onSelectModel(targetModel));

      this.heroCaptionEl.append(textWrap, openBtn);
    } else {
      this.heroCaptionEl.classList.add('hidden');
      this.heroCaptionEl.innerHTML = '';
    }

    this.heroDotsEls.forEach((dot, idx) => {
      const isActive = idx === this.state.activeSlideIndex;
      dot.classList.toggle('active', isActive);
      dot.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
  }

  private buildCatalogMain(categoryId: HomeCategoryId): HTMLElement {
    const main = document.createElement('main');
    main.className = 'ued-catalog-main';

    const toolbar = document.createElement('div');
    toolbar.className = 'ued-catalog-toolbar';

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'ued-back-btn';
    backBtn.textContent = '← Quay lại trang chủ';
    backBtn.addEventListener('click', () => this.setView('landing'));

    const switchGroup = document.createElement('div');
    switchGroup.className = 'ued-catalog-switch';

    (['tu-nhien', 'xa-hoi'] as const).forEach((catId) => {
      const catMeta = HOME_CATEGORIES[catId];
      const count = getHomeModelsByCategory(catId).length;
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = catId === categoryId ? 'ued-switch-pill active' : 'ued-switch-pill';
      pill.textContent = `${catMeta.title} (${count})`;
      pill.addEventListener('click', () => this.setView(catId));
      switchGroup.appendChild(pill);
    });

    toolbar.append(backBtn, switchGroup);

    const meta = HOME_CATEGORIES[categoryId];
    const banner = document.createElement('section');
    banner.className = 'ued-catalog-header';
    banner.style.setProperty('--cat-accent', meta.accentHex);

    const badge = document.createElement('span');
    badge.className = 'ued-catalog-badge';
    badge.textContent = `${meta.title} • ${meta.badgeText}`;

    const h2 = document.createElement('h2');
    h2.className = 'ued-catalog-title';
    h2.textContent = meta.headline;

    const desc = document.createElement('p');
    desc.className = 'ued-catalog-desc';
    desc.textContent = meta.description;

    banner.append(badge, h2, desc);

    const grid = document.createElement('section');
    grid.className = 'ued-model-grid';
    grid.setAttribute('aria-label', `Danh sách mô hình ${meta.title}`);

    const models = getHomeModelsByCategory(categoryId);
    for (const model of models) {
      grid.appendChild(this.buildModelCard(model));
    }

    main.append(toolbar, banner, grid);

    if (categoryId === 'tu-nhien') {
      main.appendChild(this.buildGalleryShortcutCard());
    }

    return main;
  }

  private buildModelCard(card: HomeModelCard): HTMLElement {
    const article = document.createElement('article');
    article.className = 'ued-model-card';
    article.style.setProperty('--card-accent', card.accentHex);

    const thumbBtn = document.createElement('button');
    thumbBtn.type = 'button';
    thumbBtn.className = 'ued-model-thumb';
    thumbBtn.setAttribute('aria-label', `Mở mô hình ${card.title}`);
    thumbBtn.addEventListener('click', () => this.onSelectModel(card.id));

    const img = document.createElement('img');
    img.src = card.thumbnail;
    img.alt = `Hình minh họa mô hình ${card.title}`;
    img.loading = 'lazy';

    thumbBtn.appendChild(img);

    const body = document.createElement('div');
    body.className = 'ued-model-body';

    const tag = document.createElement('span');
    tag.className = 'ued-model-tag';
    tag.textContent = card.gradeTag;

    const title = document.createElement('h3');
    title.className = 'ued-model-title';
    title.textContent = card.title;

    const desc = document.createElement('p');
    desc.className = 'ued-model-desc';
    desc.textContent = card.subtitle;

    const chips = document.createElement('div');
    chips.className = 'ued-model-chips';
    for (const hl of card.highlights) {
      const chip = document.createElement('span');
      chip.className = 'ued-model-chip';
      chip.textContent = hl;
      chips.appendChild(chip);
    }

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'ued-model-open-btn';
    openBtn.textContent = 'Mở mô hình 3D →';
    openBtn.addEventListener('click', () => this.onSelectModel(card.id));

    body.append(tag, title, desc, chips, openBtn);
    article.append(thumbBtn, body);
    return article;
  }

  private buildGalleryShortcutCard(): HTMLElement {
    const wrap = document.createElement('section');
    wrap.className = 'ued-gallery-banner';

    const imgWrap = document.createElement('div');
    imgWrap.className = 'ued-gallery-banner-media';
    const img = document.createElement('img');
    img.src = HOME_GALLERY_SHORTCUT.thumbnail;
    img.alt = HOME_GALLERY_SHORTCUT.title;
    imgWrap.appendChild(img);

    const content = document.createElement('div');
    content.className = 'ued-gallery-banner-content';
    const tag = document.createElement('span');
    tag.className = 'ued-gallery-tag';
    tag.textContent = HOME_GALLERY_SHORTCUT.gradeTag;

    const title = document.createElement('h3');
    title.className = 'ued-gallery-title';
    title.textContent = HOME_GALLERY_SHORTCUT.title;

    const desc = document.createElement('p');
    desc.className = 'ued-gallery-desc';
    desc.textContent = HOME_GALLERY_SHORTCUT.subtitle;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ued-gallery-open-btn';
    btn.textContent = 'Vào 3 phòng trưng bày 3D →';
    btn.addEventListener('click', () => this.onSelectModel(HOME_GALLERY_SHORTCUT.id));

    content.append(tag, title, desc, btn);
    wrap.append(imgWrap, content);
    return wrap;
  }

  private buildFooter(): HTMLElement {
    const footer = document.createElement('footer');
    footer.className = 'ued-footer';

    const title = document.createElement('div');
    title.className = 'ued-footer-title';
    title.textContent = HOME_SCHOOL_INFO.footerTitle;

    const addr = document.createElement('div');
    addr.className = 'ued-footer-address';
    addr.textContent = HOME_SCHOOL_INFO.footerAddress;

    footer.append(title, addr);
    return footer;
  }
}
