import { MODEL_SWITCHER_ITEMS, type UnifiedModelId } from '../modelTypes';
import {
  DOG_CAMERA_PRESETS,
  DOG_CRAFT_STEPS,
  DOG_INTERNAL_ORGANS,
  DOG_OUTER_PARTS,
  DOG_PARTS,
  DOG_QUIZ_QUESTIONS,
  getDogOrganById,
  getDogPartById,
  type DogFlowType,
  type DogOrganId,
  type DogPartId,
} from './dogData';
import { DogSceneManager, type DogAppMode, type DogHoverPayload } from './DogSceneManager';
import {
  clampDogFlapAmount,
  createDogAssemblyState,
  createDogQuizState,
  findDogOrganSocket,
  getDogAssemblyHint,
  isDogFlapOpen,
  nextDogQuizQuestion,
  placeDogOrganInSocket,
  returnDogOrganToTray,
  selectDogOrgan,
  submitDogQuizChoice,
  toggleDogFlapAmount,
  validateDogAssembly,
  type DogAssemblyState,
  type DogQuizState,
} from './dogState';

const ORGAN_ID_SET = new Set<DogPartId>(['lungs', 'heart', 'liver', 'stomach', 'intestines']);

export class DogUIController {
  private readonly root: HTMLElement;
  private readonly onSwitchModel: (model: UnifiedModelId) => void;
  private readonly scene: DogSceneManager;

  private mode: DogAppMode = 'explore';
  private flapAmount = 1;
  private activeFlow: DogFlowType | null = null;

  private drawerOpen = false;
  private drawerTab: 'parts' | 'craft' = 'parts';
  private selectedPartId: DogPartId | null = null;
  private selectedCraftStep: number | null = null;

  private quizState: DogQuizState = createDogQuizState();
  private assemblyState: DogAssemblyState = createDogAssemblyState();
  private assemblyHintText: string | null = null;

  private readonly hudEl: HTMLElement;
  private readonly modeButtons = new Map<DogAppMode, HTMLButtonElement>();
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
    this.drawerEl.setAttribute('aria-label', 'Thông tin mô hình Khám phá cơ thể chó');

    this.drawerTitleEl = document.createElement('h2');
    this.drawerTitleEl.className = 'drawer-title';
    this.drawerBodyEl = document.createElement('div');
    this.drawerBodyEl.className = 'drawer-body';

    this.bottomDock = document.createElement('section');
    this.bottomDock.className = 'bottom-dock pointer-auto';

    this.drawerToggleBtn = document.createElement('button');
    this.exportBtn = document.createElement('button');

    this.scene = new DogSceneManager(canvasHost, {
      onPartSelected: (pid) => this.handlePartSelected(pid),
      onFlapClicked: () => this.handleFlapToggle(),
      onQuizPartClicked: (pid) => this.handleQuizAnswer(pid),
      onAssemblyOrganClicked: (oid) => this.handleAssemblyOrganClick(oid),
      onAssemblySocketClicked: (sid) => this.handleAssemblySocketClick(sid),
      onHoverChanged: (hover) => this.handleHover(hover),
    });

    this.scene.setFlapAmount(this.flapAmount, true);
    this.buildDOM();
    this.renderDrawer();
    this.renderBottomDock();
  }

  private buildDOM(): void {
    const topBar = document.createElement('header');
    topBar.className = 'top-bar';

    const brand = document.createElement('div');
    brand.className = 'brand-card pointer-auto';
    brand.innerHTML = `<span class="brand-badge">STEM 3D</span><h1 class="brand-title">Cơ thể chó</h1>`;

    const modelSwitch = document.createElement('div');
    modelSwitch.className = 'model-switcher';
    modelSwitch.setAttribute('aria-label', 'Chọn mô hình STEM');

    for (const m of MODEL_SWITCHER_ITEMS) {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `model-pill${m.id === 'dog' ? ' is-active' : ''}`;
      pill.textContent = m.label;
      if (m.id !== 'dog') {
        pill.addEventListener('click', () => this.onSwitchModel(m.id));
      }
      modelSwitch.appendChild(pill);
    }
    brand.appendChild(modelSwitch);
    topBar.appendChild(brand);

    const tabs = document.createElement('nav');
    tabs.className = 'mode-tabs pointer-auto';
    tabs.setAttribute('aria-label', 'Chế độ tương tác mô hình Chó');

    const modeDefs: { mode: DogAppMode; label: string }[] = [
      { mode: 'explore', label: 'Khám phá 2 lớp' },
      { mode: 'classroom', label: 'Hoạt động lớp' },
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
    for (const preset of DOG_CAMERA_PRESETS) {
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
    this.drawerToggleBtn.textContent = '10 bộ phận';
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

  public switchMode(nextMode: DogAppMode): void {
    this.mode = nextMode;
    this.modeButtons.forEach((btn, k) => btn.classList.toggle('is-active', k === nextMode));
    this.hoverTooltip.hidden = true;
    this.activeFlow = null;

    if (nextMode !== 'explore') {
      this.drawerOpen = false;
      this.selectedPartId = null;
      this.selectedCraftStep = null;
      this.renderDrawer();
    }

    this.scene.setMode(nextMode);

    if (nextMode === 'classroom') {
      this.flapAmount = 0;
      this.quizState = createDogQuizState();
      this.scene.setFlapAmount(0);
      this.scene.setActiveFlow(null);
      this.scene.setCameraPreset('front');
    } else if (nextMode === 'assemble') {
      this.flapAmount = 1;
      this.assemblyState = createDogAssemblyState();
      this.assemblyHintText = null;
      this.scene.setFlapAmount(1);
      this.scene.setAssemblyState(this.assemblyState);
    } else {
      this.flapAmount = 1;
      this.scene.setFlapAmount(1);
      this.scene.setActiveFlow(null);
      this.scene.setCameraPreset('front');
    }

    this.renderBottomDock();
  }

  private setFlapValue(nextAmount: number): void {
    this.flapAmount = clampDogFlapAmount(nextAmount);
    this.scene.setFlapAmount(this.flapAmount);
    this.renderBottomDock();
  }

  private handleFlapToggle(): void {
    this.setFlapValue(toggleDogFlapAmount(this.flapAmount));
  }

  private handleHover(hover: DogHoverPayload | null): void {
    if (!hover) {
      this.hoverTooltip.hidden = true;
      return;
    }

    let text = '';
    if (this.mode === 'assemble') {
      if (hover.socketId) {
        const info = getDogOrganById(hover.socketId);
        text = this.assemblyState.selectedOrgan
          ? `Gắn "${getDogOrganById(this.assemblyState.selectedOrgan).name}" vào vị trí ${info.name}`
          : `Vị trí dán gai: ${info.name}`;
      } else if (hover.partId && ORGAN_ID_SET.has(hover.partId)) {
        text = `Mảnh nỉ: ${getDogOrganById(hover.partId as DogOrganId).name} (bấm để chọn)`;
      } else if (hover.isFlap) {
        text = isDogFlapOpen(this.flapAmount)
          ? 'Nắp thân (bấm để đóng lại tự kiểm tra trí nhớ)'
          : 'Nắp thân (bấm để lật mở)';
      }
    } else if (hover.isFlap) {
      text = isDogFlapOpen(this.flapAmount)
        ? 'Nắp thân dọc lưng (bấm để đóng nắp)'
        : 'Nắp thân dọc lưng (bấm để lật lên xem vùng ngực và bụng)';
    } else if (hover.partId) {
      const p = getDogPartById(hover.partId);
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

  private handlePartSelected(partId: DogPartId): void {
    this.selectedPartId = partId;
    this.drawerTab = 'parts';
    this.drawerOpen = true;
    const info = getDogPartById(partId);
    if (info.requiresFlapOpen && !isDogFlapOpen(this.flapAmount)) {
      this.flapAmount = 1;
      this.scene.setFlapAmount(1);
    }
    this.scene.setHighlightedParts([partId], false);
    this.renderDrawer();
    this.renderBottomDock();
  }

  private handleQuizAnswer(partId: DogPartId): void {
    this.quizState = submitDogQuizChoice(this.quizState, partId, this.flapAmount);
    this.scene.setActiveFlow(this.quizState.activeFlow);
    this.renderBottomDock();
  }

  private handleAssemblyOrganClick(organId: DogOrganId): void {
    const existing = findDogOrganSocket(this.assemblyState.placed, organId);
    if (
      existing &&
      this.assemblyState.selectedOrgan !== null &&
      this.assemblyState.selectedOrgan !== organId
    ) {
      this.assemblyState = placeDogOrganInSocket(this.assemblyState, existing);
    } else {
      this.assemblyState = selectDogOrgan(this.assemblyState, organId);
    }
    this.assemblyHintText = null;
    this.scene.setAssemblyState(this.assemblyState);
    this.renderBottomDock();
  }

  private handleAssemblySocketClick(socketId: DogOrganId): void {
    this.assemblyState = placeDogOrganInSocket(this.assemblyState, socketId);
    this.assemblyHintText = null;
    this.scene.setAssemblyState(this.assemblyState);
    this.renderBottomDock();
  }

  private renderDrawer(): void {
    this.drawerEl.hidden = !this.drawerOpen || this.mode !== 'explore';
    if (this.drawerEl.hidden) return;

    this.drawerBodyEl.innerHTML = '';
    this.drawerTitleEl.textContent =
      this.drawerTab === 'parts' ? '10 bộ phận cơ thể chó' : 'Cách làm mô hình (3 bước)';

    const subTabs = document.createElement('div');
    subTabs.className = 'drawer-subtabs';

    const partsBtn = document.createElement('button');
    partsBtn.type = 'button';
    partsBtn.className = `pill-btn${this.drawerTab === 'parts' ? ' is-subactive' : ''}`;
    partsBtn.textContent = '10 bộ phận';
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
      for (const s of DOG_CRAFT_STEPS) {
        const card = document.createElement('div');
        card.className = `step-card${this.selectedCraftStep === s.step ? ' is-active' : ''}`;
        card.style.cursor = 'pointer';
        card.innerHTML = `<strong>${s.title}</strong><p>${s.instruction}</p>`;
        card.addEventListener('click', () => {
          this.selectedCraftStep = s.step;
          this.flapAmount = s.step === 2 ? 1 : 0;
          this.scene.setFlapAmount(this.flapAmount);
          this.scene.setHighlightedParts(s.highlightParts);
          this.renderDrawer();
          this.renderBottomDock();
        });
        this.drawerBodyEl.appendChild(card);
      }
      return;
    }

    if (this.selectedPartId) {
      const part = getDogPartById(this.selectedPartId);
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'drawer-back';
      back.textContent = '← Danh sách 10 bộ phận';
      back.addEventListener('click', () => {
        this.selectedPartId = null;
        this.scene.setHighlightedParts([]);
        this.renderDrawer();
      });

      const regionBadge =
        part.region === 'thorax' ? ' • Vùng ngực' : part.region === 'abdomen' ? ' • Vùng bụng' : '';

      const detail = document.createElement('div');
      detail.innerHTML = `
        <h3 class="detail-title">${part.order}. ${part.name}</h3>
        <div class="detail-meta">
          <span class="meta-badge">${part.layer === 'outer' ? 'Lớp ngoài' : 'Lớp trong'}${regionBadge}</span>
        </div>
        <div class="detail-block">
          <h4>Cách nhận biết trên mô hình</h4>
          <p>${part.modelRepresentation}</p>
        </div>
        <div class="detail-block">
          <h4>Chức năng</h4>
          <p>${part.functionDesc}</p>
        </div>
      `;
      this.drawerBodyEl.appendChild(back);
      this.drawerBodyEl.appendChild(detail);
      return;
    }

    const renderGroup = (heading: string, list: typeof DOG_PARTS) => {
      const h = document.createElement('div');
      h.style.cssText =
        'font-size:0.74rem;font-weight:700;color:#4a5b4e;text-transform:uppercase;margin:8px 0 4px;';
      h.textContent = heading;
      this.drawerBodyEl.appendChild(h);

      const ul = document.createElement('div');
      ul.className = 'part-list';
      for (const item of list) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'part-item';
        b.innerHTML = `<span class="part-num">${item.order}</span><span><strong>${item.name}</strong><small>${item.modelRepresentation}</small></span>`;
        b.addEventListener('click', () => {
          this.selectedPartId = item.id;
          this.flapAmount = item.requiresFlapOpen ? 1 : item.id === 'body' ? 0 : this.flapAmount;
          this.scene.setFlapAmount(this.flapAmount);
          this.scene.setHighlightedParts([item.id], true);
          this.renderDrawer();
          this.renderBottomDock();
        });
        ul.appendChild(b);
      }
      this.drawerBodyEl.appendChild(ul);
    };

    renderGroup('Lớp ngoài (5 bộ phận)', DOG_OUTER_PARTS);
    renderGroup('Lớp trong (5 cơ quan)', DOG_INTERNAL_ORGANS);
  }

  private renderBottomDock(): void {
    this.bottomDock.innerHTML = '';

    if (this.mode === 'explore') {
      const open = isDogFlapOpen(this.flapAmount);
      const row = document.createElement('div');
      row.className = 'practice-header-row';
      row.style.marginBottom = '0';

      const info = document.createElement('p');
      info.className = 'practice-instruction';
      info.innerHTML = open
        ? '<strong>Đang lật nắp thân:</strong> Quan sát <strong>Vùng ngực</strong> (Phổi, Tim) và <strong>Vùng bụng</strong> (Gan, Dạ dày, Ruột).'
        : '<strong>Đang khép nắp thân:</strong> Quan sát <strong>Đầu, Cổ, Thân, Bốn chân, Đuôi</strong> • Lật nắp dọc lưng lên để khám phá bên trong.';
      row.appendChild(info);

      const controls = document.createElement('div');
      controls.className = 'practice-actions';

      const toggleFlapBtn = document.createElement('button');
      toggleFlapBtn.type = 'button';
      toggleFlapBtn.className = `action-btn${open ? ' is-primary' : ''}`;
      toggleFlapBtn.textContent = open ? 'Đóng nắp thân' : 'Lật nắp thân';
      toggleFlapBtn.addEventListener('click', () => this.handleFlapToggle());

      const sliderWrap = document.createElement('label');
      sliderWrap.className = 'wing-slider-wrap';
      const pct = Math.round(this.flapAmount * 100);
      sliderWrap.innerHTML = `<span>Lật nắp: <strong>${pct}%</strong></span>`;
      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = '0';
      slider.max = '100';
      slider.value = String(pct);
      slider.className = 'wing-slider';
      slider.setAttribute('aria-label', 'Độ mở nắp thân chó');
      slider.addEventListener('input', () => {
        this.flapAmount = Number(slider.value) / 100;
        this.scene.setFlapAmount(this.flapAmount);
        const span = sliderWrap.querySelector('strong');
        if (span) span.textContent = `${slider.value}%`;
      });
      slider.addEventListener('change', () => this.renderBottomDock());
      sliderWrap.appendChild(slider);

      const runBtn = document.createElement('button');
      runBtn.type = 'button';
      runBtn.className = `action-btn${this.activeFlow === 'running_oxygen' ? ' is-energy' : ''}`;
      runBtn.textContent =
        this.activeFlow === 'running_oxygen' ? 'Tắt O₂ chạy bộ' : 'Chạy bắt bóng (O₂ → Chân)';
      runBtn.addEventListener('click', () => {
        this.activeFlow = this.activeFlow === 'running_oxygen' ? null : 'running_oxygen';
        if (this.activeFlow) {
          this.flapAmount = 1;
          this.scene.setFlapAmount(1);
        }
        this.scene.setActiveFlow(this.activeFlow);
        this.renderBottomDock();
      });

      const digBtn = document.createElement('button');
      digBtn.type = 'button';
      digBtn.className = `action-btn${this.activeFlow === 'digestion' ? ' is-primary' : ''}`;
      digBtn.textContent = this.activeFlow === 'digestion' ? 'Tắt tiêu hóa' : 'Tiêu hóa';
      digBtn.addEventListener('click', () => {
        this.activeFlow = this.activeFlow === 'digestion' ? null : 'digestion';
        if (this.activeFlow) {
          this.flapAmount = 1;
          this.scene.setFlapAmount(1);
        }
        this.scene.setActiveFlow(this.activeFlow);
        this.renderBottomDock();
      });

      controls.appendChild(toggleFlapBtn);
      controls.appendChild(sliderWrap);
      controls.appendChild(runBtn);
      controls.appendChild(digBtn);
      row.appendChild(controls);

      this.bottomDock.appendChild(row);
      return;
    }

    if (this.mode === 'classroom') {
      const q = DOG_QUIZ_QUESTIONS[this.quizState.questionIndex];
      const open = isDogFlapOpen(this.flapAmount);

      const head = document.createElement('div');
      head.className = 'practice-header-row';
      const partialTag =
        q.targetPartIds.length > 1
          ? `<span class="counter-pill">Đã tìm: ${this.quizState.foundTargets.length}/${q.targetPartIds.length}</span>`
          : '';
      head.innerHTML = `
        <p class="practice-instruction" style="font-weight:700;color:#1f2b22;">
          Câu hỏi ${this.quizState.questionIndex + 1}/${DOG_QUIZ_QUESTIONS.length}: “${q.question}”
        </p>
        <div class="practice-counters">
          ${partialTag}
          <span class="counter-pill">Điểm: ${this.quizState.score}/${DOG_QUIZ_QUESTIONS.length}</span>
        </div>
      `;
      this.bottomDock.appendChild(head);

      const chipRow = document.createElement('div');
      chipRow.className = 'practice-board-row';

      const flapBtn = document.createElement('button');
      flapBtn.type = 'button';
      flapBtn.className = `action-btn${open ? ' is-primary' : ''}`;
      flapBtn.textContent = open ? 'Nắp thân: Đang mở' : 'Lật nắp thân';
      flapBtn.addEventListener('click', () => this.handleFlapToggle());
      chipRow.appendChild(flapBtn);

      for (const p of DOG_PARTS) {
        const b = document.createElement('button');
        b.type = 'button';
        const isFound = this.quizState.foundTargets.includes(p.id);
        b.className = `tray-chip${isFound ? ' is-selected' : ''}`;
        b.textContent = p.cardLabel;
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
        fb.classList.add(this.quizState.feedback.kind === 'error' ? 'is-error' : 'is-success');
      } else {
        fb.textContent =
          'Lật nắp dọc lưng để mở vùng ngực và bụng, rồi bấm vào 2 mảnh ghép đúng hoặc chọn thẻ tên phía trên!';
      }
      footer.appendChild(fb);

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'action-btn is-energy';
      nextBtn.textContent = 'Câu hỏi tiếp →';
      nextBtn.addEventListener('click', () => {
        this.flapAmount = 0;
        this.quizState = nextDogQuizQuestion(this.quizState);
        this.scene.setFlapAmount(0);
        this.scene.setActiveFlow(null);
        this.renderBottomDock();
      });
      footer.appendChild(nextBtn);
      this.bottomDock.appendChild(footer);
      return;
    }

    // --- THÁO – LẮP 5 CƠ QUAN ---
    const open = isDogFlapOpen(this.flapAmount);
    const placedCount = Object.values(this.assemblyState.placed).filter(Boolean).length;
    const header = document.createElement('div');
    header.className = 'practice-header-row';
    header.innerHTML = `
      <p class="practice-instruction">
        Chọn mảnh cơ quan bằng vải nỉ trên bàn, rồi bấm vào vòng dán gai trong vùng ngực hoặc vùng bụng của chó.
      </p>
      <div class="practice-counters">
        <span class="counter-pill">Đã gắn: ${placedCount}/5</span>
      </div>
    `;
    this.bottomDock.appendChild(header);

    if (this.assemblyState.tray.length > 0) {
      const trayRow = document.createElement('div');
      trayRow.className = 'practice-board-row';
      const lbl = document.createElement('span');
      lbl.className = 'tray-group-title';
      lbl.textContent = 'Trên bàn:';
      trayRow.appendChild(lbl);

      for (const oid of this.assemblyState.tray) {
        const info = getDogOrganById(oid);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `tray-chip${this.assemblyState.selectedOrgan === oid ? ' is-selected' : ''}`;
        b.innerHTML = `<span class="color-dot" style="background:#${info.colorHex.toString(16).padStart(6, '0')}"></span>${info.cardLabel}`;
        b.addEventListener('click', () => {
          this.assemblyState = selectDogOrgan(this.assemblyState, oid);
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
    for (const o of DOG_INTERNAL_ORGANS) {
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
      b.textContent = occ
        ? `${getDogOrganById(occ).cardLabel} (ô ${o.cardLabel})`
        : `Ô ${o.cardLabel}`;
      b.addEventListener('click', () => this.handleAssemblySocketClick(o.id));
      b.addEventListener('dblclick', () => {
        if (occ) {
          this.assemblyState = returnDogOrganToTray(this.assemblyState, occ);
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
      fb.textContent = `Đang cầm mảnh "${getDogOrganById(this.assemblyState.selectedOrgan).name}". Hãy bấm vào vị trí dán gai tương ứng trên thân chó.`;
    } else {
      fb.textContent = 'Đặt 5 mảnh ghép nỉ (Phổi, Tim, Gan, Dạ dày, Ruột) vào đúng vị trí dán gai.';
    }
    footer.appendChild(fb);

    const actions = document.createElement('div');
    actions.className = 'practice-actions';

    const memBtn = document.createElement('button');
    memBtn.type = 'button';
    memBtn.className = `action-btn${!open ? ' is-energy' : ''}`;
    memBtn.textContent = open ? 'Khép nắp tự kiểm tra' : 'Mở nắp xem lại';
    memBtn.addEventListener('click', () => this.handleFlapToggle());

    const hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    hintBtn.className = 'action-btn';
    hintBtn.textContent = 'Gợi ý';
    hintBtn.addEventListener('click', () => {
      this.assemblyHintText = getDogAssemblyHint(this.assemblyState);
      this.renderBottomDock();
    });

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'action-btn';
    resetBtn.textContent = 'Tháo hết lại';
    resetBtn.addEventListener('click', () => {
      this.assemblyHintText = null;
      this.flapAmount = 1;
      this.scene.setFlapAmount(1);
      this.assemblyState = createDogAssemblyState();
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
        lastValidation: validateDogAssembly(this.assemblyState),
      };
      this.assemblyHintText = null;
      this.scene.setAssemblyState(this.assemblyState);
      this.renderBottomDock();
    });

    actions.appendChild(memBtn);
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
