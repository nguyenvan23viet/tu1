import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  CAMERA_PRESETS,
  ENERGY_FLOW_STEPS,
  FOOD_CHAIN_LINKS,
  WORLD_LAYOUT,
  getStemPartById,
  type LinkId,
  type PartId,
  type Vec3Tuple,
} from '../data/stemData';
import type { PracticeState } from '../logic/practiceState';
import { buildDioramaBox } from './dioramaBox';
import { EnergyFlowVisuals } from './energyFlow';
import {
  createOrangeArrow,
  createPracticeMarkers,
  type OrangeArrowMesh,
  type PracticeMarkers,
} from './models/arrows';
import { createDecomposers } from './models/decomposers';
import { createEagle } from './models/eagle';
import { createFrog } from './models/frog';
import { createGrasshopper } from './models/grasshopper';
import { createRicePlant } from './models/ricePlant';
import { createCardboardStand } from './models/shared';
import { createSnake } from './models/snake';
import { createSceneTextures, type TextureBundle } from './textures';

export type AppMode = 'explore' | 'energy' | 'practice';

export interface HoverPayload {
  partId: PartId | null;
  linkId: LinkId | null;
  practiceSlotIndex: number | null;
  practiceArrowIndex: number | null;
  clientX: number;
  clientY: number;
}

export interface SceneCallbacks {
  onPartSelected: (partId: PartId) => void;
  onHoverChanged: (hover: HoverPayload | null) => void;
  onPracticeLinkClick: (linkId: LinkId) => void;
  onPracticeSlotClick: (slotIndex: number) => void;
  onPracticeArrowClick: (arrowIndex: number) => void;
}

interface LinkUnit {
  id: LinkId;
  partId: PartId;
  root: THREE.Group;
  standHighlightMat: THREE.MeshStandardMaterial;
  currentPos: THREE.Vector3;
  startPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  moveProgress: number;
  isMoving: boolean;
}

interface CameraTween {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  elapsed: number;
  duration: number;
}

interface EmissiveBackup {
  material: THREE.MeshStandardMaterial;
  emissiveHex: number;
  emissiveIntensity: number;
}

export class SceneManager {
  private readonly container: HTMLElement;
  private readonly callbacks: SceneCallbacks;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private readonly envRT: THREE.WebGLRenderTarget;

  private readonly textures: TextureBundle;
  private readonly exportRoot = new THREE.Group();
  private readonly partMeshes = new Map<PartId, THREE.Object3D[]>();

  private readonly linkUnits = new Map<LinkId, LinkUnit>();
  private readonly arrows: OrangeArrowMesh[] = [];
  private readonly practiceMarkers: PracticeMarkers;
  private readonly energyVisuals: EnergyFlowVisuals;

  private readonly riceSwayParts: THREE.Object3D[] = [];
  private readonly microbes: THREE.Object3D[] = [];

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNDC = new THREE.Vector2();
  private readonly pointerDownPos = new THREE.Vector2();

  private mode: AppMode = 'explore';
  private selectedPartId: PartId | null = null;
  private hoveredPartId: PartId | null = null;
  private highlightedMaterials: EmissiveBackup[] = [];
  private cameraTween: CameraTween | null = null;

  private rafId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xedf3ea);
    this.scene.fog = new THREE.Fog(0xedf3ea, 28, 54);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    const front = CAMERA_PRESETS[0];
    this.camera.position.set(front.position.x, front.position.y, front.position.z);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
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
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 32;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      // Yield immediately to manual camera dragging
      this.cameraTween = null;
    });

    this.setupLighting();

    this.textures = createSceneTextures(
      FOOD_CHAIN_LINKS.map((link) => ({
        key: link.id,
        line1: link.labelLine1,
        line2: link.labelLine2,
      })),
    );

    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        if (!this.disposed) {
          this.textures.refreshTextTextures();
        }
      });
    }

    // Build diorama box & backdrop
    const box = buildDioramaBox(this.textures);
    this.exportRoot.add(box.group);
    box.partMeshes.forEach((objs, pid) => this.partMeshes.set(pid, objs));

    // Build 6 food chain link units (stand + organism)
    this.buildLinkUnits();

    // Build 5 orange arrows
    this.buildArrows();

    this.scene.add(this.exportRoot);

    // Practice markers & Energy flow visuals (kept outside exportRoot)
    this.practiceMarkers = createPracticeMarkers(
      WORLD_LAYOUT.slotX,
      WORLD_LAYOUT.arrowX,
      WORLD_LAYOUT.slotZ,
      WORLD_LAYOUT.stagingZ,
      WORLD_LAYOUT.floorY,
    );
    this.practiceMarkers.root.visible = false;
    this.scene.add(this.practiceMarkers.root);

    this.energyVisuals = new EnergyFlowVisuals();
    this.scene.add(this.energyVisuals.root);

    this.bindEvents();
    this.animate();
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight(0xf6fbff, 0x9aa87a, 0.72);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7e6, 1.55);
    keyLight.position.set(7.5, 13.5, 11.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 36;
    keyLight.shadow.camera.left = -12;
    keyLight.shadow.camera.right = 12;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdff2ff, 0.48);
    fillLight.position.set(-9.0, 6.0, 9.0);
    this.scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfff4d9, 0.25);
    rimLight.position.set(0, 7.0, -9.0);
    this.scene.add(rimLight);
  }

  private buildLinkUnits(): void {
    const part9List: THREE.Object3D[] = [];

    for (let i = 0; i < FOOD_CHAIN_LINKS.length; i++) {
      const link = FOOD_CHAIN_LINKS[i];
      const unitRoot = new THREE.Group();
      unitRoot.userData.linkId = link.id;

      const labelTex = this.textures.standLabels.get(link.id)!;
      const stand = createCardboardStand(link, labelTex, this.textures);
      stand.group.traverse((obj) => {
        obj.userData.linkId = link.id;
      });
      part9List.push(stand.group);
      unitRoot.add(stand.group);

      let organismGroup: THREE.Group;
      switch (link.id) {
        case 'rice': {
          const rig = createRicePlant();
          organismGroup = rig.group;
          this.riceSwayParts.push(...rig.swayParts);
          break;
        }
        case 'grasshopper':
          organismGroup = createGrasshopper();
          break;
        case 'frog':
          organismGroup = createFrog();
          break;
        case 'snake':
          organismGroup = createSnake();
          break;
        case 'eagle':
          organismGroup = createEagle();
          break;
        case 'decomposers': {
          const rig = createDecomposers();
          organismGroup = rig.group;
          this.microbes.push(...rig.microbes);
          break;
        }
      }

      organismGroup.position.set(0, WORLD_LAYOUT.standHeight, 0);
      organismGroup.traverse((obj) => {
        obj.userData.linkId = link.id;
      });
      unitRoot.add(organismGroup);
      this.partMeshes.set(link.partId, [organismGroup]);

      const x = WORLD_LAYOUT.slotX[i];
      const y = WORLD_LAYOUT.floorY;
      const z = WORLD_LAYOUT.slotZ;
      unitRoot.position.set(x, y, z);

      this.exportRoot.add(unitRoot);

      this.linkUnits.set(link.id, {
        id: link.id,
        partId: link.partId,
        root: unitRoot,
        standHighlightMat: stand.labelMesh.material as THREE.MeshStandardMaterial,
        currentPos: new THREE.Vector3(x, y, z),
        startPos: new THREE.Vector3(x, y, z),
        targetPos: new THREE.Vector3(x, y, z),
        moveProgress: 1,
        isMoving: false,
      });
    }

    this.partMeshes.set('part-9', part9List);
  }

  private buildArrows(): void {
    const part10List: THREE.Object3D[] = [];
    for (let i = 0; i < WORLD_LAYOUT.arrowX.length; i++) {
      const arrow = createOrangeArrow(i);
      arrow.group.position.set(WORLD_LAYOUT.arrowX[i], WORLD_LAYOUT.arrowY, WORLD_LAYOUT.slotZ);
      this.exportRoot.add(arrow.group);
      this.arrows.push(arrow);
      part10List.push(arrow.group);
    }
    this.partMeshes.set('part-10', part10List);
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
        if (this.hoveredPartId !== null) {
          this.hoveredPartId = null;
          this.refreshHighlights();
        }
        this.callbacks.onHoverChanged(null);
        return;
      }

      if (this.mode === 'explore') {
        const partId = (hit.object.userData.partId as PartId | undefined) ?? null;
        dom.style.cursor = partId ? 'pointer' : 'grab';
        if (partId !== this.hoveredPartId) {
          this.hoveredPartId = partId;
          this.refreshHighlights();
        }
        this.callbacks.onHoverChanged(
          partId
            ? {
                partId,
                linkId: null,
                practiceSlotIndex: null,
                practiceArrowIndex: null,
                clientX: e.clientX,
                clientY: e.clientY,
              }
            : null,
        );
      } else if (this.mode === 'practice') {
        const linkId = (hit.object.userData.linkId as LinkId | undefined) ?? null;
        const slotIdx =
          typeof hit.object.userData.practiceSlotIndex === 'number'
            ? (hit.object.userData.practiceSlotIndex as number)
            : null;
        const arrowIdx =
          typeof hit.object.userData.practiceArrowIndex === 'number'
            ? (hit.object.userData.practiceArrowIndex as number)
            : typeof hit.object.userData.arrowIndex === 'number'
              ? (hit.object.userData.arrowIndex as number)
              : null;

        const interactive = linkId !== null || slotIdx !== null || arrowIdx !== null;
        dom.style.cursor = interactive ? 'pointer' : 'grab';
        this.callbacks.onHoverChanged(
          interactive
            ? {
                partId: null,
                linkId,
                practiceSlotIndex: slotIdx,
                practiceArrowIndex: arrowIdx,
                clientX: e.clientX,
                clientY: e.clientY,
              }
            : null,
        );
      } else {
        dom.style.cursor = 'grab';
        this.callbacks.onHoverChanged(null);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 6) return; // Dragged to orbit

      const hit = this.pickAtClient(e.clientX, e.clientY);
      if (!hit) return;

      if (this.mode === 'explore') {
        const partId = hit.object.userData.partId as PartId | undefined;
        if (partId) {
          this.selectPart(partId);
          this.callbacks.onPartSelected(partId);
        }
      } else if (this.mode === 'practice') {
        const slotIdx = hit.object.userData.practiceSlotIndex;
        if (typeof slotIdx === 'number') {
          this.callbacks.onPracticeSlotClick(slotIdx);
          return;
        }
        const arrowIdx = hit.object.userData.practiceArrowIndex ?? hit.object.userData.arrowIndex;
        if (typeof arrowIdx === 'number') {
          this.callbacks.onPracticeArrowClick(arrowIdx);
          return;
        }
        const linkId = hit.object.userData.linkId as LinkId | undefined;
        if (linkId) {
          this.callbacks.onPracticeLinkClick(linkId);
        }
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

    // Store cleanup on instance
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

    const targets: THREE.Object3D[] = [this.exportRoot];
    if (this.mode === 'practice') {
      targets.push(this.practiceMarkers.root);
    }

    const hits = this.raycaster.intersectObjects(targets, true);
    for (const hit of hits) {
      if (!hit.object.visible) continue;
      if (
        hit.object.userData.partId ||
        hit.object.userData.linkId ||
        typeof hit.object.userData.practiceSlotIndex === 'number' ||
        typeof hit.object.userData.practiceArrowIndex === 'number'
      ) {
        return hit;
      }
    }
    return null;
  }

  public setMode(mode: AppMode): void {
    this.mode = mode;
    this.hoveredPartId = null;

    if (mode !== 'explore') {
      this.selectedPartId = null;
    }

    this.practiceMarkers.root.visible = mode === 'practice';

    if (mode === 'explore' || mode === 'energy') {
      // Restore all 6 links & 5 arrows into canonical diorama positions
      FOOD_CHAIN_LINKS.forEach((link, idx) => {
        this.moveLinkTo(
          link.id,
          new THREE.Vector3(WORLD_LAYOUT.slotX[idx], WORLD_LAYOUT.floorY, WORLD_LAYOUT.slotZ),
          true,
        );
      });
      this.arrows.forEach((arrow) => {
        arrow.group.visible = true;
      });
    }

    if (mode === 'practice') {
      this.energyVisuals.configure(false, 0, false);
      this.tweenCamera({ x: 0, y: 9.2, z: 18.8 }, { x: 0, y: 0.25, z: 1.85 });
    } else if (mode === 'explore') {
      this.energyVisuals.configure(false, 0, false);
      this.setCameraPreset('front');
    }

    this.refreshHighlights();
  }

  public selectPart(partId: PartId | null): void {
    this.selectedPartId = partId;
    this.refreshHighlights();

    if (partId) {
      const part = getStemPartById(partId);
      this.tweenCamera(part.cameraPos, part.cameraTarget);
    }
  }

  public setCameraPreset(presetId: (typeof CAMERA_PRESETS)[number]['id']): void {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId) ?? CAMERA_PRESETS[0];
    this.tweenCamera(preset.position, preset.target);
  }

  public updateEnergySimulation(
    active: boolean,
    stepIndex: number,
    fullCycle: boolean,
    focusCamera = true,
  ): void {
    this.energyVisuals.configure(active, stepIndex, fullCycle);
    if (!active) {
      this.arrows.forEach((a) => {
        a.material.emissive.setHex(0x000000);
        a.material.emissiveIntensity = 0;
      });
      return;
    }

    if (focusCamera) {
      if (fullCycle) {
        this.setCameraPreset('front');
      } else {
        const step = ENERGY_FLOW_STEPS[stepIndex];
        if (step) {
          this.tweenCamera(step.cameraPos, step.cameraTarget);
        }
      }
    }
  }

  public applyPracticeState(state: PracticeState, immediate = false): void {
    // Place diorama slot units
    state.slots.forEach((linkId, slotIdx) => {
      if (!linkId) return;
      this.moveLinkTo(
        linkId,
        new THREE.Vector3(WORLD_LAYOUT.slotX[slotIdx], WORLD_LAYOUT.floorY, WORLD_LAYOUT.slotZ),
        immediate,
      );
    });

    // Place front wooden table staging units
    state.tray.forEach((linkId, trayIdx) => {
      if (!linkId) return;
      this.moveLinkTo(
        linkId,
        new THREE.Vector3(WORLD_LAYOUT.slotX[trayIdx], 0.0, WORLD_LAYOUT.stagingZ),
        immediate,
      );
    });

    // Show/hide orange arrows based on placed boolean array
    this.arrows.forEach((arrow, idx) => {
      arrow.group.visible = state.arrows[idx];
    });

    // Highlight selected link stand subtly
    this.linkUnits.forEach((unit) => {
      const isSelected = state.selectedLink === unit.id;
      unit.standHighlightMat.emissive.setHex(isSelected ? 0xffa826 : 0x000000);
      unit.standHighlightMat.emissiveIntensity = isSelected ? 0.45 : 0;
    });

    // Update slot validation rings
    this.practiceMarkers.slotRings.forEach((ring, idx) => {
      const mat = ring.material as THREE.MeshBasicMaterial;
      if (!state.lastValidation) {
        mat.opacity = 0;
        return;
      }
      const status = state.lastValidation.slotResults[idx];
      if (status === 'correct') {
        mat.color.setHex(0x26c459);
        mat.opacity = 0.85;
      } else if (status === 'wrong') {
        mat.color.setHex(0xe5483b);
        mat.opacity = 0.85;
      } else {
        mat.opacity = 0;
      }
    });

    // Update empty arrow guide visibility
    this.practiceMarkers.arrowSlots.forEach((marker, idx) => {
      marker.visible = !state.arrows[idx];
    });
  }

  private moveLinkTo(linkId: LinkId, target: THREE.Vector3, immediate: boolean): void {
    const unit = this.linkUnits.get(linkId);
    if (!unit) return;
    if (unit.targetPos.distanceToSquared(target) < 0.0001 && !immediate) {
      return;
    }

    if (immediate || this.reducedMotion) {
      unit.currentPos.copy(target);
      unit.startPos.copy(target);
      unit.targetPos.copy(target);
      unit.moveProgress = 1;
      unit.isMoving = false;
      unit.root.position.copy(target);
      return;
    }

    unit.startPos.copy(unit.currentPos);
    unit.targetPos.copy(target);
    unit.moveProgress = 0;
    unit.isMoving = true;
  }

  private tweenCamera(pos: Vec3Tuple, target: Vec3Tuple, duration = 0.72): void {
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
    // Restore previous highlights
    for (const backup of this.highlightedMaterials) {
      backup.material.emissive.setHex(backup.emissiveHex);
      backup.material.emissiveIntensity = backup.emissiveIntensity;
    }
    this.highlightedMaterials = [];

    if (this.mode !== 'explore') return;

    const seen = new Set<THREE.MeshStandardMaterial>();
    const applyGlow = (partId: PartId | null, hex: number, intensity: number) => {
      if (!partId) return;
      const roots = this.partMeshes.get(partId);
      if (!roots) return;
      for (const root of roots) {
        root.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) {
            if (mat instanceof THREE.MeshStandardMaterial && !seen.has(mat)) {
              seen.add(mat);
              this.highlightedMaterials.push({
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

    if (this.selectedPartId) {
      applyGlow(this.selectedPartId, 0xffb347, 0.24);
    }
    if (this.hoveredPartId && this.hoveredPartId !== this.selectedPartId) {
      applyGlow(this.hoveredPartId, 0xfff0aa, 0.14);
    }
  }

  public async exportGLB(): Promise<void> {
    const prevVisible = this.arrows.map((a) => a.group.visible);
    const prevPositions = new Map<LinkId, THREE.Vector3>();
    this.linkUnits.forEach((unit, id) => {
      prevPositions.set(id, unit.root.position.clone());
    });

    // Ensure canonical assembly layout for export
    FOOD_CHAIN_LINKS.forEach((link, idx) => {
      const unit = this.linkUnits.get(link.id);
      unit?.root.position.set(WORLD_LAYOUT.slotX[idx], WORLD_LAYOUT.floorY, WORLD_LAYOUT.slotZ);
    });
    this.arrows.forEach((a) => {
      a.group.visible = true;
    });

    const exporter = new GLTFExporter();
    const glbBuffer = await exporter.parseAsync(this.exportRoot, { binary: true });

    // Restore current layout
    prevPositions.forEach((pos, id) => {
      this.linkUnits.get(id)?.root.position.copy(pos);
    });
    this.arrows.forEach((a, idx) => {
      a.group.visible = prevVisible[idx];
    });

    if (glbBuffer instanceof ArrayBuffer) {
      const blob = new Blob([glbBuffer], { type: 'model/gltf-binary' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'chuoi-thuc-an-dong-lua-stem-3d.glb';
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

    // Smooth camera tween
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
      if (rawT >= 1) {
        this.cameraTween = null;
      }
    }

    // Smooth parabolic fly-in animations for practice link stands
    this.linkUnits.forEach((unit) => {
      if (!unit.isMoving) return;
      unit.moveProgress = Math.min(1, unit.moveProgress + dt * 2.8);
      const t = 1 - Math.pow(1 - unit.moveProgress, 3);
      unit.currentPos.lerpVectors(unit.startPos, unit.targetPos, t);
      const arcLift = Math.sin(unit.moveProgress * Math.PI) * 0.9;
      unit.root.position.set(unit.currentPos.x, unit.currentPos.y + arcLift, unit.currentPos.z);
      if (unit.moveProgress >= 1) {
        unit.isMoving = false;
        unit.root.position.copy(unit.targetPos);
      }
    });

    // Subtle organic diorama micro-life
    if (!this.reducedMotion) {
      if (this.textures.waterShimmer) {
        this.textures.waterShimmer.offset.x = (this.elapsed * 0.035) % 1;
      }
      for (let i = 0; i < this.riceSwayParts.length; i++) {
        this.riceSwayParts[i].rotation.z = Math.sin(this.elapsed * 1.45 + i * 0.55) * 0.025;
      }
      for (let i = 0; i < this.microbes.length; i++) {
        this.microbes[i].position.z += Math.sin(this.elapsed * 2.1 + i * 1.3) * 0.00012;
      }
    }

    this.energyVisuals.update(dt, this.arrows, this.reducedMotion);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.cleanupEvents();
    this.controls.dispose();
    this.textures.dispose();
    this.envRT.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
