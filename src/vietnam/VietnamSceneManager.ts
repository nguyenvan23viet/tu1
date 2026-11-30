import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  VIETNAM_CAMERA_PRESETS,
  getVietnamProvinceById,
  getVietnamRegionById,
  type VietnamCameraPose,
  type VietnamRegionId,
  type VietnamVec3,
} from './vietnamData';
import { buildVietnamModel, type VietnamModelRig } from './vietnamModel';
import type { VietnamAssemblyState } from './vietnamState';
import { createVietnamTextures, type VietnamTextureBundle } from './vietnamTextures';

export type VietnamAppMode = 'explore' | 'assemble' | 'quiz';

export interface VietnamHoverPayload {
  provinceId: string | null;
  socketId: string | null;
  clientX: number;
  clientY: number;
}

export interface VietnamSceneCallbacks {
  onProvinceSelected: (provinceId: string) => void;
  onAssemblePieceClicked: (provinceId: string) => void;
  onAssembleSocketClicked: (socketId: string) => void;
  onQuizProvinceClicked: (provinceId: string) => void;
  onHoverChanged: (hover: VietnamHoverPayload | null) => void;
}

interface CameraTween {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  elapsed: number;
  duration: number;
}

export class VietnamSceneManager {
  private readonly container: HTMLElement;
  private readonly callbacks: VietnamSceneCallbacks;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private readonly envRT: THREE.WebGLRenderTarget;

  private readonly textures: VietnamTextureBundle;
  private readonly rig: VietnamModelRig;

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNDC = new THREE.Vector2();
  private readonly pointerDownPos = new THREE.Vector2();

  private mode: VietnamAppMode = 'explore';
  private cameraTween: CameraTween | null = null;

  private rafId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: VietnamSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf4f3ef);
    this.scene.fog = new THREE.Fog(0xf4f3ef, 42, 82);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 140);
    const overview = VIETNAM_CAMERA_PRESETS[0];
    this.camera.position.set(overview.position.x, overview.position.y, overview.position.z);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.03;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.24;

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(overview.target.x, overview.target.y, overview.target.z);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = true;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 36;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = Math.PI - 0.35;
    this.controls.minAzimuthAngle = -Math.PI * 0.44;
    this.controls.maxAzimuthAngle = Math.PI * 0.44;
    this.controls.update();
    this.controls.addEventListener('start', () => {
      this.cameraTween = null;
    });

    this.setupLighting();

    this.textures = createVietnamTextures();
    this.rig = buildVietnamModel(this.textures);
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
    const hemi = new THREE.HemisphereLight(0xffffff, 0xd6cfc2, 0.85);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff9ee, 1.45);
    key.position.set(-7.5, 9.5, 16.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 42;
    key.shadow.camera.left = -14;
    key.shadow.camera.right = 14;
    key.shadow.camera.top = 12;
    key.shadow.camera.bottom = -12;
    key.shadow.bias = -0.0004;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0xeef6ff, 0.48);
    fill.position.set(10.0, -4.0, 12.0);
    this.scene.add(fill);
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      this.pointerDownPos.set(e.clientX, e.clientY);
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = this.pickAtClient(e.clientX, e.clientY);
      const interactive = Boolean(hit.provinceId || hit.socketId);
      dom.style.cursor = interactive ? 'pointer' : 'grab';
      this.rig.setHoveredTarget(hit.provinceId, hit.socketId);

      this.callbacks.onHoverChanged(
        interactive
          ? {
              provinceId: hit.provinceId,
              socketId: hit.socketId,
              clientX: e.clientX,
              clientY: e.clientY,
            }
          : null,
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 6) return;

      const hit = this.pickAtClient(e.clientX, e.clientY);
      if (this.mode === 'assemble') {
        if (hit.socketId) {
          this.callbacks.onAssembleSocketClicked(hit.socketId);
          return;
        }
        if (hit.provinceId) {
          this.callbacks.onAssemblePieceClicked(hit.provinceId);
        }
        return;
      }

      if (this.mode === 'quiz') {
        if (hit.provinceId) {
          this.callbacks.onQuizProvinceClicked(hit.provinceId);
        }
        return;
      }

      if (hit.provinceId) {
        this.callbacks.onProvinceSelected(hit.provinceId);
      }
    };

    const onPointerLeave = () => {
      this.rig.setHoveredTarget(null, null);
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

  private pickAtClient(
    clientX: number,
    clientY: number,
  ): { provinceId: string | null; socketId: string | null } {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    const hits = this.raycaster.intersectObject(this.rig.exportRoot, true);
    for (const hit of hits) {
      if (!hit.object.visible) continue;
      const provId = hit.object.userData.vietnamProvinceId as string | undefined;
      if (provId) {
        return { provinceId: provId, socketId: null };
      }
      const sockId = hit.object.userData.vietnamSocketId as string | undefined;
      if (sockId) {
        return { provinceId: null, socketId: sockId };
      }
    }
    return { provinceId: null, socketId: null };
  }

  public setMode(mode: VietnamAppMode): void {
    this.mode = mode;
    this.rig.setHoveredTarget(null, null);
    if (mode !== 'assemble') {
      this.rig.syncAssemblyState(null, false);
    }
    if (mode !== 'explore') {
      this.rig.setSelectedProvince(null);
      this.rig.setHighlightedRegion(null);
    }
  }

  public syncAssemblyState(state: VietnamAssemblyState, immediate = false): void {
    this.rig.syncAssemblyState(state, immediate);
  }

  public focusRegion(regionId: VietnamRegionId | null): void {
    this.rig.setHighlightedRegion(regionId);
    if (regionId) {
      const reg = getVietnamRegionById(regionId);
      this.tweenPose(reg.camera);
    } else {
      this.setCameraPreset('overview');
    }
  }

  public selectProvince(provinceId: string | null, zoomToPiece = false): void {
    this.rig.setSelectedProvince(provinceId);
    if (zoomToPiece && provinceId) {
      const info = getVietnamProvinceById(provinceId);
      this.tweenCamera(
        { x: info.labelX + 0.3, y: info.labelY - 0.5, z: 6.4 },
        { x: info.labelX, y: info.labelY, z: 0 },
      );
    }
  }

  public setLabelsVisible(visible: boolean): void {
    this.rig.setLabelsVisible(visible);
  }

  public setSocketHintsVisible(visible: boolean): void {
    this.rig.setSocketHintsVisible(visible);
  }

  public setCameraPreset(presetId: string): void {
    const preset =
      VIETNAM_CAMERA_PRESETS.find((p) => p.id === presetId) ?? VIETNAM_CAMERA_PRESETS[0];
    this.tweenPose(preset);
  }

  public tweenToPose(pose: VietnamCameraPose): void {
    this.tweenPose(pose);
  }

  private tweenPose(pose: VietnamCameraPose, duration = 0.7): void {
    this.tweenCamera(pose.position, pose.target, duration);
  }

  private tweenCamera(pos: VietnamVec3, target: VietnamVec3, duration = 0.7): void {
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

  public async exportGLB(): Promise<void> {
    const exporter = new GLTFExporter();
    const glbBuffer = await exporter.parseAsync(this.rig.exportRoot, { binary: true });
    if (glbBuffer instanceof ArrayBuffer) {
      const blob = new Blob([glbBuffer], { type: 'model/gltf-binary' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'ban-do-go-3d-viet-nam.glb';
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
