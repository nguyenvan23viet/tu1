import * as THREE from 'three';
import { VIETNAM_PROVINCES, type VietnamProvinceInfo, type VietnamRegionId } from './vietnamData';
import {
  createWoodenAirplane,
  createWoodenCompassRose,
  createWoodenCutoutLabel,
  createWoodenSailboat,
  createWoodenShark,
} from './vietnamOrnaments';
import { isProvinceActiveInScope, type VietnamAssemblyState } from './vietnamState';
import type { VietnamTextureBundle } from './vietnamTextures';

export interface VietnamModelRig {
  exportRoot: THREE.Group;
  extrasRoot: THREE.Group;
  syncAssemblyState: (state: VietnamAssemblyState | null, immediate?: boolean) => void;
  setHighlightedRegion: (regionId: VietnamRegionId | null) => void;
  setSelectedProvince: (provinceId: string | null) => void;
  setHoveredTarget: (provinceId: string | null, socketId: string | null) => void;
  setLabelsVisible: (visible: boolean) => void;
  setSocketHintsVisible: (visible: boolean) => void;
  getProvinceCenterWorld: (provinceId: string) => THREE.Vector3 | null;
  update: (dt: number, elapsed: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

interface PieceEntry {
  info: VietnamProvinceInfo;
  pieceGroup: THREE.Group;
  topMat: THREE.MeshStandardMaterial;
  labelMesh: THREE.Mesh;
  socketMesh: THREE.Mesh;
  socketMat: THREE.MeshStandardMaterial;
  socketBorder: THREE.LineLoop;
  socketHintMesh: THREE.Mesh;
  homePos: THREE.Vector3;
  targetPos: THREE.Vector3;
  targetScale: number;
  currentScale: number;
  visibleInStage: boolean;
}

function buildLocalShapes(info: VietnamProvinceInfo): THREE.Shape[] {
  const shapes: THREE.Shape[] = [];
  for (const ring of info.polygons) {
    if (ring.length < 3) continue;
    const shape = new THREE.Shape();
    shape.moveTo(ring[0][0] - info.labelX, ring[0][1] - info.labelY);
    for (let i = 1; i < ring.length; i++) {
      shape.lineTo(ring[i][0] - info.labelX, ring[i][1] - info.labelY);
    }
    shape.closePath();
    shapes.push(shape);
  }
  return shapes;
}

function rescalePlanarUVs(geo: THREE.BufferGeometry, originX: number, originY: number): void {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;

  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i) + originX;
    const py = pos.getY(i) + originY;
    const pz = pos.getZ(i);
    // Keep horizontal wood grain aligned smoothly across contiguous provinces
    if (pz > 0.01) {
      uv.setXY(i, (px + 6) * 0.16, (py + 7) * 0.16);
    }
  }
  uv.needsUpdate = true;
}

export function buildVietnamModel(textures: VietnamTextureBundle): VietnamModelRig {
  const exportRoot = new THREE.Group();
  const extrasRoot = new THREE.Group();

  // Gently tilted presentation frame so directional overhead studio light casts crisp depth shadows
  const stageRoot = new THREE.Group();
  stageRoot.rotation.x = -0.06;
  exportRoot.add(stageRoot);

  // Subtle background display gallery panel (extrasRoot has ambient shadows; board inside stageRoot keeps GLB whole)
  const boardW = 22.8;
  const boardH = 15.8;
  const boardMat = new THREE.MeshStandardMaterial({
    map: textures.galleryWall,
    color: 0xf8f7f3,
    roughness: 0.92,
    metalness: 0.01,
  });
  const frameWoodMat = new THREE.MeshStandardMaterial({
    map: textures.woods.oak,
    roughness: 0.72,
    metalness: 0.04,
  });

  const backBoard = new THREE.Mesh(new THREE.BoxGeometry(boardW, boardH, 0.24), boardMat);
  backBoard.position.set(0, 0, -0.14);
  backBoard.receiveShadow = true;
  stageRoot.add(backBoard);

  // Crisp maple perimeter molding frame
  const railT = 0.22;
  const railD = 0.36;
  const topRail = new THREE.Mesh(
    new THREE.BoxGeometry(boardW + railT * 2, railT, railD),
    frameWoodMat,
  );
  topRail.position.set(0, boardH / 2 + railT / 2, -0.08);
  const botRail = new THREE.Mesh(
    new THREE.BoxGeometry(boardW + railT * 2, railT, railD),
    frameWoodMat,
  );
  botRail.position.set(0, -boardH / 2 - railT / 2, -0.08);
  const leftRail = new THREE.Mesh(new THREE.BoxGeometry(railT, boardH, railD), frameWoodMat);
  leftRail.position.set(-boardW / 2 - railT / 2, 0, -0.08);
  const rightRail = new THREE.Mesh(new THREE.BoxGeometry(railT, boardH, railD), frameWoodMat);
  rightRail.position.set(boardW / 2 + railT / 2, 0, -0.08);
  stageRoot.add(topRail, botRail, leftRail, rightRail);

  // Wooden wall cutouts matching uploaded reference map photo
  const compass = createWoodenCompassRose(textures);
  compass.position.set(-6.15, -0.25, 0.01);
  compass.scale.setScalar(0.88);
  stageRoot.add(compass);

  const planeWest = createWoodenAirplane(textures, 0.72);
  planeWest.position.set(-6.35, 2.55, 0.01);
  planeWest.rotation.z = -0.35;
  stageRoot.add(planeWest);

  const planeEast = createWoodenAirplane(textures, 0.65);
  planeEast.position.set(1.25, 2.35, 0.01);
  planeEast.rotation.z = -0.78;
  stageRoot.add(planeEast);

  const sharkNorth = createWoodenShark(textures, 0.78);
  sharkNorth.position.set(3.25, 4.75, 0.01);
  stageRoot.add(sharkNorth);

  const sharkSouth = createWoodenShark(textures, 0.68);
  sharkSouth.position.set(3.45, -1.55, 0.01);
  stageRoot.add(sharkSouth);

  const boatNorth = createWoodenSailboat(textures, 0.85);
  boatNorth.position.set(4.95, -0.9, 0.01);
  stageRoot.add(boatNorth);

  const boatSouth = createWoodenSailboat(textures, 0.92);
  boatSouth.position.set(3.95, -2.95, 0.01);
  stageRoot.add(boatSouth);

  // Raised Biển Đông, Hoàng Sa, Trường Sa wall lettering
  const bienDongMesh = createWoodenCutoutLabel(textures.seaLabelTextures.bienDong, 3.85, 1.05);
  bienDongMesh.position.set(6.35, -1.95, 0.06);
  bienDongMesh.rotation.z = 0.68;
  stageRoot.add(bienDongMesh);

  const hoangSaText = createWoodenCutoutLabel(textures.seaLabelTextures.hoangSa, 2.2, 0.66);
  hoangSaText.position.set(4.8, -0.32, 0.06);
  stageRoot.add(hoangSaText);

  const truongSaText = createWoodenCutoutLabel(textures.seaLabelTextures.truongSa, 2.25, 0.68);
  truongSaText.position.set(5.6, -5.42, 0.06);
  stageRoot.add(truongSaText);

  // Side staging rack backing plates (visible only when in assemble mode with unplaced pieces)
  const stagingBackGroup = new THREE.Group();
  stagingBackGroup.visible = false;
  const stagingShelfMat = new THREE.MeshStandardMaterial({
    color: 0xefeae0,
    roughness: 0.9,
  });
  const leftShelf = new THREE.Mesh(new THREE.BoxGeometry(3.2, 13.4, 0.08), stagingShelfMat);
  leftShelf.position.set(-8.15, 0, -0.02);
  const rightShelf = new THREE.Mesh(new THREE.BoxGeometry(3.2, 13.4, 0.08), stagingShelfMat);
  rightShelf.position.set(8.05, 0, -0.02);
  stagingBackGroup.add(leftShelf, rightShelf);
  stageRoot.add(stagingBackGroup);

  // Build all 65 extruded wood puzzle pieces + board cutout sockets
  const laserEdgeMat = new THREE.MeshStandardMaterial({
    map: textures.laserEdge,
    roughness: 0.86,
    metalness: 0.02,
  });
  const socketLineMat = new THREE.LineBasicMaterial({
    color: 0xa89f8e,
    transparent: true,
    opacity: 0.72,
  });

  const pieces = new Map<string, PieceEntry>();

  for (const prov of VIETNAM_PROVINCES) {
    const shapes = buildLocalShapes(prov);
    const homePos = new THREE.Vector3(prov.labelX, prov.labelY, 0.01);

    // 1. Extruded wood block piece
    const pieceGroup = new THREE.Group();
    pieceGroup.position.copy(homePos);

    const extrudeGeo = new THREE.ExtrudeGeometry(shapes, {
      depth: prov.depth,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.011,
      bevelSegments: 1,
    });
    rescalePlanarUVs(extrudeGeo, prov.labelX, prov.labelY);

    const topMat = new THREE.MeshStandardMaterial({
      map: textures.woods[prov.woodTone],
      roughness: prov.woodTone === 'birch' ? 0.62 : 0.72,
      metalness: 0.03,
    });

    const woodMesh = new THREE.Mesh(extrudeGeo, [topMat, laserEdgeMat]);
    woodMesh.castShadow = true;
    woodMesh.receiveShadow = true;
    woodMesh.userData.vietnamProvinceId = prov.id;
    pieceGroup.add(woodMesh);

    // Crisp laser-engraved label right atop the wood surface
    const labelTex = textures.provinceLabels.get(prov.id)!;
    const labelW = Math.min(1.48, Math.max(0.46, prov.labelSpan * 1.18));
    const labelH = labelW * (84 / 256);
    const labelMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(labelW, labelH),
      new THREE.MeshBasicMaterial({
        map: labelTex,
        transparent: true,
        alphaTest: 0.12,
        depthWrite: false,
      }),
    );
    labelMesh.position.set(0, 0, prov.depth + 0.022);
    labelMesh.userData.vietnamProvinceId = prov.id;
    pieceGroup.add(labelMesh);
    stageRoot.add(pieceGroup);

    // 2. Engraved recessed jigsaw socket slot on the board
    const socketGeo = new THREE.ShapeGeometry(shapes);
    const socketMat = new THREE.MeshStandardMaterial({
      color: 0xe6e0d4,
      roughness: 0.94,
    });
    const socketMesh = new THREE.Mesh(socketGeo, socketMat);
    socketMesh.position.set(prov.labelX, prov.labelY, -0.01);
    socketMesh.receiveShadow = true;
    socketMesh.userData.vietnamSocketId = prov.id;
    stageRoot.add(socketMesh);

    const borderPts = shapes[0].getPoints().map((pt) => new THREE.Vector3(pt.x, pt.y, 0.002));
    const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPts);
    const socketBorder = new THREE.LineLoop(borderGeo, socketLineMat);
    socketBorder.position.set(prov.labelX, prov.labelY, 0.002);
    stageRoot.add(socketBorder);

    const hintTex = textures.socketHintLabels.get(prov.id)!;
    const socketHintMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(labelW, labelH),
      new THREE.MeshBasicMaterial({
        map: hintTex,
        transparent: true,
        alphaTest: 0.1,
        depthWrite: false,
      }),
    );
    socketHintMesh.position.set(prov.labelX, prov.labelY, 0.006);
    socketHintMesh.visible = false;
    stageRoot.add(socketHintMesh);

    pieces.set(prov.id, {
      info: prov,
      pieceGroup,
      topMat,
      labelMesh,
      socketMesh,
      socketMat,
      socketBorder,
      socketHintMesh,
      homePos,
      targetPos: homePos.clone(),
      targetScale: 1,
      currentScale: 1,
      visibleInStage: true,
    });
  }

  let activeAssembly: VietnamAssemblyState | null = null;
  let highlightedRegion: VietnamRegionId | null = null;
  let selectedProvinceId: string | null = null;
  let hoveredProvinceId: string | null = null;
  let hoveredSocketId: string | null = null;
  let labelsVisible = true;
  let socketHintsVisible = false;

  const recomputeTargets = (immediate = false) => {
    const inAssemble = activeAssembly !== null;
    stagingBackGroup.visible = inAssemble && (activeAssembly?.trayOrder.length ?? 0) > 0;

    // Staging grid coordinates along left and right flanking shelves (up to 16 visible on 3D rails)
    const trayList = activeAssembly?.trayOrder ?? [];
    const maxVisibleRack = 16;

    for (const [id, entry] of pieces.entries()) {
      const placed = !inAssemble || isProvinceActiveInScope(activeAssembly!, id);

      if (placed) {
        let liftZ = 0.01;
        if (!inAssemble && highlightedRegion && entry.info.regionId === highlightedRegion) {
          liftZ += 0.14;
        }
        if (selectedProvinceId === id) {
          liftZ += 0.22;
        }
        entry.targetPos.set(entry.homePos.x, entry.homePos.y, liftZ);
        entry.targetScale = 1.0;
        entry.visibleInStage = true;
        entry.socketHintMesh.visible = false;
      } else {
        const trayIdx = trayList.indexOf(id);
        entry.socketHintMesh.visible = socketHintsVisible;

        if (trayIdx !== -1 && trayIdx < maxVisibleRack) {
          const isLeft = trayIdx % 2 === 0;
          const slotIdx = Math.floor(trayIdx / 2);
          const col = slotIdx % 2;
          const row = Math.floor(slotIdx / 2);

          const rx = isLeft ? -7.55 - col * 1.2 : 7.45 + col * 1.2;
          const ry = 4.4 - row * 2.85;
          const isChosen = activeAssembly?.selectedProvinceId === id;

          entry.targetPos.set(rx, ry, isChosen ? 0.55 : 0.22);
          entry.targetScale = Math.min(
            isChosen ? 0.92 : 0.78,
            1.35 / Math.max(0.85, entry.info.labelSpan),
          );
          entry.visibleInStage = true;
        } else {
          entry.targetPos.set(9.8, -5.2, -0.2);
          entry.targetScale = 0.01;
          entry.visibleInStage = false;
        }
      }

      if (immediate) {
        entry.pieceGroup.position.copy(entry.targetPos);
        entry.currentScale = entry.targetScale;
        entry.pieceGroup.scale.setScalar(entry.currentScale);
        entry.pieceGroup.visible = entry.visibleInStage;
      }
    }

    refreshVisualStates();
  };

  const refreshVisualStates = () => {
    const inAssemble = activeAssembly !== null;
    for (const [id, entry] of pieces.entries()) {
      const placed = !inAssemble || isProvinceActiveInScope(activeAssembly!, id);
      const isSeaArchipelago = id === 'hoang-sa' || id === 'truong-sa';
      entry.labelMesh.visible =
        labelsVisible && entry.visibleInStage && (!isSeaArchipelago || !placed);

      // Reset materials first
      entry.topMat.emissive.setHex(0x000000);
      entry.topMat.emissiveIntensity = 0;
      entry.socketMat.color.setHex(0xe6e0d4);
      entry.socketMat.emissive.setHex(0x000000);
      entry.socketMat.emissiveIntensity = 0;

      if (inAssemble && activeAssembly) {
        const isTrayChosen = activeAssembly.selectedProvinceId === id;
        const isHinted = activeAssembly.hintProvinceId === id;
        const isPlacedInTarget = activeAssembly.placedIds.includes(id);

        if (isTrayChosen) {
          entry.topMat.emissive.setHex(0xf59e0b);
          entry.topMat.emissiveIntensity = 0.34;
        } else if (isPlacedInTarget) {
          entry.topMat.emissive.setHex(0x16a34a);
          entry.topMat.emissiveIntensity = 0.14;
        } else if (hoveredProvinceId === id) {
          entry.topMat.emissive.setHex(0xfef08a);
          entry.topMat.emissiveIntensity = 0.24;
        }

        if (isHinted) {
          entry.socketMat.color.setHex(0xbbf7d0);
          entry.socketMat.emissive.setHex(0x16a34a);
          entry.socketMat.emissiveIntensity = 0.42;
        } else if (hoveredSocketId === id) {
          entry.socketMat.color.setHex(0xfef08a);
          entry.socketMat.emissive.setHex(0xf59e0b);
          entry.socketMat.emissiveIntensity = 0.3;
        }
      } else {
        if (selectedProvinceId === id) {
          entry.topMat.emissive.setHex(0xd97706);
          entry.topMat.emissiveIntensity = 0.32;
        } else if (highlightedRegion && entry.info.regionId === highlightedRegion) {
          entry.topMat.emissive.setHex(0xfbbf24);
          entry.topMat.emissiveIntensity = 0.2;
        } else if (hoveredProvinceId === id) {
          entry.topMat.emissive.setHex(0xfef08a);
          entry.topMat.emissiveIntensity = 0.16;
        }
      }
    }
  };

  const syncAssemblyState = (state: VietnamAssemblyState | null, immediate = false) => {
    activeAssembly = state;
    recomputeTargets(immediate);
  };

  const setHighlightedRegion = (regionId: VietnamRegionId | null) => {
    highlightedRegion = regionId;
    recomputeTargets(false);
  };

  const setSelectedProvince = (provinceId: string | null) => {
    selectedProvinceId = provinceId;
    recomputeTargets(false);
  };

  const setHoveredTarget = (provinceId: string | null, socketId: string | null) => {
    if (hoveredProvinceId === provinceId && hoveredSocketId === socketId) return;
    hoveredProvinceId = provinceId;
    hoveredSocketId = socketId;
    refreshVisualStates();
  };

  const setLabelsVisible = (visible: boolean) => {
    labelsVisible = visible;
    refreshVisualStates();
  };

  const setSocketHintsVisible = (visible: boolean) => {
    socketHintsVisible = visible;
    recomputeTargets(false);
  };

  const getProvinceCenterWorld = (provinceId: string): THREE.Vector3 | null => {
    const entry = pieces.get(provinceId);
    if (!entry) return null;
    return entry.pieceGroup.getWorldPosition(new THREE.Vector3());
  };

  const update = (dt: number, elapsed: number, reducedMotion: boolean) => {
    const factor = reducedMotion ? 1.0 : Math.min(1, dt * 8.5);
    for (const [id, entry] of pieces.entries()) {
      entry.pieceGroup.visible = entry.visibleInStage;
      if (!entry.visibleInStage) continue;

      entry.pieceGroup.position.lerp(entry.targetPos, factor);
      entry.currentScale += (entry.targetScale - entry.currentScale) * factor;
      entry.pieceGroup.scale.setScalar(entry.currentScale);

      // Gentle breathing hover when selected in tray during assemble mode
      if (
        !reducedMotion &&
        activeAssembly?.selectedProvinceId === id &&
        !activeAssembly.placedIds.includes(id)
      ) {
        entry.pieceGroup.position.z = entry.targetPos.z + Math.sin(elapsed * 3.8) * 0.06;
      }
    }
  };

  const disposeRoot = (root: THREE.Object3D) => {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineLoop) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          m.dispose();
        }
      }
    });
  };

  return {
    exportRoot,
    extrasRoot,
    syncAssemblyState,
    setHighlightedRegion,
    setSelectedProvince,
    setHoveredTarget,
    setLabelsVisible,
    setSocketHintsVisible,
    getProvinceCenterWorld,
    update,
    dispose: () => {
      disposeRoot(exportRoot);
      disposeRoot(extrasRoot);
    },
  };
}
