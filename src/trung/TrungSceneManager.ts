import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  TRUNG_CAMERA_PRESETS,
  getTrungBattleStep,
  getTrungPartById,
  type TrungCameraPose,
  type TrungPartId,
  type TrungVec3,
} from './trungData';
import { buildTrungModel, type TrungModelRig } from './trungModel';
import { createTrungTextures, type TrungTextureBundle } from './trungTextures';

export type TrungAppMode = 'explore' | 'battle' | 'quiz';

export interface TrungHoverPayload {
  partId: TrungPartId;
  clientX: number;
  clientY: number;
}

export interface TrungSceneCallbacks {
  onPartSelected: (partId: TrungPartId) => void;
  onQuizPartClicked: (partId: TrungPartId) => void;
  onHoverChanged: (hover: TrungHoverPayload | null) => void;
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

export class TrungSceneManager {
  private readonly container: HTMLElement;
  private readonly callbacks: TrungSceneCallbacks;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private readonly envRT: THREE.WebGLRenderTarget;

  private readonly textures: TrungTextureBundle;
  private readonly rig: TrungModelRig;

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNDC = new THREE.Vector2();
  private readonly pointerDownPos = new THREE.Vector2();

  private mode: TrungAppMode = 'explore';
  private highlightedParts: TrungPartId[] = [];
  private hoveredPart: TrungPartId | null = null;
  private emissiveBackups: EmissiveBackup[] = [];
  private cameraTween: CameraTween | null = null;

  private rafId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: TrungSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xedf2ea);
    this.scene.fog = new THREE.Fog(0xedf2ea, 36, 72);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 140);
    const overview = TRUNG_CAMERA_PRESETS[0];
    this.camera.position.set(overview.position.x, overview.position.y, overview.position.z);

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
    this.controls.target.set(overview.target.x, overview.target.y, overview.target.z);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.minDistance = 4.5;
    this.controls.maxDistance = 36;
    this.controls.update();
    this.controls.addEventListener('start', () => {
      this.cameraTween = null;
    });

    this.setupLighting();

    this.textures = createTrungTextures();
    this.rig = buildTrungModel(this.textures);
    this.scene.add(this.rig.exportRoot);
    this.scene.add(this.rig.extrasRoot);

    void document.fonts?.ready.then(() => {
      if (!this.disposed) {
        this.textures.refreshTextTextures();
      }
    });

    this.bindEvents();
    this.animate();
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight(0xfffef8, 0x8ea184, 0.78);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff7e6, 1.55);
    key.position.set(8.5, 16.0, 14.0);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 48;
    key.shadow.camera.left = -12;
    key.shadow.camera.right = 12;
    key.shadow.camera.top = 12;
    key.shadow.camera.bottom = -10;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0xe0f2fe, 0.52);
    fill.position.set(-10.0, 8.5, 10.5);
    this.scene.add(fill);
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      this.pointerDownPos.set(e.clientX, e.clientY);
    };

    const onPointerMove = (e: PointerEvent) => {
      const partId = this.pickPartAtClient(e.clientX, e.clientY);
      dom.style.cursor = partId ? 'pointer' : 'grab';

      if (partId !== this.hoveredPart) {
        this.hoveredPart = partId;
        this.refreshHighlights();
      }

      this.callbacks.onHoverChanged(
        partId ? { partId, clientX: e.clientX, clientY: e.clientY } : null,
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 6) return;

      const partId = this.pickPartAtClient(e.clientX, e.clientY);
      if (!partId) return;

      if (this.mode === 'quiz') {
        this.callbacks.onQuizPartClicked(partId);
      } else {
        this.callbacks.onPartSelected(partId);
      }
    };

    const onPointerLeave = () => {
      if (this.hoveredPart !== null) {
        this.hoveredPart = null;
        this.refreshHighlights();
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

  private pickPartAtClient(clientX: number, clientY: number): TrungPartId | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    const hits = this.raycaster.intersectObject(this.rig.exportRoot, true);
    for (const hit of hits) {
      if (!hit.object.visible) continue;
      const partId = hit.object.userData.partId as TrungPartId | undefined;
      if (partId) {
        return partId;
      }
    }
    return null;
  }

  public setMode(mode: TrungAppMode): void {
    this.mode = mode;
    this.hoveredPart = null;
    if (mode !== 'battle') {
      this.rig.setBattleStepVisual(null);
    }
    if (mode !== 'explore') {
      this.highlightedParts = [];
      this.refreshHighlights();
    }
  }

  public setBattleStep(stepIndex: number | null): void {
    if (stepIndex === null) {
      this.rig.setBattleStepVisual(null);
      this.highlightedParts = [];
      this.refreshHighlights();
      return;
    }

    const step = getTrungBattleStep(stepIndex);
    this.rig.setBattleStepVisual(step.routeKind);
    this.highlightedParts = [...step.highlightParts];
    this.refreshHighlights();
    this.tweenPose(step.camera, 0.8);
  }

  public setStemOverlayVisible(visible: boolean): void {
    this.rig.setStemOverlayVisible(visible);
  }

  public setHighlightedParts(ids: readonly TrungPartId[], focusFirst = false): void {
    this.highlightedParts = [...ids];
    this.refreshHighlights();
    if (focusFirst && ids.length === 1) {
      const info = getTrungPartById(ids[0]);
      this.tweenPose(info.focusCamera);
    }
  }

  public focusCamera(pos: TrungVec3, target: TrungVec3): void {
    this.tweenCamera(pos, target);
  }

  public setCameraPreset(presetId: string): void {
    const preset = TRUNG_CAMERA_PRESETS.find((p) => p.id === presetId) ?? TRUNG_CAMERA_PRESETS[0];
    this.tweenPose(preset);
  }

  private tweenPose(pose: TrungCameraPose, duration = 0.72): void {
    this.tweenCamera(pose.position, pose.target, duration);
  }

  private tweenCamera(pos: TrungVec3, target: TrungVec3, duration = 0.72): void {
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
    const tint = (pid: TrungPartId | null, hex: number, intensity: number) => {
      if (!pid) return;
      const objs = this.rig.partGroups.get(pid);
      if (!objs) return;
      for (const root of objs) {
        root.traverse((obj) => {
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
      }
    };

    for (const pid of this.highlightedParts) {
      tint(pid, 0xfbbf24, 0.22);
    }
    if (this.hoveredPart && !this.highlightedParts.includes(this.hoveredPart)) {
      tint(this.hoveredPart, 0xfef08a, 0.14);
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
      anchor.download = 'sa-ban-khoi-nghia-hai-ba-trung-3d.glb';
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
