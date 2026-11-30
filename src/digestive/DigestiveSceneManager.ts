import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  DIGESTIVE_CAMERA_PRESETS,
  PATHWAY_STAGES,
  getDigestiveOrganById,
  type DigestiveOrganId,
  type DigestiveVec3,
} from './digestiveData';
import { buildDigestiveModel, type DigestiveModelRig } from './digestiveModel';
import { createDigestiveTextures, type DigestiveTextureBundle } from './digestiveTextures';
import { STAGE_BANDS, type JourneyState } from './journeyState';

export type DigestiveMode = 'explore' | 'journey' | 'quiz';

export interface DigestiveHoverPayload {
  organId: DigestiveOrganId;
  clientX: number;
  clientY: number;
}

export interface DigestiveSceneCallbacks {
  onOrganSelected: (organId: DigestiveOrganId) => void;
  onOrganInteract: (organId: DigestiveOrganId) => void;
  onHoverChanged: (hover: DigestiveHoverPayload | null) => void;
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

export class DigestiveSceneManager {
  private readonly container: HTMLElement;
  private readonly callbacks: DigestiveSceneCallbacks;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private readonly envRT: THREE.WebGLRenderTarget;

  private readonly textures: DigestiveTextureBundle;
  private readonly rig: DigestiveModelRig;

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNDC = new THREE.Vector2();
  private readonly pointerDownPos = new THREE.Vector2();

  private mode: DigestiveMode = 'explore';
  private highlightedOrgans: DigestiveOrganId[] = [];
  private hoveredOrgan: DigestiveOrganId | null = null;
  private emissiveBackups: EmissiveBackup[] = [];
  private cameraTween: CameraTween | null = null;

  // Tactile animation state
  private targetProgress = 0;
  private displayProgress = 0;
  private bolusVisible = false;
  private mouthPulse = 0;
  private esophPulse = 0;
  private stomachPulse = 0;

  private rafId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: DigestiveSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xedf3ea);
    this.scene.fog = new THREE.Fog(0xedf3ea, 36, 68);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 120);
    const front = DIGESTIVE_CAMERA_PRESETS[0];
    this.camera.position.set(front.position.x, front.position.y, front.position.z);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.24;

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(front.target.x, front.target.y, front.target.z);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.minDistance = 5.5;
    this.controls.maxDistance = 42;
    this.controls.update();
    this.controls.addEventListener('start', () => {
      this.cameraTween = null;
    });

    this.setupLighting();

    this.textures = createDigestiveTextures(
      PATHWAY_STAGES.map((s) => ({ id: s.id, label: s.label })),
    );
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        if (!this.disposed) {
          this.textures.refreshTextTextures();
        }
      });
    }

    this.rig = buildDigestiveModel(this.textures);
    this.scene.add(this.rig.exportRoot);
    this.scene.add(this.rig.extrasRoot);

    this.bindEvents();
    this.animate();
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight(0xf8fbff, 0x99a88d, 0.78);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff7ea, 1.48);
    key.position.set(8.5, 16.0, 14.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 42;
    key.shadow.camera.left = -10;
    key.shadow.camera.right = 10;
    key.shadow.camera.top = 12;
    key.shadow.camera.bottom = -10;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0xe6f4ff, 0.55);
    fill.position.set(-9.0, 9.0, 12.0);
    this.scene.add(fill);
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      this.pointerDownPos.set(e.clientX, e.clientY);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (this.mode === 'quiz') {
        dom.style.cursor = 'grab';
        this.callbacks.onHoverChanged(null);
        return;
      }
      const organId = this.pickOrganAt(e.clientX, e.clientY);
      dom.style.cursor = organId ? 'pointer' : 'grab';
      if (organId !== this.hoveredOrgan) {
        this.hoveredOrgan = organId;
        this.refreshHighlights();
      }
      this.callbacks.onHoverChanged(
        organId ? { organId, clientX: e.clientX, clientY: e.clientY } : null,
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 6) return;

      const organId = this.pickOrganAt(e.clientX, e.clientY);
      if (!organId) return;

      if (this.mode === 'explore') {
        this.setHighlightedOrgans([organId], true);
        this.callbacks.onOrganSelected(organId);
      } else if (this.mode === 'journey') {
        this.callbacks.onOrganInteract(organId);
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

  private pickOrganAt(clientX: number, clientY: number): DigestiveOrganId | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    const hits = this.raycaster.intersectObject(this.rig.exportRoot, true);
    for (const hit of hits) {
      if (!hit.object.visible) continue;
      const organId = hit.object.userData.organId as DigestiveOrganId | undefined;
      if (organId) return organId;
    }
    return null;
  }

  public setMode(mode: DigestiveMode): void {
    this.mode = mode;
    this.hoveredOrgan = null;
    if (mode !== 'explore') {
      this.highlightedOrgans = [];
    }
    if (mode !== 'journey') {
      this.bolusVisible = false;
      this.rig.setFoodProgress(0, false);
      this.rig.updatePeristalsis(-1, 0);
    }
    this.refreshHighlights();
  }

  public setHighlightedOrgans(ids: readonly DigestiveOrganId[], focusFirst = false): void {
    this.highlightedOrgans = [...ids];
    this.refreshHighlights();
    if (focusFirst && ids.length === 1) {
      const organ = getDigestiveOrganById(ids[0]);
      this.tweenCamera(organ.cameraPos, organ.cameraTarget);
    }
  }

  public setCameraPreset(presetId: (typeof DIGESTIVE_CAMERA_PRESETS)[number]['id']): void {
    const preset =
      DIGESTIVE_CAMERA_PRESETS.find((p) => p.id === presetId) ?? DIGESTIVE_CAMERA_PRESETS[0];
    this.tweenCamera(preset.position, preset.target);
  }

  public setArrowsVisible(visible: boolean): void {
    this.rig.setArrowsVisible(visible);
  }

  public applyJourneyState(state: JourneyState, triggerPulse = false): void {
    this.targetProgress = state.overallProgress;
    this.bolusVisible = state.stage !== 'idle';
    if (!this.bolusVisible) {
      this.displayProgress = 0;
      this.rig.setFoodProgress(0, false);
      this.rig.updatePeristalsis(-1, 0);
      return;
    }

    if (triggerPulse) {
      if (state.stage === 'mouth') {
        this.mouthPulse = 1.0;
      } else if (
        state.stage === 'esophagus' ||
        (state.stage === 'stomach' && state.stomachChurns === 0)
      ) {
        this.esophPulse = 1.0;
      } else if (state.stage === 'stomach' || state.stomachChurns > 0) {
        this.stomachPulse = 1.0;
      }
    }
  }

  private tweenCamera(pos: DigestiveVec3, target: DigestiveVec3, duration = 0.72): void {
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
    const tintOrgan = (organId: DigestiveOrganId, hex: number, intensity: number) => {
      const roots = this.rig.organMeshes.get(organId);
      if (!roots) return;
      for (const root of roots) {
        root.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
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

    for (const oid of this.highlightedOrgans) {
      tintOrgan(oid, 0xffa833, 0.25);
    }
    if (this.hoveredOrgan && !this.highlightedOrgans.includes(this.hoveredOrgan)) {
      tintOrgan(this.hoveredOrgan, 0xfff0aa, 0.14);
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
      anchor.download = 'hanh-trinh-cua-thuc-an-he-tieu-hoa-3d.glb';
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

    // Smooth food bolus interpolation & tactile deformations
    if (this.bolusVisible) {
      if (this.reducedMotion) {
        this.displayProgress = this.targetProgress;
      } else {
        this.displayProgress += (this.targetProgress - this.displayProgress) * Math.min(1, dt * 8);
      }
      this.rig.setFoodProgress(this.displayProgress, true);

      // Update esophagus peristalsis bulge when bolus is inside esophagus band
      if (
        this.displayProgress >= STAGE_BANDS.mouthEnd * 0.9 &&
        this.displayProgress <= STAGE_BANDS.esophagusEnd + 0.04
      ) {
        const esophT =
          (this.displayProgress - STAGE_BANDS.mouthEnd) /
          (STAGE_BANDS.esophagusEnd - STAGE_BANDS.mouthEnd);
        this.rig.updatePeristalsis(Math.max(0, Math.min(1, esophT)), this.esophPulse);
      } else {
        this.rig.updatePeristalsis(-1, 0);
      }
    }

    // Decay tactile squeeze pulses
    this.mouthPulse = Math.max(0, this.mouthPulse - dt * 1.4);
    this.esophPulse = Math.max(0, this.esophPulse - dt * 1.8);
    this.stomachPulse = Math.max(0, this.stomachPulse - dt * 1.2);

    this.rig.updateMouthChew(this.mouthPulse, this.elapsed);
    this.rig.updateStomachChurn(this.stomachPulse, this.elapsed);
    this.rig.updateParticles(dt, this.displayProgress, this.bolusVisible, this.reducedMotion);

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
