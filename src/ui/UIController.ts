import { MODEL_SWITCHER_ITEMS, type UnifiedModelId } from '../modelTypes';
import {
  CAMERA_PRESETS,
  ENERGY_FLOW_STEPS,
  FOOD_CHAIN_LINKS,
  STEM_PARTS,
  getLinkById,
  getStemPartById,
  type LinkId,
  type PartId,
} from '../data/stemData';
import {
  createPracticeState,
  findLinkLocation,
  getNextHint,
  placeAllArrows,
  placeOrSwapInSlot,
  returnToTray,
  selectLink,
  shufflePractice,
  toggleArrow,
  validatePractice,
  type PracticeState,
} from '../logic/practiceState';
import { SceneManager, type AppMode, type HoverPayload } from '../scene/SceneManager';

export class UIController {
  private readonly root: HTMLElement;
  private readonly onSwitchModel?: (model: UnifiedModelId) => void;
  private readonly scene: SceneManager;

  private mode: AppMode = 'explore';
  private drawerOpen = false;
  private drawerView: 'list' | 'detail' = 'list';
  private selectedPartId: PartId | null = null;

  private energyStepIndex = 0;
  private energyPlaying = true;
  private energyFullCycle = false;
  private energyTimer: number | null = null;

  private practiceState: PracticeState = createPracticeState();
  private practiceHintText: string | null = null;

  // DOM elements
  private readonly hudEl: HTMLElement;
  private readonly modeButtons = new Map<AppMode, HTMLButtonElement>();
  private readonly partsToggleBtn: HTMLButtonElement;
  private readonly exportBtn: HTMLButtonElement;

  private readonly hoverTooltip: HTMLElement;
  private readonly drawerEl: HTMLElement;
  private readonly drawerTitleEl: HTMLElement;
  private readonly drawerBodyEl: HTMLElement;

  private readonly exploreDock: HTMLElement;
  private readonly energyDock: HTMLElement;
  private readonly practiceDock: HTMLElement;

  constructor(
    appContainer: HTMLElement,
    canvasHost: HTMLElement,
    onSwitchModel?: (model: UnifiedModelId) => void,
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
    this.drawerEl.setAttribute('aria-label', 'Thông tin bộ phận mô hình STEM');

    this.drawerTitleEl = document.createElement('h2');
    this.drawerTitleEl.className = 'drawer-title';
    this.drawerBodyEl = document.createElement('div');
    this.drawerBodyEl.className = 'drawer-body';

    this.exploreDock = document.createElement('section');
    this.exploreDock.className = 'bottom-dock pointer-auto';

    this.energyDock = document.createElement('section');
    this.energyDock.className = 'bottom-dock pointer-auto';
    this.energyDock.hidden = true;

    this.practiceDock = document.createElement('section');
    this.practiceDock.className = 'bottom-dock pointer-auto';
    this.practiceDock.hidden = true;

    this.partsToggleBtn = document.createElement('button');
    this.exportBtn = document.createElement('button');

    this.scene = new SceneManager(canvasHost, {
      onPartSelected: (partId) => this.handlePartSelectedFromScene(partId),
      onHoverChanged: (hover) => this.handleHover(hover),
      onPracticeLinkClick: (linkId) => this.handlePracticeLinkClick(linkId),
      onPracticeSlotClick: (slotIndex) => this.handlePracticeSlotClick(slotIndex),
      onPracticeArrowClick: (arrowIndex) => this.handlePracticeArrowClick(arrowIndex),
    });

    this.buildDOM();
    this.renderExploreDock();
    this.renderDrawer();
    this.renderEnergyDock();
    this.renderPracticeDock();
  }

  private buildDOM(): void {
    // Top bar
    const topBar = document.createElement('header');
    topBar.className = 'top-bar';

    const brand = document.createElement('div');
    brand.className = 'brand-card pointer-auto';
    brand.innerHTML = `
      <span class="brand-badge">STEM 3D</span>
      <h1 class="brand-title">Chuỗi thức ăn trên đồng lúa</h1>
    `;
    if (this.onSwitchModel) {
      const modelSwitch = document.createElement('div');
      modelSwitch.className = 'model-switcher';
      modelSwitch.setAttribute('aria-label', 'Chọn mô hình STEM');

      for (const m of MODEL_SWITCHER_ITEMS) {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = `model-pill${m.id === 'food-chain' ? ' is-active' : ''}`;
        pill.textContent = m.label;
        if (m.id !== 'food-chain') {
          pill.addEventListener('click', () => this.onSwitchModel?.(m.id));
        }
        modelSwitch.appendChild(pill);
      }
      brand.appendChild(modelSwitch);
    }
    topBar.appendChild(brand);

    // 3 Mode tabs
    const tabs = document.createElement('nav');
    tabs.className = 'mode-tabs pointer-auto';
    tabs.setAttribute('aria-label', 'Chế độ tương tác');

    const modeDefs: { mode: AppMode; label: string }[] = [
      { mode: 'explore', label: 'Khám phá' },
      { mode: 'energy', label: 'Truyền năng lượng' },
      { mode: 'practice', label: 'Thực hành sắp xếp' },
    ];
    for (const def of modeDefs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mode-tab${def.mode === this.mode ? ' is-active' : ''}`;
      btn.dataset.mode = def.mode;
      btn.textContent = def.label;
      btn.addEventListener('click', () => this.switchMode(def.mode));
      tabs.appendChild(btn);
      this.modeButtons.set(def.mode, btn);
    }
    topBar.appendChild(tabs);

    // Camera presets + utilities
    const actions = document.createElement('div');
    actions.className = 'toolbar-actions pointer-auto';

    const presets = document.createElement('div');
    presets.className = 'preset-group';
    presets.setAttribute('aria-label', 'Góc nhìn nhanh');
    for (const preset of CAMERA_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill-btn';
      btn.textContent = preset.label;
      btn.addEventListener('click', () => this.scene.setCameraPreset(preset.id));
      presets.appendChild(btn);
    }
    actions.appendChild(presets);

    this.partsToggleBtn.type = 'button';
    this.partsToggleBtn.className = 'action-btn';
    this.partsToggleBtn.textContent = '10 bộ phận';
    this.partsToggleBtn.addEventListener('click', () => {
      if (this.mode !== 'explore') {
        this.switchMode('explore');
      }
      this.drawerOpen = !this.drawerOpen;
      if (this.drawerOpen) {
        this.drawerView = this.selectedPartId ? 'detail' : 'list';
      }
      this.renderDrawer();
    });
    actions.appendChild(this.partsToggleBtn);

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
      this.selectedPartId = null;
      this.scene.selectPart(null);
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
    bottomStack.appendChild(this.energyDock);
    bottomStack.appendChild(this.practiceDock);

    this.hudEl.appendChild(topBar);
    this.hudEl.appendChild(middleRow);
    this.hudEl.appendChild(bottomStack);

    this.root.appendChild(this.hudEl);
    this.root.appendChild(this.hoverTooltip);
  }

  private async handleExportGLB(): Promise<void> {
    const prevText = this.exportBtn.textContent;
    this.exportBtn.disabled = true;
    this.exportBtn.textContent = 'Đang xuất...';
    try {
      await this.scene.exportGLB();
    } finally {
      this.exportBtn.disabled = false;
      this.exportBtn.textContent = prevText;
    }
  }

  public switchMode(nextMode: AppMode): void {
    this.mode = nextMode;
    this.modeButtons.forEach((btn, key) => {
      btn.classList.toggle('is-active', key === nextMode);
    });

    this.hoverTooltip.hidden = true;

    if (nextMode !== 'energy') {
      this.stopEnergyTimer();
    }

    this.exploreDock.hidden = nextMode !== 'explore';
    this.energyDock.hidden = nextMode !== 'energy';
    this.practiceDock.hidden = nextMode !== 'practice';

    if (nextMode !== 'explore') {
      this.drawerOpen = false;
      this.selectedPartId = null;
      this.renderDrawer();
    }

    this.scene.setMode(nextMode);

    if (nextMode === 'energy') {
      this.energyStepIndex = 0;
      this.energyFullCycle = false;
      this.energyPlaying = true;
      this.applyEnergyState(true);
      this.startEnergyTimer();
      this.renderEnergyDock();
    } else if (nextMode === 'practice') {
      this.practiceHintText = null;
      this.practiceState = shufflePractice();
      this.scene.applyPracticeState(this.practiceState, true);
      this.renderPracticeDock();
    }
  }

  private handleHover(hover: HoverPayload | null): void {
    if (!hover) {
      this.hoverTooltip.hidden = true;
      return;
    }

    let text = '';
    if (hover.partId) {
      const part = getStemPartById(hover.partId);
      text = `${part.stt}. ${part.name}`;
    } else if (hover.linkId) {
      const link = getLinkById(hover.linkId);
      const loc = findLinkLocation(this.practiceState, hover.linkId);
      text =
        loc.zone === 'tray'
          ? `Chọn mắt xích: ${link.displayName}`
          : `Ô ${loc.index + 1}: ${link.displayName} (bấm để chọn/hoán đổi)`;
    } else if (hover.practiceSlotIndex !== null) {
      text = this.practiceState.selectedLink
        ? `Đặt "${getLinkById(this.practiceState.selectedLink).displayName}" vào ô số ${hover.practiceSlotIndex + 1}`
        : `Ô vị trí số ${hover.practiceSlotIndex + 1}`;
    } else if (hover.practiceArrowIndex !== null) {
      const placed = this.practiceState.arrows[hover.practiceArrowIndex];
      text = placed
        ? `Gỡ mũi tên màu cam số ${hover.practiceArrowIndex + 1}`
        : `Đặt mũi tên màu cam số ${hover.practiceArrowIndex + 1}`;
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

  private handlePartSelectedFromScene(partId: PartId): void {
    this.selectedPartId = partId;
    this.drawerOpen = true;
    this.drawerView = 'detail';
    this.renderDrawer();
  }

  private renderExploreDock(): void {
    this.exploreDock.innerHTML = '';
    const bar = document.createElement('div');
    bar.className = 'explore-hint-bar';
    bar.innerHTML = `
      <span>
        <strong>Chế độ Khám phá 360°:</strong> Kéo chuột để xoay quanh sa bàn • Cuộn để phóng to • Bấm trực tiếp vào từng bộ phận để xem thuyết minh.
      </span>
    `;
    const openListBtn = document.createElement('button');
    openListBtn.type = 'button';
    openListBtn.className = 'action-btn is-primary';
    openListBtn.textContent = 'Mở danh sách 10 bộ phận';
    openListBtn.addEventListener('click', () => {
      this.drawerOpen = true;
      this.drawerView = 'list';
      this.renderDrawer();
    });
    bar.appendChild(openListBtn);
    this.exploreDock.appendChild(bar);
  }

  private renderDrawer(): void {
    this.drawerEl.hidden = !this.drawerOpen || this.mode !== 'explore';
    if (this.drawerEl.hidden) return;

    this.drawerBodyEl.innerHTML = '';

    if (this.drawerView === 'detail' && this.selectedPartId) {
      const part = getStemPartById(this.selectedPartId);
      this.drawerTitleEl.textContent = `Bộ phận ${part.stt}/10`;

      const backToListBtn = document.createElement('button');
      backToListBtn.type = 'button';
      backToListBtn.className = 'pill-btn';
      backToListBtn.style.marginBottom = '10px';
      backToListBtn.style.paddingLeft = '0';
      backToListBtn.textContent = '← Xem tất cả 10 bộ phận';
      backToListBtn.addEventListener('click', () => {
        this.drawerView = 'list';
        this.renderDrawer();
      });
      this.drawerBodyEl.appendChild(backToListBtn);

      const meta = document.createElement('div');
      meta.className = 'part-detail-meta';
      meta.innerHTML = `
        <span class="role-chip">${part.roleLabel}</span>
        <span class="stt-chip">STT ${part.stt}</span>
      `;
      this.drawerBodyEl.appendChild(meta);

      const heading = document.createElement('h3');
      heading.className = 'detail-heading';
      heading.textContent = part.name;
      this.drawerBodyEl.appendChild(heading);

      const fnBlock = document.createElement('div');
      fnBlock.className = 'detail-block';
      fnBlock.innerHTML = `
        <span class="detail-block-label">Chức năng trong sản phẩm STEM</span>
        <p>${part.functionDesc}</p>
      `;
      this.drawerBodyEl.appendChild(fnBlock);

      const prinBlock = document.createElement('div');
      prinBlock.className = 'detail-block';
      prinBlock.innerHTML = `
        <span class="detail-block-label">Giải thích nguyên lí</span>
        <p>${part.principleNote}</p>
      `;
      this.drawerBodyEl.appendChild(prinBlock);

      const nav = document.createElement('div');
      nav.className = 'detail-nav';
      const idx = STEM_PARTS.findIndex((p) => p.id === part.id);

      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'action-btn';
      prevBtn.textContent = '← Bộ phận trước';
      prevBtn.addEventListener('click', () => {
        const nextIdx = (idx - 1 + STEM_PARTS.length) % STEM_PARTS.length;
        const targetPart = STEM_PARTS[nextIdx];
        this.selectedPartId = targetPart.id;
        this.scene.selectPart(targetPart.id);
        this.renderDrawer();
      });

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'action-btn is-primary';
      nextBtn.textContent = 'Bộ phận tiếp →';
      nextBtn.addEventListener('click', () => {
        const nextIdx = (idx + 1) % STEM_PARTS.length;
        const targetPart = STEM_PARTS[nextIdx];
        this.selectedPartId = targetPart.id;
        this.scene.selectPart(targetPart.id);
        this.renderDrawer();
      });

      nav.appendChild(prevBtn);
      nav.appendChild(nextBtn);
      this.drawerBodyEl.appendChild(nav);
      return;
    }

    this.drawerTitleEl.textContent = '10 bộ phận của sản phẩm';
    const list = document.createElement('div');
    list.className = 'parts-list';

    for (const part of STEM_PARTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `part-list-item${this.selectedPartId === part.id ? ' is-selected' : ''}`;
      btn.innerHTML = `
        <span class="part-num">${part.stt}</span>
        <span class="part-item-text">
          <span class="part-item-name">${part.name}</span>
          <span class="part-item-role">${part.roleLabel}</span>
        </span>
      `;
      btn.addEventListener('click', () => {
        this.selectedPartId = part.id;
        this.drawerView = 'detail';
        this.scene.selectPart(part.id);
        this.renderDrawer();
      });
      list.appendChild(btn);
    }
    this.drawerBodyEl.appendChild(list);
  }

  // --- ENERGY FLOW MODE ---
  private startEnergyTimer(): void {
    this.stopEnergyTimer();
    if (!this.energyPlaying) return;
    this.energyTimer = window.setInterval(() => {
      if (this.mode !== 'energy' || !this.energyPlaying || this.energyFullCycle) return;
      this.energyStepIndex = (this.energyStepIndex + 1) % ENERGY_FLOW_STEPS.length;
      this.applyEnergyState(true);
      this.renderEnergyDock();
    }, 4600);
  }

  private stopEnergyTimer(): void {
    if (this.energyTimer !== null) {
      window.clearInterval(this.energyTimer);
      this.energyTimer = null;
    }
  }

  private applyEnergyState(focusCamera: boolean): void {
    this.scene.updateEnergySimulation(
      this.mode === 'energy',
      this.energyStepIndex,
      this.energyFullCycle,
      focusCamera,
    );
  }

  private renderEnergyDock(): void {
    this.energyDock.innerHTML = '';

    const stepsRow = document.createElement('div');
    stepsRow.className = 'energy-steps-row';
    for (const step of ENERGY_FLOW_STEPS) {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `energy-step-pill${
        !this.energyFullCycle && this.energyStepIndex === step.index ? ' is-active' : ''
      }`;
      pill.textContent = step.shortLabel;
      pill.addEventListener('click', () => {
        this.energyFullCycle = false;
        this.energyStepIndex = step.index;
        this.applyEnergyState(true);
        this.renderEnergyDock();
      });
      stepsRow.appendChild(pill);
    }

    const fullPill = document.createElement('button');
    fullPill.type = 'button';
    fullPill.className = `energy-step-pill${this.energyFullCycle ? ' is-active' : ''}`;
    fullPill.textContent = 'Toàn chu trình';
    fullPill.addEventListener('click', () => {
      this.energyFullCycle = !this.energyFullCycle;
      this.applyEnergyState(true);
      this.renderEnergyDock();
    });
    stepsRow.appendChild(fullPill);

    this.energyDock.appendChild(stepsRow);

    const mainRow = document.createElement('div');
    mainRow.className = 'energy-main-row';

    const textCol = document.createElement('div');
    textCol.className = 'energy-text-col';
    if (this.energyFullCycle) {
      textCol.innerHTML = `
        <h3>Toàn bộ chuỗi truyền năng lượng và tuần hoàn vật chất</h3>
        <p>Ánh sáng mặt trời nuôi cây lúa quang hợp, năng lượng truyền qua 5 mũi tên màu cam (Cây lúa → Châu chấu → Ếch → Rắn → Đại bàng → Vi sinh vật), sau đó chất khoáng được trả về đất cho rễ lúa hấp thụ.</p>
      `;
    } else {
      const step = ENERGY_FLOW_STEPS[this.energyStepIndex];
      textCol.innerHTML = `
        <h3>${step.title}</h3>
        <p>${step.narration}</p>
      `;
    }
    mainRow.appendChild(textCol);

    const controls = document.createElement('div');
    controls.className = 'energy-controls';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'action-btn';
    prevBtn.textContent = 'Bước trước';
    prevBtn.addEventListener('click', () => {
      this.energyFullCycle = false;
      this.energyStepIndex =
        (this.energyStepIndex - 1 + ENERGY_FLOW_STEPS.length) % ENERGY_FLOW_STEPS.length;
      this.applyEnergyState(true);
      this.renderEnergyDock();
    });

    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'action-btn is-energy';
    playBtn.textContent = this.energyPlaying ? 'Tạm dừng' : 'Phát tiếp';
    playBtn.addEventListener('click', () => {
      this.energyPlaying = !this.energyPlaying;
      if (this.energyPlaying) {
        this.startEnergyTimer();
      } else {
        this.stopEnergyTimer();
      }
      this.renderEnergyDock();
    });

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'action-btn';
    nextBtn.textContent = 'Bước tiếp';
    nextBtn.addEventListener('click', () => {
      this.energyFullCycle = false;
      this.energyStepIndex = (this.energyStepIndex + 1) % ENERGY_FLOW_STEPS.length;
      this.applyEnergyState(true);
      this.renderEnergyDock();
    });

    controls.appendChild(prevBtn);
    controls.appendChild(playBtn);
    controls.appendChild(nextBtn);
    mainRow.appendChild(controls);

    this.energyDock.appendChild(mainRow);
  }

  // --- PRACTICE MODE ---
  private handlePracticeLinkClick(linkId: LinkId): void {
    const loc = findLinkLocation(this.practiceState, linkId);
    if (
      loc.zone === 'slot' &&
      this.practiceState.selectedLink !== null &&
      this.practiceState.selectedLink !== linkId
    ) {
      this.practiceState = placeOrSwapInSlot(this.practiceState, loc.index);
    } else {
      this.practiceState = selectLink(this.practiceState, linkId);
    }
    this.practiceHintText = null;
    this.scene.applyPracticeState(this.practiceState);
    this.renderPracticeDock();
  }

  private handlePracticeSlotClick(slotIndex: number): void {
    this.practiceState = placeOrSwapInSlot(this.practiceState, slotIndex);
    this.practiceHintText = null;
    this.scene.applyPracticeState(this.practiceState);
    this.renderPracticeDock();
  }

  private handlePracticeArrowClick(arrowIndex: number): void {
    this.practiceState = toggleArrow(this.practiceState, arrowIndex);
    this.practiceHintText = null;
    this.scene.applyPracticeState(this.practiceState);
    this.renderPracticeDock();
  }

  private renderPracticeDock(): void {
    this.practiceDock.innerHTML = '';

    const placedCount = this.practiceState.slots.filter((s) => s !== null).length;
    const arrowCount = this.practiceState.arrows.filter(Boolean).length;

    const headerRow = document.createElement('div');
    headerRow.className = 'practice-header-row';
    headerRow.innerHTML = `
      <p class="practice-instruction">
        Chọn 1 mắt xích trên bàn trước (hoặc bấm thẻ bên dưới), rồi bấm ô 1–6 trên sa bàn và đặt đủ 5 mũi tên màu cam.
      </p>
      <div class="practice-counters">
        <span class="counter-pill">Mắt xích: ${placedCount}/6</span>
        <span class="counter-pill">Mũi tên: ${arrowCount}/5</span>
      </div>
    `;
    this.practiceDock.appendChild(headerRow);

    // Interactive tray chips for remaining unplaced links
    const unplaced = this.practiceState.tray.filter((id): id is LinkId => id !== null);
    if (unplaced.length > 0) {
      const trayRow = document.createElement('div');
      trayRow.className = 'practice-board-row';
      const label = document.createElement('span');
      label.style.fontSize = '0.76rem';
      label.style.fontWeight = '700';
      label.textContent = 'Trên bàn:';
      trayRow.appendChild(label);

      for (const linkId of unplaced) {
        const link = getLinkById(linkId);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `tray-chip${this.practiceState.selectedLink === linkId ? ' is-selected' : ''}`;
        btn.textContent = link.displayName;
        btn.addEventListener('click', () => {
          this.practiceState = selectLink(this.practiceState, linkId);
          this.practiceHintText = null;
          this.scene.applyPracticeState(this.practiceState);
          this.renderPracticeDock();
        });
        trayRow.appendChild(btn);
      }
      this.practiceDock.appendChild(trayRow);
    }

    // 6 Slots + 5 Arrow toggles row
    const slotsRow = document.createElement('div');
    slotsRow.className = 'practice-board-row';
    for (let i = 0; i < FOOD_CHAIN_LINKS.length; i++) {
      const occupant = this.practiceState.slots[i];
      const slotBtn = document.createElement('button');
      slotBtn.type = 'button';
      const validationStatus = this.practiceState.lastValidation?.slotResults[i];
      const classes = ['slot-chip'];
      if (occupant) classes.push('is-filled');
      if (occupant && this.practiceState.selectedLink === occupant) classes.push('is-selected');
      if (validationStatus === 'correct') classes.push('is-correct');
      if (validationStatus === 'wrong') classes.push('is-wrong');

      slotBtn.className = classes.join(' ');
      slotBtn.textContent = occupant
        ? `${i + 1}. ${getLinkById(occupant).displayName}`
        : `Ô ${i + 1}`;
      slotBtn.title = occupant
        ? `Bấm để chọn/hoán đổi (hoặc nhấn đúp để trả về bàn)`
        : `Đặt mắt xích đang chọn vào ô ${i + 1}`;
      slotBtn.addEventListener('click', () => this.handlePracticeSlotClick(i));
      slotBtn.addEventListener('dblclick', () => {
        if (occupant) {
          this.practiceState = returnToTray(this.practiceState, occupant);
          this.scene.applyPracticeState(this.practiceState);
          this.renderPracticeDock();
        }
      });
      slotsRow.appendChild(slotBtn);

      if (i < 5) {
        const arrowBtn = document.createElement('button');
        arrowBtn.type = 'button';
        arrowBtn.className = `arrow-chip${this.practiceState.arrows[i] ? ' is-placed' : ''}`;
        arrowBtn.textContent = '→';
        arrowBtn.setAttribute('aria-label', `Mũi tên cam số ${i + 1}`);
        arrowBtn.addEventListener('click', () => this.handlePracticeArrowClick(i));
        slotsRow.appendChild(arrowBtn);
      }
    }
    this.practiceDock.appendChild(slotsRow);

    // Footer feedback + actions
    const footer = document.createElement('div');
    footer.className = 'practice-footer-row';

    const feedback = document.createElement('div');
    feedback.className = 'practice-feedback';
    if (this.practiceState.lastValidation) {
      feedback.textContent = this.practiceState.lastValidation.feedback;
      feedback.classList.add(
        this.practiceState.lastValidation.isComplete ? 'is-success' : 'is-error',
      );
    } else if (this.practiceHintText) {
      feedback.textContent = this.practiceHintText;
    } else if (this.practiceState.selectedLink) {
      feedback.textContent = `Đang chọn "${getLinkById(this.practiceState.selectedLink).displayName}". Hãy bấm vào ô số 1–6 trên sa bàn để đặt.`;
    } else {
      feedback.textContent =
        'Sắp xếp đúng thứ tự: Sinh vật sản xuất → Tiêu thụ bậc 1–4 → Vi sinh vật phân giải.';
    }
    footer.appendChild(feedback);

    const actions = document.createElement('div');
    actions.className = 'practice-actions';

    if (this.practiceState.lastValidation?.isComplete) {
      const watchFlowBtn = document.createElement('button');
      watchFlowBtn.type = 'button';
      watchFlowBtn.className = 'action-btn is-energy';
      watchFlowBtn.textContent = 'Xem truyền năng lượng →';
      watchFlowBtn.addEventListener('click', () => this.switchMode('energy'));
      actions.appendChild(watchFlowBtn);
    }

    const allArrowsBtn = document.createElement('button');
    allArrowsBtn.type = 'button';
    allArrowsBtn.className = 'action-btn';
    allArrowsBtn.textContent = 'Đặt cả 5 mũi tên';
    allArrowsBtn.addEventListener('click', () => {
      this.practiceState = placeAllArrows(this.practiceState);
      this.practiceHintText = null;
      this.scene.applyPracticeState(this.practiceState);
      this.renderPracticeDock();
    });

    const hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    hintBtn.className = 'action-btn';
    hintBtn.textContent = 'Gợi ý';
    hintBtn.addEventListener('click', () => {
      this.practiceHintText = getNextHint(this.practiceState);
      this.renderPracticeDock();
    });

    const shuffleBtn = document.createElement('button');
    shuffleBtn.type = 'button';
    shuffleBtn.className = 'action-btn';
    shuffleBtn.textContent = 'Xáo trộn lại';
    shuffleBtn.addEventListener('click', () => {
      this.practiceHintText = null;
      this.practiceState = shufflePractice();
      this.scene.applyPracticeState(this.practiceState);
      this.renderPracticeDock();
    });

    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'action-btn is-primary';
    checkBtn.textContent = 'Kiểm tra kết quả';
    checkBtn.addEventListener('click', () => {
      const validation = validatePractice(this.practiceState);
      this.practiceState = {
        ...this.practiceState,
        lastValidation: validation,
      };
      this.practiceHintText = null;
      this.scene.applyPracticeState(this.practiceState);
      this.renderPracticeDock();
    });

    actions.appendChild(allArrowsBtn);
    actions.appendChild(hintBtn);
    actions.appendChild(shuffleBtn);
    actions.appendChild(checkBtn);
    footer.appendChild(actions);

    this.practiceDock.appendChild(footer);
  }

  public dispose(): void {
    this.stopEnergyTimer();
    this.scene.dispose();
    this.hudEl.remove();
    this.hoverTooltip.remove();
  }
}
