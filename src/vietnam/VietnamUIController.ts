import { MODEL_SWITCHER_ITEMS, type UnifiedModelId } from '../modelTypes';
import {
  VIETNAM_CAMERA_PRESETS,
  VIETNAM_PROVINCES,
  VIETNAM_QUIZ_QUESTIONS,
  VIETNAM_REGIONS,
  getProvincesByRegion,
  getVietnamProvinceById,
  getVietnamRegionById,
  searchVietnamProvinces,
  type VietnamRegionId,
} from './vietnamData';
import {
  VietnamSceneManager,
  type VietnamAppMode,
  type VietnamHoverPayload,
} from './VietnamSceneManager';
import {
  autoCompleteAssembly,
  createVietnamAssemblyState,
  createVietnamQuizState,
  nextVietnamQuizQuestion,
  placeProvinceOnSocket,
  removeProvinceToTray,
  requestAssemblyHint,
  resetVietnamQuiz,
  selectTrayProvince,
  shuffleAssemblyTray,
  submitVietnamQuizAnswer,
  type VietnamAssemblyState,
  type VietnamQuizState,
} from './vietnamState';

export class VietnamUIController {
  private readonly root: HTMLElement;
  private readonly onSwitchModel: (model: UnifiedModelId) => void;
  private readonly scene: VietnamSceneManager;

  private mode: VietnamAppMode = 'explore';
  private activePresetId = 'overview';
  private activeRegionFilter: VietnamRegionId | 'all' = 'all';
  private selectedProvinceId: string | null = null;
  private labelsVisible = true;
  private socketHintsVisible = false;

  private drawerOpen = false;
  private drawerRegionFilter: VietnamRegionId | 'all' = 'all';
  private searchQuery = '';

  private assemblyState: VietnamAssemblyState = createVietnamAssemblyState('tay-nguyen');
  private quizState: VietnamQuizState = createVietnamQuizState();
  private showQuizHint = false;

  private readonly hudEl: HTMLElement;
  private readonly modeButtons = new Map<VietnamAppMode, HTMLButtonElement>();
  private readonly labelsToggleBtn: HTMLButtonElement;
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
    this.drawerEl.setAttribute('aria-label', 'Tra cứu 63 tỉnh thành & Quần đảo Việt Nam');

    this.drawerTitleEl = document.createElement('h2');
    this.drawerTitleEl.className = 'drawer-title';
    this.drawerBodyEl = document.createElement('div');
    this.drawerBodyEl.className = 'drawer-body';

    this.bottomDock = document.createElement('section');
    this.bottomDock.className = 'bottom-dock pointer-auto';

    this.labelsToggleBtn = document.createElement('button');
    this.drawerToggleBtn = document.createElement('button');
    this.exportBtn = document.createElement('button');

    this.scene = new VietnamSceneManager(canvasHost, {
      onProvinceSelected: (id) => this.handleProvinceSelected(id),
      onAssemblePieceClicked: (id) => this.handleAssemblePieceClicked(id),
      onAssembleSocketClicked: (id) => this.handleAssembleSocketClicked(id),
      onQuizProvinceClicked: (id) => this.handleQuizAnswer(id),
      onHoverChanged: (hover) => this.handleHover(hover),
    });

    this.buildDOM();
    this.renderDrawer();
    this.renderBottomDock();
  }

  private buildDOM(): void {
    const topBar = document.createElement('header');
    topBar.className = 'top-bar';

    const brand = document.createElement('div');
    brand.className = 'brand-card pointer-auto';
    brand.innerHTML = `<span class="brand-badge">STEM 3D</span><h1 class="brand-title">Bản đồ VN</h1>`;

    const modelSwitch = document.createElement('div');
    modelSwitch.className = 'model-switcher';
    modelSwitch.setAttribute('aria-label', 'Chọn mô hình STEM');

    for (const item of MODEL_SWITCHER_ITEMS) {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `model-pill${item.id === 'vietnam-map' ? ' is-active' : ''}`;
      pill.textContent = item.label;
      if (item.id !== 'vietnam-map') {
        pill.addEventListener('click', () => this.onSwitchModel(item.id));
      }
      modelSwitch.appendChild(pill);
    }
    brand.appendChild(modelSwitch);

    const modeTabs = document.createElement('nav');
    modeTabs.className = 'mode-tabs pointer-auto';
    modeTabs.setAttribute('aria-label', 'Chế độ Bản đồ Việt Nam 3D');

    const modes: Array<{ id: VietnamAppMode; label: string }> = [
      { id: 'explore', label: 'Khám phá 63 tỉnh' },
      { id: 'assemble', label: 'Lắp ghép bản đồ' },
      { id: 'quiz', label: 'Đố vui Địa lý' },
    ];
    for (const m of modes) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mode-tab${m.id === this.mode ? ' is-active' : ''}`;
      btn.textContent = m.label;
      btn.addEventListener('click', () => this.switchMode(m.id));
      modeTabs.appendChild(btn);
      this.modeButtons.set(m.id, btn);
    }

    const actions = document.createElement('div');
    actions.className = 'toolbar-actions pointer-auto';

    this.labelsToggleBtn.type = 'button';
    this.labelsToggleBtn.className = 'action-btn is-primary';
    this.labelsToggleBtn.textContent = 'Tên tỉnh';
    this.labelsToggleBtn.setAttribute('aria-pressed', 'true');
    this.labelsToggleBtn.addEventListener('click', () => {
      this.labelsVisible = !this.labelsVisible;
      this.labelsToggleBtn.classList.toggle('is-primary', this.labelsVisible);
      this.labelsToggleBtn.setAttribute('aria-pressed', String(this.labelsVisible));
      this.scene.setLabelsVisible(this.labelsVisible);
    });

    this.drawerToggleBtn.type = 'button';
    this.drawerToggleBtn.className = 'action-btn';
    this.drawerToggleBtn.textContent = 'Tra cứu & Chi tiết';
    this.drawerToggleBtn.addEventListener('click', () => this.setDrawerOpen(!this.drawerOpen));

    this.exportBtn.type = 'button';
    this.exportBtn.className = 'action-btn';
    this.exportBtn.textContent = 'Xuất .glb';
    this.exportBtn.addEventListener('click', () => {
      this.exportBtn.disabled = true;
      this.exportBtn.textContent = 'Đang xuất...';
      void this.scene.exportGLB().finally(() => {
        this.exportBtn.disabled = false;
        this.exportBtn.textContent = 'Xuất .glb';
      });
    });

    actions.append(this.labelsToggleBtn, this.drawerToggleBtn, this.exportBtn);
    topBar.append(brand, modeTabs, actions);

    const drawerHeader = document.createElement('div');
    drawerHeader.className = 'drawer-header';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'drawer-close';
    closeBtn.setAttribute('aria-label', 'Đóng bảng tra cứu');
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => this.setDrawerOpen(false));
    drawerHeader.append(this.drawerTitleEl, closeBtn);
    this.drawerEl.append(drawerHeader, this.drawerBodyEl);

    const middle = document.createElement('div');
    middle.className = 'hud-middle';
    middle.appendChild(this.drawerEl);

    const bottom = document.createElement('div');
    bottom.className = 'hud-bottom';
    bottom.appendChild(this.bottomDock);

    this.hudEl.append(topBar, middle, bottom);
    this.root.append(this.hudEl, this.hoverTooltip);
  }

  private switchMode(nextMode: VietnamAppMode): void {
    this.mode = nextMode;
    for (const [id, btn] of this.modeButtons.entries()) {
      btn.classList.toggle('is-active', id === nextMode);
    }

    this.scene.setMode(nextMode);

    if (nextMode === 'assemble') {
      this.assemblyState = createVietnamAssemblyState(this.assemblyState.scope);
      this.scene.syncAssemblyState(this.assemblyState, false);
      this.focusScopeCamera(this.assemblyState.scope);
    } else if (nextMode === 'quiz') {
      this.quizState = resetVietnamQuiz();
      this.showQuizHint = false;
      this.scene.setCameraPreset('overview');
    } else {
      this.scene.focusRegion(this.activeRegionFilter === 'all' ? null : this.activeRegionFilter);
      this.scene.selectProvince(this.selectedProvinceId, false);
    }

    this.renderBottomDock();
  }

  private focusScopeCamera(scope: VietnamRegionId | 'all'): void {
    if (scope === 'all') {
      this.scene.setCameraPreset('overview');
      return;
    }
    const reg = getVietnamRegionById(scope);
    // Pull back and slightly shift target down so flanking 3D wood staging racks & target sockets sit clear above bottom dock
    this.scene.tweenToPose({
      position: {
        x: reg.camera.position.x * 0.25,
        y: reg.camera.position.y * 0.55 - 1.1,
        z: Math.max(reg.camera.position.z + 10.5, 22.0),
      },
      target: { x: 0, y: reg.camera.target.y * 0.5 - 1.1, z: 0 },
    });
  }

  private setDrawerOpen(open: boolean): void {
    this.drawerOpen = open;
    this.drawerEl.hidden = !open;
    this.drawerToggleBtn.classList.toggle('is-primary', open);
    if (open) {
      this.renderDrawer();
    }
  }

  private handleProvinceSelected(id: string): void {
    this.selectedProvinceId = id;
    this.scene.selectProvince(id, true);
    this.setDrawerOpen(true);
    this.renderBottomDock();
  }

  private handleAssemblePieceClicked(id: string): void {
    if (this.assemblyState.placedIds.includes(id)) {
      this.assemblyState = removeProvinceToTray(this.assemblyState, id);
    } else if (this.assemblyState.trayOrder.includes(id)) {
      this.assemblyState = selectTrayProvince(this.assemblyState, id);
    }
    this.scene.syncAssemblyState(this.assemblyState, false);
    this.renderBottomDock();
  }

  private handleAssembleSocketClicked(socketId: string): void {
    this.assemblyState = placeProvinceOnSocket(this.assemblyState, socketId);
    this.scene.syncAssemblyState(this.assemblyState, false);
    this.renderBottomDock();
  }

  private handleQuizAnswer(id: string): void {
    this.quizState = submitVietnamQuizAnswer(this.quizState, id, VIETNAM_QUIZ_QUESTIONS);
    this.scene.selectProvince(id, false);
    this.renderBottomDock();
  }

  private handleHover(hover: VietnamHoverPayload | null): void {
    if (!hover) {
      this.hoverTooltip.hidden = true;
      return;
    }

    if (hover.socketId) {
      const info = getVietnamProvinceById(hover.socketId);
      const selected = this.assemblyState.selectedProvinceId;
      this.hoverTooltip.textContent = selected
        ? `Ô trống bản đồ • Bấm để lắp "${getVietnamProvinceById(selected).shortLabel}"`
        : `Vị trí khuyết (${getVietnamRegionById(info.regionId).shortLabel})`;
    } else if (hover.provinceId) {
      const info = getVietnamProvinceById(hover.provinceId);
      if (this.mode === 'assemble') {
        this.hoverTooltip.textContent = this.assemblyState.placedIds.includes(info.id)
          ? `${info.name} (Đã lắp — bấm để tháo ra)`
          : `Mảnh gỗ: ${info.name} (Bấm chọn để lắp)`;
      } else if (this.mode === 'quiz') {
        this.hoverTooltip.textContent = `${info.name} (Bấm chọn đáp án)`;
      } else {
        this.hoverTooltip.textContent = `${info.name} • ${getVietnamRegionById(info.regionId).shortLabel}`;
      }
    }

    this.hoverTooltip.style.left = `${Math.min(window.innerWidth - 260, hover.clientX + 12)}px`;
    this.hoverTooltip.style.top = `${Math.max(18, hover.clientY - 12)}px`;
    this.hoverTooltip.hidden = false;
  }

  private renderDrawer(): void {
    if (this.selectedProvinceId) {
      const p = getVietnamProvinceById(this.selectedProvinceId);
      const region = getVietnamRegionById(p.regionId);
      this.drawerTitleEl.textContent = p.name;
      this.drawerBodyEl.innerHTML = '';

      const actionsRow = document.createElement('div');
      actionsRow.className = 'drawer-actions';
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'pill-btn';
      backBtn.textContent = '← Danh sách 63 tỉnh + 2 QĐ';
      backBtn.addEventListener('click', () => {
        this.selectedProvinceId = null;
        this.scene.selectProvince(null, false);
        this.renderDrawer();
        this.renderBottomDock();
      });
      const focusBtn = document.createElement('button');
      focusBtn.type = 'button';
      focusBtn.className = 'pill-btn is-active';
      focusBtn.textContent = 'Phóng cận';
      focusBtn.addEventListener('click', () => this.scene.selectProvince(p.id, true));
      actionsRow.append(backBtn, focusBtn);

      const mainCard = document.createElement('div');
      mainCard.className = 'detail-block';
      mainCard.innerHTML = `
        <span class="trung-tier-badge">${region.name}</span>
        <h4>${p.name}</h4>
        <p>${p.highlight}</p>
      `;

      const statsCard = document.createElement('div');
      statsCard.className = 'detail-block';
      statsCard.innerHTML = `
        <h4>Thông số địa lý & mảnh gỗ</h4>
        <p><strong>Trung tâm hành chính:</strong> ${p.capital}<br/>
        <strong>Diện tích tự nhiên:</strong> ${p.areaKm2.toLocaleString('vi-VN')} km²<br/>
        <strong>Tông gỗ / Độ nổi:</strong> ${p.woodTone} (${Math.round(p.depth * 10)} mm tỷ lệ)</p>
      `;

      this.drawerBodyEl.append(actionsRow, mainCard, statsCard);
      return;
    }

    this.drawerTitleEl.textContent = `Tra cứu 63 tỉnh & 2 quần đảo (${VIETNAM_PROVINCES.length})`;
    this.drawerBodyEl.innerHTML = '';

    const searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.className = 'vn-search-input';
    searchInput.placeholder = 'Tìm tỉnh, thành phố (vd: Hà Nội, Đà Lạt, Phú Quốc)...';
    searchInput.value = this.searchQuery;
    searchInput.addEventListener('input', () => {
      this.searchQuery = searchInput.value;
      renderFilteredList();
    });
    this.drawerBodyEl.appendChild(searchInput);

    const regionBar = document.createElement('div');
    regionBar.className = 'vn-region-pills';

    const makeRegionBtn = (id: VietnamRegionId | 'all', label: string) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `pill-btn${this.drawerRegionFilter === id ? ' is-active' : ''}`;
      b.textContent = label;
      b.addEventListener('click', () => {
        this.drawerRegionFilter = id;
        this.renderDrawer();
      });
      return b;
    };
    regionBar.appendChild(makeRegionBtn('all', 'Tất cả (65)'));
    for (const r of VIETNAM_REGIONS) {
      regionBar.appendChild(makeRegionBtn(r.id, r.shortLabel));
    }
    this.drawerBodyEl.appendChild(regionBar);

    const listEl = document.createElement('div');
    listEl.className = 'part-list';
    this.drawerBodyEl.appendChild(listEl);

    const renderFilteredList = () => {
      listEl.innerHTML = '';
      const matches = searchVietnamProvinces(this.searchQuery, this.drawerRegionFilter);
      if (matches.length === 0) {
        listEl.innerHTML = '<p class="dock-caption">Không tìm thấy tỉnh/thành phù hợp.</p>';
        return;
      }
      for (const p of matches) {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'part-item';
        row.innerHTML = `
          <span class="vn-wood-dot is-${p.woodTone}"></span>
          <span class="part-item-text">
            <strong>${p.name}</strong>
            <span>${getVietnamRegionById(p.regionId).shortLabel} • ${p.capital}</span>
          </span>
        `;
        row.addEventListener('click', () => this.handleProvinceSelected(p.id));
        listEl.appendChild(row);
      }
    };
    renderFilteredList();
  }

  private renderBottomDock(): void {
    this.bottomDock.innerHTML = '';

    if (this.mode === 'explore') {
      const presetRow = document.createElement('div');
      presetRow.className = 'dock-row';
      for (const preset of VIETNAM_CAMERA_PRESETS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `pill-btn${preset.id === this.activePresetId && this.activeRegionFilter === 'all' ? ' is-active' : ''}`;
        btn.textContent = preset.label;
        btn.addEventListener('click', () => {
          this.activePresetId = preset.id;
          this.activeRegionFilter = 'all';
          this.scene.focusRegion(null);
          this.scene.setCameraPreset(preset.id);
          this.renderBottomDock();
        });
        presetRow.appendChild(btn);
      }

      const regionRow = document.createElement('div');
      regionRow.className = 'dock-row';
      const allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = `pill-btn${this.activeRegionFilter === 'all' ? ' is-active' : ''}`;
      allBtn.textContent = 'Tất cả vùng';
      allBtn.addEventListener('click', () => {
        this.activeRegionFilter = 'all';
        this.scene.focusRegion(null);
        this.renderBottomDock();
      });
      regionRow.appendChild(allBtn);

      for (const reg of VIETNAM_REGIONS) {
        const count = getProvincesByRegion(reg.id).length;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `pill-btn${this.activeRegionFilter === reg.id ? ' is-active' : ''}`;
        btn.textContent = `${reg.shortLabel} (${count})`;
        btn.addEventListener('click', () => {
          this.activeRegionFilter = reg.id;
          this.scene.focusRegion(reg.id);
          this.renderBottomDock();
        });
        regionRow.appendChild(btn);
      }

      const caption = document.createElement('p');
      caption.className = 'dock-caption';
      if (this.selectedProvinceId) {
        const p = getVietnamProvinceById(this.selectedProvinceId);
        caption.innerHTML = `<strong>${p.name} (${getVietnamRegionById(p.regionId).name}):</strong> ${p.highlight}`;
      } else {
        caption.textContent =
          'Bấm trực tiếp lên bất kỳ tỉnh thành nào (63 tỉnh + Hoàng Sa, Trường Sa), xoay nghiêng để xem độ dày gỗ ghép laser, hoặc chuyển sang tab Lắp ghép bản đồ.';
      }

      this.bottomDock.append(presetRow, regionRow, caption);
      return;
    }

    if (this.mode === 'assemble') {
      const scopeRow = document.createElement('div');
      scopeRow.className = 'dock-row';
      const scopes: Array<{ id: VietnamRegionId | 'all'; label: string }> = [
        { id: 'tay-nguyen', label: 'Tây Nguyên (5)' },
        { id: 'dong-nam-bo', label: 'Đông Nam Bộ (6)' },
        { id: 'bac-trung-bo', label: 'Bắc Trung Bộ (6)' },
        { id: 'nam-trung-bo', label: 'Nam Trung Bộ (8)' },
        { id: 'dong-bang-hong', label: 'ĐB sông Hồng (10)' },
        { id: 'dbscl', label: 'ĐB sông Cửu Long (13)' },
        { id: 'mien-nui-bac', label: 'Miền núi Bắc (15)' },
        { id: 'bien-dao', label: 'Hoàng Sa – Trường Sa (2)' },
        { id: 'all', label: 'Toàn quốc (65)' },
      ];
      for (const s of scopes) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `pill-btn${this.assemblyState.scope === s.id ? ' is-active' : ''}`;
        btn.textContent = s.label;
        btn.addEventListener('click', () => {
          this.assemblyState = createVietnamAssemblyState(s.id);
          this.scene.syncAssemblyState(this.assemblyState, false);
          this.focusScopeCamera(s.id);
          this.renderBottomDock();
        });
        scopeRow.appendChild(btn);
      }

      const statsRow = document.createElement('div');
      statsRow.className = 'dock-row';
      statsRow.innerHTML = `<span class="counter-pill">Đã ghép: ${this.assemblyState.placedIds.length}/${this.assemblyState.targetIds.length}</span>
        <span class="counter-pill">Sai sót: ${this.assemblyState.mistakes}</span>`;

      const hintBtn = document.createElement('button');
      hintBtn.type = 'button';
      hintBtn.className = 'pill-btn';
      hintBtn.textContent = '💡 Gợi ý vị trí';
      hintBtn.addEventListener('click', () => {
        this.assemblyState = requestAssemblyHint(this.assemblyState);
        this.scene.syncAssemblyState(this.assemblyState, false);
        this.renderBottomDock();
      });

      const socketHintsBtn = document.createElement('button');
      socketHintsBtn.type = 'button';
      socketHintsBtn.className = `pill-btn${this.socketHintsVisible ? ' is-active' : ''}`;
      socketHintsBtn.textContent = 'Tên ô trống';
      socketHintsBtn.addEventListener('click', () => {
        this.socketHintsVisible = !this.socketHintsVisible;
        this.scene.setSocketHintsVisible(this.socketHintsVisible);
        this.renderBottomDock();
      });

      const shuffleBtn = document.createElement('button');
      shuffleBtn.type = 'button';
      shuffleBtn.className = 'pill-btn';
      shuffleBtn.textContent = 'Xáo trộn khay';
      shuffleBtn.addEventListener('click', () => {
        this.assemblyState = shuffleAssemblyTray(this.assemblyState);
        this.scene.syncAssemblyState(this.assemblyState, false);
        this.renderBottomDock();
      });

      const autoBtn = document.createElement('button');
      autoBtn.type = 'button';
      autoBtn.className = 'action-btn is-primary';
      autoBtn.textContent = this.assemblyState.completed ? 'Chơi lại vùng này' : 'Ghép tự động';
      autoBtn.addEventListener('click', () => {
        this.assemblyState = this.assemblyState.completed
          ? createVietnamAssemblyState(this.assemblyState.scope)
          : autoCompleteAssembly(this.assemblyState);
        this.scene.syncAssemblyState(this.assemblyState, false);
        this.renderBottomDock();
      });

      statsRow.append(hintBtn, socketHintsBtn, shuffleBtn, autoBtn);

      const feedback = document.createElement('div');
      feedback.className = `practice-feedback${
        this.assemblyState.completed
          ? ' is-success'
          : this.assemblyState.lastFeedbackIsError
            ? ' is-error'
            : ''
      }`;
      feedback.textContent =
        this.assemblyState.lastFeedback ??
        'Chọn 1 mảnh gỗ trong khay (hoặc ở giá gỗ hai bên), rồi bấm vào đúng ô trống tương ứng trên bản đồ để lắp ghép.';

      if (this.assemblyState.trayOrder.length > 0) {
        const trayRow = document.createElement('div');
        trayRow.className = 'vn-tray-strip';
        for (const id of this.assemblyState.trayOrder) {
          const p = getVietnamProvinceById(id);
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = `vn-wood-chip is-${p.woodTone}${this.assemblyState.selectedProvinceId === id ? ' is-selected' : ''}`;
          chip.textContent = p.shortLabel;
          chip.addEventListener('click', () => {
            this.assemblyState = selectTrayProvince(this.assemblyState, id);
            this.scene.syncAssemblyState(this.assemblyState, false);
            this.renderBottomDock();
          });
          trayRow.appendChild(chip);
        }
        this.bottomDock.append(scopeRow, statsRow, trayRow, feedback);
        return;
      }

      this.bottomDock.append(scopeRow, statsRow, feedback);
      return;
    }

    // Quiz Mode
    const total = VIETNAM_QUIZ_QUESTIONS.length;
    if (this.quizState.finished) {
      const doneRow = document.createElement('div');
      doneRow.className = 'dock-row';
      doneRow.innerHTML = `<span class="score-pill">Hoàn thành! Điểm Địa lý Việt Nam: ${this.quizState.score}/${total}</span>`;
      const restartBtn = document.createElement('button');
      restartBtn.type = 'button';
      restartBtn.className = 'action-btn is-primary';
      restartBtn.textContent = 'Chơi lại';
      restartBtn.addEventListener('click', () => {
        this.quizState = resetVietnamQuiz();
        this.showQuizHint = false;
        this.scene.selectProvince(null, false);
        this.renderBottomDock();
      });
      doneRow.appendChild(restartBtn);
      this.bottomDock.appendChild(doneRow);
      return;
    }

    const q = VIETNAM_QUIZ_QUESTIONS[this.quizState.currentIndex];
    const qHeader = document.createElement('div');
    qHeader.className = 'dock-row';
    qHeader.innerHTML = `<span class="score-pill">Câu ${this.quizState.currentIndex + 1}/${total} • Điểm: ${this.quizState.score}</span>
      <strong>${q.prompt}</strong>`;

    const qActions = document.createElement('div');
    qActions.className = 'dock-row';
    const hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    hintBtn.className = 'pill-btn';
    hintBtn.textContent = this.showQuizHint ? 'Ẩn gợi ý' : 'Xem gợi ý';
    hintBtn.addEventListener('click', () => {
      this.showQuizHint = !this.showQuizHint;
      this.renderBottomDock();
    });
    qActions.appendChild(hintBtn);

    if (this.quizState.answeredCorrectly === true) {
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'action-btn is-primary';
      nextBtn.textContent =
        this.quizState.currentIndex + 1 >= total ? 'Xem kết quả' : 'Câu tiếp theo →';
      nextBtn.addEventListener('click', () => {
        this.quizState = nextVietnamQuizQuestion(this.quizState, total);
        this.showQuizHint = false;
        this.scene.selectProvince(null, false);
        this.renderBottomDock();
      });
      qActions.appendChild(nextBtn);
    }

    this.bottomDock.append(qHeader, qActions);

    if (this.showQuizHint && this.quizState.answeredCorrectly !== true) {
      const hintLine = document.createElement('p');
      hintLine.className = 'dock-caption';
      hintLine.innerHTML = `<strong>Gợi ý:</strong> ${q.hint}`;
      this.bottomDock.appendChild(hintLine);
    } else if (this.quizState.answeredCorrectly !== null) {
      const fb = document.createElement('p');
      fb.className = 'dock-caption';
      fb.innerHTML =
        this.quizState.answeredCorrectly === true
          ? `<strong>Chính xác!</strong> ${q.explanation}`
          : `<strong>Chưa đúng:</strong> Bạn vừa bấm vào "${getVietnamProvinceById(this.quizState.selectedProvinceId!).name}". Hãy tìm lại trên bản đồ hoặc xem gợi ý nhé!`;
      this.bottomDock.appendChild(fb);
    }
  }

  public dispose(): void {
    this.scene.dispose();
    this.hudEl.remove();
    this.hoverTooltip.remove();
  }
}
