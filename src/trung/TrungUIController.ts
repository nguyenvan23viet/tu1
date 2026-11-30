import { MODEL_SWITCHER_ITEMS, type UnifiedModelId } from '../modelTypes';
import {
  TRUNG_BATTLE_STEPS,
  TRUNG_CAMERA_PRESETS,
  TRUNG_GRAVITY_ANCHORS,
  TRUNG_PARTS,
  TRUNG_QUIZ_QUESTIONS,
  TRUNG_STEM_PRINCIPLES,
  getTrungBattleStep,
  getTrungPartById,
  type TrungPartId,
} from './trungData';
import { TrungSceneManager, type TrungAppMode, type TrungHoverPayload } from './TrungSceneManager';
import {
  createTrungBattleState,
  createTrungQuizState,
  nextTrungBattleStep,
  nextTrungQuizQuestion,
  prevTrungBattleStep,
  resetTrungQuiz,
  setTrungBattleStep,
  submitTrungQuizAnswer,
  toggleTrungBattlePlaying,
  type TrungBattleState,
  type TrungQuizState,
} from './trungState';

export class TrungUIController {
  private readonly root: HTMLElement;
  private readonly onSwitchModel: (model: UnifiedModelId) => void;
  private readonly scene: TrungSceneManager;

  private mode: TrungAppMode = 'explore';
  private activePresetId = 'overview';
  private stemOverlayVisible = false;

  private drawerOpen = false;
  private drawerTab: 'parts' | 'stem' = 'parts';
  private selectedPartId: TrungPartId | null = null;

  private battleState: TrungBattleState = createTrungBattleState();
  private battleTimer: number | null = null;

  private quizState: TrungQuizState = createTrungQuizState();
  private showQuizHint = false;

  private readonly hudEl: HTMLElement;
  private readonly modeButtons = new Map<TrungAppMode, HTMLButtonElement>();
  private readonly stemToggleBtn: HTMLButtonElement;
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
    this.drawerEl.setAttribute('aria-label', 'Thông tin sa bàn Khởi nghĩa Hai Bà Trưng');

    this.drawerTitleEl = document.createElement('h2');
    this.drawerTitleEl.className = 'drawer-title';
    this.drawerBodyEl = document.createElement('div');
    this.drawerBodyEl.className = 'drawer-body';

    this.bottomDock = document.createElement('section');
    this.bottomDock.className = 'bottom-dock pointer-auto';

    this.stemToggleBtn = document.createElement('button');
    this.drawerToggleBtn = document.createElement('button');
    this.exportBtn = document.createElement('button');

    this.scene = new TrungSceneManager(canvasHost, {
      onPartSelected: (pid) => this.handlePartSelected(pid),
      onQuizPartClicked: (pid) => this.handleQuizAnswer(pid),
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
    brand.innerHTML = `<span class="brand-badge">STEM 3D</span><h1 class="brand-title">Hai Bà Trưng</h1>`;

    const modelSwitch = document.createElement('div');
    modelSwitch.className = 'model-switcher';
    modelSwitch.setAttribute('aria-label', 'Chọn mô hình STEM');

    for (const item of MODEL_SWITCHER_ITEMS) {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `model-pill${item.id === 'hai-ba-trung' ? ' is-active' : ''}`;
      pill.textContent = item.label;
      if (item.id !== 'hai-ba-trung') {
        pill.addEventListener('click', () => this.onSwitchModel(item.id));
      }
      modelSwitch.appendChild(pill);
    }
    brand.appendChild(modelSwitch);

    const modeTabs = document.createElement('nav');
    modeTabs.className = 'mode-tabs pointer-auto';
    modeTabs.setAttribute('aria-label', 'Chế độ khám phá sa bàn');

    const modes: Array<{ id: TrungAppMode; label: string }> = [
      { id: 'explore', label: 'Khám phá sa bàn' },
      { id: 'battle', label: 'Diễn biến trận đánh' },
      { id: 'quiz', label: 'Thử thách STEM' },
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

    this.stemToggleBtn.type = 'button';
    this.stemToggleBtn.className = 'action-btn';
    this.stemToggleBtn.textContent = 'Tầng bậc STEM';
    this.stemToggleBtn.setAttribute('aria-pressed', 'false');
    this.stemToggleBtn.addEventListener('click', () => this.toggleStemOverlay());

    this.drawerToggleBtn.type = 'button';
    this.drawerToggleBtn.className = 'action-btn';
    this.drawerToggleBtn.textContent = 'Chi tiết & STEM';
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

    actions.append(this.stemToggleBtn, this.drawerToggleBtn, this.exportBtn);
    topBar.append(brand, modeTabs, actions);

    // Slide-out drawer header + body
    const drawerHeader = document.createElement('div');
    drawerHeader.className = 'drawer-header';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'drawer-close';
    closeBtn.setAttribute('aria-label', 'Đóng bảng thông tin');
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

  private switchMode(nextMode: TrungAppMode): void {
    this.mode = nextMode;
    for (const [id, btn] of this.modeButtons.entries()) {
      btn.classList.toggle('is-active', id === nextMode);
    }

    this.stopBattleTimer();
    this.scene.setMode(nextMode);

    if (nextMode === 'battle') {
      this.battleState = { ...this.battleState, isPlaying: false };
      this.scene.setBattleStep(this.battleState.stepIndex);
    } else if (nextMode === 'quiz') {
      this.quizState = resetTrungQuiz();
      this.showQuizHint = false;
      this.scene.setCameraPreset('overview');
    } else {
      this.scene.setHighlightedParts(this.selectedPartId ? [this.selectedPartId] : [], false);
    }

    this.renderDrawer();
    this.renderBottomDock();
  }

  private toggleStemOverlay(): void {
    this.stemOverlayVisible = !this.stemOverlayVisible;
    this.stemToggleBtn.classList.toggle('is-primary', this.stemOverlayVisible);
    this.stemToggleBtn.setAttribute('aria-pressed', String(this.stemOverlayVisible));
    this.scene.setStemOverlayVisible(this.stemOverlayVisible);

    if (this.stemOverlayVisible) {
      this.drawerTab = 'stem';
      this.setDrawerOpen(true);
    } else {
      this.renderDrawer();
    }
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

  private handlePartSelected(partId: TrungPartId): void {
    this.selectedPartId = partId;
    this.drawerTab = 'parts';
    this.scene.setHighlightedParts([partId], true);
    this.setDrawerOpen(true);
    this.renderBottomDock();
  }

  private handleHover(hover: TrungHoverPayload | null): void {
    if (!hover) {
      this.hoverTooltip.hidden = true;
      return;
    }

    const part = getTrungPartById(hover.partId);
    const label =
      this.mode === 'quiz'
        ? `${part.shortLabel} (Bấm chọn để trả lời)`
        : `${part.shortLabel} • ${part.elevationTier}`;
    this.hoverTooltip.textContent = label;
    this.hoverTooltip.style.left = `${Math.min(window.innerWidth - 260, hover.clientX + 14)}px`;
    this.hoverTooltip.style.top = `${Math.max(12, hover.clientY - 34)}px`;
    this.hoverTooltip.hidden = false;
  }

  private handleQuizAnswer(partId: TrungPartId): void {
    this.quizState = submitTrungQuizAnswer(this.quizState, partId, TRUNG_QUIZ_QUESTIONS);
    this.scene.setHighlightedParts([partId], false);
    this.renderBottomDock();
  }

  private startBattleTimer(): void {
    this.stopBattleTimer();
    this.battleTimer = window.setInterval(() => {
      this.battleState = nextTrungBattleStep(this.battleState);
      this.scene.setBattleStep(this.battleState.stepIndex);
      this.renderBottomDock();
    }, 3800);
  }

  private stopBattleTimer(): void {
    if (this.battleTimer !== null) {
      clearInterval(this.battleTimer);
      this.battleTimer = null;
    }
  }

  private renderDrawer(): void {
    this.drawerTitleEl.textContent =
      this.drawerTab === 'stem'
        ? 'Nguyên lý STEM & Trọng lực'
        : this.selectedPartId
          ? getTrungPartById(this.selectedPartId).shortLabel
          : '7 Bộ phận sa bàn';

    this.drawerBodyEl.innerHTML = '';

    const subTabs = document.createElement('div');
    subTabs.className = 'drawer-subtabs';

    const partsTabBtn = document.createElement('button');
    partsTabBtn.type = 'button';
    partsTabBtn.className = `pill-btn${this.drawerTab === 'parts' ? ' is-subactive' : ''}`;
    partsTabBtn.textContent = '7 Bộ phận';
    partsTabBtn.addEventListener('click', () => {
      this.drawerTab = 'parts';
      this.renderDrawer();
    });

    const stemTabBtn = document.createElement('button');
    stemTabBtn.type = 'button';
    stemTabBtn.className = `pill-btn${this.drawerTab === 'stem' ? ' is-subactive' : ''}`;
    stemTabBtn.textContent = 'Nguyên lý STEM';
    stemTabBtn.addEventListener('click', () => {
      this.drawerTab = 'stem';
      this.renderDrawer();
    });

    subTabs.append(partsTabBtn, stemTabBtn);
    this.drawerBodyEl.appendChild(subTabs);

    if (this.drawerTab === 'stem') {
      const toggleBox = document.createElement('div');
      toggleBox.className = 'trung-stem-card';
      toggleBox.innerHTML = `
        <div class="trung-stem-head">
          <strong>Mô phỏng 3D Tầng bậc & Đường dọi trọng tâm</strong>
          <span class="trung-tier-badge">${this.stemOverlayVisible ? 'Đang bật' : 'Đang tắt'}</span>
        </div>
        <p class="dock-caption">Hiển thị vòng đồng tâm vùng đế chịu lực và đường gióng thẳng đứng qua trọng tâm các khối cao trên sa bàn.</p>
      `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `action-btn${this.stemOverlayVisible ? ' is-primary' : ''}`;
      btn.textContent = this.stemOverlayVisible ? 'Tắt lớp mô phỏng STEM' : 'Bật lớp mô phỏng STEM';
      btn.addEventListener('click', () => this.toggleStemOverlay());
      toggleBox.appendChild(btn);
      this.drawerBodyEl.appendChild(toggleBox);

      for (const principle of TRUNG_STEM_PRINCIPLES) {
        const card = document.createElement('div');
        card.className = 'detail-block';
        const itemsHtml = principle.highlights.map((line) => `<li>${line}</li>`).join('');
        card.innerHTML = `
          <h4>${principle.title}</h4>
          <p>${principle.summary}</p>
          <ul class="trung-stem-list">${itemsHtml}</ul>
        `;
        this.drawerBodyEl.appendChild(card);
      }

      const anchorsBlock = document.createElement('div');
      anchorsBlock.className = 'detail-block';
      anchorsBlock.innerHTML = `<h4>4 Điểm neo chịu lực trên đế phẳng</h4>`;
      const anchorList = document.createElement('div');
      anchorList.className = 'part-list';
      for (const anchor of TRUNG_GRAVITY_ANCHORS) {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'part-item';
        item.innerHTML = `
          <span class="part-dot" style="background:#${anchor.colorHex.toString(16).padStart(6, '0')}"></span>
          <span class="part-item-text">
            <strong>${anchor.label}</strong>
            <span>${anchor.note}</span>
          </span>
        `;
        item.addEventListener('click', () => {
          if (!this.stemOverlayVisible) {
            this.stemOverlayVisible = true;
            this.stemToggleBtn.classList.add('is-primary');
            this.scene.setStemOverlayVisible(true);
          }
          this.scene.setHighlightedParts([anchor.partId], true);
          this.renderDrawer();
        });
        anchorList.appendChild(item);
      }
      anchorsBlock.appendChild(anchorList);
      this.drawerBodyEl.appendChild(anchorsBlock);
      return;
    }

    if (this.selectedPartId) {
      const part = getTrungPartById(this.selectedPartId);
      const backRow = document.createElement('div');
      backRow.className = 'drawer-actions';
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'pill-btn';
      backBtn.textContent = '← Danh sách 7 bộ phận';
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

      const headerCard = document.createElement('div');
      headerCard.className = 'detail-block';
      headerCard.innerHTML = `
        <span class="trung-tier-badge">${part.elevationTier}</span>
        <h4>${part.name}</h4>
        <p>${part.historicalRole}</p>
      `;

      const matCard = document.createElement('div');
      matCard.className = 'detail-block';
      matCard.innerHTML = `
        <h4>Vật liệu & Tạo hình</h4>
        <p>${part.materials}</p>
      `;

      const stemCard = document.createElement('div');
      stemCard.className = 'detail-block';
      stemCard.innerHTML = `
        <h4>Ý nghĩa STEM & Kết cấu</h4>
        <p>${part.stemMeaning}</p>
      `;

      this.drawerBodyEl.append(headerCard, matCard, stemCard);
      return;
    }

    const list = document.createElement('div');
    list.className = 'part-list';
    for (const part of TRUNG_PARTS) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'part-item';
      row.innerHTML = `
        <span class="part-dot" style="background:${part.accentHex}"></span>
        <span class="part-item-text">
          <strong>${part.shortLabel}</strong>
          <span>${part.elevationTier}</span>
        </span>
      `;
      row.addEventListener('click', () => this.handlePartSelected(part.id));
      list.appendChild(row);
    }
    this.drawerBodyEl.appendChild(list);
  }

  private renderBottomDock(): void {
    this.bottomDock.innerHTML = '';

    if (this.mode === 'explore') {
      const presetRow = document.createElement('div');
      presetRow.className = 'dock-row';

      for (const preset of TRUNG_CAMERA_PRESETS) {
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
      for (const part of TRUNG_PARTS) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `pill-btn${this.selectedPartId === part.id ? ' is-active' : ''}`;
        chip.textContent = part.shortLabel;
        chip.addEventListener('click', () => this.handlePartSelected(part.id));
        partsRow.appendChild(chip);
      }
      this.bottomDock.appendChild(partsRow);

      const caption = document.createElement('p');
      caption.className = 'dock-caption';
      if (this.selectedPartId) {
        const part = getTrungPartById(this.selectedPartId);
        caption.innerHTML = `<strong>${part.shortLabel} (${part.elevationTier}):</strong> ${part.historicalRole}`;
      } else {
        caption.textContent =
          'Kéo chuột để xoay 360°, cuộn để thu phóng, hoặc bấm trực tiếp vào Hai Bà Trưng, quân Vệ quốc, sông Hát Giang và thành lũy quân Hán.';
      }
      this.bottomDock.appendChild(caption);
      return;
    }

    if (this.mode === 'battle') {
      const step = getTrungBattleStep(this.battleState.stepIndex);
      const controlsRow = document.createElement('div');
      controlsRow.className = 'dock-row';

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'action-btn is-primary';
      playBtn.textContent = this.battleState.isPlaying ? '⏸ Tạm dừng' : '▶ Diễn biến tự động';
      playBtn.addEventListener('click', () => {
        this.battleState = toggleTrungBattlePlaying(this.battleState);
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
      prevBtn.textContent = '← Bước trước';
      prevBtn.addEventListener('click', () => {
        this.stopBattleTimer();
        this.battleState = { ...prevTrungBattleStep(this.battleState), isPlaying: false };
        this.scene.setBattleStep(this.battleState.stepIndex);
        this.renderBottomDock();
      });

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'pill-btn';
      nextBtn.textContent = 'Bước tiếp →';
      nextBtn.addEventListener('click', () => {
        this.stopBattleTimer();
        this.battleState = { ...nextTrungBattleStep(this.battleState), isPlaying: false };
        this.scene.setBattleStep(this.battleState.stepIndex);
        this.renderBottomDock();
      });

      controlsRow.append(playBtn, prevBtn, nextBtn);

      for (const s of TRUNG_BATTLE_STEPS) {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = `pill-btn${s.stepNumber - 1 === this.battleState.stepIndex ? ' is-active' : ''}`;
        pill.textContent = `${s.stepNumber}. ${s.title}`;
        pill.addEventListener('click', () => {
          this.stopBattleTimer();
          this.battleState = {
            ...setTrungBattleStep(this.battleState, s.stepNumber - 1),
            isPlaying: false,
          };
          this.scene.setBattleStep(this.battleState.stepIndex);
          this.renderBottomDock();
        });
        controlsRow.appendChild(pill);
      }

      const sliderRow = document.createElement('div');
      sliderRow.className = 'journey-slider-row';
      const sliderLabel = document.createElement('span');
      sliderLabel.className = 'counter-pill';
      sliderLabel.textContent = `Giai đoạn ${step.stepNumber}/${TRUNG_BATTLE_STEPS.length}`;
      const slider = document.createElement('input');
      slider.type = 'range';
      slider.className = 'journey-slider';
      slider.min = '0';
      slider.max = String(TRUNG_BATTLE_STEPS.length - 1);
      slider.value = String(this.battleState.stepIndex);
      slider.setAttribute('aria-label', 'Thanh trượt diễn biến trận đánh Hai Bà Trưng');
      slider.addEventListener('input', () => {
        this.stopBattleTimer();
        this.battleState = {
          ...setTrungBattleStep(this.battleState, Number(slider.value)),
          isPlaying: false,
        };
        this.scene.setBattleStep(this.battleState.stepIndex);
        this.renderBottomDock();
      });
      sliderRow.append(sliderLabel, slider);

      const info = document.createElement('p');
      info.className = 'dock-caption';
      info.innerHTML = `<span class="trung-tier-badge">${step.tacticalTag}</span> <strong>${step.title}:</strong> ${step.summary}`;

      this.bottomDock.append(controlsRow, sliderRow, info);
      return;
    }

    // Quiz Mode ('quiz')
    const total = TRUNG_QUIZ_QUESTIONS.length;
    if (this.quizState.finished) {
      const doneRow = document.createElement('div');
      doneRow.className = 'dock-row';
      doneRow.innerHTML = `<span class="score-pill">Hoàn thành! Điểm thử thách STEM: ${this.quizState.score}/${total}</span>`;
      const restartBtn = document.createElement('button');
      restartBtn.type = 'button';
      restartBtn.className = 'action-btn is-primary';
      restartBtn.textContent = 'Thử thách lại';
      restartBtn.addEventListener('click', () => {
        this.quizState = resetTrungQuiz();
        this.showQuizHint = false;
        this.scene.setHighlightedParts([], false);
        this.renderBottomDock();
      });
      doneRow.appendChild(restartBtn);
      this.bottomDock.appendChild(doneRow);
      return;
    }

    const q = TRUNG_QUIZ_QUESTIONS[this.quizState.currentIndex];
    const headerRow = document.createElement('div');
    headerRow.className = 'dock-row';
    headerRow.innerHTML = `
      <span class="score-pill">Câu ${this.quizState.currentIndex + 1}/${total} • Điểm: ${this.quizState.score}</span>
      <strong>${q.prompt}</strong>
    `;

    const choicesRow = document.createElement('div');
    choicesRow.className = 'dock-row';
    for (const part of TRUNG_PARTS) {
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
        this.quizState = nextTrungQuizQuestion(this.quizState, total);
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
          : `<strong>Chưa đúng:</strong> Bộ phận bạn vừa chọn là "${getTrungPartById(this.quizState.selectedPartId!).shortLabel}". Hãy quan sát sa bàn hoặc bấm Xem gợi ý nhé!`;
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
