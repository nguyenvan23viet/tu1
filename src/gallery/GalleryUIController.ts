import { MODEL_SWITCHER_ITEMS, type UnifiedModelId } from '../modelTypes';
import {
  GALLERY_EXHIBITS,
  GALLERY_ROOMS,
  getExhibitsForRoom,
  getGalleryExhibitById,
  getGalleryRoomById,
  type GalleryExhibitId,
  type GalleryViewId,
} from './galleryData';
import { GallerySceneManager, type GalleryHoverPayload } from './GallerySceneManager';
import {
  advanceGalleryTour,
  createGalleryNavState,
  selectGalleryExhibit,
  selectGalleryView,
  stepGalleryRoom,
  toggleGalleryTour,
  type GalleryNavState,
} from './galleryState';

export class GalleryUIController {
  private readonly root: HTMLElement;
  private readonly onSwitchModel: (model: UnifiedModelId) => void;
  private readonly scene: GallerySceneManager;

  private navState: GalleryNavState = createGalleryNavState('overview');
  private drawerOpen = false;
  private tourTimer: number | null = null;

  private readonly hudEl: HTMLElement;
  private readonly viewButtons = new Map<GalleryViewId, HTMLButtonElement>();
  private readonly tourBtn: HTMLButtonElement;
  private readonly drawerToggleBtn: HTMLButtonElement;
  private readonly hoverTooltip: HTMLElement;
  private readonly drawerEl: HTMLElement;
  private readonly drawerTitleEl: HTMLElement;
  private readonly drawerBodyEl: HTMLElement;
  private readonly bottomDock: HTMLElement;
  private cleanupKeys: () => void = () => {};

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
    this.drawerEl.setAttribute('aria-label', 'Sơ đồ 3 phòng trưng bày STEM');

    this.drawerTitleEl = document.createElement('h2');
    this.drawerTitleEl.className = 'drawer-title';
    this.drawerBodyEl = document.createElement('div');
    this.drawerBodyEl.className = 'drawer-body';

    this.bottomDock = document.createElement('section');
    this.bottomDock.className = 'bottom-dock pointer-auto';

    this.tourBtn = document.createElement('button');
    this.drawerToggleBtn = document.createElement('button');

    this.scene = new GallerySceneManager(canvasHost, {
      onExhibitClicked: (id) => this.handleExhibitClick(id),
      onRoomSignClicked: (roomId) => this.handleSelectView(roomId),
      onHoverChanged: (hover) => this.handleHover(hover),
      onCameraUserDrag: () => {
        if (this.navState.tourActive) {
          this.stopTour();
        }
      },
    });

    this.buildDOM();
    this.bindKeys();
    this.syncUI();
  }

  private buildDOM(): void {
    const topBar = document.createElement('header');
    topBar.className = 'top-bar';

    const brand = document.createElement('div');
    brand.className = 'brand-card pointer-auto';
    brand.innerHTML = `<span class="brand-badge">STEM 3D</span><h1 class="brand-title">Phòng trưng bày</h1>`;

    const modelSwitch = document.createElement('div');
    modelSwitch.className = 'model-switcher';
    modelSwitch.setAttribute('aria-label', 'Chọn mô hình STEM');

    for (const m of MODEL_SWITCHER_ITEMS) {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `model-pill${m.id === 'gallery' ? ' is-active' : ''}`;
      pill.textContent = m.label;
      if (m.id !== 'gallery') {
        pill.addEventListener('click', () => this.onSwitchModel(m.id));
      }
      modelSwitch.appendChild(pill);
    }
    brand.appendChild(modelSwitch);
    topBar.appendChild(brand);

    const tabs = document.createElement('nav');
    tabs.className = 'mode-tabs pointer-auto';
    tabs.setAttribute('aria-label', 'Chọn căn phòng trưng bày');

    const viewDefs: { id: GalleryViewId; label: string }[] = [
      { id: 'overview', label: 'Toàn cảnh 3 phòng' },
      { id: 'animals', label: '1. Cơ thể động vật' },
      { id: 'human', label: '2. Cơ thể con người' },
      { id: 'food-chain', label: '3. Chuỗi thức ăn' },
    ];
    for (const def of viewDefs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mode-tab${def.id === 'overview' ? ' is-active' : ''}`;
      btn.textContent = def.label;
      btn.addEventListener('click', () => this.handleSelectView(def.id));
      tabs.appendChild(btn);
      this.viewButtons.set(def.id, btn);
    }
    topBar.appendChild(tabs);

    const actions = document.createElement('div');
    actions.className = 'toolbar-actions pointer-auto';

    this.tourBtn.type = 'button';
    this.tourBtn.className = 'action-btn';
    this.tourBtn.textContent = 'Tự động tham quan';
    this.tourBtn.addEventListener('click', () => this.handleToggleTour());
    actions.appendChild(this.tourBtn);

    this.drawerToggleBtn.type = 'button';
    this.drawerToggleBtn.className = 'action-btn';
    this.drawerToggleBtn.textContent = 'Sơ đồ 3 phòng';
    this.drawerToggleBtn.addEventListener('click', () => {
      this.drawerOpen = !this.drawerOpen;
      this.renderDrawer();
    });
    actions.appendChild(this.drawerToggleBtn);

    topBar.appendChild(actions);

    const drawerHeader = document.createElement('div');
    drawerHeader.className = 'drawer-header';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'drawer-close';
    closeBtn.textContent = 'Đóng';
    closeBtn.addEventListener('click', () => {
      this.drawerOpen = false;
      this.renderDrawer();
    });
    this.drawerTitleEl.textContent = '3 Căn phòng trưng bày STEM';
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

  private bindKeys(): void {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === '0') this.handleSelectView('overview');
      else if (e.key === '1') this.handleSelectView('animals');
      else if (e.key === '2') this.handleSelectView('human');
      else if (e.key === '3') this.handleSelectView('food-chain');
    };
    window.addEventListener('keydown', onKeyDown);
    this.cleanupKeys = () => window.removeEventListener('keydown', onKeyDown);
  }

  private clearTourTimer(): void {
    if (this.tourTimer !== null) {
      window.clearInterval(this.tourTimer);
      this.tourTimer = null;
    }
  }

  private stopTour(): void {
    this.clearTourTimer();
    this.navState = { ...this.navState, tourActive: false };
    this.syncUI();
  }

  private handleToggleTour(): void {
    this.navState = toggleGalleryTour(this.navState);
    this.clearTourTimer();
    if (this.navState.tourActive) {
      this.scene.focusView(this.navState.activeView);
      this.tourTimer = window.setInterval(() => {
        this.navState = advanceGalleryTour(this.navState);
        this.scene.focusView(this.navState.activeView);
        this.syncUI();
      }, 4800);
    }
    this.syncUI();
  }

  private handleSelectView(view: GalleryViewId): void {
    this.clearTourTimer();
    this.navState = selectGalleryView(this.navState, view);
    this.scene.focusView(view);
    this.syncUI();
  }

  private handleStepRoom(delta: 1 | -1): void {
    this.clearTourTimer();
    this.navState = stepGalleryRoom(this.navState, delta);
    this.scene.focusView(this.navState.activeView);
    this.syncUI();
  }

  private handleExhibitClick(id: GalleryExhibitId): void {
    this.clearTourTimer();
    if (this.navState.selectedExhibitId === id) {
      // Second click on already-focused exhibit enters its full interactive studio!
      this.onSwitchModel(getGalleryExhibitById(id).modelId);
      return;
    }
    this.navState = selectGalleryExhibit(this.navState, id);
    this.scene.focusExhibit(id);
    this.syncUI();
  }

  private handleHover(hover: GalleryHoverPayload | null): void {
    if (!hover) {
      this.hoverTooltip.hidden = true;
      return;
    }
    let text = '';
    if (hover.exhibitId) {
      const ex = getGalleryExhibitById(hover.exhibitId);
      text =
        this.navState.selectedExhibitId === ex.id
          ? `${ex.title} — Bấm lần nữa để mở mô hình tương tác`
          : `${ex.title} — Bấm để xem cận cảnh`;
    } else if (hover.roomSignId) {
      const room = getGalleryRoomById(hover.roomSignId);
      text = `Phòng ${room.number}: ${room.title} (Bấm để vào phòng)`;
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

  private syncUI(): void {
    this.viewButtons.forEach((btn, id) => {
      btn.classList.toggle('is-active', id === this.navState.activeView);
    });
    this.tourBtn.classList.toggle('is-energy', this.navState.tourActive);
    this.tourBtn.textContent = this.navState.tourActive ? 'Dừng tham quan' : 'Tự động tham quan';
    this.renderDrawer();
    this.renderBottomDock();
  }

  private renderDrawer(): void {
    this.drawerEl.hidden = !this.drawerOpen;
    if (this.drawerEl.hidden) return;

    this.drawerBodyEl.innerHTML = '';
    for (const room of GALLERY_ROOMS) {
      const card = document.createElement('div');
      card.className = `step-card${this.navState.activeView === room.id ? ' is-active' : ''}`;
      card.style.cursor = 'pointer';
      card.style.borderLeft = `4px solid ${room.accentHex}`;
      card.innerHTML = `<strong>Phòng ${room.number}: ${room.title}</strong><p>${room.description}</p>`;
      card.addEventListener('click', () => this.handleSelectView(room.id));
      this.drawerBodyEl.appendChild(card);

      const list = document.createElement('div');
      list.className = 'part-list';
      list.style.marginBottom = '10px';
      for (const ex of getExhibitsForRoom(room.id)) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'part-item';
        b.innerHTML = `<span class="part-num" style="background:${room.accentHex};color:#fff;">•</span><span><strong>${ex.title}</strong><small>${ex.badgeText}</small></span>`;
        b.addEventListener('click', () => {
          this.navState = selectGalleryExhibit(this.navState, ex.id);
          this.scene.focusExhibit(ex.id);
          this.syncUI();
        });
        list.appendChild(b);
      }
      this.drawerBodyEl.appendChild(list);
    }
  }

  private renderBottomDock(): void {
    this.bottomDock.innerHTML = '';

    if (this.navState.activeView === 'overview') {
      const head = document.createElement('div');
      head.className = 'practice-header-row';
      head.innerHTML = `
        <p class="practice-instruction">
          <strong>Toàn cảnh 3 căn phòng trưng bày STEM 3D:</strong> Chọn một căn phòng để bước vào tham quan hoặc bấm trực tiếp lên mô hình trên bệ trưng bày.
        </p>
        <div class="practice-counters">
          <span class="counter-pill">3 Phòng • ${GALLERY_EXHIBITS.length} Sản phẩm 3D</span>
        </div>
      `;
      this.bottomDock.appendChild(head);

      const grid = document.createElement('div');
      grid.className = 'gallery-room-grid';

      for (const room of GALLERY_ROOMS) {
        const exhibits = getExhibitsForRoom(room.id);
        const card = document.createElement('div');
        card.className = 'gallery-room-card';
        card.style.borderTop = `4px solid ${room.accentHex}`;

        const top = document.createElement('div');
        top.className = 'gallery-room-card-top';
        top.innerHTML = `
          <div>
            <span class="gallery-room-badge" style="color:${room.accentHex}">Phòng ${room.number}</span>
            <strong class="gallery-room-name">${room.title}</strong>
          </div>
          <button type="button" class="action-btn is-primary gallery-enter-btn" style="background:${room.accentHex};border-color:${room.accentHex}">Vào phòng →</button>
        `;
        top
          .querySelector('.gallery-enter-btn')
          ?.addEventListener('click', () => this.handleSelectView(room.id));
        card.appendChild(top);

        const tags = document.createElement('div');
        tags.className = 'gallery-exhibit-pills';
        for (const ex of exhibits) {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'tray-chip';
          chip.textContent = ex.shortLabel;
          chip.addEventListener('click', () => this.handleExhibitClick(ex.id));
          tags.appendChild(chip);
        }
        card.appendChild(tags);
        grid.appendChild(card);
      }

      this.bottomDock.appendChild(grid);
      return;
    }

    // Inside Room View ("animals" | "human" | "food-chain")
    const room = getGalleryRoomById(this.navState.activeView);
    const exhibits = getExhibitsForRoom(room.id);
    const selectedEx = this.navState.selectedExhibitId
      ? getGalleryExhibitById(this.navState.selectedExhibitId)
      : null;

    const header = document.createElement('div');
    header.className = 'practice-header-row';
    header.innerHTML = `
      <p class="practice-instruction">
        <strong style="color:${room.accentHex}">Phòng ${room.number}: ${room.title}</strong> — ${
          selectedEx ? `${selectedEx.title}: ${selectedEx.summary}` : room.description
        }
      </p>
    `;

    const navActions = document.createElement('div');
    navActions.className = 'practice-actions';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'action-btn';
    prevBtn.textContent = '← Phòng trước';
    prevBtn.addEventListener('click', () => this.handleStepRoom(-1));

    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'action-btn';
    allBtn.textContent = 'Toàn cảnh';
    allBtn.addEventListener('click', () => this.handleSelectView('overview'));

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'action-btn';
    nextBtn.textContent = 'Phòng tiếp →';
    nextBtn.addEventListener('click', () => this.handleStepRoom(1));

    navActions.append(prevBtn, allBtn, nextBtn);
    header.appendChild(navActions);
    this.bottomDock.appendChild(header);

    const strip = document.createElement('div');
    strip.className = 'gallery-exhibit-strip';

    for (const ex of exhibits) {
      const isSelected = this.navState.selectedExhibitId === ex.id;
      const card = document.createElement('div');
      card.className = `gallery-exhibit-card${isSelected ? ' is-selected' : ''}`;

      const infoBtn = document.createElement('button');
      infoBtn.type = 'button';
      infoBtn.className = 'gallery-exhibit-focus';
      infoBtn.innerHTML = `<strong>${ex.title}</strong><span>${ex.badgeText}</span>`;
      infoBtn.addEventListener('click', () => {
        this.navState = selectGalleryExhibit(this.navState, ex.id);
        this.scene.focusExhibit(ex.id);
        this.syncUI();
      });

      const launchBtn = document.createElement('button');
      launchBtn.type = 'button';
      launchBtn.className = 'action-btn is-primary';
      launchBtn.textContent = 'Mở mô hình 3D →';
      launchBtn.addEventListener('click', () => this.onSwitchModel(ex.modelId));

      card.append(infoBtn, launchBtn);
      strip.appendChild(card);
    }

    this.bottomDock.appendChild(strip);
  }

  public dispose(): void {
    this.clearTourTimer();
    this.cleanupKeys();
    this.scene.dispose();
    this.hudEl.remove();
    this.hoverTooltip.remove();
  }
}
