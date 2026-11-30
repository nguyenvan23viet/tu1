import {
  BODY_CAMERA_VIEWS,
  BODY_ORGANS,
  COORDINATION_SCENARIOS,
  getBodyOrganById,
  type BodyOrganId,
  type CoordinationScenario,
} from './bodyData';
import {
  attachLabelToSocket,
  createAssemblyState,
  createRiddleState,
  findOrganSocket,
  getAssemblyHint,
  getCurrentRiddleOrgan,
  placeOrganInSocket,
  returnLabelToTray,
  returnOrganToTray,
  selectLabelCard,
  selectOrganPiece,
  submitRiddleAnswer,
  validateAssembly,
  type BodyAssemblyState,
  type RiddleState,
} from './bodyAssemblyState';
import { MODEL_SWITCHER_ITEMS, type UnifiedModelId } from '../modelTypes';
import { BodySceneManager, type BodyAppMode, type BodyHoverPayload } from './BodySceneManager';
import type { FrontWallMode } from './anatomyMuscles';

export class BodyUIController {
  private readonly root: HTMLElement;
  private readonly onSwitchModel: (model: UnifiedModelId) => void;
  private readonly scene: BodySceneManager;

  private mode: BodyAppMode = 'explore';
  private activeCameraView: (typeof BODY_CAMERA_VIEWS)[number]['id'] = 'front';
  private drawerOpen = false;
  private selectedOrganId: BodyOrganId | null = null;
  private explodePercent = 0;

  // Layer toggles
  private frontWallMode: FrontWallMode = 'translucent';
  private showSkeleton = true;
  private showLabels = false;
  private readonly hiddenOrgans = new Set<BodyOrganId>();

  // Assemble & Riddle state
  private assembleSubMode: 'free' | 'riddle' = 'free';
  private assemblyState: BodyAssemblyState = createAssemblyState();
  private riddleState: RiddleState = createRiddleState();
  private showReferenceGhost = false;
  private assemblyHintText: string | null = null;

  // Coordination scenario state
  private activeScenarioId: CoordinationScenario['id'] = 'oxygen_to_legs';
  private coordPlaying = true;

  private readonly hudEl: HTMLElement;
  private readonly viewButtons = new Map<string, HTMLButtonElement>();
  private readonly modeButtons = new Map<BodyAppMode, HTMLButtonElement>();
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
    this.root.classList.add('theme-anatomy-dark');

    this.hudEl = document.createElement('div');
    this.hudEl.className = 'hud-layer';

    this.hoverTooltip = document.createElement('div');
    this.hoverTooltip.className = 'hover-tooltip';
    this.hoverTooltip.hidden = true;

    this.drawerEl = document.createElement('aside');
    this.drawerEl.className = 'inspector-drawer pointer-auto';
    this.drawerEl.hidden = true;
    this.drawerEl.setAttribute('aria-label', 'Các cơ quan cơ thể người');

    this.drawerTitleEl = document.createElement('h2');
    this.drawerTitleEl.className = 'drawer-title';
    this.drawerBodyEl = document.createElement('div');
    this.drawerBodyEl.className = 'drawer-body';

    this.bottomDock = document.createElement('section');
    this.bottomDock.className = 'bottom-dock pointer-auto';

    this.exportBtn = document.createElement('button');

    this.scene = new BodySceneManager(canvasHost, {
      onOrganSelected: (oid) => this.handleOrganSelected(oid),
      onOrganPieceClick: (oid) => this.handleAssemblyOrganClick(oid),
      onSocketClick: (sid) => this.handleAssemblySocketClick(sid),
      onHoverChanged: (hover) => this.handleHover(hover),
    });

    this.scene.setLayerVisibility({
      frontWallMode: this.frontWallMode,
      showSkeleton: this.showSkeleton,
      showLabels: this.showLabels,
      hiddenOrgans: this.hiddenOrgans,
    });

    this.buildDOM();
    this.renderDrawer();
    this.renderBottomDock();
  }

  private buildDOM(): void {
    const topBar = document.createElement('header');
    topBar.className = 'top-bar';

    // Top-left dark-glass bar matching reference screenshot ("Mặt trước | Mặt sau | Mặt bên | Phối cảnh | ...")
    const viewCluster = document.createElement('div');
    viewCluster.className = 'preset-group pointer-auto';
    viewCluster.setAttribute('aria-label', 'Góc nhìn giải phẫu');

    for (const view of BODY_CAMERA_VIEWS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pill-btn${view.id === this.activeCameraView ? ' is-active' : ''}`;
      btn.textContent = view.label;
      btn.addEventListener('click', () => {
        this.activeCameraView = view.id;
        this.viewButtons.forEach((b, k) => b.classList.toggle('is-active', k === view.id));
        this.scene.setCameraView(view.id);
      });
      viewCluster.appendChild(btn);
      this.viewButtons.set(view.id, btn);
    }

    const mirrorHint = document.createElement('span');
    mirrorHint.className = 'anatomy-count-label';
    mirrorHint.textContent = '7 cơ quan • Trái bảng = Phải nhân vật';
    viewCluster.appendChild(mirrorHint);
    topBar.appendChild(viewCluster);

    // Top-right model switcher + GLB export
    const rightBar = document.createElement('div');
    rightBar.className = 'toolbar-actions pointer-auto';

    const brand = document.createElement('div');
    brand.className = 'brand-card pointer-auto';
    brand.innerHTML = `<span class="brand-badge">STEM 3D</span><h1 class="brand-title">Cơ thể người</h1>`;

    const modelSwitch = document.createElement('div');
    modelSwitch.className = 'model-switcher';
    modelSwitch.setAttribute('aria-label', 'Chọn mô hình STEM');

    for (const m of MODEL_SWITCHER_ITEMS) {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `model-pill${m.id === 'body' ? ' is-active' : ''}`;
      pill.textContent = m.label;
      if (m.id !== 'body') {
        pill.addEventListener('click', () => this.onSwitchModel(m.id));
      }
      modelSwitch.appendChild(pill);
    }
    brand.appendChild(modelSwitch);
    rightBar.appendChild(brand);

    this.exportBtn.type = 'button';
    this.exportBtn.className = 'action-btn';
    this.exportBtn.textContent = 'Xuất .GLB';
    this.exportBtn.addEventListener('click', () => void this.handleExportGLB());
    rightBar.appendChild(this.exportBtn);

    topBar.appendChild(rightBar);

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
      this.scene.selectOrgan(null, false);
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

  public switchMode(nextMode: BodyAppMode): void {
    this.mode = nextMode;
    this.hoverTooltip.hidden = true;
    this.scene.setMode(nextMode);

    if (nextMode !== 'explore') {
      this.drawerOpen = false;
      this.selectedOrganId = null;
      this.renderDrawer();
    }

    if (nextMode === 'assemble') {
      this.assemblyHintText = null;
      this.assemblyState = createAssemblyState();
      this.riddleState = createRiddleState();
      this.showReferenceGhost = false;
      this.scene.applyAssemblyState(this.assemblyState);
      this.scene.setCameraView('front');
    } else if (nextMode === 'coordinate') {
      this.coordPlaying = true;
      this.scene.setFrontWallMode('translucent');
      this.scene.setCoordinationScenario(true, this.activeScenarioId);
      this.scene.setCameraView('front');
    } else {
      this.scene.setExplodeFactor(this.explodePercent / 100);
      this.scene.setLayerVisibility({
        frontWallMode: this.frontWallMode,
        showSkeleton: this.showSkeleton,
        showLabels: this.showLabels,
        hiddenOrgans: this.hiddenOrgans,
      });
    }

    this.renderBottomDock();
  }

  private handleHover(hover: BodyHoverPayload | null): void {
    if (!hover) {
      this.hoverTooltip.hidden = true;
      return;
    }

    let text = '';
    if (this.mode === 'assemble') {
      if (hover.socketId) {
        const info = getBodyOrganById(hover.socketId);
        text = this.assemblyState.selectedOrgan
          ? `Gắn "${getBodyOrganById(this.assemblyState.selectedOrgan).name}" vào vị trí: ${info.locationDesc}`
          : this.assemblyState.selectedLabel
            ? `Gắn thẻ "${getBodyOrganById(this.assemblyState.selectedLabel).name}" vào vị trí: ${info.locationDesc}`
            : `Vị trí giải phẫu: ${info.locationDesc}`;
      } else if (hover.organId) {
        const info = getBodyOrganById(hover.organId);
        text = `Mảnh ghép: ${info.name} (bấm để chọn/đặt)`;
      }
    } else if (hover.organId) {
      const info = getBodyOrganById(hover.organId);
      text = `${info.order}. ${info.name} — ${info.locationDesc}`;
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

  private handleOrganSelected(organId: BodyOrganId): void {
    this.selectedOrganId = organId;
    this.drawerOpen = true;
    this.renderDrawer();
  }

  private handleAssemblyOrganClick(organId: BodyOrganId): void {
    if (this.assembleSubMode === 'riddle') {
      this.riddleState = { ...this.riddleState, selectedOrgan: organId };
      this.renderBottomDock();
      return;
    }

    const existingSocket = findOrganSocket(this.assemblyState.placedOrgans, organId);
    if (
      existingSocket &&
      this.assemblyState.selectedOrgan !== null &&
      this.assemblyState.selectedOrgan !== organId
    ) {
      this.assemblyState = placeOrganInSocket(this.assemblyState, existingSocket);
    } else {
      this.assemblyState = selectOrganPiece(this.assemblyState, organId);
    }
    this.assemblyHintText = null;
    this.scene.applyAssemblyState(this.assemblyState);
    this.renderBottomDock();
  }

  private handleAssemblySocketClick(socketId: BodyOrganId): void {
    if (this.assembleSubMode === 'riddle') {
      this.riddleState = { ...this.riddleState, selectedSocket: socketId };
      this.renderBottomDock();
      return;
    }

    if (this.assemblyState.selectedLabel) {
      this.assemblyState = attachLabelToSocket(this.assemblyState, socketId);
    } else {
      this.assemblyState = placeOrganInSocket(this.assemblyState, socketId);
    }
    this.assemblyHintText = null;
    this.scene.applyAssemblyState(this.assemblyState);
    this.renderBottomDock();
  }

  private renderDrawer(): void {
    this.drawerEl.hidden = !this.drawerOpen || this.mode !== 'explore';
    if (this.drawerEl.hidden) return;

    this.drawerBodyEl.innerHTML = '';

    if (this.selectedOrganId) {
      const organ = getBodyOrganById(this.selectedOrganId);
      this.drawerTitleEl.textContent = `Cơ quan ${organ.order}/7`;

      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'pill-btn';
      backBtn.style.marginBottom = '8px';
      backBtn.style.paddingLeft = '0';
      backBtn.textContent = '← Xem tất cả 7 cơ quan';
      backBtn.addEventListener('click', () => {
        this.selectedOrganId = null;
        this.scene.selectOrgan(null, false);
        this.renderDrawer();
      });
      this.drawerBodyEl.appendChild(backBtn);

      const meta = document.createElement('div');
      meta.className = 'part-detail-meta';
      meta.innerHTML = `
        <span class="role-chip">${organ.systemGroup}</span>
        <span class="stt-chip">Mảnh ${organ.order}/7</span>
      `;
      this.drawerBodyEl.appendChild(meta);

      const h3 = document.createElement('h3');
      h3.className = 'detail-heading';
      h3.textContent = organ.name;
      this.drawerBodyEl.appendChild(h3);

      const locBlock = document.createElement('div');
      locBlock.className = 'detail-block';
      locBlock.innerHTML = `
        <span class="detail-block-label">Vị trí trên cơ thể</span>
        <p>${organ.locationDesc}</p>
      `;
      this.drawerBodyEl.appendChild(locBlock);

      const fnBlock = document.createElement('div');
      fnBlock.className = 'detail-block';
      fnBlock.innerHTML = `
        <span class="detail-block-label">Chức năng chính</span>
        <p>${organ.functionDesc}</p>
      `;
      this.drawerBodyEl.appendChild(fnBlock);

      const nav = document.createElement('div');
      nav.className = 'detail-nav';
      const idx = BODY_ORGANS.findIndex((o) => o.id === organ.id);

      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'action-btn';
      prevBtn.textContent = '← Cơ quan trước';
      prevBtn.addEventListener('click', () => {
        const next = BODY_ORGANS[(idx - 1 + BODY_ORGANS.length) % BODY_ORGANS.length];
        this.selectedOrganId = next.id;
        this.scene.selectOrgan(next.id, true);
        this.renderDrawer();
      });

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'action-btn is-primary';
      nextBtn.textContent = 'Cơ quan tiếp →';
      nextBtn.addEventListener('click', () => {
        const next = BODY_ORGANS[(idx + 1) % BODY_ORGANS.length];
        this.selectedOrganId = next.id;
        this.scene.selectOrgan(next.id, true);
        this.renderDrawer();
      });

      nav.appendChild(prevBtn);
      nav.appendChild(nextBtn);
      this.drawerBodyEl.appendChild(nav);
      return;
    }

    this.drawerTitleEl.textContent = 'Các cơ quan & Lớp hiển thị';

    // Layer visibility toggles
    const layersBox = document.createElement('div');
    layersBox.className = 'detail-block';
    layersBox.innerHTML = `<span class="detail-block-label">Bật / tắt lớp giải phẫu</span>`;
    const layerRow = document.createElement('div');
    layerRow.style.display = 'flex';
    layerRow.style.flexWrap = 'wrap';
    layerRow.style.gap = '6px';

    const makeToggle = (label: string, active: boolean, onClick: () => void) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `tray-chip${active ? ' is-selected' : ''}`;
      b.textContent = label;
      b.addEventListener('click', onClick);
      return b;
    };

    layerRow.appendChild(
      makeToggle('Cơ ngực/bụng: Trong suốt', this.frontWallMode === 'translucent', () => {
        this.frontWallMode = 'translucent';
        this.applyLayers();
        this.renderDrawer();
        this.renderBottomDock();
      }),
    );
    layerRow.appendChild(
      makeToggle('Đầy đủ', this.frontWallMode === 'solid', () => {
        this.frontWallMode = 'solid';
        this.applyLayers();
        this.renderDrawer();
        this.renderBottomDock();
      }),
    );
    layerRow.appendChild(
      makeToggle('Ẩn cơ trước', this.frontWallMode === 'hidden', () => {
        this.frontWallMode = 'hidden';
        this.applyLayers();
        this.renderDrawer();
        this.renderBottomDock();
      }),
    );
    layerRow.appendChild(
      makeToggle('Khung xương', this.showSkeleton, () => {
        this.showSkeleton = !this.showSkeleton;
        this.applyLayers();
        this.renderDrawer();
      }),
    );
    layerRow.appendChild(
      makeToggle('7 thẻ tên rời', this.showLabels, () => {
        this.showLabels = !this.showLabels;
        this.applyLayers();
        this.renderDrawer();
        this.renderBottomDock();
      }),
    );
    layersBox.appendChild(layerRow);
    this.drawerBodyEl.appendChild(layersBox);

    const list = document.createElement('div');
    list.className = 'parts-list';
    for (const organ of BODY_ORGANS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'part-list-item';
      btn.innerHTML = `
        <span class="part-num">${organ.order}</span>
        <span class="part-item-text">
          <span class="part-item-name">${organ.name}</span>
          <span class="part-item-role">${organ.locationDesc}</span>
        </span>
      `;
      btn.addEventListener('click', () => {
        this.selectedOrganId = organ.id;
        this.scene.selectOrgan(organ.id, true);
        this.renderDrawer();
      });
      list.appendChild(btn);
    }
    this.drawerBodyEl.appendChild(list);
  }

  private applyLayers(): void {
    this.scene.setLayerVisibility({
      frontWallMode: this.frontWallMode,
      showSkeleton: this.showSkeleton,
      showLabels: this.showLabels,
      hiddenOrgans: this.hiddenOrgans,
    });
  }

  private renderBottomDock(): void {
    this.bottomDock.innerHTML = '';

    // Mode tabs strip inside bottom-center dark-glass dock
    const modeRow = document.createElement('div');
    modeRow.className = 'anatomy-mode-row';
    const modeDefs: { mode: BodyAppMode; label: string }[] = [
      { mode: 'explore', label: 'Khám phá' },
      { mode: 'assemble', label: 'Tháo – Ghép & Câu đố' },
      { mode: 'coordinate', label: 'Phối hợp cơ quan' },
    ];
    for (const def of modeDefs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mode-tab${def.mode === this.mode ? ' is-active' : ''}`;
      btn.textContent = def.label;
      btn.addEventListener('click', () => this.switchMode(def.mode));
      modeRow.appendChild(btn);
      this.modeButtons.set(def.mode, btn);
    }
    this.bottomDock.appendChild(modeRow);

    if (this.mode === 'explore') {
      // Compact dark-glass bottom bar matching reference screenshot while leaving feet visible
      const bar = document.createElement('div');
      bar.className = 'anatomy-explore-bar';

      const organsBtn = document.createElement('button');
      organsBtn.type = 'button';
      organsBtn.className = `action-btn${this.drawerOpen ? ' is-primary' : ''}`;
      organsBtn.textContent = 'Các cơ quan';
      organsBtn.addEventListener('click', () => {
        this.drawerOpen = !this.drawerOpen;
        this.renderDrawer();
        this.renderBottomDock();
      });

      const muscleModeBtn = document.createElement('button');
      muscleModeBtn.type = 'button';
      muscleModeBtn.className = `action-btn${this.frontWallMode === 'solid' ? ' is-primary' : ''}`;
      const modeLabel =
        this.frontWallMode === 'translucent'
          ? 'Cơ trước: Trong suốt'
          : this.frontWallMode === 'solid'
            ? 'Cơ trước: Đầy đủ'
            : 'Cơ trước: Đang ẩn';
      muscleModeBtn.textContent = modeLabel;
      muscleModeBtn.title = 'Chuyển đổi lớp cơ ngực & cơ bụng 6 múi (Trong suốt / Đầy đủ / Ẩn)';
      muscleModeBtn.addEventListener('click', () => {
        this.frontWallMode =
          this.frontWallMode === 'translucent'
            ? 'solid'
            : this.frontWallMode === 'solid'
              ? 'hidden'
              : 'translucent';
        this.applyLayers();
        this.renderDrawer();
        this.renderBottomDock();
      });

      const sliderWrap = document.createElement('div');
      sliderWrap.className = 'explode-slider-wrap';

      const sliderTop = document.createElement('div');
      sliderTop.className = 'explode-slider-labels';
      const labelSpan = document.createElement('span');
      labelSpan.textContent = 'Tách cấu trúc...';
      const pctSpan = document.createElement('strong');
      pctSpan.textContent = `${this.explodePercent}%`;
      sliderTop.appendChild(labelSpan);
      sliderTop.appendChild(pctSpan);

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = '0';
      slider.max = '100';
      slider.value = String(this.explodePercent);
      slider.className = 'journey-slider';
      slider.setAttribute('aria-label', 'Tách các cấu trúc ra xa nhau');
      slider.addEventListener('input', () => {
        this.explodePercent = Number(slider.value);
        pctSpan.textContent = `${this.explodePercent}%`;
        this.scene.setExplodeFactor(this.explodePercent / 100);
      });

      sliderWrap.appendChild(sliderTop);
      sliderWrap.appendChild(slider);

      const labelsBtn = document.createElement('button');
      labelsBtn.type = 'button';
      labelsBtn.className = `action-btn${this.showLabels ? ' is-primary' : ''}`;
      labelsBtn.textContent = this.showLabels ? 'Đang hiện thẻ tên' : 'Hiện 7 thẻ tên';
      labelsBtn.addEventListener('click', () => {
        this.showLabels = !this.showLabels;
        this.applyLayers();
        this.renderDrawer();
        this.renderBottomDock();
      });

      bar.appendChild(organsBtn);
      bar.appendChild(muscleModeBtn);
      bar.appendChild(sliderWrap);
      bar.appendChild(labelsBtn);
      this.bottomDock.appendChild(bar);
      return;
    }

    if (this.mode === 'coordinate') {
      const stepsRow = document.createElement('div');
      stepsRow.className = 'energy-steps-row';
      for (const sc of COORDINATION_SCENARIOS) {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = `energy-step-pill${this.activeScenarioId === sc.id ? ' is-active' : ''}`;
        pill.textContent = sc.shortLabel;
        pill.addEventListener('click', () => {
          this.activeScenarioId = sc.id;
          this.coordPlaying = true;
          this.scene.setCoordinationScenario(true, sc.id);
          this.renderBottomDock();
        });
        stepsRow.appendChild(pill);
      }
      this.bottomDock.appendChild(stepsRow);

      const scenario =
        COORDINATION_SCENARIOS.find((s) => s.id === this.activeScenarioId) ??
        COORDINATION_SCENARIOS[0];

      const mainRow = document.createElement('div');
      mainRow.className = 'energy-main-row';
      const textCol = document.createElement('div');
      textCol.className = 'energy-text-col';
      textCol.innerHTML = `
        <h3>${scenario.question}</h3>
        <p>${scenario.answerExplanation}</p>
      `;
      mainRow.appendChild(textCol);

      const controls = document.createElement('div');
      controls.className = 'energy-controls';
      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'action-btn is-energy';
      toggleBtn.textContent = this.coordPlaying ? 'Tạm dừng luồng' : 'Chạy mô phỏng';
      toggleBtn.addEventListener('click', () => {
        this.coordPlaying = !this.coordPlaying;
        this.scene.setCoordinationScenario(this.coordPlaying, this.activeScenarioId);
        this.renderBottomDock();
      });
      controls.appendChild(toggleBtn);
      mainRow.appendChild(controls);

      this.bottomDock.appendChild(mainRow);
      return;
    }

    // --- THÁO – GHÉP & CÂU ĐỐ ---
    const subRow = document.createElement('div');
    subRow.className = 'practice-header-row';

    const subTabs = document.createElement('div');
    subTabs.className = 'drawer-subtabs';
    subTabs.style.marginBottom = '0';

    const freeBtn = document.createElement('button');
    freeBtn.type = 'button';
    freeBtn.className = `pill-btn${this.assembleSubMode === 'free' ? ' is-subactive' : ''}`;
    freeBtn.textContent = 'Tự do tháo – ghép (7 mảnh & thẻ tên)';
    freeBtn.addEventListener('click', () => {
      this.assembleSubMode = 'free';
      this.scene.applyAssemblyState(this.assemblyState);
      this.renderBottomDock();
    });

    const riddleBtn = document.createElement('button');
    riddleBtn.type = 'button';
    riddleBtn.className = `pill-btn${this.assembleSubMode === 'riddle' ? ' is-subactive' : ''}`;
    riddleBtn.textContent = `Trả lời câu đố (${this.riddleState.solvedCount}/7)`;
    riddleBtn.addEventListener('click', () => {
      this.assembleSubMode = 'riddle';
      this.renderBottomDock();
    });

    subTabs.appendChild(freeBtn);
    subTabs.appendChild(riddleBtn);
    subRow.appendChild(subTabs);

    const ghostBtn = document.createElement('button');
    ghostBtn.type = 'button';
    ghostBtn.className = `action-btn${this.showReferenceGhost ? ' is-primary' : ''}`;
    ghostBtn.textContent = this.showReferenceGhost
      ? 'Đang đối chiếu hình mẫu'
      : 'Đối chiếu hình mẫu';
    ghostBtn.addEventListener('click', () => {
      this.showReferenceGhost = !this.showReferenceGhost;
      this.scene.setReferenceGhost(this.showReferenceGhost);
      this.renderBottomDock();
    });
    subRow.appendChild(ghostBtn);
    this.bottomDock.appendChild(subRow);

    if (this.assembleSubMode === 'riddle') {
      const targetId = getCurrentRiddleOrgan(this.riddleState);
      if (!targetId) {
        const doneBox = document.createElement('div');
        doneBox.className = 'practice-feedback is-success';
        doneBox.style.marginTop = '8px';
        doneBox.textContent =
          'Xuất sắc! Bạn đã giải đúng cả 7/7 câu đố cơ quan, vị trí và thẻ tên.';
        this.bottomDock.appendChild(doneBox);

        const restartBtn = document.createElement('button');
        restartBtn.type = 'button';
        restartBtn.className = 'action-btn is-primary';
        restartBtn.style.marginTop = '8px';
        restartBtn.textContent = 'Chơi lại bộ câu đố';
        restartBtn.addEventListener('click', () => {
          this.riddleState = createRiddleState();
          this.renderBottomDock();
        });
        this.bottomDock.appendChild(restartBtn);
        return;
      }

      const organ = getBodyOrganById(targetId);
      const qTitle = document.createElement('div');
      qTitle.className = 'riddle-question-box';
      qTitle.textContent = `Câu đố ${this.riddleState.currentIndex + 1}/7: “${organ.riddleQuestion}”`;
      this.bottomDock.appendChild(qTitle);

      // Step 1: pick organ piece
      const row1 = document.createElement('div');
      row1.className = 'practice-board-row';
      row1.innerHTML = `<span class="row-mini-label">1. Mảnh cơ quan:</span>`;
      for (const o of BODY_ORGANS) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `tray-chip${this.riddleState.selectedOrgan === o.id ? ' is-selected' : ''}`;
        b.textContent = o.name;
        b.addEventListener('click', () => {
          this.riddleState = { ...this.riddleState, selectedOrgan: o.id };
          this.renderBottomDock();
        });
        row1.appendChild(b);
      }
      this.bottomDock.appendChild(row1);

      // Step 2: pick location on body (or click socket in 3D)
      const row2 = document.createElement('div');
      row2.className = 'practice-board-row';
      row2.innerHTML = `<span class="row-mini-label">2. Vị trí trên bảng:</span>`;
      for (const o of BODY_ORGANS) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `slot-chip${this.riddleState.selectedSocket === o.id ? ' is-selected' : ''}`;
        b.textContent = o.locationDesc;
        b.addEventListener('click', () => {
          this.riddleState = { ...this.riddleState, selectedSocket: o.id };
          this.renderBottomDock();
        });
        row2.appendChild(b);
      }
      this.bottomDock.appendChild(row2);

      // Step 3: pick name card
      const row3 = document.createElement('div');
      row3.className = 'practice-board-row';
      row3.innerHTML = `<span class="row-mini-label">3. Thẻ tên:</span>`;
      for (const o of BODY_ORGANS) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `tray-chip${this.riddleState.selectedLabel === o.id ? ' is-selected' : ''}`;
        b.textContent = o.name;
        b.addEventListener('click', () => {
          this.riddleState = { ...this.riddleState, selectedLabel: o.id };
          this.renderBottomDock();
        });
        row3.appendChild(b);
      }
      this.bottomDock.appendChild(row3);

      const footer = document.createElement('div');
      footer.className = 'practice-footer-row';

      const fb = document.createElement('div');
      fb.className = 'practice-feedback';
      if (this.riddleState.lastFeedback) {
        fb.textContent = this.riddleState.lastFeedback.text;
        fb.classList.add(this.riddleState.lastFeedback.ok ? 'is-success' : 'is-error');
      } else {
        fb.textContent =
          'Chọn mảnh cơ quan, bấm vào vị trí tương ứng trên cơ thể (hoặc nút vị trí), và chọn thẻ tên.';
      }
      footer.appendChild(fb);

      const submitBtn = document.createElement('button');
      submitBtn.type = 'button';
      submitBtn.className = 'action-btn is-primary';
      submitBtn.textContent = 'Kiểm tra câu đố';
      submitBtn.addEventListener('click', () => {
        this.riddleState = submitRiddleAnswer(
          this.riddleState,
          this.riddleState.selectedOrgan,
          this.riddleState.selectedSocket,
          this.riddleState.selectedLabel,
        );
        this.renderBottomDock();
      });
      footer.appendChild(submitBtn);
      this.bottomDock.appendChild(footer);
      return;
    }

    // --- FREE THÁO – GHÉP MODE ---
    if (this.assemblyState.organTray.length > 0) {
      const organRow = document.createElement('div');
      organRow.className = 'practice-board-row';
      organRow.innerHTML = `<span class="row-mini-label">Mảnh rời (${this.assemblyState.organTray.length}/7):</span>`;
      for (const oid of this.assemblyState.organTray) {
        const info = getBodyOrganById(oid);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `tray-chip${this.assemblyState.selectedOrgan === oid ? ' is-selected' : ''}`;
        btn.textContent = info.name;
        btn.addEventListener('click', () => {
          this.assemblyState = selectOrganPiece(this.assemblyState, oid);
          this.assemblyHintText = null;
          this.scene.applyAssemblyState(this.assemblyState);
          this.renderBottomDock();
        });
        organRow.appendChild(btn);
      }
      this.bottomDock.appendChild(organRow);
    }

    if (this.assemblyState.labelTray.length > 0) {
      const labelRow = document.createElement('div');
      labelRow.className = 'practice-board-row';
      labelRow.innerHTML = `<span class="row-mini-label">Thẻ tên rời (${this.assemblyState.labelTray.length}/7):</span>`;
      for (const lid of this.assemblyState.labelTray) {
        const info = getBodyOrganById(lid);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `tray-chip${this.assemblyState.selectedLabel === lid ? ' is-selected' : ''}`;
        btn.textContent = `Thẻ: ${info.name}`;
        btn.addEventListener('click', () => {
          this.assemblyState = selectLabelCard(this.assemblyState, lid);
          this.assemblyHintText = null;
          this.scene.applyAssemblyState(this.assemblyState);
          this.renderBottomDock();
        });
        labelRow.appendChild(btn);
      }
      this.bottomDock.appendChild(labelRow);
    }

    // 7 anatomical sockets on body
    const socketsRow = document.createElement('div');
    socketsRow.className = 'practice-board-row';
    socketsRow.innerHTML = `<span class="row-mini-label">Vị trí trên người:</span>`;
    for (const o of BODY_ORGANS) {
      const placed = this.assemblyState.placedOrgans[o.id];
      const lbl = this.assemblyState.attachedLabels[o.id];
      const organRes = this.assemblyState.lastValidation?.organResults[o.id];

      const classes = ['slot-chip'];
      if (placed) classes.push('is-filled');
      if (placed && this.assemblyState.selectedOrgan === placed) classes.push('is-selected');
      if (organRes === 'correct') classes.push('is-correct');
      if (organRes === 'wrong') classes.push('is-wrong');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = classes.join(' ');
      const shortLoc = o.locationDesc.split(',')[0];
      btn.textContent = `${placed ? getBodyOrganById(placed).name : shortLoc}${
        lbl ? ` [${getBodyOrganById(lbl).name}]` : ''
      }`;
      btn.title = `${o.locationDesc} (bấm để đặt/đổi; nhấn đúp để tháo mảnh)`;
      btn.addEventListener('click', () => this.handleAssemblySocketClick(o.id));
      btn.addEventListener('dblclick', () => {
        if (placed) {
          this.assemblyState = returnOrganToTray(this.assemblyState, placed);
        }
        if (lbl) {
          this.assemblyState = returnLabelToTray(this.assemblyState, lbl);
        }
        this.scene.applyAssemblyState(this.assemblyState);
        this.renderBottomDock();
      });
      socketsRow.appendChild(btn);
    }
    this.bottomDock.appendChild(socketsRow);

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
      fb.textContent = `Đang cầm mảnh "${getBodyOrganById(this.assemblyState.selectedOrgan).name}". Hãy bấm vào vị trí đúng trên cơ thể.`;
    } else if (this.assemblyState.selectedLabel) {
      fb.textContent = `Đang cầm thẻ tên "${getBodyOrganById(this.assemblyState.selectedLabel).name}". Hãy bấm vào cơ quan tương ứng trên cơ thể.`;
    } else {
      fb.textContent =
        'Chọn mảnh cơ quan hoặc thẻ tên rồi bấm vào vòng dán gai trên cơ thể (nhấn đúp để tháo ra).';
    }
    footer.appendChild(fb);

    const actions = document.createElement('div');
    actions.className = 'practice-actions';

    const hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    hintBtn.className = 'action-btn';
    hintBtn.textContent = 'Gợi ý';
    hintBtn.addEventListener('click', () => {
      this.assemblyHintText = getAssemblyHint(this.assemblyState);
      this.renderBottomDock();
    });

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'action-btn';
    resetBtn.textContent = 'Tháo hết lại';
    resetBtn.addEventListener('click', () => {
      this.assemblyHintText = null;
      this.assemblyState = createAssemblyState();
      this.scene.applyAssemblyState(this.assemblyState);
      this.renderBottomDock();
    });

    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'action-btn is-primary';
    checkBtn.textContent = 'Kiểm tra kết quả';
    checkBtn.addEventListener('click', () => {
      this.assemblyState = {
        ...this.assemblyState,
        lastValidation: validateAssembly(this.assemblyState),
      };
      this.assemblyHintText = null;
      this.scene.applyAssemblyState(this.assemblyState);
      this.renderBottomDock();
    });

    actions.appendChild(hintBtn);
    actions.appendChild(resetBtn);
    actions.appendChild(checkBtn);
    footer.appendChild(actions);

    this.bottomDock.appendChild(footer);
  }

  public dispose(): void {
    this.root.classList.remove('theme-anatomy-dark');
    this.scene.dispose();
    this.hudEl.remove();
    this.hoverTooltip.remove();
  }
}
