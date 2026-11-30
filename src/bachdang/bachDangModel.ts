import * as THREE from 'three';
import { BACH_DANG_LABELS, type BachDangPartId } from './bachDangData';
import {
  createAmbushWarrior,
  createMangroveTree,
  createTacticalPlacard,
  createWarship,
  createWoodenStake,
  type FlutteringShipFlag,
  type StakeProp,
  type WarshipRig,
} from './bachDangProps';
import { clampTideLevel } from './bachDangState';
import type { BachDangTextureBundle } from './bachDangTextures';

export const TIDE_LOW_Y = 0.24;
export const TIDE_HIGH_Y = 1.12;

export interface BachDangModelRig {
  exportRoot: THREE.Group;
  extrasRoot: THREE.Group;
  partGroups: Map<BachDangPartId, THREE.Object3D[]>;
  setTideTarget: (level: number, immediate?: boolean) => void;
  getCurrentTide: () => number;
  getTargetTide: () => number;
  setBattlePhaseVisual: (phaseIndex: number | null) => void;
  setLabelsVisible: (visible: boolean) => void;
  update: (dt: number, elapsed: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Continuous bathymetry & bank heightfield over x in [-8.1, 8.1], z in [-4.6, 4.6].
 * Channel center dips to -0.38 so both tides stay submerged there while stakes protrude cleanly on ebb.
 */
export function getRiverbedHeight(x: number, z: number): number {
  let h = -0.36;

  // Left sandy mudbank & mangrove forest elevation (x < -3.6)
  const leftBank = 1 - smoothstep(-6.2, -3.5, x);
  h += 1.48 * leftBank;

  // Gentle left mudflat terrace shelf (x in [-6.0..-3.9], z > -1.0)
  const shoalL = (1 - smoothstep(-4.8, -3.3, x)) * smoothstep(-2.4, 2.2, z);
  h -= 0.24 * shoalL;

  // Right mangrove headland overlooking estuary mouth (x > 4.6, z > -0.6)
  const rightBank = smoothstep(4.2, 6.4, x) * smoothstep(-1.4, 1.2, z);
  h += 1.46 * rightBank;

  // Rear-right highland bluff supporting wooden Bờ phòng thủ palisade
  const fortBluff = smoothstep(1.8, 3.8, x) * (1 - smoothstep(-3.0, -1.3, z));
  h = h * (1 - fortBluff) + 1.05 * fortBluff;

  // Gentle rear-left bank transition into painted mangrove backdrop
  const rearLeft = (1 - smoothstep(-2.5, 1.2, x)) * (1 - smoothstep(-4.4, -2.5, z));
  h += 0.65 * rearLeft;

  // Natural sandy shoal ripples
  h += 0.04 * Math.sin(x * 1.1) * Math.cos(z * 1.3);

  return Math.max(-0.42, h);
}

function tagPartHierarchy(root: THREE.Object3D, partId: BachDangPartId): void {
  root.userData.partId = partId;
  root.traverse((child) => {
    child.userData.partId = partId;
  });
}

function createPhaseRouteMesh(points: THREE.Vector3[], colorHex: number): THREE.Group {
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(points);
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 30, 0.075, 10, false),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.65,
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
      emissiveIntensity: 0.72,
      roughness: 0.25,
    }),
  );
  arrowHead.position.copy(endPt);
  arrowHead.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endDir.normalize());
  group.add(arrowHead);
  return group;
}

export function buildBachDangModel(textures: BachDangTextureBundle): BachDangModelRig {
  const exportRoot = new THREE.Group();
  const extrasRoot = new THREE.Group();
  const partGroups = new Map<BachDangPartId, THREE.Object3D[]>();

  const registerPart = (partId: BachDangPartId, obj: THREE.Object3D) => {
    tagPartHierarchy(obj, partId);
    const list = partGroups.get(partId) ?? [];
    list.push(obj);
    partGroups.set(partId, list);
  };

  const allFlags: FlutteringShipFlag[] = [];
  const stakeProps: StakeProp[] = [];

  // =========================================================================
  // 0. Classroom wooden desk (extrasRoot - excluded from .glb export)
  // =========================================================================
  const deskMat = new THREE.MeshStandardMaterial({
    map: textures.woodDesk,
    roughness: 0.72,
    metalness: 0.04,
  });
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(24, 0.5, 15.0), deskMat);
  deskTop.position.set(0, -1.06, -0.1);
  deskTop.receiveShadow = true;
  extrasRoot.add(deskTop);

  // =========================================================================
  // 1. BASE FRAME, DRIFTWOOD TRIM & FRONT TITLE PLAQUE ('base-frame')
  // =========================================================================
  const baseGroup = new THREE.Group();
  const woodBaseMat = new THREE.MeshStandardMaterial({
    map: textures.woodDesk,
    color: 0xd4a46a,
    roughness: 0.84,
  });
  const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.52, 9.8), woodBaseMat);
  basePlinth.position.set(0, -0.56, 0);
  basePlinth.castShadow = true;
  basePlinth.receiveShadow = true;
  baseGroup.add(basePlinth);

  // Rustic driftwood branch trim framing front edge like the classroom photo
  const twigMat = new THREE.MeshStandardMaterial({
    map: textures.woodBark,
    roughness: 0.9,
  });
  for (const [tx, tw, rotY, rotZ] of [
    [-5.8, 4.4, 0.03, 0.015],
    [-2.8, 2.2, -0.04, 0.02],
    [4.4, 5.2, -0.03, -0.015],
    [6.9, 2.4, 0.05, 0.02],
  ]) {
    const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, tw, 8), twigMat);
    twig.rotation.z = Math.PI / 2 + rotZ;
    twig.rotation.y = rotY;
    twig.position.set(tx, -0.2, 4.65);
    twig.castShadow = true;
    baseGroup.add(twig);
  }

  // Front standing paper plaque: "MÔ HÌNH STEM: CHIẾN THUẬT TRẬN BẠCH ĐẰNG (938) - NƯỚC RÚT, ĐỊCH TAN"
  const plaqueCard = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.95, 0.08), [
    woodBaseMat,
    woodBaseMat,
    woodBaseMat,
    woodBaseMat,
    new THREE.MeshBasicMaterial({ map: textures.frontTitlePlaque }),
    woodBaseMat,
  ]);
  plaqueCard.position.set(0.0, 0.14, 5.08);
  plaqueCard.rotation.x = -0.22;
  plaqueCard.castShadow = true;
  baseGroup.add(plaqueCard);

  exportRoot.add(baseGroup);
  registerPart('base-frame', baseGroup);

  // =========================================================================
  // 2. BACKDROP PANORAMA & WOODEN PALISADE FORTRESS ('backdrop-fortress')
  // =========================================================================
  const backdropGroup = new THREE.Group();
  const boardMat = new THREE.MeshStandardMaterial({ color: 0x3b4d3f, roughness: 0.85 });
  const backdropBacking = new THREE.Mesh(new THREE.BoxGeometry(14.5, 4.95, 0.14), boardMat);
  backdropBacking.position.set(0.0, 2.55, -4.62);
  backdropBacking.castShadow = true;
  backdropGroup.add(backdropBacking);

  const backdropFace = new THREE.Mesh(
    new THREE.PlaneGeometry(14.25, 4.75),
    new THREE.MeshBasicMaterial({ map: textures.backdropPanorama }),
  );
  backdropFace.position.set(0.0, 2.55, -4.54);
  backdropGroup.add(backdropFace);

  // Physical 3D wooden stockade palisade ("Bờ phòng thủ") on rear-right bluff
  const stockadeMat = new THREE.MeshStandardMaterial({
    map: textures.woodBark,
    color: 0xa67c52,
    roughness: 0.88,
  });
  for (let i = 0; i < 16; i++) {
    const sx = 2.6 + i * 0.28;
    const sz = -2.45 - Math.sin(i * 0.3) * 0.16;
    const sy = getRiverbedHeight(sx, sz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.95, 7), stockadeMat);
    post.position.set(sx, sy + 0.42, sz);
    post.castShadow = true;
    backdropGroup.add(post);

    const spearCap = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.24, 6), stockadeMat);
    spearCap.position.set(sx, sy + 1.0, sz);
    backdropGroup.add(spearCap);
  }
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.1, 0.12), stockadeMat);
  topBeam.position.set(4.7, 1.48, -2.5);
  backdropGroup.add(topBeam);

  // Guarding warriors along rear defensive bluff
  for (const [gx, gz] of [
    [3.3, -2.95],
    [4.2, -3.1],
    [5.3, -2.95],
    [6.1, -3.15],
  ]) {
    const defender = createAmbushWarrior(Math.floor(gx * 3), 'viet');
    defender.scale.setScalar(0.75);
    defender.position.set(gx, getRiverbedHeight(gx, gz), gz);
    backdropGroup.add(defender);
  }

  exportRoot.add(backdropGroup);
  registerPart('backdrop-fortress', backdropGroup);

  // =========================================================================
  // 3. RIVERBED, WOODEN STAKE TRAP & LIVE TIDAL WATER ('river-stakes')
  // =========================================================================
  const riverStakesGroup = new THREE.Group();

  // Sculpted river basin & tidal flats
  const segX = 88;
  const segZ = 56;
  const bedGeo = new THREE.PlaneGeometry(16.2, 9.2, segX, segZ);
  bedGeo.rotateX(-Math.PI / 2);
  const bedPos = bedGeo.attributes.position;
  const bedCols = new Float32Array(bedPos.count * 3);
  const colChannel = new THREE.Color(0x524637);
  const colSand = new THREE.Color(0xcab68a);
  const colBankMoss = new THREE.Color(0x5a7e3a);
  const cTmp = new THREE.Color();

  for (let i = 0; i < bedPos.count; i++) {
    const vx = bedPos.getX(i);
    const vz = bedPos.getZ(i);
    const vy = getRiverbedHeight(vx, vz);
    bedPos.setY(i, vy);

    if (vy < 0.05) {
      cTmp.copy(colChannel);
    } else if (vy < 0.62) {
      cTmp.copy(colSand).lerp(colChannel, (0.62 - vy) * 0.5);
    } else {
      cTmp.copy(colSand).lerp(colBankMoss, Math.min(1, (vy - 0.55) * 1.4));
    }
    bedCols[i * 3] = cTmp.r;
    bedCols[i * 3 + 1] = cTmp.g;
    bedCols[i * 3 + 2] = cTmp.b;
  }
  bedGeo.setAttribute('color', new THREE.BufferAttribute(bedCols, 3));
  bedGeo.computeVertexNormals();

  const riverbedMesh = new THREE.Mesh(
    bedGeo,
    new THREE.MeshStandardMaterial({
      map: textures.riverbedMud,
      vertexColors: true,
      roughness: 0.92,
    }),
  );
  riverbedMesh.receiveShadow = true;
  riverStakesGroup.add(riverbedMesh);

  // 34 sharpened wooden stakes planted across foreground & central river trap
  const stakePositions: Array<[number, number, number, number, number]> = [
    // [x, z, totalH, tiltX, tiltZ] - upper tips rest ~0.92..1.04 so high tide (1.12) hides them cleanly!
    [-4.3, 3.65, 1.05, 0.08, -0.18],
    [-3.7, 3.15, 1.18, 0.05, -0.2],
    [-3.45, 3.9, 1.24, -0.06, -0.16],
    [-2.95, 2.55, 1.28, 0.08, -0.22],
    [-2.75, 3.55, 1.32, 0.04, -0.14],
    [-2.2, 2.15, 1.28, 0.06, -0.16],
    [-2.15, 3.1, 1.34, -0.05, -0.18],
    [-1.65, 3.85, 1.26, 0.07, -0.14],
    [-1.45, 2.65, 1.32, 0.05, -0.2],
    [-0.95, 3.3, 1.3, -0.08, -0.15],
    [-0.55, 1.95, 1.32, 0.06, -0.18],
    [-0.2, 3.8, 1.28, 0.04, -0.16],
    [0.25, 2.85, 1.3, -0.05, -0.14],
    [0.55, 1.55, 1.34, 0.08, -0.22],
    [0.95, 3.65, 1.26, 0.05, -0.18],
    [1.25, 2.1, 1.32, -0.06, -0.14],
    [1.6, 1.05, 1.34, 0.09, -0.24],
    [1.9, 0.15, 1.36, 0.06, -0.22],
    [2.15, 2.9, 1.28, 0.05, -0.16],
    [2.55, 1.45, 1.32, -0.08, -0.18],
    [2.85, 3.7, 1.24, 0.04, -0.14],
    [3.15, 0.25, 1.34, 0.07, -0.2],
    [3.55, 2.2, 1.28, -0.04, -0.18],
    [3.95, 3.25, 1.22, 0.06, -0.16],
    [4.4, 2.65, 1.24, 0.05, -0.15],
    [-3.15, 1.45, 1.15, 0.08, -0.18],
    [-2.45, 0.85, 1.2, 0.05, -0.2],
    [-1.8, 1.45, 1.28, -0.06, -0.16],
    [-1.15, 0.95, 1.3, 0.07, -0.2],
    [-0.45, 0.2, 1.32, 0.04, -0.18],
    [0.35, -0.7, 1.3, -0.05, -0.15],
    [1.1, -1.25, 1.28, 0.08, -0.2],
    [2.25, -1.15, 1.32, 0.05, -0.18],
    [4.95, 3.55, 1.18, 0.04, -0.12],
  ];

  for (const [sx, sz, sLen, tX, tZ] of stakePositions) {
    const by = getRiverbedHeight(sx, sz);
    const maxSafeHeight = Math.min(sLen, 1.04 - by);
    const stake = createWoodenStake(Math.max(0.75, maxSafeHeight), tX, tZ, textures.woodBark, by);
    stake.group.position.set(sx, by - 0.06, sz);
    stake.foamRing.position.set(sx, TIDE_LOW_Y + 0.015, sz);
    riverStakesGroup.add(stake.group, stake.foamRing);
    stakeProps.push(stake);
  }

  // Dynamic translucent blue tidal water plane + front cutaway curtain
  const waterGeo = new THREE.PlaneGeometry(15.2, 8.7, 48, 32);
  waterGeo.rotateX(-Math.PI / 2);
  const waterBasePos = waterGeo.attributes.position.array.slice() as Float32Array;
  const waterMat = new THREE.MeshStandardMaterial({
    map: textures.riverWater,
    color: 0x38bdf8,
    roughness: 0.14,
    metalness: 0.12,
    transparent: true,
    opacity: 0.78,
  });
  const waterSurface = new THREE.Mesh(waterGeo, waterMat);
  waterSurface.position.set(0, TIDE_LOW_Y, 0);
  waterSurface.receiveShadow = true;
  riverStakesGroup.add(waterSurface);

  // Front blue acrylic-style water cross-section edge so height changes read unmistakably
  const frontCurtainMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.22,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const frontCurtain = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.0, 0.08), frontCurtainMat);
  frontCurtain.position.set(0.6, 0.0, 4.52);
  riverStakesGroup.add(frontCurtain);

  exportRoot.add(riverStakesGroup);
  registerPart('river-stakes', riverStakesGroup);

  // =========================================================================
  // 4. MANGROVE FORESTS & AMBUSH TROOPS ('mangrove-ambush')
  // =========================================================================
  const mangroveGroup = new THREE.Group();

  const mangroveCoords: Array<[number, number, number, number]> = [
    [-7.1, 2.25, 1.12, 1],
    [-6.35, 0.85, 1.18, 2],
    [-7.25, -0.55, 1.24, 3],
    [-5.85, -1.75, 1.16, 4],
    [-6.95, -2.95, 1.12, 5],
    [-5.1, -3.25, 1.05, 6],
    [-5.25, 2.5, 0.96, 7],
    // Right bank mangrove grove
    [6.15, 2.15, 1.1, 8],
    [7.15, 1.2, 1.16, 9],
    [6.5, 0.05, 1.08, 10],
    [7.2, 2.95, 0.95, 11],
  ];
  for (const [mx, mz, scale, seed] of mangroveCoords) {
    const tree = createMangroveTree(scale, seed);
    tree.position.set(mx, getRiverbedHeight(mx, mz) - 0.04, mz);
    mangroveGroup.add(tree);
  }

  // Ambush warriors along left & right shores (storing base pos so they emerge on low tide / Phase 3)
  interface AmbushUnit {
    mesh: THREE.Group;
    baseX: number;
    baseZ: number;
    dirX: number;
    dirZ: number;
  }
  const ambushUnits: AmbushUnit[] = [];

  const leftAmbushCoords: Array<[number, number, number]> = [
    [-6.2, 3.05, 1.3],
    [-5.8, 2.65, 1.25],
    [-5.45, 2.15, 1.15],
    [-5.2, 1.6, 1.2],
    [-5.0, 0.8, 1.1],
    [-4.85, -0.1, 1.15],
    [-4.75, -0.9, 1.18],
    [-4.65, -1.7, 1.22],
  ];
  leftAmbushCoords.forEach(([ax, az, rotY], idx) => {
    const unit = createAmbushWarrior(idx + 1, 'viet');
    unit.position.set(ax, getRiverbedHeight(ax, az), az);
    unit.rotation.y = rotY;
    mangroveGroup.add(unit);
    ambushUnits.push({ mesh: unit, baseX: ax, baseZ: az, dirX: 0.42, dirZ: 0.1 });
  });

  const rightAmbushCoords: Array<[number, number, number]> = [
    [5.85, 2.65, -1.35],
    [6.15, 1.9, -1.45],
    [5.9, 1.15, -1.4],
    [6.2, 0.35, -1.55],
    [5.65, 2.95, -1.2],
  ];
  rightAmbushCoords.forEach(([ax, az, rotY], idx) => {
    const unit = createAmbushWarrior(idx + 15, 'viet');
    unit.position.set(ax, getRiverbedHeight(ax, az), az);
    unit.rotation.y = rotY;
    mangroveGroup.add(unit);
    ambushUnits.push({ mesh: unit, baseX: ax, baseZ: az, dirX: -0.42, dirZ: -0.05 });
  });

  exportRoot.add(mangroveGroup);
  registerPart('mangrove-ambush', mangroveGroup);

  // =========================================================================
  // 5. NGÔ QUYỀN ATTACK FLEET ('ngo-quyen-fleet')
  // =========================================================================
  const ngoQuyenGroup = new THREE.Group();
  interface SmallShipItem {
    rig: WarshipRig;
    baseX: number;
    baseZ: number;
    baseRotY: number;
    phase: number;
  }
  const smallShips: SmallShipItem[] = [];

  const vietBoatSpecs: Array<[number, number, number, number]> = [
    [-1.4, 2.85, 0.42, 0.2],
    [1.35, 3.45, 0.18, 1.4],
    [4.6, 3.3, 2.68, 2.5],
    [3.05, 1.95, 2.15, 3.3],
  ];
  for (const [bx, bz, rotY, phase] of vietBoatSpecs) {
    const ship = createWarship(textures, {
      size: 'small',
      faction: 'viet',
      bannerType: 'viet',
      crewCount: 4,
      phase,
    });
    ship.group.position.set(bx, TIDE_LOW_Y - ship.draftOffset, bz);
    ship.group.rotation.y = rotY;
    ngoQuyenGroup.add(ship.group);
    allFlags.push(...ship.flags);
    smallShips.push({ rig: ship, baseX: bx, baseZ: bz, baseRotY: rotY, phase });
  }

  exportRoot.add(ngoQuyenGroup);
  registerPart('ngo-quyen-fleet', ngoQuyenGroup);

  // =========================================================================
  // 6. SOUTHERN HAN INVASION FLEET — LƯU HOẰNG THAO ('nam-han-fleet')
  // =========================================================================
  const namHanGroup = new THREE.Group();
  interface LargeShipItem {
    rig: WarshipRig;
    baseX: number;
    baseZ: number;
    baseRotY: number;
    minGroundY: number;
    impaleRotX: number;
    impaleRotZ: number;
    phase: number;
  }
  const largeShips: LargeShipItem[] = [];

  const hanShipSpecs: Array<{
    x: number;
    z: number;
    rotY: number;
    minY: number;
    impX: number;
    impZ: number;
    banner: 'nam-viet' | 'han';
    phase: number;
  }> = [
    {
      x: -1.2,
      z: 0.25,
      rotY: -0.35,
      minY: 0.44,
      impX: 0.14,
      impZ: -0.25,
      banner: 'nam-viet',
      phase: 0.4,
    },
    {
      x: 1.75,
      z: -0.55,
      rotY: -0.55,
      minY: 0.56,
      impX: 0.18,
      impZ: 0.42,
      banner: 'han',
      phase: 1.9,
    },
    {
      x: 3.45,
      z: 0.72,
      rotY: 2.65,
      minY: 0.46,
      impX: -0.16,
      impZ: -0.24,
      banner: 'han',
      phase: 2.8,
    },
  ];

  for (const spec of hanShipSpecs) {
    const ship = createWarship(textures, {
      size: 'large',
      faction: 'han',
      bannerType: spec.banner,
      crewCount: 7,
      phase: spec.phase,
    });
    ship.group.position.set(spec.x, spec.minY, spec.z);
    ship.group.rotation.y = spec.rotY;
    namHanGroup.add(ship.group);
    allFlags.push(...ship.flags);
    largeShips.push({
      rig: ship,
      baseX: spec.x,
      baseZ: spec.z,
      baseRotY: spec.rotY,
      minGroundY: spec.minY,
      impaleRotX: spec.impX,
      impaleRotZ: spec.impZ,
      phase: spec.phase,
    });
  }

  exportRoot.add(namHanGroup);
  registerPart('nam-han-fleet', namHanGroup);

  // =========================================================================
  // 7. 7 TACTICAL PLACARD LABELS (Matching classroom diagram callouts)
  // =========================================================================
  const labelsGroup = new THREE.Group();
  for (const spec of BACH_DANG_LABELS) {
    const tex = textures.tacticalLabels.get(spec.id);
    if (!tex) continue;
    const placard = createTacticalPlacard(tex, spec.width, spec.height, spec.poleHeight);
    placard.position.set(spec.position.x, spec.position.y - spec.poleHeight * 0.5, spec.position.z);
    tagPartHierarchy(placard, spec.partId);
    labelsGroup.add(placard);
  }
  exportRoot.add(labelsGroup);

  // =========================================================================
  // 8. 3-PHASE TACTICAL ROUTE ARROWS (extrasRoot)
  // =========================================================================
  const phaseRouteGroups: THREE.Group[] = [
    // Phase 1: Stake emplacement + mangrove ambush concealment
    (() => {
      const g = new THREE.Group();
      g.add(
        createPhaseRouteMesh(
          [
            new THREE.Vector3(-5.2, 1.35, 1.6),
            new THREE.Vector3(-3.2, 1.25, 2.2),
            new THREE.Vector3(-1.1, 1.28, 2.6),
            new THREE.Vector3(1.5, 1.28, 1.9),
          ],
          0x0ea5e9,
        ),
      );
      g.visible = false;
      return g;
    })(),
    // Phase 2: Decoy retreat & Han fleet lured into trap channel
    (() => {
      const g = new THREE.Group();
      g.add(
        createPhaseRouteMesh(
          [
            new THREE.Vector3(4.2, 1.85, 0.8),
            new THREE.Vector3(2.2, 1.95, 0.1),
            new THREE.Vector3(0.4, 1.85, -0.2),
            new THREE.Vector3(-1.3, 1.75, 0.35),
          ],
          0xf59e0b,
        ),
      );
      g.add(
        createPhaseRouteMesh(
          [
            new THREE.Vector3(1.2, 1.35, 3.4),
            new THREE.Vector3(-1.4, 1.35, 3.0),
            new THREE.Vector3(-3.2, 1.35, 2.4),
          ],
          0x22c55e,
        ),
      );
      g.visible = false;
      return g;
    })(),
    // Phase 3: Rapid ebb & converging pincer counterattack
    (() => {
      const g = new THREE.Group();
      g.add(
        createPhaseRouteMesh(
          [
            new THREE.Vector3(-5.4, 1.4, 0.5),
            new THREE.Vector3(-3.4, 1.5, 0.3),
            new THREE.Vector3(-1.6, 1.6, 0.25),
          ],
          0xef4444,
        ),
      );
      g.add(
        createPhaseRouteMesh(
          [
            new THREE.Vector3(6.0, 1.4, 1.8),
            new THREE.Vector3(4.5, 1.55, 1.2),
            new THREE.Vector3(3.1, 1.6, 0.75),
          ],
          0xef4444,
        ),
      );
      g.add(
        createPhaseRouteMesh(
          [
            new THREE.Vector3(1.3, 1.05, 3.45),
            new THREE.Vector3(1.5, 1.25, 1.8),
            new THREE.Vector3(1.7, 1.55, 0.25),
          ],
          0xf97316,
        ),
      );
      g.visible = false;
      return g;
    })(),
  ];

  for (const grp of phaseRouteGroups) {
    extrasRoot.add(grp);
  }

  // =========================================================================
  // 9. REAL-TIME TIDE & BATTLE PHYSICS SIMULATION STATE
  // =========================================================================
  // Default start at dramatic ebb tide ("Nước rút, địch tan" = 0.08) matching reference photo
  let currentTide = 0.08;
  let targetTide = 0.08;
  let activePhaseIndex: number | null = null;

  const setTideTarget = (level: number, immediate = false) => {
    targetTide = clampTideLevel(level);
    if (immediate) {
      currentTide = targetTide;
    }
  };

  const setBattlePhaseVisual = (phaseIndex: number | null) => {
    activePhaseIndex = phaseIndex;
    phaseRouteGroups.forEach((grp, idx) => {
      grp.visible = idx === phaseIndex;
    });
  };

  const setLabelsVisible = (visible: boolean) => {
    labelsGroup.visible = visible;
  };

  const update = (dt: number, elapsed: number, reducedMotion: boolean) => {
    // Animate tide smoothly toward target (e.g. 1.0 -> 0.04 takes ~3.2s so ebb effect is dramatic!)
    const tideDiff = targetTide - currentTide;
    if (Math.abs(tideDiff) > 0.001) {
      if (reducedMotion) {
        currentTide = targetTide;
      } else {
        const step = Math.sign(tideDiff) * Math.min(Math.abs(tideDiff), dt * 0.32);
        currentTide = clampTideLevel(currentTide + step);
      }
    }

    const waterY = lerp(TIDE_LOW_Y, TIDE_HIGH_Y, currentTide);

    // Update dynamic water surface height & front edge cutaway curtain
    waterSurface.position.y = waterY;
    const curtainHeight = Math.max(0.08, waterY + 0.34);
    frontCurtain.scale.y = curtainHeight;
    frontCurtain.position.y = waterY - curtainHeight / 2;

    if (!reducedMotion) {
      // River current flows faster while tide is draining out
      const ebbBoost = tideDiff < -0.02 ? 2.4 : 1.0;
      textures.riverWater.offset.x = (elapsed * 0.14 * ebbBoost) % 1;
      textures.riverWater.offset.y = Math.sin(elapsed * 0.4) * 0.02;

      const posAttr = waterGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const bx = waterBasePos[i * 3];
        const bz = waterBasePos[i * 3 + 2];
        const wave =
          Math.sin(bx * 0.9 + elapsed * 2.2) * 0.018 + Math.cos(bz * 1.4 - elapsed * 1.8) * 0.014;
        posAttr.setY(i, wave);
      }
      posAttr.needsUpdate = true;
    }

    // Update surface foam rings around wooden stakes where waterline meets the wood
    for (const s of stakeProps) {
      const cutsWater = waterY > s.baseY + 0.04 && waterY < s.tipY - 0.02;
      s.foamRing.visible = cutsWater;
      if (cutsWater) {
        s.foamRing.position.y = waterY + 0.018;
        const pulse = reducedMotion
          ? 1.0
          : 0.94 + Math.sin(elapsed * 4.0 + s.group.position.x) * 0.08;
        s.foamRing.scale.setScalar(pulse);
      }
    }

    // Tide-coupled grounding & impaling angles for heavy Southern Han warships
    const impaleFactor = smoothstep(0.72, 0.06, currentTide);
    for (const ls of largeShips) {
      const floatY = waterY - ls.rig.draftOffset;
      const shipY = Math.max(ls.minGroundY, floatY);
      ls.rig.group.position.y = shipY;
      ls.rig.group.rotation.x =
        ls.impaleRotX * impaleFactor +
        (reducedMotion ? 0 : Math.cos(elapsed * 1.5 + ls.phase) * 0.018 * (1 - impaleFactor * 0.8));
      ls.rig.group.rotation.z =
        ls.impaleRotZ * impaleFactor +
        (reducedMotion ? 0 : Math.sin(elapsed * 1.7 + ls.phase) * 0.022 * (1 - impaleFactor * 0.8));

      // In Phase 1 (before enemy rushes in), Han flagship holds back slightly further east
      const lureAdvance = activePhaseIndex === 0 ? 0.55 : 0;
      ls.rig.group.position.x = ls.baseX + lureAdvance;
    }

    // Agile shallow-draft Ngô Quyền light boats stay afloat cleanly across all tides
    for (const ss of smallShips) {
      const bob = reducedMotion ? 0 : Math.sin(elapsed * 2.3 + ss.phase) * 0.022;
      ss.rig.group.position.y = waterY - ss.rig.draftOffset + bob;
      ss.rig.group.rotation.z = reducedMotion ? 0 : Math.sin(elapsed * 1.9 + ss.phase) * 0.04;
      ss.rig.group.rotation.x = reducedMotion ? 0 : Math.cos(elapsed * 1.6 + ss.phase) * 0.03;

      // Subtle decoy positioning per phase
      const phasePull = activePhaseIndex === 1 ? -0.35 : 0;
      ss.rig.group.position.x = ss.baseX + phasePull;
    }

    // Ambush shore troops step slightly forward onto exposed mudflats at low tide / Phase 3
    const ambushAdvance = impaleFactor * (activePhaseIndex === 0 ? 0.0 : 0.45);
    for (const u of ambushUnits) {
      const ax = u.baseX + u.dirX * ambushAdvance;
      const az = u.baseZ + u.dirZ * ambushAdvance;
      u.mesh.position.set(ax, getRiverbedHeight(ax, az), az);
    }

    // War banners flutter continuously in river breeze
    if (!reducedMotion) {
      for (const f of allFlags) {
        f.cloth.rotation.y = Math.sin(elapsed * 3.8 + f.phase) * 0.16;
        f.cloth.rotation.z = Math.cos(elapsed * 2.7 + f.phase) * 0.045;
      }
      if (activePhaseIndex !== null && phaseRouteGroups[activePhaseIndex]) {
        phaseRouteGroups[activePhaseIndex].position.y = Math.sin(elapsed * 3.0) * 0.05;
      }
    }
  };

  // Apply initial state immediately so first rendered frame already sits in crisp low tide
  update(0, 0, false);

  const disposeRoot = (root: THREE.Object3D) => {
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

  return {
    exportRoot,
    extrasRoot,
    partGroups,
    setTideTarget,
    getCurrentTide: () => currentTide,
    getTargetTide: () => targetTide,
    setBattlePhaseVisual,
    setLabelsVisible,
    update,
    dispose: () => {
      disposeRoot(exportRoot);
      disposeRoot(extrasRoot);
    },
  };
}
