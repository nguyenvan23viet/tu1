import { MODEL_SWITCHER_ITEMS, type UnifiedModelId } from '../modelTypes';
import {
  ASSEMBLY_STEPS,
  DIGESTIVE_CAMERA_PRESETS,
  DIGESTIVE_ORGANS,
  PATHWAY_STAGES,
  getDigestiveOrganById,
  getPathwayStageById,
  type DigestiveOrganId,
  type DigestivePathwayId,
} from './digestiveData';
import {
  DigestiveSceneManager,
  type DigestiveHoverPayload,
  type DigestiveMode,
} from './DigestiveSceneManager';
import {
  advanceIntestineStep,
  churnStomach,
  createJourneyState,
  createPathwayQuiz,
  getJourneyNarration,
  getJourneyPrimaryActionLabel,
  getPathwayHint,
  insertFoodIntoMouth,
  placePathwaySlot,
  resetJourney,
  returnPathwayCardToTray,
  selectPathwayCard,
  setOverallProgress,
  squeezeEsophagus,
  validatePathwayQuiz,
  type JourneyState,
  type PathwayQuizState,
} from './journeyState';

export class DigestiveUIController {
  private readonly root: HTMLElement;
  private readonly onSwitchModel: (model: UnifiedModelId) => void;
  private readonly scene: DigestiveSceneManager;

  private mode: DigestiveMode = 'explore';
  private drawerOpen = false;
  private drawerTab: 'organs' | 'assembly' = 'organs';
  private selectedOrganId: DigestiveOrganId | null = null;
  private selectedAssemblyStep: number | null = null;

  private journeyState: JourneyState = createJourneyState();
  private autoPlayActive = false;
  private autoPlayRaf = 0;
  private lastAutoTime = 0;
  private arrowsVisible = false;

  private quizState: PathwayQuizState = createPathwayQuiz();
  private quizHintText: string | null = null;

  private readonly hudEl: HTMLElement;
  private readonly modeButtons = new Map<DigestiveMode, HTMLButtonElement>();
  private readonly drawerToggleBtn: HTMLButtonElement;
  private readonly exportBtn: HTMLButtonElement;

  private readonly hoverTooltip: HTMLElement;
  private readonly drawerEl: HTMLElement;
  private readonly drawerTitleEl: HTMLElement;
  private readonly drawerBodyEl: HTMLElement;

  private readonly exploreDock: HTMLElement;
  private readonly journeyDock: HTMLElement;
  private readonly quizDock: HTMLElement;

  constructor(
    appContainer: HTMLElement,
    canvasHost: HTMLElement,
    onSwitchModel: (model: UnifiedModelId) => void,
  ) {
    this.root = appContainer;
    this.onSwitchModel = onSwitchModel;

    this.hudEl = document.createElement('div');
    this.hudEl.className = 'hud-layer';

    this.hoverTooltip = document.createElement('div');
    this.hoverTooltip.className = 'hover-tooltip';
    this.hoverTooltip.hidden = true;

    this.drawerEl = document.createElement('aside');
    this.drawerEl.className = 'inspector-drawer pointer-auto';
    this.drawerEl.hidden = true;
    this.drawerEl.setAttribute('aria-label', 'Thông tin mô hình Hệ tiêu hóa');

    this.drawerTitleEl = document.createElement('h2');
    this.drawerTitleEl.className = 'drawer-title';
    this.drawerBodyEl = document.createElement('div');
    this.drawerBodyEl.className = 'drawer-body';

    this.exploreDock = document.createElement('section');
    this.exploreDock.className = 'bottom-dock pointer-auto';

    this.journeyDock = document.createElement('section');
    this.journeyDock.className = 'bottom-dock pointer-auto';
    this.journeyDock.hidden = true;

    this.quizDock = document.createElement('section');
    this.quizDock.className = 'bottom-dock pointer-auto';
    this.quizDock.hidden = true;

    this.drawerToggleBtn = document.createElement('button');
    this.exportBtn = document.createElement('button');

    this.scene = new DigestiveSceneManager(canvasHost, {
      onOrganSelected: (organId) => this.handleOrganSelected(organId),
      onOrganInteract: (organId) => this.handleOrganInteract(organId),
      onHoverChanged: (hover) => this.handleHover(hover),
    });

    this.buildDOM();
    this.renderExploreDock();
    this.renderDrawer();
    this.renderJourneyDock();
    this.renderQuizDock();
  }

  private buildDOM(): void {
    const topBar = document.createElement('header');
    topBar.className = 'top-bar';

    // Model switcher + title
    const brand = document.createElement('div');
    brand.className = 'brand-card pointer-auto';
    brand.innerHTML = `
      <span class="brand-badge">STEM 3D</span>
      <h1 class="brand-title">Hành trình của thức ăn</h1>
    `;

    const modelSwitch = document.createElement('div');
    modelSwitch.className = 'model-switcher';
    modelSwitch.setAttribute('aria-label', 'Chọn mô hình STEM');

    for (const m of MODEL_SWITCHER_ITEMS) {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `model-pill${m.id === 'digestive' ? ' is-active' : ''}`;
      pill.textContent = m.label;
      if (m.id !== 'digestive') {
        pill.addEventListener('click', () => this.onSwitchModel(m.id));
      }
      modelSwitch.appendChild(pill);
    }
    brand.appendChild(modelSwitch);
    topBar.appendChild(brand);

    // 3 Mode tabs
    const tabs = document.createElement('nav');
    tabs.className = 'mode-tabs pointer-auto';
    tabs.setAttribute('aria-label', 'Chế độ tương tác Hệ tiêu hóa');

    const modeDefs: { mode: DigestiveMode; label: string }[] = [
      { mode: 'explore', label: 'Khám phá' },
      { mode: 'journey', label: 'Bóp đẩy thức ăn' },
      { mode: 'quiz', label: 'Sắp xếp hành trình' },
    ];
    for (const def of modeDefs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mode-tab${def.mode === this.mode ? ' is-active' : ''}`;
      btn.dataset.mode = def.mode === 'journey' ? 'energy' : def.mode;
      btn.textContent = def.label;
      btn.addEventListener('click', () => this.switchMode(def.mode));
      tabs.appendChild(btn);
      this.modeButtons.set(def.mode, btn);
    }
    topBar.appendChild(tabs);

    // Camera presets & utilities
    const actions = document.createElement('div');
    actions.className = 'toolbar-actions pointer-auto';

    const presets = document.createElement('div');
    presets.className = 'preset-group';
    for (const preset of DIGESTIVE_CAMERA_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill-btn';
      btn.textContent = preset.label;
      btn.addEventListener('click', () => this.scene.setCameraPreset(preset.id));
      presets.appendChild(btn);
    }
    actions.appendChild(presets);

    this.drawerToggleBtn.type = 'button';
    this.drawerToggleBtn.className = 'action-btn';
    this.drawerToggleBtn.textContent = '6 cơ quan';
    this.drawerToggleBtn.addEventListener('click', () => {
      if (this.mode !== 'explore') {
        this.switchMode('explore');
      }
      this.drawerOpen = !this.drawerOpen;
      this.renderDrawer();
    });
    actions.appendChild(this.drawerToggleBtn);

    this.exportBtn.type = 'button';
    this.exportBtn.className = 'action-btn';
    this.exportBtn.textContent = 'Xuất .GLB';
    this.exportBtn.addEventListener('click', () => void this.handleExportGLB());
    actions.appendChild(this.exportBtn);

    topBar.appendChild(actions);

    // Drawer header
    const drawerHeader = document.createElement('div');
    drawerHeader.className = 'drawer-header';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'drawer-close';
    closeBtn.textContent = 'Đóng';
    closeBtn.addEventListener('click', () => {
      this.drawerOpen = false;
      this.selectedOrganId = null;
      this.selectedAssemblyStep = null;
      this.scene.setHighlightedOrgans([]);
      this.renderDrawer();
    });
    drawerHeader.appendChild(this.drawerTitleEl);
    drawerHeader.appendChild(closeBtn);
    this.drawerEl.appendChild(drawerHeader);
    this.drawerEl.appendChild(this.drawerBodyEl);

    const middleRow = document.createElement('div');
    middleRow.className = 'hud-middle';
    middleRow.appendChild(this.drawerEl);

    const bottomStack = document.createElement('div');
    bottomStack.className = 'hud-bottom';
    bottomStack.appendChild(this.exploreDock);
    bottomStack.appendChild(this.journeyDock);
    bottomStack.appendChild(this.quizDock);

    this.hudEl.appendChild(topBar);
    this.hudEl.appendChild(middleRow);
    this.hudEl.appendChild(bottomStack);

    this.root.appendChild(this.hudEl);
    this.root.appendChild(this.hoverTooltip);
  }

  private async handleExportGLB(): Promise<void> {
    const prev = this.exportBtn.textContent;
    this.exportBtn.disabled = true;
    this.exportBtn.textContent = 'Đang xuất...';
    try {
      await this.scene.exportGLB();
    } finally {
      this.exportBtn.disabled = false;
      this.exportBtn.textContent = prev;
    }
  }

  public switchMode(nextMode: DigestiveMode): void {
    this.mode = nextMode;
    this.modeButtons.forEach((btn, key) => {
      btn.classList.toggle('is-active', key === nextMode);
    });
    this.hoverTooltip.hidden = true;
    this.stopAutoPlay();

    this.exploreDock.hidden = nextMode !== 'explore';
    this.journeyDock.hidden = nextMode !== 'journey';
    this.quizDock.hidden = nextMode !== 'quiz';

    if (nextMode !== 'explore') {
      this.drawerOpen = false;
      this.selectedOrganId = null;
      this.selectedAssemblyStep = null;
      this.renderDrawer();
    }

    this.scene.setMode(nextMode);

    if (nextMode === 'journey') {
      this.journeyState = insertFoodIntoMouth(createJourneyState());
      this.arrowsVisible = true;
      this.scene.setArrowsVisible(true);
      this.scene.applyJourneyState(this.journeyState, true);
      this.scene.setCameraPreset('front');
      this.renderJourneyDock();
    } else if (nextMode === 'quiz') {
      this.quizState = createPathwayQuiz();
      this.quizHintText = null;
      this.scene.setArrowsVisible(false);
      this.scene.setCameraPreset('front');
      this.renderQuizDock();
    } else {
      this.scene.setArrowsVisible(false);
      this.scene.setCameraPreset('front');
    }
  }

  private handleHover(hover: DigestiveHoverPayload | null): void {
    if (!hover) {
      this.hoverTooltip.hidden = true;
      return;
    }
    const organ = getDigestiveOrganById(hover.organId);
    const suffix =
      this.mode === 'journey'
        ? organ.id === 'mouth'
          ? ' • Bấm để đưa viên thức ăn vào'
          : organ.id === 'esophagus'
            ? ' • Bấm để bóp đẩy thức ăn'
            : organ.id === 'stomach'
              ? ' • Bấm để nhào trộn túi dạ dày'
              : ' • Bấm để lần theo đường ruột'
        : ` • ${organ.materialDesc}`;

    this.hoverTooltip.textContent = `${organ.order}. ${organ.name}${suffix}`;
    this.hoverTooltip.style.left = `${hover.clientX}px`;
    this.hoverTooltip.style.top = `${hover.clientY}px`;
    this.hoverTooltip.hidden = false;
  }

  private handleOrganSelected(organId: DigestiveOrganId): void {
    this.selectedOrganId = organId;
    this.drawerTab = 'organs';
    this.drawerOpen = true;
    this.renderDrawer();
  }

  private handleOrganInteract(organId: DigestiveOrganId): void {
    this.stopAutoPlay();
    if (organId === 'mouth') {
      this.journeyState = insertFoodIntoMouth(this.journeyState);
    } else if (organId === 'esophagus') {
      this.journeyState = squeezeEsophagus(this.journeyState);
    } else if (organId === 'stomach') {
      this.journeyState = churnStomach(this.journeyState);
    } else {
      this.journeyState = advanceIntestineStep(this.journeyState);
    }
    this.scene.applyJourneyState(this.journeyState, true);
    this.renderJourneyDock();
  }

  private renderExploreDock(): void {
    this.exploreDock.innerHTML = '';
    const bar = document.createElement('div');
    bar.className = 'explore-hint-bar';
    bar.innerHTML = `
      <span>
        <strong>Mô hình Hệ tiêu hóa 3D:</strong> Kéo chuột để xoay 360° • Bấm trực tiếp vào cơ quan hoặc nhãn tên để xem vật liệu, chức năng & cách lắp mô hình.
      </span>
    `;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'action-btn is-primary';
    btn.textContent = 'Xem 6 bộ phận & Cách lắp';
    btn.addEventListener('click', () => {
      this.drawerOpen = true;
      this.renderDrawer();
    });
    bar.appendChild(btn);
    this.exploreDock.appendChild(bar);
  }

  private renderDrawer(): void {
    this.drawerEl.hidden = !this.drawerOpen || this.mode !== 'explore';
    if (this.drawerEl.hidden) return;

    this.drawerBodyEl.innerHTML = '';
    this.drawerTitleEl.textContent =
      this.drawerTab === 'organs' ? 'Các bộ phận & Chức năng' : 'Cách lắp mô hình (4 bước)';

    // Sub-tabs inside drawer
    const subTabs = document.createElement('div');
    subTabs.className = 'drawer-subtabs';

    const organsTabBtn = document.createElement('button');
    organsTabBtn.type = 'button';
    organsTabBtn.className = `pill-btn${this.drawerTab === 'organs' ? ' is-subactive' : ''}`;
    organsTabBtn.textContent = '6 bộ phận';
    organsTabBtn.addEventListener('click', () => {
      this.drawerTab = 'organs';
      this.selectedAssemblyStep = null;
      this.scene.setHighlightedOrgans(this.selectedOrganId ? [this.selectedOrganId] : []);
      this.renderDrawer();
    });

    const assemblyTabBtn = document.createElement('button');
    assemblyTabBtn.type = 'button';
    assemblyTabBtn.className = `pill-btn${this.drawerTab === 'assembly' ? ' is-subactive' : ''}`;
    assemblyTabBtn.textContent = '4 bước lắp';
    assemblyTabBtn.addEventListener('click', () => {
      this.drawerTab = 'assembly';
      this.selectedOrganId = null;
      this.renderDrawer();
    });

    subTabs.appendChild(organsTabBtn);
    subTabs.appendChild(assemblyTabBtn);
    this.drawerBodyEl.appendChild(subTabs);

    if (this.drawerTab === 'assembly') {
      const list = document.createElement('div');
      list.className = 'parts-list';
      for (const step of ASSEMBLY_STEPS) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `part-list-item${
          this.selectedAssemblyStep === step.step ? ' is-selected' : ''
        }`;
        card.innerHTML = `
          <span class="part-num">${step.step}</span>
          <span class="part-item-text">
            <span class="part-item-name">${step.title}</span>
            <span class="part-item-role">${step.instruction}</span>
          </span>
        `;
        card.addEventListener('click', () => {
          this.selectedAssemblyStep = step.step;
          this.scene.setHighlightedOrgans(step.highlightOrgans, true);
          this.renderDrawer();
        });
        list.appendChild(card);
      }
      this.drawerBodyEl.appendChild(list);
      return;
    }

    if (this.selectedOrganId) {
      const organ = getDigestiveOrganById(this.selectedOrganId);

      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'pill-btn';
      backBtn.style.marginBottom = '8px';
      backBtn.style.paddingLeft = '0';
      backBtn.textContent = '← Danh sách 6 bộ phận';
      backBtn.addEventListener('click', () => {
        this.selectedOrganId = null;
        this.scene.setHighlightedOrgans([]);
        this.renderDrawer();
      });
      this.drawerBodyEl.appendChild(backBtn);

      const meta = document.createElement('div');
      meta.className = 'part-detail-meta';
      meta.innerHTML = `
        <span class="role-chip">Cơ quan ${organ.order}/6</span>
        <span class="stt-chip">Hệ tiêu hóa</span>
      `;
      this.drawerBodyEl.appendChild(meta);

      const heading = document.createElement('h3');
      heading.className = 'detail-heading';
      heading.textContent = organ.name;
      this.drawerBodyEl.appendChild(heading);

      const matBlock = document.createElement('div');
      matBlock.className = 'detail-block';
      matBlock.innerHTML = `
        <span class="detail-block-label">Vật liệu làm mô hình</span>
        <p>${organ.materialDesc}</p>
      `;
      this.drawerBodyEl.appendChild(matBlock);

      const fnBlock = document.createElement('div');
      fnBlock.className = 'detail-block';
      fnBlock.innerHTML = `
        <span class="detail-block-label">Chức năng trong cơ thể</span>
        <p>${organ.functionDesc}</p>
      `;
      this.drawerBodyEl.appendChild(fnBlock);

      const tipBlock = document.createElement('div');
      tipBlock.className = 'detail-block';
      tipBlock.innerHTML = `
        <span class="detail-block-label">Cách trình diễn với mô hình</span>
        <p>${organ.demoTip}</p>
      `;
      this.drawerBodyEl.appendChild(tipBlock);

      const nav = document.createElement('div');
      nav.className = 'detail-nav';
      const idx = DIGESTIVE_ORGANS.findIndex((o) => o.id === organ.id);

      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'action-btn';
      prevBtn.textContent = '← Cơ quan trước';
      prevBtn.addEventListener('click', () => {
        const next =
          DIGESTIVE_ORGANS[(idx - 1 + DIGESTIVE_ORGANS.length) % DIGESTIVE_ORGANS.length];
        this.selectedOrganId = next.id;
        this.scene.setHighlightedOrgans([next.id], true);
        this.renderDrawer();
      });

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'action-btn is-primary';
      nextBtn.textContent = 'Cơ quan tiếp →';
      nextBtn.addEventListener('click', () => {
        const next = DIGESTIVE_ORGANS[(idx + 1) % DIGESTIVE_ORGANS.length];
        this.selectedOrganId = next.id;
        this.scene.setHighlightedOrgans([next.id], true);
        this.renderDrawer();
      });

      nav.appendChild(prevBtn);
      nav.appendChild(nextBtn);
      this.drawerBodyEl.appendChild(nav);
      return;
    }

    const list = document.createElement('div');
    list.className = 'parts-list';
    for (const organ of DIGESTIVE_ORGANS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'part-list-item';
      btn.innerHTML = `
        <span class="part-num">${organ.order}</span>
        <span class="part-item-text">
          <span class="part-item-name">${organ.name}</span>
          <span class="part-item-role">${organ.materialDesc}</span>
        </span>
      `;
      btn.addEventListener('click', () => {
        this.selectedOrganId = organ.id;
        this.scene.setHighlightedOrgans([organ.id], true);
        this.renderDrawer();
      });
      list.appendChild(btn);
    }
    this.drawerBodyEl.appendChild(list);
  }

  // --- JOURNEY (HANDS-ON SQUEEZE & TRACE) MODE ---
  private startAutoPlay(): void {
    this.stopAutoPlay();
    this.autoPlayActive = true;
    this.lastAutoTime = performance.now();
    if (this.journeyState.overallProgress >= 0.99 || this.journeyState.stage === 'idle') {
      this.journeyState = insertFoodIntoMouth(createJourneyState());
    }

    const tick = (now: number) => {
      if (!this.autoPlayActive || this.mode !== 'journey') return;
      const dt = Math.min(0.05, (now - this.lastAutoTime) / 1000);
      this.lastAutoTime = now;
      const nextP = Math.min(1, this.journeyState.overallProgress + dt * 0.085);
      this.journeyState = setOverallProgress(this.journeyState, nextP);
      this.scene.applyJourneyState(this.journeyState, true);
      this.updateJourneyDockLabels();
      if (nextP >= 1) {
        this.autoPlayActive = false;
        this.renderJourneyDock();
        return;
      }
      this.autoPlayRaf = requestAnimationFrame(tick);
    };
    this.autoPlayRaf = requestAnimationFrame(tick);
  }

  private stopAutoPlay(): void {
    this.autoPlayActive = false;
    cancelAnimationFrame(this.autoPlayRaf);
  }

  private updateJourneyDockLabels(): void {
    const slider = this.journeyDock.querySelector<HTMLInputElement>('.journey-slider');
    if (slider) {
      slider.value = String(Math.round(this.journeyState.overallProgress * 100));
    }
    const nar = getJourneyNarration(this.journeyState);
    const titleEl = this.journeyDock.querySelector('.journey-nar-title');
    const bodyEl = this.journeyDock.querySelector('.journey-nar-body');
    const actBtn = this.journeyDock.querySelector('.journey-primary-btn');
    if (titleEl) titleEl.textContent = nar.title;
    if (bodyEl) bodyEl.textContent = nar.body;
    if (actBtn) actBtn.textContent = getJourneyPrimaryActionLabel(this.journeyState);
  }

  private renderJourneyDock(): void {
    this.journeyDock.innerHTML = '';

    const sliderRow = document.createElement('div');
    sliderRow.className = 'journey-slider-row';

    const pctLabel = document.createElement('span');
    pctLabel.className = 'counter-pill';
    pctLabel.textContent = 'Tiến trình hành trình';
    sliderRow.appendChild(pctLabel);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.value = String(Math.round(this.journeyState.overallProgress * 100));
    slider.className = 'journey-slider';
    slider.setAttribute('aria-label', 'Thanh trượt hành trình thức ăn');
    slider.addEventListener('input', () => {
      this.stopAutoPlay();
      this.journeyState = setOverallProgress(this.journeyState, Number(slider.value) / 100);
      this.scene.applyJourneyState(this.journeyState, true);
      this.updateJourneyDockLabels();
    });
    sliderRow.appendChild(slider);

    const arrowToggle = document.createElement('button');
    arrowToggle.type = 'button';
    arrowToggle.className = `action-btn${this.arrowsVisible ? ' is-primary' : ''}`;
    arrowToggle.textContent = this.arrowsVisible ? 'Đang hiện mũi tên' : 'Hiện mũi tên';
    arrowToggle.addEventListener('click', () => {
      this.arrowsVisible = !this.arrowsVisible;
      this.scene.setArrowsVisible(this.arrowsVisible);
      this.renderJourneyDock();
    });
    sliderRow.appendChild(arrowToggle);
    this.journeyDock.appendChild(sliderRow);

    const nar = getJourneyNarration(this.journeyState);
    const mainRow = document.createElement('div');
    mainRow.className = 'energy-main-row';

    const textCol = document.createElement('div');
    textCol.className = 'energy-text-col';
    textCol.innerHTML = `
      <h3 class="journey-nar-title">${nar.title}</h3>
      <p class="journey-nar-body">${nar.body}</p>
    `;
    mainRow.appendChild(textCol);

    const controls = document.createElement('div');
    controls.className = 'energy-controls';

    const primaryBtn = document.createElement('button');
    primaryBtn.type = 'button';
    primaryBtn.className = 'action-btn is-energy journey-primary-btn';
    primaryBtn.textContent = getJourneyPrimaryActionLabel(this.journeyState);
    primaryBtn.addEventListener('click', () => {
      this.stopAutoPlay();
      this.journeyState = advanceIntestineStep(this.journeyState);
      this.scene.applyJourneyState(this.journeyState, true);
      this.renderJourneyDock();
    });

    const autoBtn = document.createElement('button');
    autoBtn.type = 'button';
    autoBtn.className = 'action-btn is-primary';
    autoBtn.textContent = this.autoPlayActive ? 'Tạm dừng' : 'Tự động chạy';
    autoBtn.addEventListener('click', () => {
      if (this.autoPlayActive) {
        this.stopAutoPlay();
      } else {
        this.startAutoPlay();
      }
      this.renderJourneyDock();
    });

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'action-btn';
    resetBtn.textContent = 'Làm lại';
    resetBtn.addEventListener('click', () => {
      this.stopAutoPlay();
      this.journeyState = resetJourney();
      this.scene.applyJourneyState(this.journeyState, false);
      this.renderJourneyDock();
    });

    controls.appendChild(primaryBtn);
    controls.appendChild(autoBtn);
    controls.appendChild(resetBtn);
    mainRow.appendChild(controls);

    this.journeyDock.appendChild(mainRow);
  }

  // --- QUIZ (7-STAGE ORDERING) MODE ---
  private renderQuizDock(): void {
    this.quizDock.innerHTML = '';

    const placedCount = this.quizState.slots.filter((s) => s !== null).length;

    const headerRow = document.createElement('div');
    headerRow.className = 'practice-header-row';
    headerRow.innerHTML = `
      <p class="practice-instruction">
        Sắp xếp 7 cơ quan theo đúng đường đi của thức ăn: chọn thẻ bên dưới rồi bấm vào ô 1–7.
      </p>
      <div class="practice-counters">
        <span class="counter-pill">Đã xếp: ${placedCount}/7</span>
      </div>
    `;
    this.quizDock.appendChild(headerRow);

    const remaining = this.quizState.tray.filter((id): id is DigestivePathwayId => id !== null);
    if (remaining.length > 0) {
      const trayRow = document.createElement('div');
      trayRow.className = 'practice-board-row';
      for (const cardId of remaining) {
        const info = getPathwayStageById(cardId);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `tray-chip${this.quizState.selectedCard === cardId ? ' is-selected' : ''}`;
        btn.textContent = info.label;
        btn.addEventListener('click', () => {
          this.quizState = selectPathwayCard(this.quizState, cardId);
          this.quizHintText = null;
          this.renderQuizDock();
        });
        trayRow.appendChild(btn);
      }
      this.quizDock.appendChild(trayRow);
    }

    const slotsRow = document.createElement('div');
    slotsRow.className = 'practice-board-row';
    for (let i = 0; i < PATHWAY_STAGES.length; i++) {
      const occupant = this.quizState.slots[i];
      const status = this.quizState.lastValidation?.slotResults[i];
      const classes = ['slot-chip'];
      if (occupant) classes.push('is-filled');
      if (occupant && this.quizState.selectedCard === occupant) classes.push('is-selected');
      if (status === 'correct') classes.push('is-correct');
      if (status === 'wrong') classes.push('is-wrong');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = classes.join(' ');
      btn.textContent = occupant
        ? `${i + 1}. ${getPathwayStageById(occupant).label}`
        : `Bước ${i + 1}`;
      btn.addEventListener('click', () => {
        this.quizState = placePathwaySlot(this.quizState, i);
        this.quizHintText = null;
        this.renderQuizDock();
      });
      btn.addEventListener('dblclick', () => {
        if (occupant) {
          this.quizState = returnPathwayCardToTray(this.quizState, occupant);
          this.renderQuizDock();
        }
      });
      slotsRow.appendChild(btn);

      if (i < PATHWAY_STAGES.length - 1) {
        const sep = document.createElement('span');
        sep.style.fontWeight = '700';
        sep.style.color = '#d0510f';
        sep.textContent = '→';
        slotsRow.appendChild(sep);
      }
    }
    this.quizDock.appendChild(slotsRow);

    const footer = document.createElement('div');
    footer.className = 'practice-footer-row';

    const feedback = document.createElement('div');
    feedback.className = 'practice-feedback';
    if (this.quizState.lastValidation) {
      feedback.textContent = this.quizState.lastValidation.feedback;
      feedback.classList.add(this.quizState.lastValidation.isComplete ? 'is-success' : 'is-error');
    } else if (this.quizHintText) {
      feedback.textContent = this.quizHintText;
    } else if (this.quizState.selectedCard) {
      feedback.textContent = `Đang chọn "${getPathwayStageById(this.quizState.selectedCard).label}". Hãy bấm vào bước 1–7.`;
    } else {
      feedback.textContent =
        'Chọn lần lượt từng thẻ cơ quan phía trên và đặt vào đúng 7 bước của đường tiêu hóa.';
    }
    footer.appendChild(feedback);

    const actions = document.createElement('div');
    actions.className = 'practice-actions';

    if (this.quizState.lastValidation?.isComplete) {
      const runJourneyBtn = document.createElement('button');
      runJourneyBtn.type = 'button';
      runJourneyBtn.className = 'action-btn is-energy';
      runJourneyBtn.textContent = 'Thử bóp đẩy thức ăn →';
      runJourneyBtn.addEventListener('click', () => this.switchMode('journey'));
      actions.appendChild(runJourneyBtn);
    }

    const hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    hintBtn.className = 'action-btn';
    hintBtn.textContent = 'Gợi ý';
    hintBtn.addEventListener('click', () => {
      this.quizHintText = getPathwayHint(this.quizState);
      this.renderQuizDock();
    });

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'action-btn';
    resetBtn.textContent = 'Xáo trộn lại';
    resetBtn.addEventListener('click', () => {
      this.quizHintText = null;
      this.quizState = createPathwayQuiz();
      this.renderQuizDock();
    });

    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'action-btn is-primary';
    checkBtn.textContent = 'Kiểm tra kết quả';
    checkBtn.addEventListener('click', () => {
      this.quizState = {
        ...this.quizState,
        lastValidation: validatePathwayQuiz(this.quizState),
      };
      this.quizHintText = null;
      this.renderQuizDock();
    });

    actions.appendChild(hintBtn);
    actions.appendChild(resetBtn);
    actions.appendChild(checkBtn);
    footer.appendChild(actions);

    this.quizDock.appendChild(footer);
  }

  public dispose(): void {
    this.stopAutoPlay();
    this.scene.dispose();
    this.hudEl.remove();
    this.hoverTooltip.remove();
  }
}
