import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  GALLERY_OVERVIEW_CAMERA,
  getGalleryExhibitById,
  getGalleryRoomById,
  type GalleryExhibitId,
  type GalleryRoomId,
  type GalleryVec3,
  type GalleryViewId,
} from './galleryData';
import { buildGalleryModel, type GalleryModelRig } from './galleryModel';
import { createGalleryTextures, type GalleryTextureBundle } from './galleryTextures';

export interface GalleryHoverPayload {
  exhibitId: GalleryExhibitId | null;
  roomSignId: GalleryRoomId | null;
  clientX: number;
  clientY: number;
}

export interface GallerySceneCallbacks {
  onExhibitClicked: (id: GalleryExhibitId) => void;
  onRoomSignClicked: (roomId: GalleryRoomId) => void;
  onHoverChanged: (hover: GalleryHoverPayload | null) => void;
  onCameraUserDrag: () => void;
}

interface CameraTween {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  elapsed: number;
  duration: number;
}

export class GallerySceneManager {
  private readonly container: HTMLElement;
  private readonly callbacks: GallerySceneCallbacks;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private readonly envRT: THREE.WebGLRenderTarget;

  private readonly textures: GalleryTextureBundle;
  private readonly rig: GalleryModelRig;

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNDC = new THREE.Vector2();
  private readonly pointerDownPos = new THREE.Vector2();

  private hoveredExhibit: GalleryExhibitId | null = null;
  private cameraTween: CameraTween | null = null;

  private rafId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: GallerySceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xe6ece9);
    this.scene.fog = new THREE.Fog(0xe6ece9, 64, 128);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.2, 180);
    this.camera.position.set(
      GALLERY_OVERVIEW_CAMERA.position.x,
      GALLERY_OVERVIEW_CAMERA.position.y,
      GALLERY_OVERVIEW_CAMERA.position.z,
    );

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.25;

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(
      GALLERY_OVERVIEW_CAMERA.target.x,
      GALLERY_OVERVIEW_CAMERA.target.y,
      GALLERY_OVERVIEW_CAMERA.target.z,
    );
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 72;
    this.controls.update();
    this.controls.addEventListener('start', () => {
      this.cameraTween = null;
      this.callbacks.onCameraUserDrag();
    });

    this.setupLighting();

    this.textures = createGalleryTextures();
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        if (!this.disposed) {
          this.textures.refreshTextTextures();
        }
      });
    }

    this.rig = buildGalleryModel(this.textures);
    this.scene.add(this.rig.exportRoot);
    this.scene.add(this.rig.extrasRoot);

    this.bindEvents();
    this.animate();
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight(0xf9fcff, 0x9aa39b, 0.78);
    this.scene.add(hemi);

    const sunKey = new THREE.DirectionalLight(0xfff7ea, 1.35);
    sunKey.position.set(12, 26, 28);
    sunKey.castShadow = true;
    sunKey.shadow.mapSize.set(2048, 2048);
    sunKey.shadow.camera.near = 4;
    sunKey.shadow.camera.far = 90;
    sunKey.shadow.camera.left = -36;
    sunKey.shadow.camera.right = 36;
    sunKey.shadow.camera.top = 18;
    sunKey.shadow.camera.bottom = -18;
    sunKey.shadow.bias = -0.0005;
    this.scene.add(sunKey);

    const fillLeft = new THREE.DirectionalLight(0xe4f3ff, 0.45);
    fillLeft.position.set(-28, 12, 18);
    this.scene.add(fillLeft);

    // Warm overhead museum track fills centered inside each of the 3 rooms
    for (const rx of [-19, 0, 19]) {
      const pLight = new THREE.PointLight(0xfff5e0, 18, 24, 1.6);
      pLight.position.set(rx, 7.2, -0.5);
      this.scene.add(pLight);
    }
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      this.pointerDownPos.set(e.clientX, e.clientY);
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = this.pickAtClient(e.clientX, e.clientY);
      if (!hit) {
        dom.style.cursor = 'grab';
        if (this.hoveredExhibit !== null) {
          this.hoveredExhibit = null;
          this.rig.setHoveredExhibit(null);
        }
        this.callbacks.onHoverChanged(null);
        return;
      }

      const exhibitId =
        (hit.object.userData.galleryExhibitId as GalleryExhibitId | undefined) ?? null;
      const roomSignId =
        (hit.object.userData.galleryRoomSignId as GalleryRoomId | undefined) ?? null;
      const interactive = exhibitId !== null || roomSignId !== null;
      dom.style.cursor = interactive ? 'pointer' : 'grab';

      if (exhibitId !== this.hoveredExhibit) {
        this.hoveredExhibit = exhibitId;
        this.rig.setHoveredExhibit(exhibitId);
      }

      this.callbacks.onHoverChanged(
        interactive ? { exhibitId, roomSignId, clientX: e.clientX, clientY: e.clientY } : null,
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 6) return;

      const hit = this.pickAtClient(e.clientX, e.clientY);
      if (!hit) return;

      const exhibitId = hit.object.userData.galleryExhibitId as GalleryExhibitId | undefined;
      if (exhibitId) {
        this.callbacks.onExhibitClicked(exhibitId);
        return;
      }

      const roomSignId = hit.object.userData.galleryRoomSignId as GalleryRoomId | undefined;
      if (roomSignId) {
        this.callbacks.onRoomSignClicked(roomSignId);
      }
    };

    const onPointerLeave = () => {
      if (this.hoveredExhibit !== null) {
        this.hoveredExhibit = null;
        this.rig.setHoveredExhibit(null);
      }
      this.callbacks.onHoverChanged(null);
    };

    const onResize = () => {
      if (this.disposed) return;
      const nw = this.container.clientWidth || window.innerWidth;
      const nh = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = nw / nh;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(nw, nh);
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('resize', onResize);

    this.cleanupEvents = () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
    };
  }

  private cleanupEvents: () => void = () => {};

  private pickAtClient(clientX: number, clientY: number): THREE.Intersection | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    const hits = this.raycaster.intersectObjects([this.rig.exportRoot], true);
    for (const hit of hits) {
      if (!hit.object.visible) continue;
      if (hit.object.userData.galleryExhibitId || hit.object.userData.galleryRoomSignId) {
        return hit;
      }
    }
    return null;
  }

  public focusView(view: GalleryViewId): void {
    this.rig.setSelectedExhibit(null);
    this.rig.setActiveRoom(view === 'overview' ? null : view);
    if (view === 'overview') {
      this.tweenCamera(GALLERY_OVERVIEW_CAMERA.position, GALLERY_OVERVIEW_CAMERA.target, 0.9);
      return;
    }
    const room = getGalleryRoomById(view);
    this.tweenCamera(room.camera.position, room.camera.target, 0.85);
  }

  public focusExhibit(exhibitId: GalleryExhibitId): void {
    const ex = getGalleryExhibitById(exhibitId);
    this.rig.setActiveRoom(ex.roomId);
    this.rig.setSelectedExhibit(exhibitId);
    this.tweenCamera(ex.focusCamera.position, ex.focusCamera.target, 0.78);
  }

  private tweenCamera(pos: GalleryVec3, target: GalleryVec3, duration = 0.85): void {
    if (this.reducedMotion) {
      this.camera.position.set(pos.x, pos.y, pos.z);
      this.controls.target.set(target.x, target.y, target.z);
      this.controls.update();
      this.cameraTween = null;
      return;
    }
    this.cameraTween = {
      startPos: this.camera.position.clone(),
      endPos: new THREE.Vector3(pos.x, pos.y, pos.z),
      startTarget: this.controls.target.clone(),
      endTarget: new THREE.Vector3(target.x, target.y, target.z),
      elapsed: 0,
      duration,
    };
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    if (!this.reducedMotion) {
      this.elapsed += dt;
    }

    if (this.cameraTween) {
      this.cameraTween.elapsed += dt;
      const rawT = Math.min(1, this.cameraTween.elapsed / this.cameraTween.duration);
      const ease = 1 - Math.pow(1 - rawT, 3);
      this.camera.position.lerpVectors(this.cameraTween.startPos, this.cameraTween.endPos, ease);
      this.controls.target.lerpVectors(
        this.cameraTween.startTarget,
        this.cameraTween.endTarget,
        ease,
      );
      if (rawT >= 1) this.cameraTween = null;
    }

    this.rig.update(dt, this.elapsed, this.reducedMotion);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.cleanupEvents();
    this.controls.dispose();
    this.rig.dispose();
    this.textures.dispose();
    this.envRT.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
