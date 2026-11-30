import * as THREE from 'three';
import { buildBodyModel } from '../body/bodyModel';
import { createBodyTextures } from '../body/bodyTextures';
import { FOOD_CHAIN_LINKS, WORLD_LAYOUT } from '../data/stemData';
import { PATHWAY_STAGES } from '../digestive/digestiveData';
import { buildDigestiveModel } from '../digestive/digestiveModel';
import { createDigestiveTextures } from '../digestive/digestiveTextures';
import { buildDogModel } from '../dog/dogModel';
import { createDogTextures } from '../dog/dogTextures';
import { buildFishModel } from '../fish/fishModel';
import { createFishTextures } from '../fish/fishTextures';
import { buildPigeonModel } from '../pigeon/pigeonModel';
import { createPigeonTextures } from '../pigeon/pigeonTextures';
import { buildDioramaBox } from '../scene/dioramaBox';
import { createOrangeArrow } from '../scene/models/arrows';
import { createDecomposers } from '../scene/models/decomposers';
import { createEagle } from '../scene/models/eagle';
import { createFrog } from '../scene/models/frog';
import { createGrasshopper } from '../scene/models/grasshopper';
import { createRicePlant } from '../scene/models/ricePlant';
import { createCardboardStand } from '../scene/models/shared';
import { createSnake } from '../scene/models/snake';
import { createSceneTextures } from '../scene/textures';
import {
  GALLERY_EXHIBITS,
  GALLERY_ROOMS,
  type GalleryExhibitId,
  type GalleryRoomId,
} from './galleryData';
import type { GalleryTextureBundle } from './galleryTextures';

export interface GalleryModelRig {
  exportRoot: THREE.Group;
  extrasRoot: THREE.Group;
  setHoveredExhibit: (id: GalleryExhibitId | null) => void;
  setSelectedExhibit: (id: GalleryExhibitId | null) => void;
  setActiveRoom: (id: GalleryRoomId | null) => void;
  update: (dt: number, elapsed: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

/**
 * Strips wide standalone classroom tabletop planes (`width >= 30`) from embedded
 * sub-models so each STEM craft board mounts cleanly onto its museum display plinth.
 */
function stripStandaloneDesk(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry instanceof THREE.PlaneGeometry) {
      mesh.geometry.computeBoundingBox();
      const bb = mesh.geometry.boundingBox;
      if (bb && bb.max.x - bb.min.x >= 30) {
        mesh.visible = false;
      }
    }
  });
}

function tagExhibitSubtree(root: THREE.Object3D, exhibitId: GalleryExhibitId): void {
  root.traverse((obj) => {
    obj.userData.galleryExhibitId = exhibitId;
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

function createPottedPlant(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.34, 0.65, 16),
    new THREE.MeshStandardMaterial({ color: 0xb97a57, roughness: 0.85 }),
  );
  pot.position.y = 0.325;
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.4, 0.06, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.95 }),
  );
  soil.position.y = 0.63;
  g.add(soil);

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x2f8a48,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), leafMat);
    leaf.scale.set(0.55, 1.55, 0.25);
    leaf.position.set(Math.cos(ang) * 0.28, 0.95 + (i % 2) * 0.16, Math.sin(ang) * 0.28);
    leaf.rotation.set(0.35, -ang, 0.35);
    leaf.castShadow = true;
    g.add(leaf);
  }
  g.scale.setScalar(scale);
  return g;
}

function buildFoodChainExhibitGroup(): {
  group: THREE.Group;
  swayParts: THREE.Object3D[];
  microbes: THREE.Object3D[];
  waterShimmerMat: THREE.MeshBasicMaterial;
  dispose: () => void;
} {
  const textures = createSceneTextures(
    FOOD_CHAIN_LINKS.map((link) => ({
      key: link.id,
      line1: link.labelLine1,
      line2: link.labelLine2,
    })),
  );
  const group = new THREE.Group();
  const box = buildDioramaBox(textures);
  stripStandaloneDesk(box.group);
  group.add(box.group);

  const swayParts: THREE.Object3D[] = [];
  const microbes: THREE.Object3D[] = [];

  for (let i = 0; i < FOOD_CHAIN_LINKS.length; i++) {
    const link = FOOD_CHAIN_LINKS[i];
    const unitRoot = new THREE.Group();
    const stand = createCardboardStand(link, textures.standLabels.get(link.id)!, textures);
    unitRoot.add(stand.group);

    let org: THREE.Group;
    switch (link.id) {
      case 'rice': {
        const rig = createRicePlant();
        org = rig.group;
        swayParts.push(...rig.swayParts);
        break;
      }
      case 'grasshopper':
        org = createGrasshopper();
        break;
      case 'frog':
        org = createFrog();
        break;
      case 'snake':
        org = createSnake();
        break;
      case 'eagle':
        org = createEagle();
        break;
      case 'decomposers': {
        const rig = createDecomposers();
        org = rig.group;
        microbes.push(...rig.microbes);
        break;
      }
    }
    org.position.set(0, WORLD_LAYOUT.standHeight, 0);
    unitRoot.add(org);
    unitRoot.position.set(WORLD_LAYOUT.slotX[i], WORLD_LAYOUT.floorY, WORLD_LAYOUT.slotZ);
    group.add(unitRoot);
  }

  for (let i = 0; i < WORLD_LAYOUT.arrowX.length; i++) {
    const arrow = createOrangeArrow(i);
    arrow.group.position.set(WORLD_LAYOUT.arrowX[i], WORLD_LAYOUT.arrowY, WORLD_LAYOUT.slotZ);
    group.add(arrow.group);
  }

  return {
    group,
    swayParts,
    microbes,
    waterShimmerMat: box.waterShimmerMat,
    dispose: () => {
      textures.dispose();
      group.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.isMesh) m.geometry.dispose();
      });
    },
  };
}

export function buildGalleryModel(textures: GalleryTextureBundle): GalleryModelRig {
  const exportRoot = new THREE.Group();
  const extrasRoot = new THREE.Group();

  const disposableSubs: Array<{ dispose: () => void }> = [];
  const updaters: Array<(dt: number, elapsed: number, reducedMotion: boolean) => void> = [];

  // --- Shared Sunlit Museum Concourse Floor ---
  const concourseGeo = new THREE.PlaneGeometry(76, 40);
  concourseGeo.rotateX(-Math.PI / 2);
  const concourse = new THREE.Mesh(
    concourseGeo,
    new THREE.MeshStandardMaterial({ map: textures.concourseFloor, roughness: 0.88 }),
  );
  concourse.position.set(0, 0, 2.0);
  concourse.receiveShadow = true;
  exportRoot.add(concourse);

  // --- Architectural Gallery Structure (3 Rooms side-by-side: x = -19, 0, +19) ---
  const roomW = 17.6;
  const roomD = 11.6;
  const roomH = 9.4;
  const backZ = -6.0;
  const frontZ = backZ + roomD; // +5.6

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f4, roughness: 0.9 });
  const trimWoodMat = new THREE.MeshStandardMaterial({ color: 0xb98a57, roughness: 0.78 });
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x3b4856, roughness: 0.7 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9eef7,
    transparent: true,
    opacity: 0.28,
    roughness: 0.12,
    metalness: 0.05,
  });

  const roomFloorHighlightMats = new Map<GalleryRoomId, THREE.MeshBasicMaterial>();

  for (const room of GALLERY_ROOMS) {
    const cx = room.centerX;
    const accentMat = new THREE.MeshStandardMaterial({
      color: room.accentColor,
      roughness: 0.65,
    });

    // Room floor inset carpet/tile
    const floorTex = textures.roomFloors.get(room.id)!;
    const fGeo = new THREE.PlaneGeometry(roomW, roomD);
    fGeo.rotateX(-Math.PI / 2);
    const floorMesh = new THREE.Mesh(
      fGeo,
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.86 }),
    );
    floorMesh.position.set(cx, 0.02, backZ + roomD / 2);
    floorMesh.receiveShadow = true;
    exportRoot.add(floorMesh);

    // Subtle colored portal threshold strip along front edge
    const threshold = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.05, 0.26), accentMat);
    threshold.position.set(cx, 0.025, frontZ);
    exportRoot.add(threshold);

    // Subtle glowing room active perimeter underline
    const activeLineMat = new THREE.MeshBasicMaterial({
      color: room.accentColor,
      transparent: true,
      opacity: 0.25,
    });
    const activeLine = new THREE.Mesh(
      new THREE.BoxGeometry(roomW - 0.8, 0.04, 0.12),
      activeLineMat,
    );
    activeLine.position.set(cx, 0.04, frontZ - 0.35);
    extrasRoot.add(activeLine);
    roomFloorHighlightMats.set(room.id, activeLineMat);

    // Back wall + bottom dado wainscot
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.5, roomH, 0.28), wallMat);
    backWall.position.set(cx, roomH / 2, backZ);
    backWall.receiveShadow = true;
    exportRoot.add(backWall);

    const dado = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.2, 1.05, 0.34), trimWoodMat);
    dado.position.set(cx, 0.525, backZ + 0.04);
    exportRoot.add(dado);

    // Overhead Front Fascia Beam + Bold Illuminated Room Sign ("CƠ THỂ ĐỘNG VẬT" etc.)
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.6, 2.25, 0.44), wallMat);
    fascia.position.set(cx, roomH - 0.9, frontZ);
    fascia.castShadow = true;
    exportRoot.add(fascia);

    const signTex = textures.roomSigns.get(room.id)!;
    const frontSign = new THREE.Mesh(
      new THREE.PlaneGeometry(14.8, 2.45),
      new THREE.MeshBasicMaterial({ map: signTex }),
    );
    frontSign.position.set(cx, roomH - 0.9, frontZ + 0.24);
    frontSign.userData.galleryRoomSignId = room.id;
    exportRoot.add(frontSign);

    // Secondary interior back-wall room plaque so title remains legible when zoomed inside
    const innerSign = new THREE.Mesh(
      new THREE.PlaneGeometry(10.6, 1.75),
      new THREE.MeshBasicMaterial({ map: signTex }),
    );
    innerSign.position.set(cx, roomH - 1.35, backZ + 0.17);
    innerSign.userData.galleryRoomSignId = room.id;
    exportRoot.add(innerSign);

    // Front portal framing pillars & open skylight ceiling beams
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, roomH, 0.52), trimWoodMat);
      col.position.set(cx + side * (roomW / 2), roomH / 2, frontZ);
      col.castShadow = true;
      exportRoot.add(col);
    }
    for (const bx of [-5.8, 0, 5.8]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, roomD), beamMat);
      beam.position.set(cx + bx, roomH - 0.16, backZ + roomD / 2);
      exportRoot.add(beam);
    }

    // Track spotlight fixture bar above center of room
    const trackBar = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.1, 0.12), beamMat);
    trackBar.position.set(cx, roomH - 0.45, -1.6);
    exportRoot.add(trackBar);
    for (const lx of [-3.8, 0, 3.8]) {
      const lamp = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.2, 0.32, 12),
        new THREE.MeshStandardMaterial({
          color: 0x24303c,
          emissive: 0xfff3d1,
          emissiveIntensity: 0.45,
          roughness: 0.4,
        }),
      );
      lamp.position.set(cx + lx, roomH - 0.68, -1.6);
      lamp.rotation.x = 0.25;
      exportRoot.add(lamp);
    }
  }

  // Outer side walls (x = -27.9, +27.9)
  for (const sx of [-27.9, 27.9]) {
    const outerWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, roomH, roomD + 0.4), wallMat);
    outerWall.position.set(sx, roomH / 2, backZ + roomD / 2);
    outerWall.receiveShadow = true;
    exportRoot.add(outerWall);
  }

  // 2 Glass-Windowed Architectural Partition Walls separating Rooms 1|2 (-9.5) and 2|3 (+9.5)
  for (const px of [-9.5, 9.5]) {
    const lowDado = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.35, roomD), trimWoodMat);
    lowDado.position.set(px, 0.675, backZ + roomD / 2);
    lowDado.castShadow = true;
    exportRoot.add(lowDado);

    const glassPane = new THREE.Mesh(new THREE.BoxGeometry(0.08, 5.9, roomD - 0.9), glassMat);
    glassPane.position.set(px, 4.3, backZ + roomD / 2);
    exportRoot.add(glassPane);

    const topHeader = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.15, roomD), wallMat);
    topHeader.position.set(px, roomH - 1.075, backZ + roomD / 2);
    exportRoot.add(topHeader);
  }

  // Educational Wall Posters inside Room 2 ("CƠ THỂ CON NGƯỜI") and Room 3 ("CHUỖI THỨC ĂN")
  const posterGeo = new THREE.PlaneGeometry(4.4, 2.75);
  const humanPoster = new THREE.Mesh(
    posterGeo,
    new THREE.MeshBasicMaterial({ map: textures.humanPoster }),
  );
  humanPoster.position.set(0.0, 4.4, backZ + 0.17);
  exportRoot.add(humanPoster);

  const foodPoster = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 3.5),
    new THREE.MeshBasicMaterial({ map: textures.foodChainPoster }),
  );
  foodPoster.position.set(19.0, 5.1, backZ + 0.17);
  exportRoot.add(foodPoster);

  // Decorative Potted Museum Greenery
  for (const [px, pz] of [
    [-26.7, 3.8],
    [-11.0, 3.8],
    [11.0, 3.8],
    [26.7, 3.8],
  ] as const) {
    const plant = createPottedPlant(1.1);
    plant.position.set(px, 0, pz);
    exportRoot.add(plant);
  }

  // --- PEDESTALS + ALL 6 LIVE 3D STEM EXHIBITS ---
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0xfaf7ee, roughness: 0.72 });
  const plinthTrimMat = new THREE.MeshStandardMaterial({ color: 0xb78852, roughness: 0.76 });
  const highlightRings = new Map<
    GalleryExhibitId,
    { ring: THREE.Mesh; mat: THREE.MeshBasicMaterial }
  >();

  for (const ex of GALLERY_EXHIBITS) {
    const room = GALLERY_ROOMS.find((r) => r.id === ex.roomId)!;
    const { width: pw, height: ph, depth: pd } = ex.plinthSize;

    const plinthGroup = new THREE.Group();
    plinthGroup.position.set(ex.plinthPos.x, 0, ex.plinthPos.z);
    plinthGroup.rotation.y = ex.modelRotY;

    // Pedestal base + wooden trim cap
    const pedBody = new THREE.Mesh(new THREE.BoxGeometry(pw, ph - 0.1, pd), plinthMat);
    pedBody.position.y = (ph - 0.1) / 2;
    pedBody.castShadow = true;
    pedBody.receiveShadow = true;
    plinthGroup.add(pedBody);

    const pedTop = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.16, 0.1, pd + 0.16), plinthTrimMat);
    pedTop.position.y = ph - 0.05;
    pedTop.castShadow = true;
    pedTop.receiveShadow = true;
    plinthGroup.add(pedTop);

    // Front Museum Nameplate Plaque
    const plaqueTex = textures.exhibitPlaques.get(ex.id)!;
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(pw * 0.78, 3.2), 0.72),
      new THREE.MeshBasicMaterial({ map: plaqueTex }),
    );
    plaque.position.set(0, ph * 0.56, pd / 2 + 0.015);
    plinthGroup.add(plaque);

    // Subtle Floor Selection / Hover Ring around Plinth
    const ringMat = new THREE.MeshBasicMaterial({
      color: room.accentColor,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });
    const rOuter = Math.max(pw, pd) * 0.62;
    const ring = new THREE.Mesh(new THREE.RingGeometry(rOuter - 0.12, rOuter, 48), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.035;
    plinthGroup.add(ring);
    highlightRings.set(ex.id, { ring, mat: ringMat });

    tagExhibitSubtree(plinthGroup, ex.id);
    exportRoot.add(plinthGroup);

    // Mount Actual Interactive 3D Model atop this Pedestal!
    const modelHolder = new THREE.Group();
    modelHolder.position.set(ex.plinthPos.x, ph, ex.plinthPos.z);
    modelHolder.rotation.y = ex.modelRotY;
    modelHolder.scale.setScalar(ex.modelScale);

    if (ex.id === 'fish') {
      const ft = createFishTextures();
      const rig = buildFishModel(ft);
      stripStandaloneDesk(rig.exportRoot);
      rig.setFlaps({ bodyOpen: true, gillOpen: true }, true);
      rig.setExternalRegionsVisible(false);
      rig.exportRoot.position.z = 0.22;
      modelHolder.add(rig.exportRoot, rig.extrasRoot);
      disposableSubs.push(rig, ft);
      updaters.push((dt, elapsed, rm) => rig.update(dt, elapsed, rm));
    } else if (ex.id === 'dog') {
      const dtTex = createDogTextures();
      const rig = buildDogModel(dtTex);
      stripStandaloneDesk(rig.exportRoot);
      rig.setFlapAmount(1, true);
      rig.setOuterBadgesVisible(false);
      rig.setRegionBadgesVisible(false);
      rig.exportRoot.position.z = 0.22;
      modelHolder.add(rig.exportRoot, rig.extrasRoot);
      disposableSubs.push(rig, dtTex);
      updaters.push((dt, elapsed, rm) => rig.update(dt, elapsed, rm));
    } else if (ex.id === 'pigeon') {
      const pt = createPigeonTextures();
      const rig = buildPigeonModel(pt);
      stripStandaloneDesk(rig.exportRoot);
      rig.setWingAmount(1, true);
      rig.setOuterBadgesVisible(false);
      rig.exportRoot.position.z = 0.22;
      modelHolder.add(rig.exportRoot, rig.extrasRoot);
      disposableSubs.push(rig, pt);
      updaters.push((dt, elapsed, rm) => rig.update(dt, elapsed, rm));
    } else if (ex.id === 'body') {
      const bt = createBodyTextures();
      const rig = buildBodyModel(bt);
      rig.setLayerVisibility({
        frontWallMode: 'translucent',
        showSkeleton: true,
        showLabels: false,
      });
      // Hide circular base disc and rim ring so the figure stands cleanly on the stone pedestal
      rig.exportRoot.children.forEach((child) => {
        if (
          child instanceof THREE.Mesh &&
          ((child.geometry instanceof THREE.CylinderGeometry && child.position.y < 0) ||
            (child.geometry instanceof THREE.TorusGeometry && child.position.y < 0.05))
        ) {
          child.visible = false;
        }
      });
      modelHolder.add(rig.exportRoot, rig.extrasRoot);
      disposableSubs.push(rig, bt);
      updaters.push((dt, elapsed, rm) => rig.update(dt, elapsed, rm));
    } else if (ex.id === 'digestive') {
      const dgt = createDigestiveTextures(
        PATHWAY_STAGES.map((s) => ({ id: s.id, label: s.label })),
      );
      const rig = buildDigestiveModel(dgt);
      stripStandaloneDesk(rig.exportRoot);
      rig.setArrowsVisible(false);
      rig.setFoodProgress(0.28, false);
      rig.exportRoot.position.z = 0.22;
      modelHolder.add(rig.exportRoot, rig.extrasRoot);
      disposableSubs.push(rig, dgt);
    } else {
      const fc = buildFoodChainExhibitGroup();
      modelHolder.add(fc.group);
      disposableSubs.push(fc);
      updaters.push((_dt, elapsed, rm) => {
        if (rm) return;
        for (let i = 0; i < fc.swayParts.length; i++) {
          fc.swayParts[i].rotation.z = Math.sin(elapsed * 1.45 + i * 0.4) * 0.045;
        }
        for (let i = 0; i < fc.microbes.length; i++) {
          fc.microbes[i].rotation.z = Math.sin(elapsed * 1.2 + i) * 0.14;
        }
      });
    }

    tagExhibitSubtree(modelHolder, ex.id);
    exportRoot.add(modelHolder);
  }

  let hoveredId: GalleryExhibitId | null = null;
  let selectedId: GalleryExhibitId | null = null;
  let activeRoomId: GalleryRoomId | null = null;

  const refreshRings = () => {
    highlightRings.forEach((item, id) => {
      if (id === selectedId) {
        item.mat.opacity = 0.92;
        item.ring.scale.setScalar(1.03);
      } else if (id === hoveredId) {
        item.mat.opacity = 0.65;
        item.ring.scale.setScalar(1.015);
      } else {
        item.mat.opacity = 0.22;
        item.ring.scale.setScalar(1.0);
      }
    });

    roomFloorHighlightMats.forEach((mat, rid) => {
      mat.opacity = rid === activeRoomId ? 0.85 : 0.22;
    });
  };

  return {
    exportRoot,
    extrasRoot,
    setHoveredExhibit: (id) => {
      hoveredId = id;
      refreshRings();
    },
    setSelectedExhibit: (id) => {
      selectedId = id;
      refreshRings();
    },
    setActiveRoom: (id) => {
      activeRoomId = id;
      refreshRings();
    },
    update: (dt, elapsed, reducedMotion) => {
      for (const fn of updaters) {
        fn(dt, elapsed, reducedMotion);
      }
      if (!reducedMotion && selectedId) {
        const entry = highlightRings.get(selectedId);
        if (entry) {
          entry.ring.scale.setScalar(1.03 + Math.sin(elapsed * 3.5) * 0.018);
        }
      }
    },
    dispose: () => {
      for (const sub of disposableSubs) {
        sub.dispose();
      }
      exportRoot.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.isMesh) m.geometry.dispose();
      });
      extrasRoot.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.isMesh) m.geometry.dispose();
      });
    },
  };
}
