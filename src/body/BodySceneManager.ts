import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  BODY_CAMERA_VIEWS,
  getBodyOrganById,
  type BodyOrganId,
  type BodyVec3,
  type CoordinationScenario,
} from './bodyData';
import type { BodyAssemblyState } from './bodyAssemblyState';
import { buildBodyModel, type BodyModelRig } from './bodyModel';
import type { FrontWallMode } from './anatomyMuscles';
import { createBodyTextures, type BodyTextureBundle } from './bodyTextures';

export type BodyAppMode = 'explore' | 'assemble' | 'coordinate';

export interface BodyHoverPayload {
  organId: BodyOrganId | null;
  socketId: BodyOrganId | null;
  clientX: number;
  clientY: number;
}

export interface BodySceneCallbacks {
  onOrganSelected: (organId: BodyOrganId) => void;
  onOrganPieceClick: (organId: BodyOrganId) => void;
  onSocketClick: (socketId: BodyOrganId) => void;
  onHoverChanged: (hover: BodyHoverPayload | null) => void;
}

interface EmissiveBackup {
  material: THREE.MeshStandardMaterial;
  emissiveHex: number;
  emissiveIntensity: number;
}

interface CameraTween {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  elapsed: number;
  duration: number;
}

export class BodySceneManager {
  private readonly container: HTMLElement;
  private readonly callbacks: BodySceneCallbacks;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private readonly envRT: THREE.WebGLRenderTarget;

  private readonly textures: BodyTextureBundle;
  private readonly rig: BodyModelRig;

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNDC = new THREE.Vector2();
  private readonly pointerDownPos = new THREE.Vector2();

  private mode: BodyAppMode = 'explore';
  private selectedOrganId: BodyOrganId | null = null;
  private hoveredOrganId: BodyOrganId | null = null;
  private emissiveBackups: EmissiveBackup[] = [];
  private cameraTween: CameraTween | null = null;

  private rafId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: BodySceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0c0f14);
    this.scene.fog = new THREE.Fog(0x0c0f14, 42, 78);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 140);
    const front = BODY_CAMERA_VIEWS[0];
    this.camera.position.set(front.position.x, front.position.y, front.position.z);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.28;

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(front.target.x, front.target.y, front.target.z);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.52;
    this.controls.minDistance = 6.0;
    this.controls.maxDistance = 46;
    this.controls.update();
    this.controls.addEventListener('start', () => {
      this.cameraTween = null;
    });

    this.setupLighting();

    this.textures = createBodyTextures();
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        if (!this.disposed) {
          this.textures.refreshTextTextures();
        }
      });
    }

    this.rig = buildBodyModel(this.textures);
    this.scene.add(this.rig.exportRoot);
    this.scene.add(this.rig.extrasRoot);

    this.bindEvents();
    this.animate();
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x262b38, 0.72);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff5e8, 1.55);
    key.position.set(9.5, 19.0, 14.0);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 48;
    key.shadow.camera.left = -10;
    key.shadow.camera.right = 10;
    key.shadow.camera.top = 18;
    key.shadow.camera.bottom = -4;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0xcce7ff, 0.58);
    fill.position.set(-10.0, 11.0, 12.0);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight(0x60a5fa, 0.65);
    rim.position.set(-4.0, 14.0, -14.0);
    this.scene.add(rim);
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
        if (this.hoveredOrganId !== null) {
          this.hoveredOrganId = null;
          this.refreshHighlights();
        }
        this.callbacks.onHoverChanged(null);
        return;
      }

      const organId = (hit.object.userData.organId as BodyOrganId | undefined) ?? null;
      const socketId = (hit.object.userData.socketId as BodyOrganId | undefined) ?? null;
      const interactive = organId !== null || (this.mode === 'assemble' && socketId !== null);
      dom.style.cursor = interactive ? 'pointer' : 'grab';

      if (organId !== this.hoveredOrganId) {
        this.hoveredOrganId = organId;
        this.refreshHighlights();
      }

      this.callbacks.onHoverChanged(
        interactive ? { organId, socketId, clientX: e.clientX, clientY: e.clientY } : null,
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 6) return;

      const hit = this.pickAtClient(e.clientX, e.clientY);
      if (!hit) return;

      const socketId = hit.object.userData.socketId as BodyOrganId | undefined;
      const organId = hit.object.userData.organId as BodyOrganId | undefined;

      if (this.mode === 'assemble') {
        if (socketId) {
          this.callbacks.onSocketClick(socketId);
          return;
        }
        if (organId) {
          this.callbacks.onOrganPieceClick(organId);
        }
      } else if (organId) {
        this.selectOrgan(organId);
        this.callbacks.onOrganSelected(organId);
      }
    };

    const onResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', onResize);

    this.cleanupEvents = () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
    };
  }

  private cleanupEvents: () => void = () => {};

  private pickAtClient(clientX: number, clientY: number): THREE.Intersection | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    const hits = this.raycaster.intersectObjects([this.rig.exportRoot, this.rig.extrasRoot], true);
    for (const hit of hits) {
      if (!hit.object.visible) continue;
      if (hit.object.userData.organId || hit.object.userData.socketId) {
        return hit;
      }
    }
    return null;
  }

  public setMode(mode: BodyAppMode): void {
    this.mode = mode;
    this.hoveredOrganId = null;
    if (mode !== 'explore') {
      this.selectedOrganId = null;
    }
    this.rig.setAssemblyModeVisuals(mode === 'assemble');
    if (mode !== 'assemble') {
      this.rig.setReferenceGhost(false);
    }
    if (mode !== 'coordinate') {
      this.rig.setCoordinationVisual(false, null);
    }
    this.refreshHighlights();
  }

  public setCameraView(viewId: (typeof BODY_CAMERA_VIEWS)[number]['id']): void {
    const view = BODY_CAMERA_VIEWS.find((v) => v.id === viewId) ?? BODY_CAMERA_VIEWS[0];
    this.tweenCamera(view.position, view.target);
  }

  public selectOrgan(organId: BodyOrganId | null, focusCamera = true): void {
    this.selectedOrganId = organId;
    this.refreshHighlights();
    if (organId && focusCamera) {
      const info = getBodyOrganById(organId);
      this.tweenCamera(info.cameraPos, info.cameraTarget);
    }
  }

  public setExplodeFactor(factor01: number): void {
    this.rig.setExplodeFactor(factor01);
  }

  public setLayerVisibility(opts: {
    frontWallMode: FrontWallMode;
    showSkeleton: boolean;
    showLabels: boolean;
    hiddenOrgans?: ReadonlySet<BodyOrganId>;
  }): void {
    this.rig.setLayerVisibility(opts);
  }

  public setFrontWallMode(mode: FrontWallMode): void {
    this.rig.setFrontWallMode(mode);
  }

  public applyAssemblyState(state: BodyAssemblyState): void {
    this.rig.setAssemblyModeVisuals(true, state);
    this.selectedOrganId = state.selectedOrgan;
    this.refreshHighlights();
  }

  public setReferenceGhost(visible: boolean): void {
    this.rig.setReferenceGhost(visible);
  }

  public setCoordinationScenario(
    active: boolean,
    scenarioId: CoordinationScenario['id'] | null,
  ): void {
    this.rig.setCoordinationVisual(active, scenarioId);
  }

  private tweenCamera(pos: BodyVec3, target: BodyVec3, duration = 0.72): void {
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

  private refreshHighlights(): void {
    for (const backup of this.emissiveBackups) {
      backup.material.emissive.setHex(backup.emissiveHex);
      backup.material.emissiveIntensity = backup.emissiveIntensity;
    }
    this.emissiveBackups = [];

    const seen = new Set<THREE.MeshStandardMaterial>();
    const tint = (organId: BodyOrganId | null, hex: number, intensity: number) => {
      if (!organId) return;
      const unit = this.rig.organUnits.get(organId);
      if (!unit) return;
      unit.root.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (!m.isMesh) return;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          if (mat instanceof THREE.MeshStandardMaterial && !seen.has(mat)) {
            seen.add(mat);
            this.emissiveBackups.push({
              material: mat,
              emissiveHex: mat.emissive.getHex(),
              emissiveIntensity: mat.emissiveIntensity,
            });
            mat.emissive.setHex(hex);
            mat.emissiveIntensity = intensity;
          }
        }
      });
    };

    if (this.selectedOrganId) {
      tint(this.selectedOrganId, 0x38bdf8, 0.35);
    }
    if (this.hoveredOrganId && this.hoveredOrganId !== this.selectedOrganId) {
      tint(this.hoveredOrganId, 0xfef08a, 0.18);
    }
  }

  public async exportGLB(): Promise<void> {
    const exporter = new GLTFExporter();
    const glbBuffer = await exporter.parseAsync(this.rig.exportRoot, { binary: true });
    if (glbBuffer instanceof ArrayBuffer) {
      const blob = new Blob([glbBuffer], { type: 'model/gltf-binary' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'kham-pha-co-the-nguoi-3d.glb';
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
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
