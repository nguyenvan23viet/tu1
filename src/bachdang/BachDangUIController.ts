import { MODEL_SWITCHER_ITEMS, type UnifiedModelId } from '../modelTypes';
import {
  BACH_DANG_CAMERA_PRESETS,
  BACH_DANG_PARTS,
  BACH_DANG_PHASES,
  BACH_DANG_QUIZ_QUESTIONS,
  getBachDangPartById,
  getBachDangPhase,
  type BachDangPartId,
} from './bachDangData';
import {
  BachDangSceneManager,
  type BachDangAppMode,
  type BachDangHoverPayload,
} from './BachDangSceneManager';
import {
  computeStakeExposureRatio,
  createBachDangBattleState,
  createBachDangQuizState,
  getTideStatusLabel,
  nextBachDangPhase,
  nextBachDangQuizQuestion,
  prevBachDangPhase,
  resetBachDangQuiz,
  setBachDangPhase,
  submitBachDangQuizAnswer,
  toggleBachDangPlaying,
  type BachDangBattleState,
  type BachDangQuizState,
} from './bachDangState';

export class BachDangUIController {
  private readonly root: HTMLElement;
  private readonly onSwitchModel: (model: UnifiedModelId) => void;
  private readonly scene: BachDangSceneManager;

  private mode: BachDangAppMode = 'explore';
  private activePresetId = 'overview';
  private labelsVisible = true;
  private liveTide = 0.08;

  private drawerOpen = false;
  private drawerTab: 'parts' | 'tactics' = 'parts';
  private selectedPartId: BachDangPartId | null = null;

  private battleState: BachDangBattleState = createBachDangBattleState();
  private battleTimer: number | null = null;

  private quizState: BachDangQuizState = createBachDangQuizState();
  private showQuizHint = false;

  private readonly hudEl: HTMLElement;
  private readonly modeButtons = new Map<BachDangAppMode, HTMLButtonElement>();
  private readonly quickTideBtn: HTMLButtonElement;
  private readonly labelsToggleBtn: HTMLButtonElement;
  private readonly drawerToggleBtn: HTMLButtonElement;
  private readonly exportBtn: HTMLButtonElement;

  private tideSliderEl: HTMLInputElement | null = null;
  private tideBadgeEl: HTMLElement | null = null;
  private battleTideBadgeEl: HTMLElement | null = null;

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
    this.drawerEl.setAttribute('aria-label', 'Thông tin sa bàn Trận Bạch Đằng 938');

    this.drawerTitleEl = document.createElement('h2');
    this.drawerTitleEl.className = 'drawer-title';
    this.drawerBodyEl = document.createElement('div');
    this.drawerBodyEl.className = 'drawer-body';

    this.bottomDock = document.createElement('section');
    this.bottomDock.className = 'bottom-dock pointer-auto';

    this.quickTideBtn = document.createElement('button');
    this.labelsToggleBtn = document.createElement('button');
    this.drawerToggleBtn = document.createElement('button');
    this.exportBtn = document.createElement('button');

    this.scene = new BachDangSceneManager(canvasHost, {
      onPartSelected: (pid) => this.handlePartSelected(pid),
      onQuizPartClicked: (pid) => this.handleQuizAnswer(pid),
      onHoverChanged: (hover) => this.handleHover(hover),
      onTideChanged: (tide) => this.handleLiveTideUpdate(tide),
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
    brand.innerHTML = `<span class="brand-badge">STEM 3D</span><h1 class="brand-title">Bạch Đằng 938</h1>`;

    const modelSwitch = document.createElement('div');
    modelSwitch.className = 'model-switcher';
    modelSwitch.setAttribute('aria-label', 'Chọn mô hình STEM');

    for (const item of MODEL_SWITCHER_ITEMS) {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `model-pill${item.id === 'bach-dang' ? ' is-active' : ''}`;
      pill.textContent = item.label;
      if (item.id !== 'bach-dang') {
        pill.addEventListener('click', () => this.onSwitchModel(item.id));
      }
      modelSwitch.appendChild(pill);
    }
    brand.appendChild(modelSwitch);

    const modeTabs = document.createElement('nav');
    modeTabs.className = 'mode-tabs pointer-auto';
    modeTabs.setAttribute('aria-label', 'Chế độ khám phá sa bàn Bạch Đằng');

    const modes: Array<{ id: BachDangAppMode; label: string }> = [
      { id: 'explore', label: 'Khám phá sa bàn' },
      { id: 'battle', label: 'Diễn biến 3 giai đoạn' },
      { id: 'quiz', label: 'Thử thách chiến thuật' },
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

    this.quickTideBtn.type = 'button';
    this.quickTideBtn.className = 'action-btn is-primary';
    this.updateQuickTideButtonText();
    this.quickTideBtn.addEventListener('click', () => this.toggleHighLowTide());

    this.labelsToggleBtn.type = 'button';
    this.labelsToggleBtn.className = 'action-btn is-primary';
    this.labelsToggleBtn.textContent = 'Nhãn chiến thuật';
    this.labelsToggleBtn.setAttribute('aria-pressed', 'true');
    this.labelsToggleBtn.addEventListener('click', () => this.toggleLabels());

    this.drawerToggleBtn.type = 'button';
    this.drawerToggleBtn.className = 'action-btn';
    this.drawerToggleBtn.textContent = 'Chi tiết';
    this.drawerToggleBtn.addEventListener('click', () => this.toggleDrawer());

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

    actions.append(this.quickTideBtn, this.labelsToggleBtn, this.drawerToggleBtn, this.exportBtn);
    topBar.append(brand, modeTabs, actions);

    const drawerHeader = document.createElement('div');
    drawerHeader.className = 'drawer-header';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'drawer-close';
    closeBtn.setAttribute('aria-label', 'Đóng bảng chi tiết');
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

  private updateQuickTideButtonText(): void {
    const target = this.scene?.getTargetTide() ?? this.liveTide;
    this.quickTideBtn.textContent = target < 0.5 ? '🌊 Dâng triều' : '⬇️ Hạ triều';
  }

  private toggleHighLowTide(): void {
    const next = this.scene.getTargetTide() < 0.5 ? 1.0 : 0.04;
    this.scene.setTideTarget(next, false);
    this.updateQuickTideButtonText();
  }

  private toggleLabels(): void {
    this.labelsVisible = !this.labelsVisible;
    this.labelsToggleBtn.classList.toggle('is-primary', this.labelsVisible);
    this.labelsToggleBtn.setAttribute('aria-pressed', String(this.labelsVisible));
    this.scene.setLabelsVisible(this.labelsVisible);
  }

  private handleLiveTideUpdate(tide: number): void {
    this.liveTide = tide;
    const pct = Math.round(tide * 100);
    const exposedPct = Math.round(computeStakeExposureRatio(tide) * 100);
    const status = getTideStatusLabel(tide);

    if (this.tideBadgeEl) {
      this.tideBadgeEl.textContent = `Mực nước: ${pct}% (Cọc lộ ${exposedPct}%) • ${status}`;
    }
    if (this.tideSliderEl && document.activeElement !== this.tideSliderEl) {
      this.tideSliderEl.value = String(pct);
    }
    if (this.battleTideBadgeEl) {
      this.battleTideBadgeEl.textContent = `Thủy triều: ${pct}% • ${status}`;
    }
    this.updateQuickTideButtonText();
  }

  private switchMode(nextMode: BachDangAppMode): void {
    this.mode = nextMode;
    for (const [id, btn] of this.modeButtons.entries()) {
      btn.classList.toggle('is-active', id === nextMode);
    }

    this.stopBattleTimer();
    this.scene.setMode(nextMode);

    if (nextMode === 'battle') {
      this.battleState = { ...createBachDangBattleState(), isPlaying: false };
      this.scene.setBattlePhase(0);
    } else if (nextMode === 'quiz') {
      this.quizState = resetBachDangQuiz();
      this.showQuizHint = false;
      this.scene.setTideTarget(0.08, false);
      this.scene.setCameraPreset('overview');
    } else {
      this.scene.setHighlightedParts(this.selectedPartId ? [this.selectedPartId] : [], false);
    }

    this.renderDrawer();
    this.renderBottomDock();
  }

  private toggleDrawer(): void {
    this.setDrawerOpen(!this.drawerOpen);
  }

  private setDrawerOpen(open: boolean): void {
    this.drawerOpen = open;
    this.drawerEl.hidden = !open;
    this.drawerToggleBtn.classList.toggle('is-primary', open);
    if (open) {
      this.renderDrawer();
    }
  }

  private handlePartSelected(partId: BachDangPartId): void {
    this.selectedPartId = partId;
    this.drawerTab = 'parts';
    this.scene.setHighlightedParts([partId], true);
    this.setDrawerOpen(true);
    this.renderBottomDock();
  }

  private handleHover(hover: BachDangHoverPayload | null): void {
    if (!hover) {
      this.hoverTooltip.hidden = true;
      return;
    }

    const part = getBachDangPartById(hover.partId);
    this.hoverTooltip.textContent =
      this.mode === 'quiz'
        ? `${part.shortLabel} (Bấm để chọn đáp án)`
        : `${part.shortLabel} • ${part.roleTag}`;
    this.hoverTooltip.style.left = `${Math.min(window.innerWidth - 260, hover.clientX + 12)}px`;
    this.hoverTooltip.style.top = `${Math.max(18, hover.clientY - 12)}px`;
    this.hoverTooltip.hidden = false;
  }

  private handleQuizAnswer(partId: BachDangPartId): void {
    this.quizState = submitBachDangQuizAnswer(this.quizState, partId, BACH_DANG_QUIZ_QUESTIONS);
    this.scene.setHighlightedParts([partId], false);
    this.renderBottomDock();
  }

  private startBattleTimer(): void {
    this.stopBattleTimer();
    this.battleTimer = window.setInterval(() => {
      this.battleState = nextBachDangPhase(this.battleState);
      this.scene.setBattlePhase(this.battleState.phaseIndex);
      this.renderBottomDock();
    }, 4800);
  }

  private stopBattleTimer(): void {
    if (this.battleTimer !== null) {
      clearInterval(this.battleTimer);
      this.battleTimer = null;
    }
  }

  private renderDrawer(): void {
    this.drawerTitleEl.textContent =
      this.drawerTab === 'tactics'
        ? 'Chiến thuật & Thủy triều'
        : this.selectedPartId
          ? getBachDangPartById(this.selectedPartId).shortLabel
          : '6 Bộ phận sa bàn';

    this.drawerBodyEl.innerHTML = '';

    const subTabs = document.createElement('div');
    subTabs.className = 'drawer-subtabs';

    const partsBtn = document.createElement('button');
    partsBtn.type = 'button';
    partsBtn.className = `pill-btn${this.drawerTab === 'parts' ? ' is-subactive' : ''}`;
    partsBtn.textContent = '6 Bộ phận';
    partsBtn.addEventListener('click', () => {
      this.drawerTab = 'parts';
      this.renderDrawer();
    });

    const tacticsBtn = document.createElement('button');
    tacticsBtn.type = 'button';
    tacticsBtn.className = `pill-btn${this.drawerTab === 'tactics' ? ' is-subactive' : ''}`;
    tacticsBtn.textContent = '3 Giai đoạn & Thủy triều';
    tacticsBtn.addEventListener('click', () => {
      this.drawerTab = 'tactics';
      this.renderDrawer();
    });

    subTabs.append(partsBtn, tacticsBtn);
    this.drawerBodyEl.appendChild(subTabs);

    if (this.drawerTab === 'tactics') {
      for (const phase of BACH_DANG_PHASES) {
        const card = document.createElement('div');
        card.className = 'detail-block';
        card.innerHTML = `
          <span class="trung-tier-badge">${phase.tacticalTag}</span>
          <h4>${phase.title}</h4>
          <p>${phase.summary}</p>
        `;
        const jumpBtn = document.createElement('button');
        jumpBtn.type = 'button';
        jumpBtn.className = 'pill-btn is-active';
        jumpBtn.style.marginTop = '8px';
        jumpBtn.textContent = `Mô phỏng Giai đoạn ${phase.phaseNumber}`;
        jumpBtn.addEventListener('click', () => {
          this.switchMode('battle');
          this.battleState = setBachDangPhase(this.battleState, phase.phaseNumber - 1);
          this.scene.setBattlePhase(this.battleState.phaseIndex);
          this.renderBottomDock();
        });
        card.appendChild(jumpBtn);
        this.drawerBodyEl.appendChild(card);
      }

      const stemCard = document.createElement('div');
      stemCard.className = 'detail-block';
      stemCard.innerHTML = `
        <h4>Nguyên lý STEM Thủy triều – Bẫy cọc</h4>
        <p>Khi triều lên (100%), nước dâng che khuất toàn bộ hàng cọc nhọn và giúp tàu chiến lớn đáy sâu đi qua. Khi triều rút xuống (0%), tàu địch mất lực đẩy Ác-si-mét và đâm sầm xuống đầu cọc vót nhọn cắm nghiêng ngược dòng.</p>
      `;
      this.drawerBodyEl.appendChild(stemCard);
      return;
    }

    if (this.selectedPartId) {
      const part = getBachDangPartById(this.selectedPartId);
      const backRow = document.createElement('div');
      backRow.className = 'drawer-actions';
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'pill-btn';
      backBtn.textContent = '← Danh sách 6 bộ phận';
      backBtn.addEventListener('click', () => {
        this.selectedPartId = null;
        this.scene.setHighlightedParts([], false);
        this.renderDrawer();
        this.renderBottomDock();
      });
      const focusBtn = document.createElement('button');
      focusBtn.type = 'button';
      focusBtn.className = 'pill-btn is-active';
      focusBtn.textContent = 'Phóng cận';
      focusBtn.addEventListener('click', () => {
        this.scene.setHighlightedParts([part.id], true);
      });
      backRow.append(backBtn, focusBtn);
      this.drawerBodyEl.appendChild(backRow);

      const roleCard = document.createElement('div');
      roleCard.className = 'detail-block';
      roleCard.innerHTML = `
        <span class="trung-tier-badge">${part.roleTag}</span>
        <h4>${part.name}</h4>
        <p>${part.tacticalRole}</p>
      `;

      const matCard = document.createElement('div');
      matCard.className = 'detail-block';
      matCard.innerHTML = `
        <h4>Vật liệu & Tạo hình sa bàn</h4>
        <p>${part.materials}</p>
      `;

      const stemCard = document.createElement('div');
      stemCard.className = 'detail-block';
      stemCard.innerHTML = `
        <h4>Nguyên lý khoa học & STEM</h4>
        <p>${part.stemPrinciple}</p>
      `;

      this.drawerBodyEl.append(roleCard, matCard, stemCard);
      return;
    }

    const list = document.createElement('div');
    list.className = 'part-list';
    for (const part of BACH_DANG_PARTS) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'part-item';
      row.innerHTML = `
        <span class="part-dot" style="background:${part.accentHex}"></span>
        <span class="part-item-text">
          <strong>${part.shortLabel}</strong>
          <span>${part.roleTag}</span>
        </span>
      `;
      row.addEventListener('click', () => this.handlePartSelected(part.id));
      list.appendChild(row);
    }
    this.drawerBodyEl.appendChild(list);
  }

  private renderBottomDock(): void {
    this.bottomDock.innerHTML = '';
    this.tideSliderEl = null;
    this.tideBadgeEl = null;
    this.battleTideBadgeEl = null;

    if (this.mode === 'explore') {
      // Dedicated interactive receding-tide control bar
      const tideRow = document.createElement('div');
      tideRow.className = 'tide-control-row';

      const pct = Math.round(this.liveTide * 100);
      const exposedPct = Math.round(computeStakeExposureRatio(this.liveTide) * 100);

      const badge = document.createElement('span');
      badge.className = 'tide-status-badge';
      badge.textContent = `Mực nước: ${pct}% (Cọc lộ ${exposedPct}%) • ${getTideStatusLabel(this.liveTide)}`;
      this.tideBadgeEl = badge;

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.className = 'tide-slider';
      slider.min = '0';
      slider.max = '100';
      slider.value = String(pct);
      slider.setAttribute('aria-label', 'Điều chỉnh mực nước thủy triều trên sông Bạch Đằng');
      slider.addEventListener('input', () => {
        const target = Number(slider.value) / 100;
        this.scene.setTideTarget(target, true);
      });
      this.tideSliderEl = slider;

      const highBtn = document.createElement('button');
      highBtn.type = 'button';
      highBtn.className = 'pill-btn';
      highBtn.textContent = '🌊 Triều lên (100%)';
      highBtn.addEventListener('click', () => {
        this.scene.setTideTarget(1.0, false);
        this.updateQuickTideButtonText();
      });

      const lowBtn = document.createElement('button');
      lowBtn.type = 'button';
      lowBtn.className = 'pill-btn is-active';
      lowBtn.textContent = '⬇️ Thủy triều rút (0%)';
      lowBtn.addEventListener('click', () => {
        this.scene.setTideTarget(0.04, false);
        this.updateQuickTideButtonText();
      });

      tideRow.append(badge, slider, highBtn, lowBtn);
      this.bottomDock.appendChild(tideRow);

      const presetRow = document.createElement('div');
      presetRow.className = 'dock-row';
      for (const preset of BACH_DANG_CAMERA_PRESETS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `pill-btn${preset.id === this.activePresetId ? ' is-active' : ''}`;
        btn.textContent = preset.label;
        btn.addEventListener('click', () => {
          this.activePresetId = preset.id;
          this.scene.setCameraPreset(preset.id);
          this.renderBottomDock();
        });
        presetRow.appendChild(btn);
      }
      this.bottomDock.appendChild(presetRow);

      const partsRow = document.createElement('div');
      partsRow.className = 'dock-row';
      for (const part of BACH_DANG_PARTS) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `pill-btn${this.selectedPartId === part.id ? ' is-active' : ''}`;
        chip.textContent = part.shortLabel;
        chip.addEventListener('click', () => this.handlePartSelected(part.id));
        partsRow.appendChild(chip);
      }
      this.bottomDock.appendChild(partsRow);
      return;
    }

    if (this.mode === 'battle') {
      const phase = getBachDangPhase(this.battleState.phaseIndex);
      const controlsRow = document.createElement('div');
      controlsRow.className = 'dock-row';

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'action-btn is-primary';
      playBtn.textContent = this.battleState.isPlaying ? '⏸ Tạm dừng' : '▶ Diễn biến tự động';
      playBtn.addEventListener('click', () => {
        this.battleState = toggleBachDangPlaying(this.battleState);
        if (this.battleState.isPlaying) {
          this.startBattleTimer();
        } else {
          this.stopBattleTimer();
        }
        this.renderBottomDock();
      });

      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'pill-btn';
      prevBtn.textContent = '← Trước';
      prevBtn.addEventListener('click', () => {
        this.stopBattleTimer();
        this.battleState = { ...prevBachDangPhase(this.battleState), isPlaying: false };
        this.scene.setBattlePhase(this.battleState.phaseIndex);
        this.renderBottomDock();
      });

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'pill-btn';
      nextBtn.textContent = 'Tiếp →';
      nextBtn.addEventListener('click', () => {
        this.stopBattleTimer();
        this.battleState = { ...nextBachDangPhase(this.battleState), isPlaying: false };
        this.scene.setBattlePhase(this.battleState.phaseIndex);
        this.renderBottomDock();
      });

      controlsRow.append(playBtn, prevBtn, nextBtn);

      for (const p of BACH_DANG_PHASES) {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = `pill-btn${p.phaseNumber - 1 === this.battleState.phaseIndex ? ' is-active' : ''}`;
        pill.textContent = `Giai đoạn ${p.phaseNumber}`;
        pill.addEventListener('click', () => {
          this.stopBattleTimer();
          this.battleState = {
            ...setBachDangPhase(this.battleState, p.phaseNumber - 1),
            isPlaying: false,
          };
          this.scene.setBattlePhase(this.battleState.phaseIndex);
          this.renderBottomDock();
        });
        controlsRow.appendChild(pill);
      }

      const tideLiveBadge = document.createElement('span');
      tideLiveBadge.className = 'tide-status-badge';
      const pct = Math.round(this.liveTide * 100);
      tideLiveBadge.textContent = `Thủy triều: ${pct}% • ${getTideStatusLabel(this.liveTide)}`;
      this.battleTideBadgeEl = tideLiveBadge;
      controlsRow.appendChild(tideLiveBadge);

      const info = document.createElement('p');
      info.className = 'dock-caption';
      info.innerHTML = `<span class="trung-tier-badge">${phase.tacticalTag}</span> <strong>${phase.title}:</strong> ${phase.summary}`;

      this.bottomDock.append(controlsRow, info);
      return;
    }

    // Quiz mode
    const total = BACH_DANG_QUIZ_QUESTIONS.length;
    if (this.quizState.finished) {
      const doneRow = document.createElement('div');
      doneRow.className = 'dock-row';
      doneRow.innerHTML = `<span class="score-pill">Hoàn thành! Điểm chiến thuật Bạch Đằng: ${this.quizState.score}/${total}</span>`;
      const restartBtn = document.createElement('button');
      restartBtn.type = 'button';
      restartBtn.className = 'action-btn is-primary';
      restartBtn.textContent = 'Làm lại';
      restartBtn.addEventListener('click', () => {
        this.quizState = resetBachDangQuiz();
        this.showQuizHint = false;
        this.scene.setHighlightedParts([], false);
        this.renderBottomDock();
      });
      doneRow.appendChild(restartBtn);
      this.bottomDock.appendChild(doneRow);
      return;
    }

    const q = BACH_DANG_QUIZ_QUESTIONS[this.quizState.currentIndex];
    const headerRow = document.createElement('div');
    headerRow.className = 'dock-row';
    headerRow.innerHTML = `
      <span class="score-pill">Câu ${this.quizState.currentIndex + 1}/${total} • Điểm: ${this.quizState.score}</span>
      <strong>${q.prompt}</strong>
    `;

    const choicesRow = document.createElement('div');
    choicesRow.className = 'dock-row';
    for (const part of BACH_DANG_PARTS) {
      const chip = document.createElement('button');
      chip.type = 'button';
      const isSelected = this.quizState.selectedPartId === part.id;
      const isSuccess = isSelected && this.quizState.answeredCorrectly === true;
      chip.className = `pill-btn${isSuccess ? ' is-active' : ''}`;
      chip.textContent = part.shortLabel;
      chip.addEventListener('click', () => this.handleQuizAnswer(part.id));
      choicesRow.appendChild(chip);
    }

    const actionRow = document.createElement('div');
    actionRow.className = 'dock-row';
    const hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    hintBtn.className = 'pill-btn';
    hintBtn.textContent = this.showQuizHint ? 'Ẩn gợi ý' : 'Xem gợi ý';
    hintBtn.addEventListener('click', () => {
      this.showQuizHint = !this.showQuizHint;
      this.renderBottomDock();
    });
    actionRow.appendChild(hintBtn);

    if (this.quizState.answeredCorrectly === true) {
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'action-btn is-primary';
      nextBtn.textContent =
        this.quizState.currentIndex + 1 >= total ? 'Xem kết quả' : 'Câu tiếp theo →';
      nextBtn.addEventListener('click', () => {
        this.quizState = nextBachDangQuizQuestion(this.quizState, total);
        this.showQuizHint = false;
        this.scene.setHighlightedParts([], false);
        this.renderBottomDock();
      });
      actionRow.appendChild(nextBtn);
    }

    this.bottomDock.append(headerRow, choicesRow, actionRow);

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
          : `<strong>Chưa đúng:</strong> Bạn vừa chọn "${getBachDangPartById(this.quizState.selectedPartId!).shortLabel}". Hãy bấm Xem gợi ý hoặc thử lại nhé!`;
      this.bottomDock.appendChild(fb);
    }
  }

  public dispose(): void {
    this.stopBattleTimer();
    this.scene.dispose();
    this.hudEl.remove();
    this.hoverTooltip.remove();
  }
}
