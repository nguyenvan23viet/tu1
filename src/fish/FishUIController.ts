import { MODEL_SWITCHER_ITEMS, type UnifiedModelId } from '../modelTypes';
import {
  FISH_CAMERA_PRESETS,
  FISH_CLASSROOM_QUESTIONS,
  FISH_CRAFT_STEPS,
  FISH_INTERNAL_ORGANS,
  FISH_PARTS,
  getFishOrganById,
  getFishPartById,
  type FishOrganId,
  type FishPartId,
} from './fishData';
import { FishSceneManager, type FishAppMode, type FishHoverPayload } from './FishSceneManager';
import {
  closeBothFlaps,
  createFishAssemblyState,
  createFishQuizState,
  findFishOrganSocket,
  getFishAssemblyHint,
  nextFishQuestion,
  openBothFlaps,
  placeFishOrganInSocket,
  returnFishOrganToTray,
  selectFishOrgan,
  submitFishPartChoice,
  toggleBodyFlap,
  toggleGillFlap,
  validateFishAssembly,
  type FishAssemblyState,
  type FishQuizState,
  type FlapState,
} from './fishState';

export class FishUIController {
  private readonly root: HTMLElement;
  private readonly onSwitchModel: (model: UnifiedModelId) => void;
  private readonly scene: FishSceneManager;

  private mode: FishAppMode = 'explore';
  private flaps: FlapState = openBothFlaps();
  private respirationFlowOn = false;

  private drawerOpen = false;
  private drawerTab: 'parts' | 'craft' = 'parts';
  private selectedPartId: FishPartId | null = null;
  private selectedCraftStep: number | null = null;

  private quizState: FishQuizState = createFishQuizState();
  private assemblyState: FishAssemblyState = createFishAssemblyState();
  private assemblyHintText: string | null = null;

  private readonly hudEl: HTMLElement;
  private readonly modeButtons = new Map<FishAppMode, HTMLButtonElement>();
  private readonly drawerToggleBtn: HTMLButtonElement;
  private readonly exportBtn: HTMLButtonElement;
  private readonly hoverTooltip: HTMLElement;
  private readonly drawerEl: HTMLElement;
  private readonly drawerTitleEl: HTMLElement;
  private readonly drawerBodyEl: HTMLElement;
  private readonly bottomDock: HTMLElement;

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
    this.drawerEl.setAttribute('aria-label', 'Thông tin mô hình Khám phá cơ thể cá');

    this.drawerTitleEl = document.createElement('h2');
    this.drawerTitleEl.className = 'drawer-title';
    this.drawerBodyEl = document.createElement('div');
    this.drawerBodyEl.className = 'drawer-body';

    this.bottomDock = document.createElement('section');
    this.bottomDock.className = 'bottom-dock pointer-auto';

    this.drawerToggleBtn = document.createElement('button');
    this.exportBtn = document.createElement('button');

    this.scene = new FishSceneManager(canvasHost, {
      onPartSelected: (pid) => this.handlePartSelected(pid),
      onFlapClicked: (flap) => this.handleFlapToggle(flap),
      onQuizPartClicked: (pid) => this.handleQuizAnswer(pid),
      onAssemblyOrganClicked: (oid) => this.handleAssemblyOrganClick(oid),
      onAssemblySocketClicked: (sid) => this.handleAssemblySocketClick(sid),
      onHoverChanged: (hover) => this.handleHover(hover),
    });

    this.scene.setFlaps(this.flaps, true);
    this.buildDOM();
    this.renderDrawer();
    this.renderBottomDock();
  }

  private buildDOM(): void {
    const topBar = document.createElement('header');
    topBar.className = 'top-bar';

    const brand = document.createElement('div');
    brand.className = 'brand-card pointer-auto';
    brand.innerHTML = `<span class="brand-badge">STEM 3D</span><h1 class="brand-title">Cơ thể cá</h1>`;

    const modelSwitch = document.createElement('div');
    modelSwitch.className = 'model-switcher';
    modelSwitch.setAttribute('aria-label', 'Chọn mô hình STEM');

    for (const m of MODEL_SWITCHER_ITEMS) {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `model-pill${m.id === 'fish' ? ' is-active' : ''}`;
      pill.textContent = m.label;
      if (m.id !== 'fish') {
        pill.addEventListener('click', () => this.onSwitchModel(m.id));
      }
      modelSwitch.appendChild(pill);
    }
    brand.appendChild(modelSwitch);
    topBar.appendChild(brand);

    const tabs = document.createElement('nav');
    tabs.className = 'mode-tabs pointer-auto';
    tabs.setAttribute('aria-label', 'Chế độ tương tác mô hình Cá');

    const modeDefs: { mode: FishAppMode; label: string }[] = [
      { mode: 'explore', label: 'Khám phá 2 lớp' },
      { mode: 'classroom', label: 'Đố vui lật nắp' },
      { mode: 'assemble', label: 'Tháo – Lắp' },
    ];
    for (const def of modeDefs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mode-tab${def.mode === this.mode ? ' is-active' : ''}`;
      btn.dataset.mode = def.mode === 'classroom' ? 'energy' : def.mode;
      btn.textContent = def.label;
      btn.addEventListener('click', () => this.switchMode(def.mode));
      tabs.appendChild(btn);
      this.modeButtons.set(def.mode, btn);
    }
    topBar.appendChild(tabs);

    const actions = document.createElement('div');
    actions.className = 'toolbar-actions pointer-auto';

    const presets = document.createElement('div');
    presets.className = 'preset-group';
    for (const preset of FISH_CAMERA_PRESETS) {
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
    this.drawerToggleBtn.textContent = '7 bộ phận';
    this.drawerToggleBtn.addEventListener('click', () => {
      if (this.mode !== 'explore') this.switchMode('explore');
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

    const drawerHeader = document.createElement('div');
    drawerHeader.className = 'drawer-header';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'drawer-close';
    closeBtn.textContent = 'Đóng';
    closeBtn.addEventListener('click', () => {
      this.drawerOpen = false;
      this.selectedPartId = null;
      this.selectedCraftStep = null;
      this.scene.setHighlightedParts([]);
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
    bottomStack.appendChild(this.bottomDock);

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

  public switchMode(nextMode: FishAppMode): void {
    this.mode = nextMode;
    this.modeButtons.forEach((btn, k) => btn.classList.toggle('is-active', k === nextMode));
    this.hoverTooltip.hidden = true;
    this.respirationFlowOn = false;

    if (nextMode !== 'explore') {
      this.drawerOpen = false;
      this.selectedPartId = null;
      this.selectedCraftStep = null;
      this.renderDrawer();
    }

    this.scene.setMode(nextMode);

    if (nextMode === 'classroom') {
      // Teacher closes both flaps per prompt's classroom scenario
      this.flaps = closeBothFlaps();
      this.quizState = createFishQuizState();
      this.scene.setFlaps(this.flaps);
      this.scene.setPhysiologyFlow(null);
      this.scene.setCameraPreset('front');
    } else if (nextMode === 'assemble') {
      this.flaps = openBothFlaps();
      this.assemblyState = createFishAssemblyState();
      this.assemblyHintText = null;
      this.scene.setFlaps(this.flaps);
      this.scene.setAssemblyState(this.assemblyState);
    } else {
      this.flaps = openBothFlaps();
      this.scene.setFlaps(this.flaps);
      this.scene.setPhysiologyFlow(null);
      this.scene.setCameraPreset('front');
    }

    this.renderBottomDock();
  }

  private handleHover(hover: FishHoverPayload | null): void {
    if (!hover) {
      this.hoverTooltip.hidden = true;
      return;
    }

    let text = '';
    if (this.mode === 'assemble') {
      if (hover.socketId) {
        const info = getFishOrganById(hover.socketId);
        text = this.assemblyState.selectedOrgan
          ? `Gắn "${getFishOrganById(this.assemblyState.selectedOrgan).name}" vào vị trí ${info.name}`
          : `Vị trí dán gai: ${info.name}`;
      } else if (
        hover.partId &&
        (hover.partId === 'gills' ||
          hover.partId === 'heart' ||
          hover.partId === 'liver_intestines' ||
          hover.partId === 'swim_bladder')
      ) {
        text = `Mảnh nỉ: ${getFishOrganById(hover.partId).name} (bấm để chọn)`;
      }
    } else if (hover.flapType === 'body') {
      text = this.flaps.bodyOpen
        ? 'Nắp thân phủ vảy (bấm để đóng nắp)'
        : 'Nắp thân phủ vảy (bấm để lật mở xem khoang bụng)';
    } else if (hover.flapType === 'gill') {
      text = this.flaps.gillOpen
        ? 'Nắp mang (bấm để đóng lại)'
        : 'Nắp mang (bấm để lật mở nhìn thấy mang đỏ)';
    } else if (hover.partId) {
      const p = getFishPartById(hover.partId);
      text = `${p.order}. ${p.name}`;
    }

    if (!text) {
      this.hoverTooltip.hidden = true;
      return;
    }

    this.hoverTooltip.textContent = text;
    this.hoverTooltip.style.left = `${hover.clientX}px`;
    this.hoverTooltip.style.top = `${hover.clientY}px`;
    this.hoverTooltip.hidden = false;
  }

  private handleFlapToggle(flap: 'body' | 'gill'): void {
    this.flaps = flap === 'body' ? toggleBodyFlap(this.flaps) : toggleGillFlap(this.flaps);
    this.scene.setFlaps(this.flaps);
    this.renderBottomDock();
  }

  private handlePartSelected(partId: FishPartId): void {
    this.selectedPartId = partId;
    this.drawerTab = 'parts';
    this.drawerOpen = true;
    const info = getFishPartById(partId);
    if (info.requiredFlap === 'gill' && !this.flaps.gillOpen) {
      this.flaps = { ...this.flaps, gillOpen: true };
      this.scene.setFlaps(this.flaps);
    } else if (info.requiredFlap === 'body' && !this.flaps.bodyOpen) {
      this.flaps = { ...this.flaps, bodyOpen: true };
      this.scene.setFlaps(this.flaps);
    }
    this.renderDrawer();
    this.renderBottomDock();
  }

  private handleQuizAnswer(partId: FishPartId): void {
    this.quizState = submitFishPartChoice(this.quizState, partId, this.flaps);
    this.scene.setPhysiologyFlow(this.quizState.activeFlow);
    this.renderBottomDock();
  }

  private handleAssemblyOrganClick(organId: FishOrganId): void {
    const existing = findFishOrganSocket(this.assemblyState.placed, organId);
    if (
      existing &&
      this.assemblyState.selectedOrgan !== null &&
      this.assemblyState.selectedOrgan !== organId
    ) {
      this.assemblyState = placeFishOrganInSocket(this.assemblyState, existing);
    } else {
      this.assemblyState = selectFishOrgan(this.assemblyState, organId);
    }
    this.assemblyHintText = null;
    this.scene.setAssemblyState(this.assemblyState);
    this.renderBottomDock();
  }

  private handleAssemblySocketClick(socketId: FishOrganId): void {
    this.assemblyState = placeFishOrganInSocket(this.assemblyState, socketId);
    this.assemblyHintText = null;
    this.scene.setAssemblyState(this.assemblyState);
    this.renderBottomDock();
  }

  private renderDrawer(): void {
    this.drawerEl.hidden = !this.drawerOpen || this.mode !== 'explore';
    if (this.drawerEl.hidden) return;

    this.drawerBodyEl.innerHTML = '';
    this.drawerTitleEl.textContent =
      this.drawerTab === 'parts' ? '7 bộ phận cơ thể cá' : 'Cách làm mô hình (3 bước)';

    const subTabs = document.createElement('div');
    subTabs.className = 'drawer-subtabs';

    const partsBtn = document.createElement('button');
    partsBtn.type = 'button';
    partsBtn.className = `pill-btn${this.drawerTab === 'parts' ? ' is-subactive' : ''}`;
    partsBtn.textContent = '7 bộ phận';
    partsBtn.addEventListener('click', () => {
      this.drawerTab = 'parts';
      this.selectedCraftStep = null;
      this.scene.setHighlightedParts(this.selectedPartId ? [this.selectedPartId] : []);
      this.renderDrawer();
    });

    const craftBtn = document.createElement('button');
    craftBtn.type = 'button';
    craftBtn.className = `pill-btn${this.drawerTab === 'craft' ? ' is-subactive' : ''}`;
    craftBtn.textContent = '3 bước làm';
    craftBtn.addEventListener('click', () => {
      this.drawerTab = 'craft';
      this.selectedPartId = null;
      this.renderDrawer();
    });

    subTabs.appendChild(partsBtn);
    subTabs.appendChild(craftBtn);
    this.drawerBodyEl.appendChild(subTabs);

    if (this.drawerTab === 'craft') {
      const list = document.createElement('div');
      list.className = 'parts-list';
      for (const s of FISH_CRAFT_STEPS) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `part-list-item${this.selectedCraftStep === s.step ? ' is-selected' : ''}`;
        card.innerHTML = `
          <span class="part-num">${s.step}</span>
          <span class="part-item-text">
            <span class="part-item-name">${s.title}</span>
            <span class="part-item-role">${s.instruction}</span>
          </span>
        `;
        card.addEventListener('click', () => {
          this.selectedCraftStep = s.step;
          this.scene.setHighlightedParts(s.highlightParts, true);
          this.renderDrawer();
        });
        list.appendChild(card);
      }
      this.drawerBodyEl.appendChild(list);
      return;
    }

    if (this.selectedPartId) {
      const p = getFishPartById(this.selectedPartId);
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'pill-btn';
      backBtn.style.marginBottom = '8px';
      backBtn.style.paddingLeft = '0';
      backBtn.textContent = '← Danh sách 7 bộ phận';
      backBtn.addEventListener('click', () => {
        this.selectedPartId = null;
        this.scene.setHighlightedParts([]);
        this.renderDrawer();
      });
      this.drawerBodyEl.appendChild(backBtn);

      const meta = document.createElement('div');
      meta.className = 'part-detail-meta';
      meta.innerHTML = `
        <span class="role-chip">Bộ phận ${p.order}/7</span>
        <span class="stt-chip">${
          p.layer === 'outer'
            ? 'Lớp ngoài'
            : p.layer === 'gill_flap'
              ? 'Dưới nắp mang'
              : 'Dưới nắp thân'
        }</span>
      `;
      this.drawerBodyEl.appendChild(meta);

      const h3 = document.createElement('h3');
      h3.className = 'detail-heading';
      h3.textContent = p.name;
      this.drawerBodyEl.appendChild(h3);

      const repBlock = document.createElement('div');
      repBlock.className = 'detail-block';
      repBlock.innerHTML = `
        <span class="detail-block-label">Cách thể hiện trên mô hình</span>
        <p>${p.modelRepresentation}</p>
      `;
      this.drawerBodyEl.appendChild(repBlock);

      const fnBlock = document.createElement('div');
      fnBlock.className = 'detail-block';
      fnBlock.innerHTML = `
        <span class="detail-block-label">Chức năng ở cá</span>
        <p>${p.functionDesc}</p>
      `;
      this.drawerBodyEl.appendChild(fnBlock);

      const nav = document.createElement('div');
      nav.className = 'detail-nav';
      const idx = FISH_PARTS.findIndex((item) => item.id === p.id);

      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'action-btn';
      prevBtn.textContent = '← Bộ phận trước';
      prevBtn.addEventListener('click', () => {
        const next = FISH_PARTS[(idx - 1 + FISH_PARTS.length) % FISH_PARTS.length];
        this.handlePartSelected(next.id);
        this.scene.setHighlightedParts([next.id], true);
      });

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'action-btn is-primary';
      nextBtn.textContent = 'Bộ phận tiếp →';
      nextBtn.addEventListener('click', () => {
        const next = FISH_PARTS[(idx + 1) % FISH_PARTS.length];
        this.handlePartSelected(next.id);
        this.scene.setHighlightedParts([next.id], true);
      });

      nav.appendChild(prevBtn);
      nav.appendChild(nextBtn);
      this.drawerBodyEl.appendChild(nav);
      return;
    }

    const list = document.createElement('div');
    list.className = 'parts-list';
    for (const p of FISH_PARTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'part-list-item';
      btn.innerHTML = `
        <span class="part-num">${p.order}</span>
        <span class="part-item-text">
          <span class="part-item-name">${p.name}</span>
          <span class="part-item-role">${p.modelRepresentation}</span>
        </span>
      `;
      btn.addEventListener('click', () => {
        this.handlePartSelected(p.id);
        this.scene.setHighlightedParts([p.id], true);
      });
      list.appendChild(btn);
    }
    this.drawerBodyEl.appendChild(list);
  }

  private renderBottomDock(): void {
    this.bottomDock.innerHTML = '';

    if (this.mode === 'explore') {
      const row = document.createElement('div');
      row.className = 'explore-hint-bar';

      const info = document.createElement('span');
      info.innerHTML =
        this.flaps.bodyOpen || this.flaps.gillOpen
          ? '<strong>Đang mở nắp:</strong> Quan sát các cơ quan bên trong • Bấm trực tiếp lên nắp vảy hoặc nắp mang để đóng/mở.'
          : '<strong>Đang đóng cả 2 nắp:</strong> Quan sát 3 phần <strong>Đầu – Thân – Đuôi</strong> bên ngoài của cá.';
      row.appendChild(info);

      const controls = document.createElement('div');
      controls.className = 'practice-actions';

      const closeAllBtn = document.createElement('button');
      closeAllBtn.type = 'button';
      closeAllBtn.className = `action-btn${!this.flaps.bodyOpen && !this.flaps.gillOpen ? ' is-primary' : ''}`;
      closeAllBtn.textContent = 'Đóng cả 2 nắp';
      closeAllBtn.addEventListener('click', () => {
        this.flaps = closeBothFlaps();
        this.scene.setFlaps(this.flaps);
        this.renderBottomDock();
      });

      const toggleBodyBtn = document.createElement('button');
      toggleBodyBtn.type = 'button';
      toggleBodyBtn.className = `action-btn${this.flaps.bodyOpen ? ' is-primary' : ''}`;
      toggleBodyBtn.textContent = this.flaps.bodyOpen ? 'Đóng nắp thân' : 'Lật nắp thân';
      toggleBodyBtn.addEventListener('click', () => this.handleFlapToggle('body'));

      const toggleGillBtn = document.createElement('button');
      toggleGillBtn.type = 'button';
      toggleGillBtn.className = `action-btn${this.flaps.gillOpen ? ' is-primary' : ''}`;
      toggleGillBtn.textContent = this.flaps.gillOpen ? 'Đóng nắp mang' : 'Lật nắp mang';
      toggleGillBtn.addEventListener('click', () => this.handleFlapToggle('gill'));

      const respBtn = document.createElement('button');
      respBtn.type = 'button';
      respBtn.className = `action-btn${this.respirationFlowOn ? ' is-energy' : ''}`;
      respBtn.textContent = this.respirationFlowOn ? 'Tắt nước qua mang' : 'Nước qua mang (O₂)';
      respBtn.addEventListener('click', () => {
        this.respirationFlowOn = !this.respirationFlowOn;
        if (this.respirationFlowOn) {
          this.flaps = openBothFlaps();
          this.scene.setFlaps(this.flaps);
        }
        this.scene.setPhysiologyFlow(this.respirationFlowOn ? 'respiration' : null);
        this.renderBottomDock();
      });

      controls.appendChild(closeAllBtn);
      controls.appendChild(toggleBodyBtn);
      controls.appendChild(toggleGillBtn);
      controls.appendChild(respBtn);
      row.appendChild(controls);

      this.bottomDock.appendChild(row);
      return;
    }

    if (this.mode === 'classroom') {
      const q = FISH_CLASSROOM_QUESTIONS[this.quizState.questionIndex];

      const head = document.createElement('div');
      head.className = 'practice-header-row';
      head.innerHTML = `
        <p class="practice-instruction" style="font-weight:700;color:#1f2b22;">
          Câu hỏi ${this.quizState.questionIndex + 1}/${FISH_CLASSROOM_QUESTIONS.length}: “${q.question}”
        </p>
        <div class="practice-counters">
          <span class="counter-pill">Điểm: ${this.quizState.score}/${FISH_CLASSROOM_QUESTIONS.length}</span>
        </div>
      `;
      this.bottomDock.appendChild(head);

      // Quick flap buttons + 7 part selector chips
      const chipRow = document.createElement('div');
      chipRow.className = 'practice-board-row';

      const gillBtn = document.createElement('button');
      gillBtn.type = 'button';
      gillBtn.className = `action-btn${this.flaps.gillOpen ? ' is-primary' : ''}`;
      gillBtn.textContent = this.flaps.gillOpen ? 'Nắp mang: Đang mở' : 'Lật nắp mang';
      gillBtn.addEventListener('click', () => this.handleFlapToggle('gill'));

      const bodyBtn = document.createElement('button');
      bodyBtn.type = 'button';
      bodyBtn.className = `action-btn${this.flaps.bodyOpen ? ' is-primary' : ''}`;
      bodyBtn.textContent = this.flaps.bodyOpen ? 'Nắp thân: Đang mở' : 'Lật nắp thân';
      bodyBtn.addEventListener('click', () => this.handleFlapToggle('body'));

      chipRow.appendChild(gillBtn);
      chipRow.appendChild(bodyBtn);

      for (const p of FISH_PARTS) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'tray-chip';
        b.textContent = p.name;
        b.addEventListener('click', () => this.handleQuizAnswer(p.id));
        chipRow.appendChild(b);
      }
      this.bottomDock.appendChild(chipRow);

      const footer = document.createElement('div');
      footer.className = 'practice-footer-row';

      const fb = document.createElement('div');
      fb.className = 'practice-feedback';
      if (this.quizState.feedback) {
        fb.textContent = this.quizState.feedback.text;
        fb.classList.add(this.quizState.feedback.ok ? 'is-success' : 'is-error');
      } else {
        fb.textContent =
          'Đóng/lật nắp trên mô hình, sau đó bấm trực tiếp vào bộ phận trên cá (hoặc chọn thẻ tên phía trên) để trả lời!';
      }
      footer.appendChild(fb);

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'action-btn is-energy';
      nextBtn.textContent = 'Câu hỏi tiếp →';
      nextBtn.addEventListener('click', () => {
        this.flaps = closeBothFlaps();
        this.quizState = nextFishQuestion(this.quizState);
        this.scene.setFlaps(this.flaps);
        this.scene.setPhysiologyFlow(null);
        this.renderBottomDock();
      });
      footer.appendChild(nextBtn);
      this.bottomDock.appendChild(footer);
      return;
    }

    // --- THÁO – LẮP CƠ QUAN ---
    const placedCount = Object.values(this.assemblyState.placed).filter(Boolean).length;
    const header = document.createElement('div');
    header.className = 'practice-header-row';
    header.innerHTML = `
      <p class="practice-instruction">
        Chọn mảnh cơ quan bằng vải nỉ trên bàn (hoặc thẻ dưới), rồi bấm vào vòng dán gai trong khoang bụng cá.
      </p>
      <div class="practice-counters">
        <span class="counter-pill">Đã gắn: ${placedCount}/4</span>
      </div>
    `;
    this.bottomDock.appendChild(header);

    if (this.assemblyState.tray.length > 0) {
      const trayRow = document.createElement('div');
      trayRow.className = 'practice-board-row';
      const lbl = document.createElement('span');
      lbl.style.fontSize = '0.76rem';
      lbl.style.fontWeight = '700';
      lbl.textContent = 'Trên bàn:';
      trayRow.appendChild(lbl);

      for (const oid of this.assemblyState.tray) {
        const info = getFishOrganById(oid);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `tray-chip${this.assemblyState.selectedOrgan === oid ? ' is-selected' : ''}`;
        b.textContent = info.name;
        b.addEventListener('click', () => {
          this.assemblyState = selectFishOrgan(this.assemblyState, oid);
          this.assemblyHintText = null;
          this.scene.setAssemblyState(this.assemblyState);
          this.renderBottomDock();
        });
        trayRow.appendChild(b);
      }
      this.bottomDock.appendChild(trayRow);
    }

    const sockRow = document.createElement('div');
    sockRow.className = 'practice-board-row';
    for (const o of FISH_INTERNAL_ORGANS) {
      const occ = this.assemblyState.placed[o.id];
      const status = this.assemblyState.lastValidation?.results[o.id];
      const classes = ['slot-chip'];
      if (occ) classes.push('is-filled');
      if (occ && this.assemblyState.selectedOrgan === occ) classes.push('is-selected');
      if (status === 'correct') classes.push('is-correct');
      if (status === 'wrong') classes.push('is-wrong');

      const b = document.createElement('button');
      b.type = 'button';
      b.className = classes.join(' ');
      b.textContent = occ ? `${getFishOrganById(occ).name} (vị trí ${o.name})` : `Vị trí ${o.name}`;
      b.addEventListener('click', () => this.handleAssemblySocketClick(o.id));
      b.addEventListener('dblclick', () => {
        if (occ) {
          this.assemblyState = returnFishOrganToTray(this.assemblyState, occ);
          this.scene.setAssemblyState(this.assemblyState);
          this.renderBottomDock();
        }
      });
      sockRow.appendChild(b);
    }
    this.bottomDock.appendChild(sockRow);

    const footer = document.createElement('div');
    footer.className = 'practice-footer-row';
    const fb = document.createElement('div');
    fb.className = 'practice-feedback';
    if (this.assemblyState.lastValidation) {
      fb.textContent = this.assemblyState.lastValidation.feedback;
      fb.classList.add(this.assemblyState.lastValidation.isComplete ? 'is-success' : 'is-error');
    } else if (this.assemblyHintText) {
      fb.textContent = this.assemblyHintText;
    } else if (this.assemblyState.selectedOrgan) {
      fb.textContent = `Đang cầm mảnh "${getFishOrganById(this.assemblyState.selectedOrgan).name}". Hãy bấm vào vị trí dán gai trên cá.`;
    } else {
      fb.textContent =
        'Đặt 4 mảnh ghép nỉ (Mang, Tim, Gan và ruột, Bóng hơi) vào đúng khoang bụng của cá.';
    }
    footer.appendChild(fb);

    const actions = document.createElement('div');
    actions.className = 'practice-actions';

    const hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    hintBtn.className = 'action-btn';
    hintBtn.textContent = 'Gợi ý';
    hintBtn.addEventListener('click', () => {
      this.assemblyHintText = getFishAssemblyHint(this.assemblyState);
      this.renderBottomDock();
    });

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'action-btn';
    resetBtn.textContent = 'Tháo hết lại';
    resetBtn.addEventListener('click', () => {
      this.assemblyHintText = null;
      this.assemblyState = createFishAssemblyState();
      this.scene.setAssemblyState(this.assemblyState);
      this.renderBottomDock();
    });

    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'action-btn is-primary';
    checkBtn.textContent = 'Kiểm tra kết quả';
    checkBtn.addEventListener('click', () => {
      this.assemblyState = {
        ...this.assemblyState,
        lastValidation: validateFishAssembly(this.assemblyState),
      };
      this.assemblyHintText = null;
      this.scene.setAssemblyState(this.assemblyState);
      this.renderBottomDock();
    });

    actions.appendChild(hintBtn);
    actions.appendChild(resetBtn);
    actions.appendChild(checkBtn);
    footer.appendChild(actions);
    this.bottomDock.appendChild(footer);
  }

  public dispose(): void {
    this.scene.dispose();
    this.hudEl.remove();
    this.hoverTooltip.remove();
  }
}
