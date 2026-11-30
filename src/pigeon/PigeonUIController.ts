import { MODEL_SWITCHER_ITEMS, type UnifiedModelId } from '../modelTypes';
import {
  PIGEON_CAMERA_PRESETS,
  PIGEON_CRAFT_STEPS,
  PIGEON_INTERNAL_ORGANS,
  PIGEON_OUTER_PARTS,
  PIGEON_PARTS,
  PIGEON_QUIZ_QUESTIONS,
  getPigeonOrganById,
  getPigeonPartById,
  type PigeonFlowType,
  type PigeonOrganId,
  type PigeonPartId,
} from './pigeonData';
import {
  PigeonSceneManager,
  type PigeonAppMode,
  type PigeonHoverPayload,
} from './PigeonSceneManager';
import {
  attachPigeonLabel,
  clampWingAmount,
  createPigeonAssemblyState,
  createPigeonQuizState,
  findPigeonSocket,
  getPigeonAssemblyHint,
  isWingConsideredOpen,
  nextPigeonQuizQuestion,
  placePigeonOrgan,
  returnPigeonLabel,
  returnPigeonOrgan,
  selectPigeonLabel,
  selectPigeonOrgan,
  submitPigeonQuizChoice,
  toggleWingAmount,
  validatePigeonAssembly,
  type PigeonAssemblyState,
  type PigeonQuizState,
} from './pigeonState';

const ORGAN_ID_SET = new Set<PigeonPartId>([
  'crop',
  'heart',
  'lungs',
  'liver',
  'gizzard',
  'intestines',
]);

export class PigeonUIController {
  private readonly root: HTMLElement;
  private readonly onSwitchModel: (model: UnifiedModelId) => void;
  private readonly scene: PigeonSceneManager;

  private mode: PigeonAppMode = 'explore';
  private wingAmount = 1;
  private activeFlow: PigeonFlowType | null = null;

  private drawerOpen = false;
  private drawerTab: 'parts' | 'craft' = 'parts';
  private selectedPartId: PigeonPartId | null = null;
  private selectedCraftStep: number | null = null;

  private quizState: PigeonQuizState = createPigeonQuizState();
  private assemblyState: PigeonAssemblyState = createPigeonAssemblyState();
  private assemblyHintText: string | null = null;

  private readonly hudEl: HTMLElement;
  private readonly modeButtons = new Map<PigeonAppMode, HTMLButtonElement>();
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
    this.drawerEl.setAttribute('aria-label', 'Thông tin mô hình Khám phá cơ thể chim bồ câu');

    this.drawerTitleEl = document.createElement('h2');
    this.drawerTitleEl.className = 'drawer-title';
    this.drawerBodyEl = document.createElement('div');
    this.drawerBodyEl.className = 'drawer-body';

    this.bottomDock = document.createElement('section');
    this.bottomDock.className = 'bottom-dock pointer-auto';

    this.drawerToggleBtn = document.createElement('button');
    this.exportBtn = document.createElement('button');

    this.scene = new PigeonSceneManager(canvasHost, {
      onPartSelected: (pid) => this.handlePartSelected(pid),
      onWingClicked: () => this.handleWingToggle(),
      onQuizPartClicked: (pid) => this.handleQuizAnswer(pid),
      onAssemblyOrganClicked: (oid) => this.handleAssemblyOrganClick(oid),
      onAssemblySocketClicked: (sid) => this.handleAssemblySocketClick(sid),
      onHoverChanged: (hover) => this.handleHover(hover),
    });

    this.scene.setWingAmount(this.wingAmount, true);
    this.buildDOM();
    this.renderDrawer();
    this.renderBottomDock();
  }

  private buildDOM(): void {
    const topBar = document.createElement('header');
    topBar.className = 'top-bar';

    const brand = document.createElement('div');
    brand.className = 'brand-card pointer-auto';
    brand.innerHTML = `<span class="brand-badge">STEM 3D</span><h1 class="brand-title">Chim bồ câu</h1>`;

    const modelSwitch = document.createElement('div');
    modelSwitch.className = 'model-switcher';
    modelSwitch.setAttribute('aria-label', 'Chọn mô hình STEM');

    for (const m of MODEL_SWITCHER_ITEMS) {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `model-pill${m.id === 'pigeon' ? ' is-active' : ''}`;
      pill.textContent = m.label;
      if (m.id !== 'pigeon') {
        pill.addEventListener('click', () => this.onSwitchModel(m.id));
      }
      modelSwitch.appendChild(pill);
    }
    brand.appendChild(modelSwitch);
    topBar.appendChild(brand);

    const tabs = document.createElement('nav');
    tabs.className = 'mode-tabs pointer-auto';
    tabs.setAttribute('aria-label', 'Chế độ tương tác mô hình Chim bồ câu');

    const modeDefs: { mode: PigeonAppMode; label: string }[] = [
      { mode: 'explore', label: 'Khám phá 2 lớp' },
      { mode: 'classroom', label: 'Câu hỏi khám phá' },
      { mode: 'assemble', label: 'Tháo – Lắp & Thẻ tên' },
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
    for (const preset of PIGEON_CAMERA_PRESETS) {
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
    this.drawerToggleBtn.textContent = '12 bộ phận';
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

  public switchMode(nextMode: PigeonAppMode): void {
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
      // Closed wing so student must rotate it upward during exploration
      this.wingAmount = 0;
      this.quizState = createPigeonQuizState();
      this.scene.setWingAmount(0);
      this.scene.setActiveFlow(null);
      this.scene.setCameraPreset('front');
    } else if (nextMode === 'assemble') {
      this.wingAmount = 1;
      this.assemblyState = createPigeonAssemblyState();
      this.assemblyHintText = null;
      this.scene.setWingAmount(1);
      this.scene.setAssemblyState(this.assemblyState);
    } else {
      this.wingAmount = 1;
      this.scene.setWingAmount(1);
      this.scene.setActiveFlow(null);
      this.scene.setCameraPreset('front');
    }

    this.renderBottomDock();
  }

  private setWingValue(nextAmount: number): void {
    this.wingAmount = clampWingAmount(nextAmount);
    this.scene.setWingAmount(this.wingAmount);
    this.renderBottomDock();
  }

  private handleWingToggle(): void {
    this.setWingValue(toggleWingAmount(this.wingAmount));
  }

  private handleHover(hover: PigeonHoverPayload | null): void {
    if (!hover) {
      this.hoverTooltip.hidden = true;
      return;
    }

    let text = '';
    if (this.mode === 'assemble') {
      if (hover.socketId) {
        const info = getPigeonOrganById(hover.socketId);
        if (this.assemblyState.selectedLabel) {
          text = `Gắn thẻ "${getPigeonOrganById(this.assemblyState.selectedLabel).cardLabel}" vào ô ${info.name}`;
        } else if (this.assemblyState.selectedOrgan) {
          text = `Gắn "${getPigeonOrganById(this.assemblyState.selectedOrgan).name}" vào vị trí ${info.name}`;
        } else {
          text = `Vị trí dán gai: ${info.name}`;
        }
      } else if (hover.partId && ORGAN_ID_SET.has(hover.partId)) {
        text = `Mảnh nỉ: ${getPigeonOrganById(hover.partId as PigeonOrganId).name} (bấm để chọn)`;
      } else if (hover.isWing) {
        text = isWingConsideredOpen(this.wingAmount)
          ? 'Cánh chim (bấm để khép lại tự kiểm tra trí nhớ)'
          : 'Cánh chim (bấm để nâng cánh lên xem khoang thân)';
      }
    } else if (hover.isWing) {
      text = isWingConsideredOpen(this.wingAmount)
        ? 'Cánh xoay quanh đinh giấy (bấm để khép cánh)'
        : 'Cánh xoay quanh đinh giấy (bấm để xoay nâng cánh lên)';
    } else if (hover.partId) {
      const p = getPigeonPartById(hover.partId);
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

  private handlePartSelected(partId: PigeonPartId): void {
    this.selectedPartId = partId;
    this.drawerTab = 'parts';
    this.drawerOpen = true;
    const info = getPigeonPartById(partId);
    if (info.requiresWingOpen && !isWingConsideredOpen(this.wingAmount)) {
      this.wingAmount = 1;
      this.scene.setWingAmount(1);
    }
    this.scene.setHighlightedParts([partId], false);
    this.renderDrawer();
    this.renderBottomDock();
  }

  private handleQuizAnswer(partId: PigeonPartId): void {
    this.quizState = submitPigeonQuizChoice(this.quizState, partId, this.wingAmount);
    this.scene.setActiveFlow(this.quizState.activeFlow);
    this.renderBottomDock();
  }

  private handleAssemblyOrganClick(organId: PigeonOrganId): void {
    const existing = findPigeonSocket(this.assemblyState.placedOrgans, organId);
    if (
      existing &&
      this.assemblyState.selectedOrgan !== null &&
      this.assemblyState.selectedOrgan !== organId
    ) {
      this.assemblyState = placePigeonOrgan(this.assemblyState, existing);
    } else if (existing && this.assemblyState.selectedLabel !== null) {
      this.assemblyState = attachPigeonLabel(this.assemblyState, existing);
    } else {
      this.assemblyState = selectPigeonOrgan(this.assemblyState, organId);
    }
    this.assemblyHintText = null;
    this.scene.setAssemblyState(this.assemblyState);
    this.renderBottomDock();
  }

  private handleAssemblySocketClick(socketId: PigeonOrganId): void {
    if (this.assemblyState.selectedLabel) {
      this.assemblyState = attachPigeonLabel(this.assemblyState, socketId);
    } else {
      this.assemblyState = placePigeonOrgan(this.assemblyState, socketId);
    }
    this.assemblyHintText = null;
    this.scene.setAssemblyState(this.assemblyState);
    this.renderBottomDock();
  }

  private renderDrawer(): void {
    this.drawerEl.hidden = !this.drawerOpen || this.mode !== 'explore';
    if (this.drawerEl.hidden) return;

    this.drawerBodyEl.innerHTML = '';
    this.drawerTitleEl.textContent =
      this.drawerTab === 'parts' ? '12 bộ phận chim bồ câu' : 'Cách làm mô hình (3 bước)';

    const subTabs = document.createElement('div');
    subTabs.className = 'drawer-subtabs';

    const partsBtn = document.createElement('button');
    partsBtn.type = 'button';
    partsBtn.className = `pill-btn${this.drawerTab === 'parts' ? ' is-subactive' : ''}`;
    partsBtn.textContent = '12 bộ phận';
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
      for (const s of PIGEON_CRAFT_STEPS) {
        const card = document.createElement('div');
        card.className = `step-card${this.selectedCraftStep === s.step ? ' is-active' : ''}`;
        card.style.cursor = 'pointer';
        card.innerHTML = `<strong>${s.title}</strong><p>${s.instruction}</p>`;
        card.addEventListener('click', () => {
          this.selectedCraftStep = s.step;
          this.wingAmount = s.step === 2 ? 1 : 0;
          this.scene.setWingAmount(this.wingAmount);
          this.scene.setHighlightedParts(s.highlightParts);
          this.renderDrawer();
          this.renderBottomDock();
        });
        this.drawerBodyEl.appendChild(card);
      }
      return;
    }

    if (this.selectedPartId) {
      const part = getPigeonPartById(this.selectedPartId);
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'drawer-back';
      back.textContent = '← Danh sách 12 bộ phận';
      back.addEventListener('click', () => {
        this.selectedPartId = null;
        this.scene.setHighlightedParts([]);
        this.renderDrawer();
      });

      const detail = document.createElement('div');
      detail.innerHTML = `
        <h3 class="detail-title">${part.order}. ${part.name}</h3>
        <div class="detail-meta">
          <span class="meta-badge">${part.layer === 'outer' ? 'Lớp ngoài' : 'Lớp trong (sau cánh)'}</span>
        </div>
        <div class="detail-block">
          <h4>Dấu hiệu trên mô hình</h4>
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

    const renderGroup = (heading: string, list: typeof PIGEON_PARTS) => {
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
          this.wingAmount = item.requiresWingOpen ? 1 : item.id === 'body' ? 0 : this.wingAmount;
          this.scene.setWingAmount(this.wingAmount);
          this.scene.setHighlightedParts([item.id], true);
          this.renderDrawer();
          this.renderBottomDock();
        });
        ul.appendChild(b);
      }
      this.drawerBodyEl.appendChild(ul);
    };

    renderGroup('Lớp ngoài (6 bộ phận)', PIGEON_OUTER_PARTS);
    renderGroup('Lớp trong (6 cơ quan)', PIGEON_INTERNAL_ORGANS);
  }

  private renderBottomDock(): void {
    this.bottomDock.innerHTML = '';

    if (this.mode === 'explore') {
      const wingOpen = isWingConsideredOpen(this.wingAmount);
      const row = document.createElement('div');
      row.className = 'practice-header-row';
      row.style.marginBottom = '0';

      const info = document.createElement('p');
      info.className = 'practice-instruction';
      info.innerHTML = wingOpen
        ? '<strong>Đang nâng cánh:</strong> Quan sát 6 mảnh cơ quan bên trong • Bấm lên cánh hoặc kéo thanh xoay để khép/mở.'
        : '<strong>Đang khép cánh:</strong> Quan sát lớp ngoài (đầu, cổ, thân, cánh, chân, đuôi) • Nâng cánh để mở khoang thân.';
      row.appendChild(info);

      const controls = document.createElement('div');
      controls.className = 'practice-actions';

      const toggleWingBtn = document.createElement('button');
      toggleWingBtn.type = 'button';
      toggleWingBtn.className = `action-btn${wingOpen ? ' is-primary' : ''}`;
      toggleWingBtn.textContent = wingOpen ? 'Khép cánh' : 'Nâng cánh';
      toggleWingBtn.addEventListener('click', () => this.handleWingToggle());

      const sliderWrap = document.createElement('label');
      sliderWrap.className = 'wing-slider-wrap';
      const pct = Math.round(this.wingAmount * 100);
      sliderWrap.innerHTML = `<span>Xoay cánh: <strong>${pct}%</strong></span>`;
      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = '0';
      slider.max = '100';
      slider.value = String(pct);
      slider.className = 'wing-slider';
      slider.setAttribute('aria-label', 'Góc xoay cánh chim bồ câu');
      slider.addEventListener('input', () => {
        this.wingAmount = Number(slider.value) / 100;
        this.scene.setWingAmount(this.wingAmount);
        const span = sliderWrap.querySelector('strong');
        if (span) span.textContent = `${slider.value}%`;
      });
      slider.addEventListener('change', () => this.renderBottomDock());
      sliderWrap.appendChild(slider);

      const seedsBtn = document.createElement('button');
      seedsBtn.type = 'button';
      seedsBtn.className = `action-btn${this.activeFlow === 'seeds' ? ' is-energy' : ''}`;
      seedsBtn.textContent = this.activeFlow === 'seeds' ? 'Tắt hành trình hạt' : 'Hành trình hạt';
      seedsBtn.addEventListener('click', () => {
        this.activeFlow = this.activeFlow === 'seeds' ? null : 'seeds';
        if (this.activeFlow) {
          this.wingAmount = 1;
          this.scene.setWingAmount(1);
        }
        this.scene.setActiveFlow(this.activeFlow);
        this.renderBottomDock();
      });

      const respBtn = document.createElement('button');
      respBtn.type = 'button';
      respBtn.className = `action-btn${this.activeFlow === 'respiration' ? ' is-primary' : ''}`;
      respBtn.textContent = this.activeFlow === 'respiration' ? 'Tắt hô hấp (O₂)' : 'Hô hấp (Phổi)';
      respBtn.addEventListener('click', () => {
        this.activeFlow = this.activeFlow === 'respiration' ? null : 'respiration';
        if (this.activeFlow) {
          this.wingAmount = 1;
          this.scene.setWingAmount(1);
        }
        this.scene.setActiveFlow(this.activeFlow);
        this.renderBottomDock();
      });

      controls.appendChild(toggleWingBtn);
      controls.appendChild(sliderWrap);
      controls.appendChild(seedsBtn);
      controls.appendChild(respBtn);
      row.appendChild(controls);

      this.bottomDock.appendChild(row);
      return;
    }

    if (this.mode === 'classroom') {
      const q = PIGEON_QUIZ_QUESTIONS[this.quizState.questionIndex];
      const wingOpen = isWingConsideredOpen(this.wingAmount);

      const head = document.createElement('div');
      head.className = 'practice-header-row';
      const partialTag =
        q.targetPartIds.length > 1
          ? `<span class="counter-pill">Đã tìm: ${this.quizState.foundTargets.length}/${q.targetPartIds.length}</span>`
          : '';
      head.innerHTML = `
        <p class="practice-instruction" style="font-weight:700;color:#1f2b22;">
          Câu hỏi ${this.quizState.questionIndex + 1}/${PIGEON_QUIZ_QUESTIONS.length}: “${q.question}”
        </p>
        <div class="practice-counters">
          ${partialTag}
          <span class="counter-pill">Điểm: ${this.quizState.score}/${PIGEON_QUIZ_QUESTIONS.length}</span>
        </div>
      `;
      this.bottomDock.appendChild(head);

      const chipRow = document.createElement('div');
      chipRow.className = 'practice-board-row';

      const wingBtn = document.createElement('button');
      wingBtn.type = 'button';
      wingBtn.className = `action-btn${wingOpen ? ' is-primary' : ''}`;
      wingBtn.textContent = wingOpen ? 'Cánh đang mở (Khép lại)' : 'Nâng cánh lên';
      wingBtn.addEventListener('click', () => this.handleWingToggle());
      chipRow.appendChild(wingBtn);

      for (const p of PIGEON_PARTS) {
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
          'Xoay nâng cánh lên để nhìn 6 cơ quan bên trong, rồi bấm trực tiếp vào cơ quan 3D hoặc thẻ tên ở trên để trả lời!';
      }
      footer.appendChild(fb);

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'action-btn is-energy';
      nextBtn.textContent = 'Câu hỏi tiếp →';
      nextBtn.addEventListener('click', () => {
        this.wingAmount = 0;
        this.quizState = nextPigeonQuizQuestion(this.quizState);
        this.scene.setWingAmount(0);
        this.scene.setActiveFlow(null);
        this.renderBottomDock();
      });
      footer.appendChild(nextBtn);
      this.bottomDock.appendChild(footer);
      return;
    }

    // --- THÁO – LẮP 6 CƠ QUAN & 6 THẺ TÊN ---
    const wingOpen = isWingConsideredOpen(this.wingAmount);
    const organCount = Object.values(this.assemblyState.placedOrgans).filter(Boolean).length;
    const labelCount = Object.values(this.assemblyState.placedLabels).filter(Boolean).length;

    const header = document.createElement('div');
    header.className = 'practice-header-row';
    header.innerHTML = `
      <p class="practice-instruction">
        Chọn mảnh cơ quan (hoặc thẻ tên rời) rồi bấm vào vòng dán gai trong khoang thân chim để ghép.
      </p>
      <div class="practice-counters">
        <span class="counter-pill">Cơ quan: ${organCount}/6</span>
        <span class="counter-pill">Thẻ tên: ${labelCount}/6</span>
      </div>
    `;
    this.bottomDock.appendChild(header);

    if (this.assemblyState.organTray.length > 0) {
      const organRow = document.createElement('div');
      organRow.className = 'practice-board-row';
      const lbl = document.createElement('span');
      lbl.className = 'tray-group-title';
      lbl.textContent = 'Mảnh nỉ:';
      organRow.appendChild(lbl);

      for (const oid of this.assemblyState.organTray) {
        const info = getPigeonOrganById(oid);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `tray-chip${this.assemblyState.selectedOrgan === oid ? ' is-selected' : ''}`;
        b.innerHTML = `<span class="color-dot" style="background:#${info.colorHex.toString(16).padStart(6, '0')}"></span>${info.cardLabel}`;
        b.addEventListener('click', () => {
          this.assemblyState = selectPigeonOrgan(this.assemblyState, oid);
          this.assemblyHintText = null;
          this.scene.setAssemblyState(this.assemblyState);
          this.renderBottomDock();
        });
        organRow.appendChild(b);
      }
      this.bottomDock.appendChild(organRow);
    }

    if (this.assemblyState.labelTray.length > 0) {
      const labelRow = document.createElement('div');
      labelRow.className = 'practice-board-row';
      const lbl = document.createElement('span');
      lbl.className = 'tray-group-title';
      lbl.textContent = 'Thẻ tên rời:';
      labelRow.appendChild(lbl);

      for (const lid of this.assemblyState.labelTray) {
        const info = getPigeonOrganById(lid);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `tray-chip is-label-card${this.assemblyState.selectedLabel === lid ? ' is-selected' : ''}`;
        b.textContent = `Thẻ: ${info.cardLabel}`;
        b.addEventListener('click', () => {
          this.assemblyState = selectPigeonLabel(this.assemblyState, lid);
          this.assemblyHintText = null;
          this.scene.setAssemblyState(this.assemblyState);
          this.renderBottomDock();
        });
        labelRow.appendChild(b);
      }
      this.bottomDock.appendChild(labelRow);
    }

    const sockRow = document.createElement('div');
    sockRow.className = 'practice-board-row';
    for (const o of PIGEON_INTERNAL_ORGANS) {
      const occOrg = this.assemblyState.placedOrgans[o.id];
      const occLbl = this.assemblyState.placedLabels[o.id];
      const oStat = this.assemblyState.lastValidation?.organResults[o.id];
      const lStat = this.assemblyState.lastValidation?.labelResults[o.id];

      const classes = ['slot-chip'];
      if (occOrg || occLbl) classes.push('is-filled');
      if (
        (occOrg && this.assemblyState.selectedOrgan === occOrg) ||
        (occLbl && this.assemblyState.selectedLabel === occLbl)
      ) {
        classes.push('is-selected');
      }
      if (oStat === 'correct' && (!occLbl || lStat === 'correct')) {
        classes.push('is-correct');
      } else if (oStat === 'wrong' || lStat === 'wrong') {
        classes.push('is-wrong');
      }

      const b = document.createElement('button');
      b.type = 'button';
      b.className = classes.join(' ');
      const orgTxt = occOrg ? getPigeonOrganById(occOrg).cardLabel : 'trống';
      const lblTxt = occLbl ? ` · Nhãn ${getPigeonOrganById(occLbl).cardLabel}` : '';
      b.textContent = `Ô ${o.cardLabel}: ${orgTxt}${lblTxt}`;
      b.addEventListener('click', () => this.handleAssemblySocketClick(o.id));
      b.addEventListener('dblclick', () => {
        let next = this.assemblyState;
        if (occLbl) next = returnPigeonLabel(next, occLbl);
        if (occOrg) next = returnPigeonOrgan(next, occOrg);
        this.assemblyState = next;
        this.scene.setAssemblyState(this.assemblyState);
        this.renderBottomDock();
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
      fb.classList.add(this.assemblyState.lastValidation.allCorrect ? 'is-success' : 'is-error');
    } else if (this.assemblyHintText) {
      fb.textContent = this.assemblyHintText;
    } else if (this.assemblyState.selectedOrgan) {
      fb.textContent = `Đang cầm mảnh "${getPigeonOrganById(this.assemblyState.selectedOrgan).name}". Hãy bấm vào vị trí dán gai trên chim.`;
    } else if (this.assemblyState.selectedLabel) {
      fb.textContent = `Đang cầm thẻ "${getPigeonOrganById(this.assemblyState.selectedLabel).cardLabel}". Hãy bấm vào vị trí cơ quan để gắn nhãn.`;
    } else {
      fb.textContent = 'Ghép đủ 6 mảnh cơ quan (Diều, Tim, Phổi, Gan, Mề, Ruột) và 6 thẻ tên rời.';
    }
    footer.appendChild(fb);

    const actions = document.createElement('div');
    actions.className = 'practice-actions';

    const memoryBtn = document.createElement('button');
    memoryBtn.type = 'button';
    memoryBtn.className = `action-btn${!wingOpen ? ' is-energy' : ''}`;
    memoryBtn.textContent = wingOpen ? 'Khép cánh tự kiểm tra' : 'Mở cánh xem lại';
    memoryBtn.addEventListener('click', () => this.handleWingToggle());

    const hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    hintBtn.className = 'action-btn';
    hintBtn.textContent = 'Gợi ý';
    hintBtn.addEventListener('click', () => {
      this.assemblyHintText = getPigeonAssemblyHint(this.assemblyState);
      this.renderBottomDock();
    });

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'action-btn';
    resetBtn.textContent = 'Tháo hết lại';
    resetBtn.addEventListener('click', () => {
      this.assemblyHintText = null;
      this.wingAmount = 1;
      this.scene.setWingAmount(1);
      this.assemblyState = createPigeonAssemblyState();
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
        lastValidation: validatePigeonAssembly(this.assemblyState),
      };
      this.assemblyHintText = null;
      this.scene.setAssemblyState(this.assemblyState);
      this.renderBottomDock();
    });

    actions.appendChild(memoryBtn);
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
