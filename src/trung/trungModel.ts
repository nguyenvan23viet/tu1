import * as THREE from 'three';
import {
  createBattleFlag,
  createBroadleafTree,
  createPalmTree,
  createRiverBoat,
  createSoldier,
  createTrungSister,
  createWarElephant,
  type FlutteringFlag,
  type RiverBoatRig,
} from './trungCharacters';
import { TRUNG_GRAVITY_ANCHORS, type TrungPartId, type TrungRouteKind } from './trungData';
import type { TrungTextureBundle } from './trungTextures';

export const RIVER_LEVEL = 0.08;

export interface TrungModelRig {
  exportRoot: THREE.Group;
  extrasRoot: THREE.Group;
  partGroups: Map<TrungPartId, THREE.Object3D[]>;
  setBattleStepVisual: (routeKind: TrungRouteKind | null) => void;
  setStemOverlayVisible: (visible: boolean) => void;
  update: (dt: number, elapsed: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Deterministic terrain elevation heightfield over x in [-8, 8], z in [-4.6, 4.6].
 * Matches the tiered diorama layout: central mound (Tầng 3), left hill & right fortress (Tầng 2),
 * front rice terrace & carved Sông Hát Giang channel (Tầng 1).
 */
export function getTerrainHeight(x: number, z: number): number {
  // Base slightly raised clay earth level
  let h = 0.22;

  // Central flat-topped hill plateau for Hai Bà Trưng & war elephants
  const rCenter = Math.hypot((x + 0.15) / 3.15, (z + 0.4) / 2.4);
  const centerT = Math.max(0, 1 - rCenter);
  h += 1.56 * smoothstep(0.04, 0.72, centerT);

  // Left-rear lush hillside supporting large trees & climbing rebel flank
  const rLeftHill = Math.hypot((x + 5.25) / 3.6, (z + 1.5) / 3.4);
  const leftT = Math.max(0, 1 - rLeftHill);
  h += 0.92 * smoothstep(0.05, 0.85, leftT);

  // Gently undulating natural craft clay texture
  h += 0.05 * Math.sin(x * 0.95) * Math.cos(z * 1.15);

  // Level plateau on back-right for Thành lũy quân Hán
  const fortMaskX = smoothstep(2.6, 3.6, x) * (1 - smoothstep(7.2, 7.9, x));
  const fortMaskZ = smoothstep(-3.8, -2.9, z) * (1 - smoothstep(0.2, 1.3, z));
  const fortBlend = fortMaskX * fortMaskZ;
  h = h * (1 - fortBlend) + 0.44 * fortBlend;

  // Level rice paddy shelf front-center-right
  const paddyMaskX = smoothstep(0.6, 1.1, x) * (1 - smoothstep(3.5, 4.1, x));
  const paddyMaskZ = smoothstep(0.15, 0.65, z) * (1 - smoothstep(2.05, 2.45, z));
  const paddyBlend = paddyMaskX * paddyMaskZ;
  h = h * (1 - paddyBlend) + 0.21 * paddyBlend;

  // Recessed front-right Sông Hát Giang river basin
  const riverX = smoothstep(-0.6, 0.45, x);
  const riverZ = smoothstep(2.2, 2.9, z);
  const riverMask = riverX * riverZ;
  h = h * (1 - riverMask) + -0.16 * riverMask;

  return h;
}

function tagPartHierarchy(root: THREE.Object3D, partId: TrungPartId): void {
  root.userData.partId = partId;
  root.traverse((child) => {
    child.userData.partId = partId;
  });
}

function createStemOverlayGroup(): THREE.Group {
  const stemGroup = new THREE.Group();
  stemGroup.visible = false;

  for (const anchor of TRUNG_GRAVITY_ANCHORS) {
    // Base footprint stability ring seated right on the diorama base plane (y = 0.02..0.28)
    const ringMat = new THREE.MeshBasicMaterial({
      color: anchor.colorHex,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const baseRing = new THREE.Mesh(
      new THREE.RingGeometry(anchor.radius * 0.84, anchor.radius, 36),
      ringMat,
    );
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.set(anchor.position.x, anchor.position.y + 0.14, anchor.position.z);
    stemGroup.add(baseRing);

    // Center-of-gravity plumb line descending through heavy mass directly into base core
    const lineH = anchor.topY - anchor.position.y;
    const plumb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, lineH, 8),
      new THREE.MeshBasicMaterial({
        color: anchor.colorHex,
        transparent: true,
        opacity: 0.82,
      }),
    );
    plumb.position.set(anchor.position.x, anchor.position.y + lineH / 2 + 0.14, anchor.position.z);
    stemGroup.add(plumb);

    const topBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 14, 12),
      new THREE.MeshBasicMaterial({ color: anchor.colorHex }),
    );
    topBeacon.position.set(anchor.position.x, anchor.topY + 0.25, anchor.position.z);
    stemGroup.add(topBeacon);
  }

  // Elevation tier contour outline rings showing Tầng 1 -> Tầng 2 -> Tầng 3
  const tierRingSpecs: Array<{
    x: number;
    y: number;
    z: number;
    rx: number;
    rz: number;
    hex: number;
  }> = [
    { x: -0.15, y: 1.82, z: -0.4, rx: 1.9, rz: 1.45, hex: 0xef4444 }, // Tầng 3 peak
    { x: -3.9, y: 0.65, z: 0.4, rx: 3.1, rz: 2.6, hex: 0xf97316 }, // Tầng 2 left rebel flank
    { x: 4.7, y: 0.56, z: -0.8, rx: 2.3, rz: 2.2, hex: 0xd97706 }, // Tầng 2 right Han fortress
    { x: 3.6, y: 0.16, z: 3.25, rx: 3.8, rz: 1.15, hex: 0x0ea5e9 }, // Tầng 1 river
  ];
  for (const tier of tierRingSpecs) {
    const loop = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.035, 8, 48),
      new THREE.MeshBasicMaterial({
        color: tier.hex,
        transparent: true,
        opacity: 0.65,
      }),
    );
    loop.rotation.x = Math.PI / 2;
    loop.scale.set(tier.rx, tier.rz, 1);
    loop.position.set(tier.x, tier.y, tier.z);
    stemGroup.add(loop);
  }

  return stemGroup;
}

function createRouteCurveMesh(
  points: THREE.Vector3[],
  colorHex: number,
): { group: THREE.Group; arrowHead: THREE.Mesh } {
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(points);
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 32, 0.08, 10, false),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    }),
  );
  group.add(tube);

  const endPt = curve.getPointAt(1);
  const endDir = curve.getTangentAt(1);
  const arrowHead = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.48, 10),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.7,
      roughness: 0.25,
    }),
  );
  arrowHead.position.copy(endPt);
  arrowHead.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endDir.normalize());
  group.add(arrowHead);

  return { group, arrowHead };
}

export function buildTrungModel(textures: TrungTextureBundle): TrungModelRig {
  const exportRoot = new THREE.Group();
  const extrasRoot = new THREE.Group();
  const partGroups = new Map<TrungPartId, THREE.Object3D[]>();

  const registerPart = (partId: TrungPartId, obj: THREE.Object3D) => {
    tagPartHierarchy(obj, partId);
    const list = partGroups.get(partId) ?? [];
    list.push(obj);
    partGroups.set(partId, list);
  };

  const flags: FlutteringFlag[] = [];
  const boats: RiverBoatRig[] = [];

  // =========================================================================
  // 0. Classroom wooden desk backdrop (extrasRoot - excluded from .glb export)
  // =========================================================================
  const deskGroup = new THREE.Group();
  const deskMat = new THREE.MeshStandardMaterial({
    map: textures.woodDesk,
    roughness: 0.72,
    metalness: 0.04,
  });
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(24, 0.5, 14.5), deskMat);
  deskTop.position.set(0, -0.87, -0.2);
  deskTop.receiveShadow = true;
  deskGroup.add(deskTop);
  extrasRoot.add(deskGroup);

  // =========================================================================
  // 1. BASE FRAME & FRONT BANNER ('base-frame')
  // =========================================================================
  const baseGroup = new THREE.Group();
  const plywoodMat = new THREE.MeshStandardMaterial({
    map: textures.plywoodEdge,
    roughness: 0.82,
    metalness: 0.02,
  });
  const baseTopMat = new THREE.MeshStandardMaterial({ color: 0x9c7244, roughness: 0.86 });

  const plywoodBase = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.62, 9.6), [
    plywoodMat,
    plywoodMat,
    baseTopMat,
    baseTopMat,
    plywoodMat,
    plywoodMat,
  ]);
  plywoodBase.position.set(0, -0.31, 0);
  plywoodBase.castShadow = true;
  plywoodBase.receiveShadow = true;
  baseGroup.add(plywoodBase);

  const frontPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(16.25, 0.58),
    new THREE.MeshBasicMaterial({ map: textures.frontPlaque }),
  );
  frontPlaque.position.set(0, -0.31, 4.815);
  baseGroup.add(frontPlaque);

  exportRoot.add(baseGroup);
  registerPart('base-frame', baseGroup);

  // =========================================================================
  // 2. HISTORICAL CHALKBOARD BACKDROP ('backdrop-board')
  // =========================================================================
  const backdropGroup = new THREE.Group();
  backdropGroup.position.set(-0.2, 3.35, -4.48);

  const boardFrameMat = new THREE.MeshStandardMaterial({
    color: 0xb8c0c8,
    roughness: 0.42,
    metalness: 0.62,
  });
  const boardBackMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.8 });

  const boardW = 8.9;
  const boardH = 5.45;
  const backing = new THREE.Mesh(new THREE.BoxGeometry(boardW, boardH, 0.16), boardBackMat);
  backing.castShadow = true;
  backdropGroup.add(backing);

  const chalkFace = new THREE.Mesh(
    new THREE.PlaneGeometry(boardW - 0.34, boardH - 0.34),
    new THREE.MeshBasicMaterial({ map: textures.backdropChalkboard }),
  );
  chalkFace.position.z = 0.086;
  backdropGroup.add(chalkFace);

  // Aluminum chalkboard perimeter rails
  const railThickness = 0.17;
  const topRail = new THREE.Mesh(
    new THREE.BoxGeometry(boardW + 0.06, railThickness, 0.24),
    boardFrameMat,
  );
  topRail.position.y = boardH / 2 - railThickness / 2;
  const botRail = new THREE.Mesh(
    new THREE.BoxGeometry(boardW + 0.06, railThickness + 0.06, 0.28),
    boardFrameMat,
  );
  botRail.position.y = -boardH / 2 + railThickness / 2;
  const leftRail = new THREE.Mesh(
    new THREE.BoxGeometry(railThickness, boardH, 0.24),
    boardFrameMat,
  );
  leftRail.position.x = -boardW / 2 + railThickness / 2;
  const rightRail = new THREE.Mesh(
    new THREE.BoxGeometry(railThickness, boardH, 0.24),
    boardFrameMat,
  );
  rightRail.position.x = boardW / 2 - railThickness / 2;
  backdropGroup.add(topRail, botRail, leftRail, rightRail);

  exportRoot.add(backdropGroup);
  registerPart('backdrop-board', backdropGroup);

  // =========================================================================
  // 3. TERRAIN HILLS, MOSS & CRAFT TREES ('terrain-hills')
  // =========================================================================
  const terrainGroup = new THREE.Group();

  const segX = 88;
  const segZ = 56;
  const terrainGeo = new THREE.PlaneGeometry(16.0, 9.2, segX, segZ);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const colSoil = new THREE.Color(0x9a754c);
  const colMoss = new THREE.Color(0x4d8a35);
  const colBrightMoss = new THREE.Color(0x6cae40);
  const colRiverBed = new THREE.Color(0x2d6b8a);
  const tempCol = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = getTerrainHeight(vx, vz);
    posAttr.setY(i, vy);

    if (vy < 0.02) {
      tempCol.copy(colRiverBed);
    } else if (vy > 1.45) {
      tempCol.copy(colSoil).lerp(colMoss, 0.62);
    } else if (vx > 0.7 && vx < 3.8 && vz > 0.2 && vz < 2.2) {
      tempCol.copy(colBrightMoss);
    } else if (vx > 2.8 && vz < 0.4) {
      tempCol.copy(colSoil).lerp(colMoss, 0.38);
    } else {
      const mossMix = 0.45 + 0.35 * Math.sin(vx * 1.4 + vz * 1.7);
      tempCol.copy(colSoil).lerp(colMoss, mossMix);
    }

    colors[i * 3] = tempCol.r;
    colors[i * 3 + 1] = tempCol.g;
    colors[i * 3 + 2] = tempCol.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      map: textures.terrainGround,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.01,
    }),
  );
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = true;
  terrainGroup.add(terrainMesh);

  // Crafted moss tufts, rocks, broadleaf trees & coconut palms matching photo
  const mossLightMat = new THREE.MeshStandardMaterial({ color: 0x5ca834, roughness: 0.94 });
  const mossDarkMat = new THREE.MeshStandardMaterial({ color: 0x346f26, roughness: 0.94 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7c838a, roughness: 0.85 });

  const mossClusters: Array<[number, number, number]> = [
    [-6.9, 3.6, 0.42],
    [-5.8, 3.9, 0.36],
    [-4.1, 3.5, 0.4],
    [-2.4, 3.8, 0.38],
    [-1.4, 2.2, 0.45],
    [-2.6, 0.4, 0.46],
    [-4.2, -0.5, 0.5],
    [1.9, -1.6, 0.4],
    [0.3, 1.55, 0.36],
    [-0.9, 2.7, 0.34],
    [2.7, -1.4, 0.38],
  ];
  mossClusters.forEach(([mx, mz, mr], idx) => {
    const my = getTerrainHeight(mx, mz);
    const puff = new THREE.Mesh(
      new THREE.DodecahedronGeometry(mr, 0),
      idx % 2 === 0 ? mossLightMat : mossDarkMat,
    );
    puff.scale.set(1.25, 0.42, 1.05);
    puff.position.set(mx, my + mr * 0.14, mz);
    puff.rotation.y = idx * 0.8;
    puff.castShadow = true;
    puff.receiveShadow = true;
    terrainGroup.add(puff);
  });

  // Small sculpted pebbles around central mound base
  for (const [rx, rz, rs] of [
    [-2.2, 1.3, 0.16],
    [-1.4, 1.7, 0.13],
    [1.1, 0.6, 0.15],
    [2.2, -0.8, 0.18],
    [-3.1, 2.5, 0.15],
  ]) {
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), rockMat);
    stone.scale.set(1.3, 0.72, 1.0);
    stone.position.set(rx, getTerrainHeight(rx, rz) + rs * 0.3, rz);
    stone.castShadow = true;
    terrainGroup.add(stone);
  }

  // Broadleaf trees on left hill
  const bigLeftTree = createBroadleafTree(1.25, 1);
  bigLeftTree.position.set(-5.35, getTerrainHeight(-5.35, -1.65) - 0.05, -1.65);
  terrainGroup.add(bigLeftTree);

  const frontLeftTree = createBroadleafTree(0.92, 2);
  frontLeftTree.position.set(-6.95, getTerrainHeight(-6.95, 2.55) - 0.04, 2.55);
  terrainGroup.add(frontLeftTree);

  const rearMidTree = createBroadleafTree(0.76, 3);
  rearMidTree.position.set(-4.35, getTerrainHeight(-4.35, -3.1) - 0.04, -3.1);
  terrainGroup.add(rearMidTree);

  // Palm trees (front-left behind broadleaf, center-right near board edge, two framing front-right bank!)
  const palmPlacements: Array<[number, number, number]> = [
    [-5.85, 2.35, 2.25],
    [1.95, -2.65, 2.15],
    [6.15, 1.55, 2.15],
    [7.15, 2.45, 2.05],
  ];
  for (const [px, pz, ph] of palmPlacements) {
    const palm = createPalmTree(ph);
    palm.position.set(px, Math.max(0.16, getTerrainHeight(px, pz) - 0.03), pz);
    terrainGroup.add(palm);
  }

  exportRoot.add(terrainGroup);
  registerPart('terrain-hills', terrainGroup);

  // =========================================================================
  // 4. SÔNG HÁT GIANG, BOATS, RAFT & RICE PADDIES ('river-fields')
  // =========================================================================
  const riverFieldsGroup = new THREE.Group();

  // Glossy Sông Hát Giang surface in front-right zone
  const riverSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 2.35),
    new THREE.MeshStandardMaterial({
      map: textures.riverWater,
      roughness: 0.16,
      metalness: 0.08,
      transparent: true,
      opacity: 0.94,
    }),
  );
  riverSurface.rotation.x = -Math.PI / 2;
  riverSurface.position.set(3.75, RIVER_LEVEL, 3.42);
  riverSurface.receiveShadow = true;
  riverFieldsGroup.add(riverSurface);

  // 3 folded origami paper sailboats navigating river left -> right
  const boatConfigs: Array<[number, number, number, number]> = [
    [1.65, 3.55, 0.08, 0.2],
    [4.05, 3.48, -0.05, 1.8],
    [6.45, 3.62, 0.06, 3.4],
  ];
  for (const [bx, bz, rotY, phase] of boatConfigs) {
    const boat = createRiverBoat(phase);
    boat.group.position.set(bx, RIVER_LEVEL + 0.01, bz);
    boat.group.rotation.y = rotY;
    riverFieldsGroup.add(boat.group);
    boats.push(boat);
  }

  // Lashed bamboo log raft docked along the left riverbank transition
  const raftGroup = new THREE.Group();
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0xd4be8d, roughness: 0.8 });
  const cordMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 });
  for (let i = -2; i <= 2; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.02, 8), bambooMat);
    log.rotation.z = Math.PI / 2;
    log.position.z = i * 0.088;
    log.castShadow = true;
    raftGroup.add(log);
  }
  for (const cx of [-0.32, 0.32]) {
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.44, 6), cordMat);
    cross.rotation.x = Math.PI / 2;
    cross.position.set(cx, 0.036, 0);
    raftGroup.add(cross);
  }
  raftGroup.position.set(0.32, RIVER_LEVEL + 0.08, 2.68);
  raftGroup.rotation.y = -0.35;
  raftGroup.rotation.z = -0.14;
  riverFieldsGroup.add(raftGroup);

  // Small rustic wooden river jetty posts behind boats 1 & 2
  const jettyMat = new THREE.MeshStandardMaterial({ color: 0x855327, roughness: 0.82 });
  for (const [jx, jz] of [
    [2.35, 2.38],
    [2.65, 2.38],
    [2.35, 2.7],
    [2.65, 2.7],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.038, 0.42, 6), jettyMat);
    post.position.set(jx, 0.18, jz);
    riverFieldsGroup.add(post);
  }
  const deckPlank = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 0.48), jettyMat);
  deckPlank.position.set(2.5, 0.35, 2.54);
  riverFieldsGroup.add(deckPlank);

  // Cultivated rice paddy grid (x in [1.05..3.35], z in [0.55..2.05])
  const stalkMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.8 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.72 });
  for (let gx = 1.15; gx <= 3.3; gx += 0.34) {
    for (let gz = 0.65; gz <= 1.95; gz += 0.34) {
      const py = getTerrainHeight(gx, gz);
      const tuft = new THREE.Group();
      tuft.position.set(gx, py, gz);
      for (let k = 0; k < 3; k++) {
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.3, 4), stalkMat);
        blade.position.set((k - 1) * 0.04, 0.14, (k % 2) * 0.03);
        blade.rotation.z = (k - 1) * 0.22;
        tuft.add(blade);
      }
      const grain = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), headMat);
      grain.scale.set(0.8, 1.3, 0.8);
      grain.position.set(0.02, 0.28, 0);
      tuft.add(grain);
      riverFieldsGroup.add(tuft);
    }
  }

  exportRoot.add(riverFieldsGroup);
  registerPart('river-fields', riverFieldsGroup);

  // =========================================================================
  // 5. HAI BÀ TRƯNG RIDING WAR ELEPHANTS ON CENTRAL HILL ('hai-ba-trung')
  // =========================================================================
  const trungGroup = new THREE.Group();

  // Elephant 1 — Trưng Trắc (front-left on central plateau, angled toward Han lines)
  const elephantTrac = createWarElephant(textures, { bodyColor: 0x7c7875, tuskScale: 1.05 });
  const tracX = -0.92;
  const tracZ = -0.05;
  elephantTrac.position.set(tracX, getTerrainHeight(tracX, tracZ) - 0.04, tracZ);
  elephantTrac.rotation.y = 0.88;
  const riderTrac = createTrungSister({ sister: 'trung-trac' });
  riderTrac.position.set(0, 1.54, 0.06);
  elephantTrac.add(riderTrac);
  trungGroup.add(elephantTrac);

  // Elephant 2 — Trưng Nhị (slightly rear-right alongside Trưng Trắc)
  const elephantNhi = createWarElephant(textures, { bodyColor: 0x87807c, tuskScale: 1.0 });
  const nhiX = 0.72;
  const nhiZ = -0.68;
  elephantNhi.position.set(nhiX, getTerrainHeight(nhiX, nhiZ) - 0.04, nhiZ);
  elephantNhi.rotation.y = 0.8;
  const riderNhi = createTrungSister({ sister: 'trung-nhi' });
  riderNhi.position.set(0, 1.54, 0.06);
  elephantNhi.add(riderNhi);
  trungGroup.add(elephantNhi);

  exportRoot.add(trungGroup);
  registerPart('hai-ba-trung', trungGroup);

  // =========================================================================
  // 6. ĐỘI QUÂN KHỞI NGHĨA VỆ QUỐC ('rebel-army')
  // =========================================================================
  const rebelGroup = new THREE.Group();

  // 18 rebel soldiers advancing from left flank & foothill toward the central mound & east
  const rebelCoords: Array<[number, number, number, 'spear' | 'sword']> = [
    [-6.2, 1.9, 1.25, 'spear'],
    [-5.6, 2.75, 1.32, 'spear'],
    [-5.0, 2.25, 1.18, 'spear'],
    [-4.9, 1.35, 1.15, 'spear'],
    [-4.35, 2.85, 1.38, 'spear'],
    [-4.2, 1.85, 1.2, 'spear'],
    [-3.7, 2.45, 1.3, 'sword'],
    [-3.55, 1.1, 1.05, 'spear'],
    [-3.1, 3.05, 1.36, 'spear'],
    [-2.7, 2.0, 1.22, 'spear'],
    [-2.35, 1.05, 1.12, 'spear'],
    [-1.75, 2.6, 1.34, 'spear'],
    [-1.15, 2.35, 1.35, 'spear'],
    [-0.55, 2.8, 1.42, 'spear'],
    [-3.45, -0.35, 1.15, 'spear'],
    [-2.95, 0.15, 1.1, 'spear'],
    [-4.15, 0.45, 1.2, 'sword'],
    [1.15, 1.45, 1.48, 'spear'],
  ];

  rebelCoords.forEach(([sx, sz, rotY, weapon], idx) => {
    const soldier = createSoldier({
      faction: 'rebel',
      weapon,
      poseSeed: idx + 1,
    });
    soldier.position.set(sx, getTerrainHeight(sx, sz) - 0.02, sz);
    soldier.rotation.y = rotY;
    rebelGroup.add(soldier);
  });

  // 3 fluttering crimson-gold rebel banners on the left hillside
  const rebelFlagPositions: Array<[number, number, number]> = [
    [-5.35, 2.05, 0.2],
    [-3.85, 0.42, 1.6],
    [-2.65, -1.15, 2.9],
  ];
  for (const [fx, fz, phase] of rebelFlagPositions) {
    const flag = createBattleFlag(textures.rebelFlag, 2.15, 0.85, 0.85, phase);
    flag.group.position.set(fx, getTerrainHeight(fx, fz) - 0.03, fz);
    flag.group.rotation.y = 0.22;
    rebelGroup.add(flag.group);
    flags.push(flag);
  }

  // Front-center sector marker sign ("HÁN" battle border marker matching photo foreground)
  const sectorPost = new THREE.Group();
  sectorPost.position.set(-0.25, getTerrainHeight(-0.25, 3.55), 3.55);
  const stick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.65, 6),
    new THREE.MeshStandardMaterial({ color: 0x7c4a22 }),
  );
  stick.position.y = 0.32;
  const placard = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.34, 0.04),
    new THREE.MeshBasicMaterial({ map: textures.hanSectorSign }),
  );
  placard.position.y = 0.62;
  placard.rotation.y = -0.15;
  sectorPost.add(stick, placard);
  rebelGroup.add(sectorPost);

  exportRoot.add(rebelGroup);
  registerPart('rebel-army', rebelGroup);

  // =========================================================================
  // 7. THÀNH LŨY & QUÂN HÁN PHÒNG THỦ ('han-fortress')
  // =========================================================================
  const hanGroup = new THREE.Group();
  const fortX = 4.9;
  const fortZ = -1.75;
  const fortBaseY = getTerrainHeight(fortX, fortZ);

  const fortBuild = new THREE.Group();
  fortBuild.position.set(fortX, fortBaseY, fortZ);
  fortBuild.rotation.y = -0.22;

  const kraftMat = new THREE.MeshStandardMaterial({
    map: textures.cardboardCorrugated,
    roughness: 0.86,
    metalness: 0.02,
  });
  const kraftTrimMat = new THREE.MeshStandardMaterial({ color: 0x8f663c, roughness: 0.84 });

  // Main fortress walls (4 walls forming open interior courtyard)
  const fortW = 3.85;
  const fortD = 2.25;
  const wallH = 1.65;
  const wallT = 0.18;

  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(fortW, wallH, wallT), kraftMat);
  frontWall.position.set(0, wallH / 2, fortD / 2);
  frontWall.castShadow = true;
  frontWall.receiveShadow = true;

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(fortW, wallH, wallT), kraftMat);
  backWall.position.set(0, wallH / 2, -fortD / 2);
  backWall.castShadow = true;

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, fortD), kraftMat);
  leftWall.position.set(-fortW / 2 + wallT / 2, wallH / 2, 0);
  leftWall.castShadow = true;

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, fortD), kraftMat);
  rightWall.position.set(fortW / 2 - wallT / 2, wallH / 2, 0);
  rightWall.castShadow = true;

  const courtyardFloor = new THREE.Mesh(
    new THREE.BoxGeometry(fortW - wallT * 2, 0.9, fortD - wallT * 2),
    kraftTrimMat,
  );
  courtyardFloor.position.set(0, 0.45, 0);
  fortBuild.add(frontWall, backWall, leftWall, rightWall, courtyardFloor);

  // Battlement crenels along front and side tops
  for (let cx = -1.65; cx <= 1.65; cx += 0.55) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, wallT + 0.02), kraftMat);
    merlon.position.set(cx, wallH + 0.14, fortD / 2);
    merlon.castShadow = true;
    fortBuild.add(merlon);
  }

  // Prominent white "HÁN" placard mounted on front wall face
  const hanWallSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.56, 0.05),
    new THREE.MeshBasicMaterial({ map: textures.hanSign }),
  );
  hanWallSign.position.set(-0.75, 1.05, fortD / 2 + 0.11);
  fortBuild.add(hanWallSign);

  // 3 fluttering crimson Han battle flags flying above the ramparts
  for (const [fx, fz, phase] of [
    [-1.4, -0.35, 0.5],
    [0.05, -0.85, 1.7],
    [1.35, -0.25, 2.8],
  ]) {
    const hFlag = createBattleFlag(textures.hanFlag, 1.65, 0.92, 0.65, phase);
    hFlag.group.position.set(fx, 0.92, fz);
    fortBuild.add(hFlag.group);
    flags.push(hFlag);
  }

  // 6 Han fortress defenders peeking over the battlements
  for (let i = 0; i < 6; i++) {
    const defender = createSoldier({
      faction: 'han',
      weapon: 'spear',
      poseSeed: i + 10,
    });
    const dx = -1.45 + i * 0.56;
    const dz = i % 2 === 0 ? 0.55 : -0.15;
    defender.position.set(dx, 0.92, dz);
    defender.rotation.y = -0.35;
    fortBuild.add(defender);
  }

  hanGroup.add(fortBuild);

  // Dark Charcoal Han War Elephant with helmeted commander right in front of the fortress
  const hanElephant = createWarElephant(textures, {
    bodyColor: 0x35373d,
    isHan: true,
    tuskScale: 1.08,
  });
  const heX = 4.68;
  const heZ = 0.88;
  hanElephant.position.set(heX, getTerrainHeight(heX, heZ) - 0.04, heZ);
  hanElephant.rotation.y = -1.18;
  const hanCommander = createSoldier({
    faction: 'han',
    hasShield: true,
    weapon: 'spear',
    poseSeed: 22,
  });
  hanCommander.position.set(0, 1.38, 0.04);
  hanElephant.add(hanCommander);
  hanGroup.add(hanElephant);

  // Shielded Han frontline garrison facing left toward rebel charge
  const hanFrontCoords: Array<[number, number, number]> = [
    [2.35, -0.85, -1.35],
    [2.65, -0.25, -1.45],
    [2.95, 0.35, -1.5],
    [3.35, -0.65, -1.25],
    [3.7, 0.15, -1.3],
    [5.85, 0.55, -1.2],
  ];
  hanFrontCoords.forEach(([hx, hz, rotY], idx) => {
    const guard = createSoldier({
      faction: 'han',
      hasShield: true,
      weapon: idx % 2 === 0 ? 'spear' : 'sword',
      poseSeed: idx + 30,
    });
    guard.position.set(hx, getTerrainHeight(hx, hz) - 0.02, hz);
    guard.rotation.y = rotY;
    hanGroup.add(guard);
  });

  exportRoot.add(hanGroup);
  registerPart('han-fortress', hanGroup);

  // =========================================================================
  // 8. TACTICAL BATTLE ROUTE OVERLAYS & STEM OVERLAY (extrasRoot)
  // =========================================================================
  const routeGroups = new Map<TrungRouteKind, THREE.Group>();

  const routeSpecs: Array<{
    kind: TrungRouteKind;
    points: THREE.Vector3[];
    color: number;
  }> = [
    {
      kind: 'river-gather',
      points: [
        new THREE.Vector3(6.8, 0.65, 3.6),
        new THREE.Vector3(4.1, 0.72, 3.55),
        new THREE.Vector3(1.5, 0.75, 3.45),
        new THREE.Vector3(0.3, 0.68, 2.75),
      ],
      color: 0x0ea5e9,
    },
    {
      kind: 'hill-command',
      points: [
        new THREE.Vector3(-0.2, 3.7, -0.4),
        new THREE.Vector3(1.2, 3.3, -0.7),
        new THREE.Vector3(2.8, 2.6, -1.1),
      ],
      color: 0xf59e0b,
    },
    {
      kind: 'hill-charge',
      points: [
        new THREE.Vector3(-5.8, 1.3, 2.1),
        new THREE.Vector3(-3.8, 1.65, 1.15),
        new THREE.Vector3(-1.9, 2.15, 0.3),
        new THREE.Vector3(-0.3, 2.35, -0.2),
      ],
      color: 0xef4444,
    },
    {
      kind: 'river-support',
      points: [
        new THREE.Vector3(-1.8, 0.85, 2.6),
        new THREE.Vector3(0.4, 0.85, 2.35),
        new THREE.Vector3(2.1, 0.9, 1.35),
        new THREE.Vector3(3.1, 1.05, 0.25),
      ],
      color: 0x10b981,
    },
    {
      kind: 'fort-assault',
      points: [
        new THREE.Vector3(-0.4, 2.45, -0.2),
        new THREE.Vector3(1.8, 2.1, -0.65),
        new THREE.Vector3(3.6, 2.05, -1.2),
        new THREE.Vector3(4.6, 2.25, -1.6),
      ],
      color: 0xf97316,
    },
  ];

  for (const spec of routeSpecs) {
    const built = createRouteCurveMesh(spec.points, spec.color);
    built.group.visible = false;
    extrasRoot.add(built.group);
    routeGroups.set(spec.kind, built.group);
  }

  const stemOverlayGroup = createStemOverlayGroup();
  extrasRoot.add(stemOverlayGroup);

  let activeRouteKind: TrungRouteKind | null = null;

  const setBattleStepVisual = (routeKind: TrungRouteKind | null) => {
    activeRouteKind = routeKind;
    for (const [kind, grp] of routeGroups.entries()) {
      grp.visible = kind === routeKind;
    }
  };

  const setStemOverlayVisible = (visible: boolean) => {
    stemOverlayGroup.visible = visible;
  };

  const update = (_dt: number, elapsed: number, reducedMotion: boolean) => {
    if (reducedMotion) return;

    // Gentle breeze ripple on rebel & Han battle flags
    for (const flag of flags) {
      const wave = Math.sin(elapsed * 3.4 + flag.basePhase);
      flag.cloth.rotation.y = wave * 0.16;
      flag.cloth.rotation.z = Math.cos(elapsed * 2.5 + flag.basePhase) * 0.04;
    }

    // Gentle river bobbing on the 3 sailboats
    for (const boat of boats) {
      boat.group.position.y = RIVER_LEVEL + 0.01 + Math.sin(elapsed * 1.9 + boat.phase) * 0.022;
      boat.group.rotation.z = Math.sin(elapsed * 1.6 + boat.phase) * 0.035;
      boat.group.rotation.x = Math.cos(elapsed * 1.4 + boat.phase) * 0.025;
    }

    // Subtle elevation pulse when battle tactical route overlay is active
    if (activeRouteKind) {
      const activeGroup = routeGroups.get(activeRouteKind);
      if (activeGroup) {
        activeGroup.position.y = Math.sin(elapsed * 3.2) * 0.06;
      }
    }
  };

  const disposeRootResources = (root: THREE.Object3D) => {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          m.dispose();
        }
      }
    });
  };

  const dispose = () => {
    disposeRootResources(exportRoot);
    disposeRootResources(extrasRoot);
  };

  return {
    exportRoot,
    extrasRoot,
    partGroups,
    setBattleStepVisual,
    setStemOverlayVisible,
    update,
    dispose,
  };
}
