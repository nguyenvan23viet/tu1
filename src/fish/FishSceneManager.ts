import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  FISH_CAMERA_PRESETS,
  getFishOrganById,
  getFishPartById,
  type FishFlowType,
  type FishOrganId,
  type FishPartId,
  type FishVec3,
} from './fishData';
import { buildFishModel, type FishModelRig } from './fishModel';
import type { FishAssemblyState, FlapState } from './fishState';
import { createFishTextures, type FishTextureBundle } from './fishTextures';

export type FishAppMode = 'explore' | 'classroom' | 'assemble';

export interface FishHoverPayload {
  partId: FishPartId | null;
  flapType: 'body' | 'gill' | null;
  socketId: FishOrganId | null;
  clientX: number;
  clientY: number;
}

export interface FishSceneCallbacks {
  onPartSelected: (partId: FishPartId) => void;
  onFlapClicked: (flap: 'body' | 'gill') => void;
  onQuizPartClicked: (partId: FishPartId) => void;
  onAssemblyOrganClicked: (organId: FishOrganId) => void;
  onAssemblySocketClicked: (socketId: FishOrganId) => void;
  onHoverChanged: (hover: FishHoverPayload | null) => void;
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

export class FishSceneManager {
  private readonly container: HTMLElement;
  private readonly callbacks: FishSceneCallbacks;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private readonly envRT: THREE.WebGLRenderTarget;

  private readonly textures: FishTextureBundle;
  private readonly rig: FishModelRig;

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNDC = new THREE.Vector2();
  private readonly pointerDownPos = new THREE.Vector2();

  private mode: FishAppMode = 'explore';
  private highlightedParts: FishPartId[] = [];
  private hoveredPart: FishPartId | null = null;
  private emissiveBackups: EmissiveBackup[] = [];
  private cameraTween: CameraTween | null = null;

  private rafId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: FishSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xedf3ea);
    this.scene.fog = new THREE.Fog(0xedf3ea, 34, 64);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 120);
    const front = FISH_CAMERA_PRESETS[0];
    this.camera.position.set(front.position.x, front.position.y, front.position.z);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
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
    this.controls.minDistance = 6.0;
    this.controls.maxDistance = 38;
    this.controls.update();
    this.controls.addEventListener('start', () => {
      this.cameraTween = null;
    });

    this.setupLighting();

    this.textures = createFishTextures();
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        if (!this.disposed) {
          this.textures.refreshTextTextures();
        }
      });
    }

    this.rig = buildFishModel(this.textures);
    this.scene.add(this.rig.exportRoot);
    this.scene.add(this.rig.extrasRoot);

    this.bindEvents();
    this.animate();
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight(0xf8fbff, 0x99a88d, 0.78);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff7ea, 1.5);
    key.position.set(8.5, 14.5, 13.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 40;
    key.shadow.camera.left = -12;
    key.shadow.camera.right = 12;
    key.shadow.camera.top = 12;
    key.shadow.camera.bottom = -8;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0xe4f3ff, 0.52);
    fill.position.set(-9.0, 8.0, 11.0);
    this.scene.add(fill);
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
        if (this.hoveredPart !== null) {
          this.hoveredPart = null;
          this.refreshHighlights();
        }
        this.callbacks.onHoverChanged(null);
        return;
      }

      const partId = (hit.object.userData.partId as FishPartId | undefined) ?? null;
      const flapType = (hit.object.userData.flapType as 'body' | 'gill' | undefined) ?? null;
      const socketId = (hit.object.userData.fishSocketId as FishOrganId | undefined) ?? null;
      const interactive = partId !== null || flapType !== null || socketId !== null;
      dom.style.cursor = interactive ? 'pointer' : 'grab';

      if (partId !== this.hoveredPart) {
        this.hoveredPart = partId;
        this.refreshHighlights();
      }

      this.callbacks.onHoverChanged(
        interactive ? { partId, flapType, socketId, clientX: e.clientX, clientY: e.clientY } : null,
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 6) return;

      const hit = this.pickAtClient(e.clientX, e.clientY);
      if (!hit) return;

      const socketId = hit.object.userData.fishSocketId as FishOrganId | undefined;
      const flapType = hit.object.userData.flapType as 'body' | 'gill' | undefined;
      const partId = hit.object.userData.partId as FishPartId | undefined;

      if (this.mode === 'assemble') {
        if (socketId) {
          this.callbacks.onAssemblySocketClicked(socketId);
          return;
        }
        if (
          partId &&
          (partId === 'gills' ||
            partId === 'heart' ||
            partId === 'liver_intestines' ||
            partId === 'swim_bladder')
        ) {
          this.callbacks.onAssemblyOrganClicked(partId);
        }
        return;
      }

      if (this.mode === 'classroom') {
        if (flapType) {
          this.callbacks.onFlapClicked(flapType);
          return;
        }
        if (partId) {
          this.callbacks.onQuizPartClicked(partId);
        }
        return;
      }

      if (flapType) {
        this.callbacks.onFlapClicked(flapType);
      }
      if (partId) {
        this.setHighlightedParts([partId], true);
        this.callbacks.onPartSelected(partId);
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
      if (
        hit.object.userData.partId ||
        hit.object.userData.flapType ||
        hit.object.userData.fishSocketId
      ) {
        return hit;
      }
    }
    return null;
  }

  public setMode(mode: FishAppMode): void {
    this.mode = mode;
    this.hoveredPart = null;
    if (mode !== 'explore') {
      this.highlightedParts = [];
    }
    this.rig.setAssemblyVisuals(mode === 'assemble');
    this.rig.setPhysiologyFlow(null);
    if (mode === 'assemble') {
      this.tweenCamera({ x: 0.35, y: 5.4, z: 27.6 }, { x: 0.35, y: 4.5, z: 0.0 });
    }
    this.refreshHighlights();
  }

  public setFlaps(flaps: FlapState, immediate = false): void {
    this.rig.setFlaps(flaps, immediate);
    this.rig.setExternalRegionsVisible(!flaps.bodyOpen && !flaps.gillOpen);
  }

  public setAssemblyState(state: FishAssemblyState): void {
    this.rig.setAssemblyVisuals(true, state);
    this.highlightedParts = state.selectedOrgan ? [state.selectedOrgan] : [];
    this.refreshHighlights();
  }

  public setPhysiologyFlow(flow: FishFlowType | null): void {
    this.rig.setPhysiologyFlow(flow);
  }

  public setHighlightedParts(ids: readonly FishPartId[], focusFirst = false): void {
    this.highlightedParts = [...ids];
    this.refreshHighlights();
    if (focusFirst && ids.length === 1) {
      const info = getFishPartById(ids[0]);
      this.tweenCamera(info.cameraPos, info.cameraTarget);
    }
  }

  public setCameraPreset(presetId: (typeof FISH_CAMERA_PRESETS)[number]['id']): void {
    const preset = FISH_CAMERA_PRESETS.find((p) => p.id === presetId) ?? FISH_CAMERA_PRESETS[0];
    this.tweenCamera(preset.position, preset.target);
  }

  private tweenCamera(pos: FishVec3, target: FishVec3, duration = 0.72): void {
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
    const tint = (pid: FishPartId | null, hex: number, intensity: number) => {
      if (!pid) return;
      const objs = this.rig.partObjects.get(pid);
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
      tint(pid, 0xffb347, 0.25);
    }
    if (this.hoveredPart && !this.highlightedParts.includes(this.hoveredPart)) {
      tint(this.hoveredPart, 0xfff0aa, 0.14);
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
      anchor.download = 'kham-pha-co-the-ca-3d.glb';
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

export { getFishOrganById };
