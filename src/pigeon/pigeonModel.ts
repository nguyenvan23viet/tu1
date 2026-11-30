import * as THREE from 'three';
import {
  PIGEON_INTERNAL_ORGANS,
  type PigeonFlowType,
  type PigeonOrganId,
  type PigeonPartId,
} from './pigeonData';
import type { PigeonAssemblyState } from './pigeonState';
import type { PigeonTextureBundle } from './pigeonTextures';

export interface PigeonOrganUnitRig {
  id: PigeonOrganId;
  root: THREE.Group;
  currentPos: THREE.Vector3;
  startPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  moveProgress: number;
  isMoving: boolean;
}

export interface PigeonModelRig {
  exportRoot: THREE.Group;
  extrasRoot: THREE.Group;
  organUnits: Map<PigeonOrganId, PigeonOrganUnitRig>;
  partObjects: Map<PigeonPartId, THREE.Object3D[]>;
  setWingAmount: (amount: number, immediate?: boolean) => void;
  setAssemblyVisuals: (active: boolean, state?: PigeonAssemblyState) => void;
  setActiveFlow: (flow: PigeonFlowType | null) => void;
  setOuterBadgesVisible: (visible: boolean) => void;
  update: (dt: number, elapsed: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

function tagPigeonPart(
  root: THREE.Object3D,
  partId: PigeonPartId,
  map: Map<PigeonPartId, THREE.Object3D[]>,
): void {
  const existing = map.get(partId) ?? [];
  existing.push(root);
  map.set(partId, existing);
  root.traverse((obj) => {
    obj.userData.partId = partId;
  });
}

function normalizeUVs(
  geo: THREE.BufferGeometry,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): void {
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  const dx = Math.max(0.001, maxX - minX);
  const dy = Math.max(0.001, maxY - minY);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) - minX) / dx;
    uv[i * 2 + 1] = (pos.getY(i) - minY) / dy;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  s.moveTo(-hw + r, 0);
  s.lineTo(hw - r, 0);
  s.quadraticCurveTo(hw, 0, hw, r);
  s.lineTo(hw, h - r);
  s.quadraticCurveTo(hw, h, hw - r, h);
  s.lineTo(-hw + r, h);
  s.quadraticCurveTo(-hw, h, -hw, h - r);
  s.lineTo(-hw, r);
  s.quadraticCurveTo(-hw, 0, -hw + r, 0);
  return s;
}

function addWhiteStitchRim(
  parent: THREE.Group,
  shape: THREE.Shape,
  zPos: number,
  color = 0xf4f4f6,
  radius = 0.028,
): void {
  const pts = shape.getSpacedPoints(48).map((p) => new THREE.Vector3(p.x, p.y, zPos));
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, radius, 6, true),
    new THREE.MeshStandardMaterial({ color, roughness: 0.88 }),
  );
  parent.add(tube);
}

function createCornerFlowersDecor(): THREE.Group {
  const group = new THREE.Group();
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x4b7f2c, roughness: 0.88 });
  const leafDark = new THREE.MeshStandardMaterial({ color: 0x629b34, roughness: 0.86 });
  const leafLight = new THREE.MeshStandardMaterial({ color: 0x86bc42, roughness: 0.86 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf799ae, roughness: 0.82 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfbf7ed, roughness: 0.82 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf7cf48, roughness: 0.78 });

  const makeFlower = (
    cx: number,
    cy: number,
    z: number,
    petalMat: THREE.Material,
    scale = 1,
  ): THREE.Group => {
    const fl = new THREE.Group();
    fl.position.set(cx, cy, z);
    fl.scale.setScalar(scale);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 + 0.15;
      const petal = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 12), petalMat);
      petal.rotation.x = Math.PI / 2;
      petal.position.set(Math.cos(ang) * 0.21, Math.sin(ang) * 0.21, 0);
      fl.add(petal);
    }
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 14), yellowMat);
    core.rotation.x = Math.PI / 2;
    core.position.z = 0.03;
    fl.add(core);
    return fl;
  };

  const makeLeaf = (x: number, y: number, z: number, rot: number, light: boolean): THREE.Mesh => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.18, 0.22, 0.45, 0.34);
    s.quadraticCurveTo(0.24, 0.04, 0, 0);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
    const m = new THREE.Mesh(geo, light ? leafLight : leafDark);
    m.position.set(x, y, z);
    m.rotation.z = rot;
    return m;
  };

  for (const side of [-1, 1]) {
    const fg = new THREE.Group();
    const xBase = side * 6.55;

    // Curved stem
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xBase - side * 0.3, 0.45, 0.04),
      new THREE.Vector3(xBase + side * 0.1, 1.05, 0.04),
      new THREE.Vector3(xBase + side * 0.55, 1.85, 0.04),
      new THREE.Vector3(xBase + side * 0.92, 2.55, 0.04),
    ]);
    fg.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.055, 6, false), stemMat));

    fg.add(makeLeaf(xBase + side * 0.55, 1.9, 0.06, side === -1 ? 0.35 : 2.1, false));
    fg.add(makeLeaf(xBase + side * 0.72, 2.25, 0.06, side === -1 ? 0.85 : 1.7, true));
    fg.add(makeLeaf(xBase + side * 0.05, 1.35, 0.06, side === -1 ? 1.8 : 0.45, false));
    fg.add(makeLeaf(xBase - side * 0.55, 1.05, 0.06, side === -1 ? 2.4 : -0.35, true));

    fg.add(makeFlower(xBase - side * 0.35, 0.88, 0.1, pinkMat, 0.96));
    fg.add(makeFlower(xBase + side * 0.38, 1.15, 0.11, whiteMat, 0.9));
    group.add(fg);
  }
  return group;
}

// --- 6 STITCHED FELT INTERNAL ORGANS ---
function buildFeltCrop(bump: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const cropMat = new THREE.MeshStandardMaterial({
    color: 0xf7cf68,
    bumpMap: bump,
    bumpScale: 0.015,
    roughness: 0.82,
  });
  const ductMat = new THREE.MeshStandardMaterial({ color: 0xe6be6c, roughness: 0.86 });

  // Vertical esophagus + lower connecting duct (relative to center (-3.72, 4.58))
  const ductCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 1.55, -0.02),
    new THREE.Vector3(0.08, 0.85, 0),
    new THREE.Vector3(0.02, -0.35, 0),
    new THREE.Vector3(0.02, -1.75, -0.02),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(ductCurve, 26, 0.085, 8, false), ductMat));

  // Pear-shaped golden crop pouch
  const s = new THREE.Shape();
  s.moveTo(-0.05, 1.12);
  s.quadraticCurveTo(0.28, 0.98, 0.34, 0.32);
  s.quadraticCurveTo(0.58, -0.15, 0.52, -0.62);
  s.quadraticCurveTo(0.42, -1.02, -0.08, -1.02);
  s.quadraticCurveTo(-0.56, -0.96, -0.56, -0.45);
  s.quadraticCurveTo(-0.54, 0.05, -0.22, 0.46);
  s.quadraticCurveTo(-0.18, 0.95, -0.05, 1.12);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.09);
  g.add(new THREE.Mesh(geo, cropMat));
  addWhiteStitchRim(g, s, 0.115, 0xd8a846, 0.026);
  return g;
}

function buildFeltHeart(bump: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  // Slender pale-pink top vessel toward throat
  const vessel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.065, 0.72, 10),
    new THREE.MeshStandardMaterial({ color: 0xedb8a6, roughness: 0.85 }),
  );
  vessel.position.set(0.02, 0.56, -0.02);
  vessel.rotation.z = -0.15;
  g.add(vessel);

  const hs = new THREE.Shape();
  hs.moveTo(0, -0.52);
  hs.bezierCurveTo(-0.56, -0.12, -0.58, 0.42, -0.22, 0.48);
  hs.bezierCurveTo(-0.05, 0.5, 0, 0.34, 0, 0.24);
  hs.bezierCurveTo(0, 0.34, 0.05, 0.5, 0.22, 0.48);
  hs.bezierCurveTo(0.58, 0.42, 0.56, -0.12, 0, -0.52);
  hs.closePath();

  const geo = new THREE.ExtrudeGeometry(hs, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.08);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xe31c2a,
    bumpMap: bump,
    bumpScale: 0.015,
    roughness: 0.78,
  });
  g.add(new THREE.Mesh(geo, mat));
  addWhiteStitchRim(g, hs, 0.105, 0xf9b2b8, 0.022);
  return g;
}

function buildFeltLungs(bump: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-1.35, -0.35);
  s.quadraticCurveTo(-1.25, 0.52, -0.15, 0.68);
  s.quadraticCurveTo(0.75, 0.7, 1.32, -0.05);
  s.quadraticCurveTo(1.42, -0.45, 0.92, -0.54);
  s.quadraticCurveTo(-0.2, -0.62, -1.12, -0.56);
  s.quadraticCurveTo(-1.38, -0.52, -1.35, -0.35);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.09);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xfb7d68,
    bumpMap: bump,
    bumpScale: 0.015,
    roughness: 0.82,
  });
  g.add(new THREE.Mesh(geo, mat));

  // Embroidered branching red bronchial vessels across front of coral lung
  const veinMat = new THREE.MeshStandardMaterial({ color: 0xc93b32, roughness: 0.84 });
  const branchCoords: [number, number][][] = [
    [
      [-0.55, 0.58],
      [-0.45, 0.12],
      [-0.75, -0.25],
    ],
    [
      [-0.45, 0.12],
      [-0.18, -0.22],
    ],
    [
      [0.35, 0.54],
      [0.28, 0.06],
      [0.65, -0.24],
    ],
    [
      [0.28, 0.06],
      [0.08, -0.26],
    ],
  ];
  for (const pts of branchCoords) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0.125)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.028, 6, false), veinMat));
  }
  addWhiteStitchRim(g, s, 0.115, 0xd85546, 0.024);
  return g;
}

function buildFeltLiver(bump: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-0.78, -0.62);
  s.quadraticCurveTo(-1.05, 0.15, -0.25, 0.72);
  s.quadraticCurveTo(0.45, 0.92, 0.88, 0.35);
  s.quadraticCurveTo(0.82, -0.35, 0.15, -0.66);
  s.quadraticCurveTo(-0.42, -0.82, -0.78, -0.62);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.09);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x8a481c,
    bumpMap: bump,
    bumpScale: 0.016,
    roughness: 0.84,
  });
  g.add(new THREE.Mesh(geo, mat));

  // Secondary darker posterior lobe tucked lower-right
  const lobe = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 14, 10),
    new THREE.MeshStandardMaterial({ color: 0x623110, roughness: 0.88 }),
  );
  lobe.scale.set(1.0, 0.78, 0.25);
  lobe.position.set(0.32, -0.26, -0.06);
  g.add(lobe);

  addWhiteStitchRim(g, s, 0.11, 0xd69f6c, 0.024);
  return g;
}

function buildFeltGizzard(bump: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.95, 24, 18);
  geo.scale(1.16, 0.88, 0.28);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x8635bd,
    bumpMap: bump,
    bumpScale: 0.016,
    roughness: 0.82,
  });
  g.add(new THREE.Mesh(geo, mat));

  // Signature white radial/meridian embroidery lines across muscular gizzard (photo faithful!)
  const stitchMat = new THREE.MeshStandardMaterial({ color: 0xeedcf8, roughness: 0.86 });
  for (const xFactor of [-0.58, -0.2, 0.22, 0.58]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xFactor * 0.55, 0.78, 0.14),
      new THREE.Vector3(xFactor * 1.15, 0.0, 0.27),
      new THREE.Vector3(xFactor * 0.55, -0.78, 0.14),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.025, 6, false), stitchMat));
  }
  const hCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.88, 0.28, 0.18),
    new THREE.Vector3(0.0, 0.42, 0.25),
    new THREE.Vector3(0.88, 0.25, 0.18),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(hCurve, 18, 0.025, 6, false), stitchMat));
  return g;
}

function buildFeltIntestines(bump: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  // Coiled S-loop orange felt tube relative to center (1.55, 3.32)
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.18, 0.65, 0.02),
    new THREE.Vector3(-0.25, 0.82, 0.04),
    new THREE.Vector3(0.85, 0.72, 0.03),
    new THREE.Vector3(0.92, 0.24, 0.05),
    new THREE.Vector3(-0.65, 0.26, 0.04),
    new THREE.Vector3(-0.82, -0.18, 0.05),
    new THREE.Vector3(0.75, -0.14, 0.04),
    new THREE.Vector3(0.95, -0.58, 0.04),
    new THREE.Vector3(-0.62, -0.62, 0.04),
    new THREE.Vector3(0.15, -0.92, 0.02),
    new THREE.Vector3(1.25, -0.75, 0.0),
  ]);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf7ae82,
    bumpMap: bump,
    bumpScale: 0.014,
    roughness: 0.84,
  });
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.21, 12, false), mat);
  mesh.scale.z = 0.72;
  g.add(mesh);
  return g;
}

// --- SCALLOPED CLOUD TITLE BANNER & FLOATING CALLOUT TAGS ---
function createCloudBanner(tex: THREE.CanvasTexture): THREE.Mesh {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(11.0, 1.8),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true }),
  );
  return plane;
}

function makeWingPrimaryMesh(
  feltMat: THREE.Material,
  stitchColor = 0xf1f2f5,
): { group: THREE.Group; lowerCovertPivot: THREE.Group } {
  const group = new THREE.Group();

  // Upper Wing Primary / Secondary tier attached firmly at shoulder pivot (0,0)
  // Stays completely above chest/crop & below cloud title banner when raised (+0.28 rad)
  const upperShape = new THREE.Shape();
  upperShape.moveTo(-0.36, -0.22);
  upperShape.quadraticCurveTo(0.0, 0.52, 1.25, 0.78);
  upperShape.quadraticCurveTo(3.95, 1.08, 7.35, 0.55);
  upperShape.quadraticCurveTo(6.75, -0.14, 5.75, -0.35);
  upperShape.quadraticCurveTo(6.45, -0.76, 5.25, -0.98);
  upperShape.quadraticCurveTo(4.1, -1.3, 2.85, -1.1);
  upperShape.quadraticCurveTo(1.55, -1.42, 0.42, -1.04);
  upperShape.quadraticCurveTo(-0.14, -0.78, -0.36, -0.22);
  upperShape.closePath();

  const upperGeo = new THREE.ExtrudeGeometry(upperShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  normalizeUVs(upperGeo, -0.5, 7.5, -1.5, 1.15);
  const upperMesh = new THREE.Mesh(upperGeo, feltMat);
  upperMesh.castShadow = true;
  upperMesh.receiveShadow = true;
  group.add(upperMesh);
  addWhiteStitchRim(group, upperShape, 0.175, stitchColor, 0.028);

  // Scalloped secondary feather overlap ridge along front face of upper wing
  const ridgeShape = new THREE.Shape();
  ridgeShape.moveTo(0.15, -0.25);
  ridgeShape.quadraticCurveTo(2.4, 0.62, 5.8, 0.35);
  ridgeShape.quadraticCurveTo(4.6, -0.35, 2.8, -0.32);
  ridgeShape.quadraticCurveTo(1.4, -0.55, 0.15, -0.25);
  ridgeShape.closePath();
  const ridgeGeo = new THREE.ExtrudeGeometry(ridgeShape, {
    depth: 0.06,
    bevelEnabled: false,
  });
  normalizeUVs(ridgeGeo, 0, 6.0, -0.6, 0.7);
  const ridgeMesh = new THREE.Mesh(ridgeGeo, feltMat);
  ridgeMesh.position.z = 0.13;
  group.add(ridgeMesh);
  addWhiteStitchRim(group, ridgeShape, 0.2, stitchColor, 0.024);

  // Hinged lower covert flap (covers belly & anterior crop/heart when closed,
  // tucks smoothly upward behind primary wing when open!)
  const lowerCovertPivot = new THREE.Group();
  lowerCovertPivot.position.set(0.0, -0.45, -0.02);

  const covertShape = new THREE.Shape();
  covertShape.moveTo(-2.55, 0.12);
  covertShape.lineTo(5.8, 0.12);
  covertShape.quadraticCurveTo(6.15, -1.35, 4.95, -2.62);
  covertShape.quadraticCurveTo(1.8, -3.55, -1.75, -3.15);
  covertShape.quadraticCurveTo(-2.78, -2.05, -2.55, 0.12);
  covertShape.closePath();

  const covertGeo = new THREE.ExtrudeGeometry(covertShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
  });
  normalizeUVs(covertGeo, -2.8, 6.2, -3.6, 0.2);
  const covertMesh = new THREE.Mesh(covertGeo, feltMat);
  covertMesh.castShadow = true;
  lowerCovertPivot.add(covertMesh);
  addWhiteStitchRim(lowerCovertPivot, covertShape, 0.135, stitchColor, 0.026);
  group.add(lowerCovertPivot);

  return { group, lowerCovertPivot };
}

export function buildPigeonModel(textures: PigeonTextureBundle): PigeonModelRig {
  const exportRoot = new THREE.Group();
  const extrasRoot = new THREE.Group();
  const partObjects = new Map<PigeonPartId, THREE.Object3D[]>();
  const organUnits = new Map<PigeonOrganId, PigeonOrganUnitRig>();

  // --- Wooden Desk (y = 0) ---
  const deskGeo = new THREE.PlaneGeometry(54, 36);
  deskGeo.rotateX(-Math.PI / 2);
  const desk = new THREE.Mesh(
    deskGeo,
    new THREE.MeshStandardMaterial({ map: textures.woodDesk, roughness: 0.84 }),
  );
  desk.position.set(0, 0, 2.0);
  desk.receiveShadow = true;
  exportRoot.add(desk);

  // --- Mint-Green Felt Board (16.2 × 10.6 × 0.34) + Rear Cardboard Easel ---
  const boardShape = createRoundedRectShape(16.2, 10.6, 0.55);
  const boardGeo = new THREE.ExtrudeGeometry(boardShape, { depth: 0.34, bevelEnabled: false });
  boardGeo.translate(0, 0, -0.34);
  normalizeUVs(boardGeo, -8.1, 8.1, 0, 10.6);

  const mintFeltMat = new THREE.MeshStandardMaterial({
    map: textures.feltMintBoard,
    bumpMap: textures.feltBump,
    bumpScale: 0.015,
    roughness: 0.9,
  });
  const mintEdgeMat = new THREE.MeshStandardMaterial({ color: 0x56b984, roughness: 0.86 });
  const board = new THREE.Mesh(boardGeo, [mintFeltMat, mintEdgeMat]);
  board.castShadow = true;
  board.receiveShadow = true;
  exportRoot.add(board);

  const easel = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 7.2, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xb78a58, roughness: 0.9 }),
  );
  easel.position.set(0, 3.45, -1.55);
  easel.rotation.x = 0.36;
  easel.castShadow = true;
  easel.receiveShadow = true;
  exportRoot.add(easel);

  // Corner Flowers & Cloud Title Banner
  exportRoot.add(createCornerFlowersDecor());
  const cloudBanner = createCloudBanner(textures.cloudTitle);
  cloudBanner.position.set(0, 9.76, 0.05);
  exportRoot.add(cloudBanner);

  // --- Shared Pigeon Felt Materials ---
  const greyFeltMat = new THREE.MeshStandardMaterial({
    map: textures.greyFelt,
    bumpMap: textures.feltBump,
    bumpScale: 0.016,
    roughness: 0.86,
  });
  const tailDarkGreyMat = new THREE.MeshStandardMaterial({ color: 0x79808a, roughness: 0.88 });
  const cavityCrimsonMat = new THREE.MeshStandardMaterial({
    color: 0x991b2e,
    bumpMap: textures.feltBump,
    bumpScale: 0.015,
    roughness: 0.9,
  });
  const neckMat = new THREE.MeshStandardMaterial({
    map: textures.iridescentNeck,
    bumpMap: textures.feltBump,
    bumpScale: 0.016,
    roughness: 0.84,
  });

  // --- OUTER PART: TORSO OUTLINE & DEEP CRIMSON CAVITY ('body') ---
  const bodyGroup = new THREE.Group();
  const torsoOuterShape = new THREE.Shape();
  torsoOuterShape.moveTo(-4.05, 6.25);
  torsoOuterShape.quadraticCurveTo(-2.65, 5.75, -1.85, 5.88);
  torsoOuterShape.quadraticCurveTo(0.85, 6.08, 3.05, 3.72);
  torsoOuterShape.quadraticCurveTo(3.25, 2.55, 2.35, 2.08);
  torsoOuterShape.quadraticCurveTo(-0.3, 1.48, -3.1, 2.05);
  torsoOuterShape.quadraticCurveTo(-4.85, 2.65, -4.8, 4.45);
  torsoOuterShape.quadraticCurveTo(-4.78, 5.55, -4.05, 6.25);
  torsoOuterShape.closePath();

  const torsoOuterGeo = new THREE.ExtrudeGeometry(torsoOuterShape, {
    depth: 0.09,
    bevelEnabled: false,
  });
  normalizeUVs(torsoOuterGeo, -5.0, 3.4, 1.4, 6.4);
  const torsoRim = new THREE.Mesh(torsoOuterGeo, greyFeltMat);
  torsoRim.position.z = 0.02;
  torsoRim.castShadow = true;
  bodyGroup.add(torsoRim);

  // Recessed deep crimson cavity interior
  const cavityShape = new THREE.Shape();
  cavityShape.moveTo(-3.95, 5.95);
  cavityShape.quadraticCurveTo(-2.7, 5.45, -1.85, 5.6);
  cavityShape.quadraticCurveTo(0.65, 5.75, 2.65, 3.55);
  cavityShape.quadraticCurveTo(2.78, 2.65, 2.05, 2.32);
  cavityShape.quadraticCurveTo(-0.35, 1.85, -2.95, 2.32);
  cavityShape.quadraticCurveTo(-4.48, 2.85, -4.45, 4.42);
  cavityShape.quadraticCurveTo(-4.42, 5.38, -3.95, 5.95);
  cavityShape.closePath();

  const cavityMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(cavityShape, { depth: 0.06, bevelEnabled: false }),
    cavityCrimsonMat,
  );
  cavityMesh.position.z = 0.075;
  cavityMesh.receiveShadow = true;
  bodyGroup.add(cavityMesh);
  addWhiteStitchRim(bodyGroup, torsoOuterShape, 0.14, 0xf2f3f5, 0.025);

  tagPigeonPart(bodyGroup, 'body', partObjects);
  exportRoot.add(bodyGroup);

  // --- OUTER PART: HEAD & BEAK ('head_beak') ---
  const headGroup = new THREE.Group();
  const headShape = new THREE.Shape();
  headShape.moveTo(-5.38, 7.12);
  headShape.quadraticCurveTo(-5.42, 8.15, -4.45, 8.38);
  headShape.quadraticCurveTo(-3.45, 8.42, -3.35, 7.15);
  headShape.quadraticCurveTo(-3.38, 6.45, -4.35, 6.45);
  headShape.quadraticCurveTo(-5.05, 6.62, -5.38, 7.12);
  headShape.closePath();

  const headGeo = new THREE.ExtrudeGeometry(headShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
  });
  normalizeUVs(headGeo, -5.5, -3.3, 6.4, 8.5);
  const headMesh = new THREE.Mesh(headGeo, greyFeltMat);
  headMesh.position.z = 0.07;
  headGroup.add(headMesh);
  addWhiteStitchRim(headGroup, headShape, 0.23, 0xf2f3f5, 0.024);

  // Stitched round pigeon Eye
  const eyeRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.07, 20),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }),
  );
  eyeRing.rotation.x = Math.PI / 2;
  eyeRing.position.set(-4.62, 7.52, 0.22);
  headGroup.add(eyeRing);

  const eyePupil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.06, 18),
    new THREE.MeshStandardMaterial({ color: 0x151821, roughness: 0.32 }),
  );
  eyePupil.rotation.x = Math.PI / 2;
  eyePupil.position.set(-4.65, 7.52, 0.25);
  headGroup.add(eyePupil);

  const eyeGlint = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  eyeGlint.position.set(-4.72, 7.6, 0.28);
  headGroup.add(eyeGlint);

  // Curved dark Beak & White Cere nose bump
  const beakShape = new THREE.Shape();
  beakShape.moveTo(-5.25, 7.45);
  beakShape.quadraticCurveTo(-5.98, 7.28, -6.28, 6.84);
  beakShape.quadraticCurveTo(-5.78, 6.72, -5.18, 6.96);
  beakShape.closePath();
  const beakMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(beakShape, { depth: 0.12, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: 0x454a54, roughness: 0.72 }),
  );
  beakMesh.position.z = 0.14;
  headGroup.add(beakMesh);

  const cere = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.8 }),
  );
  cere.scale.set(1.25, 0.85, 0.45);
  cere.position.set(-5.36, 7.34, 0.22);
  headGroup.add(cere);

  tagPigeonPart(headGroup, 'head_beak', partObjects);
  exportRoot.add(headGroup);

  // --- OUTER PART: IRIDESCENT NECK ('neck') ---
  const neckGroup = new THREE.Group();
  const neckShape = new THREE.Shape();
  neckShape.moveTo(-4.82, 6.58);
  neckShape.quadraticCurveTo(-4.15, 6.86, -3.28, 6.62);
  neckShape.quadraticCurveTo(-2.95, 5.95, -2.85, 5.65);
  neckShape.lineTo(-3.25, 5.5);
  neckShape.lineTo(-3.58, 5.72);
  neckShape.lineTo(-3.95, 5.42);
  neckShape.lineTo(-4.38, 5.65);
  neckShape.lineTo(-4.72, 5.52);
  neckShape.quadraticCurveTo(-4.95, 6.08, -4.82, 6.58);
  neckShape.closePath();

  const neckGeo = new THREE.ExtrudeGeometry(neckShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
  });
  normalizeUVs(neckGeo, -4.95, -2.8, 5.4, 6.9);
  const neckMesh = new THREE.Mesh(neckGeo, neckMat);
  neckMesh.position.z = 0.13;
  neckGroup.add(neckMesh);

  tagPigeonPart(neckGroup, 'neck', partObjects);
  exportRoot.add(neckGroup);

  // --- OUTER PART: LAYERED TAIL ('tail') ---
  const tailGroup = new THREE.Group();
  const tailAngles = [0.16, 0.02, -0.14, -0.3];
  for (let i = 0; i < tailAngles.length; i++) {
    const fShape = new THREE.Shape();
    fShape.moveTo(0, -0.34);
    fShape.lineTo(3.45, -0.32);
    fShape.quadraticCurveTo(3.92, 0.0, 3.45, 0.34);
    fShape.lineTo(0, 0.34);
    fShape.closePath();

    const fGeo = new THREE.ExtrudeGeometry(fShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
    });
    normalizeUVs(fGeo, 0, 3.95, -0.35, 0.35);
    const fMesh = new THREE.Mesh(fGeo, i % 2 === 0 ? greyFeltMat : tailDarkGreyMat);
    fMesh.position.set(2.45, 2.75, 0.04 + i * 0.04);
    fMesh.rotation.z = tailAngles[i];
    fMesh.castShadow = true;
    tailGroup.add(fMesh);
  }
  tagPigeonPart(tailGroup, 'tail', partObjects);
  exportRoot.add(tailGroup);

  // --- OUTER PART: PINK LEGS & FEET ('legs') ---
  const legsGroup = new THREE.Group();
  const pinkFootMat = new THREE.MeshStandardMaterial({ color: 0xf493a2, roughness: 0.82 });
  const clawMat = new THREE.MeshStandardMaterial({ color: 0x3b3f4a, roughness: 0.7 });

  for (const lx of [-2.22, -0.32]) {
    const leg = new THREE.Group();
    leg.position.set(lx, 1.92, 0.11);

    // Feathered thigh cuff overlapping lower belly
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.45, 12), greyFeltMat);
    cuff.scale.z = 0.28;
    cuff.position.set(0, 0.12, 0.03);
    leg.add(cuff);

    // Leg stalk + splayed toes
    const stalk = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.05, -0.02, 0),
      new THREE.Vector3(-0.04, -0.92, 0),
    ]);
    leg.add(new THREE.Mesh(new THREE.TubeGeometry(stalk, 10, 0.13, 8, false), pinkFootMat));

    const toeTargets: [number, number][] = [
      [-1.08, -1.04],
      [-0.86, -1.28],
      [-0.45, -1.36],
      [0.42, -1.22],
    ];
    for (const [tx, ty] of toeTargets) {
      const tc = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.04, -0.92, 0),
        new THREE.Vector3(tx, ty, 0),
      ]);
      leg.add(new THREE.Mesh(new THREE.TubeGeometry(tc, 8, 0.09, 8, false), pinkFootMat));

      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 8), clawMat);
      claw.position.set(tx + (tx < 0 ? -0.07 : 0.07), ty - 0.03, 0);
      claw.rotation.z = tx < 0 ? 1.85 : -1.85;
      leg.add(claw);
    }
    legsGroup.add(leg);
  }
  tagPigeonPart(legsGroup, 'legs', partObjects);
  exportRoot.add(legsGroup);

  // --- 6 VELCRO SOCKETS + 6 DETACHABLE INTERNAL ORGANS + 6 LABEL CARDS ---
  const socketPads = new Map<
    PigeonOrganId,
    { group: THREE.Group; ringMat: THREE.MeshBasicMaterial }
  >();
  const velcroMat = new THREE.MeshStandardMaterial({
    map: textures.velcroTexture,
    roughness: 0.96,
  });
  const organBuilders: Record<PigeonOrganId, () => THREE.Group> = {
    crop: () => buildFeltCrop(textures.feltBump),
    heart: () => buildFeltHeart(textures.feltBump),
    lungs: () => buildFeltLungs(textures.feltBump),
    liver: () => buildFeltLiver(textures.feltBump),
    gizzard: () => buildFeltGizzard(textures.feltBump),
    intestines: () => buildFeltIntestines(textures.feltBump),
  };

  // Attached 3D Label Cards inside cavity (only shown when attached in Assemble mode)
  const labelCardMeshes = new Map<
    PigeonOrganId,
    { mesh: THREE.Mesh; borderMat: THREE.MeshBasicMaterial }
  >();

  for (const organ of PIGEON_INTERNAL_ORGANS) {
    // 1. Socket Velcro Pad
    const sg = new THREE.Group();
    sg.position.set(organ.targetPos.x, organ.targetPos.y, 0.148);
    sg.visible = false;

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 24), velcroMat);
    pad.rotation.x = Math.PI / 2;
    pad.userData.pigeonSocketId = organ.id;
    sg.add(pad);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.8,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.56, 28), ringMat);
    ring.position.z = 0.03;
    ring.userData.pigeonSocketId = organ.id;
    sg.add(ring);

    exportRoot.add(sg);
    socketPads.set(organ.id, { group: sg, ringMat });

    // 2. Detachable Felt Organ
    const organGroup = organBuilders[organ.id]();
    organGroup.position.set(organ.targetPos.x, organ.targetPos.y, organ.targetPos.z);
    tagPigeonPart(organGroup, organ.id, partObjects);
    organGroup.traverse((obj) => {
      obj.castShadow = true;
      obj.receiveShadow = true;
    });
    exportRoot.add(organGroup);

    organUnits.set(organ.id, {
      id: organ.id,
      root: organGroup,
      currentPos: new THREE.Vector3(organ.targetPos.x, organ.targetPos.y, organ.targetPos.z),
      startPos: new THREE.Vector3(organ.targetPos.x, organ.targetPos.y, organ.targetPos.z),
      targetPos: new THREE.Vector3(organ.targetPos.x, organ.targetPos.y, organ.targetPos.z),
      moveProgress: 1,
      isMoving: false,
    });

    // 3. Attachable Label Card per socket (crisp in front at z = 0.62 so organs never hide it)
    const cardTex = textures.organLabelCards.get(organ.id)!;
    const cardMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.38, 0.43),
      new THREE.MeshBasicMaterial({ map: cardTex, transparent: true }),
    );
    const lxOff = organ.id === 'crop' ? -0.15 : organ.id === 'heart' ? 0.14 : 0;
    cardMesh.position.set(organ.targetPos.x + lxOff, organ.targetPos.y - 0.56, 0.62);
    cardMesh.visible = false;
    cardMesh.userData.pigeonSocketId = organ.id;

    const borderMat = new THREE.MeshBasicMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.9,
    });
    const badgeBorder = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 0.5), borderMat);
    badgeBorder.position.z = -0.01;
    cardMesh.add(badgeBorder);

    extrasRoot.add(cardMesh);
    labelCardMeshes.set(organ.id, { mesh: cardMesh, borderMat });
  }

  // --- PIVOTING LAYERED WING + BRASS SPLIT-PIN ('wing') ---
  // Anchored at upper shoulder (-2.15, 6.08, 0.44) so closed wing cleanly clears all organs at z = 0.22!
  const wingPivot = new THREE.Group();
  wingPivot.position.set(-2.15, 6.08, 0.44);

  const { group: wingMeshGroup, lowerCovertPivot } = makeWingPrimaryMesh(greyFeltMat);
  wingPivot.add(wingMeshGroup);

  // Gleaming brass split-pin ("đinh giấy hai chân") fixed right at pivot axis (0, 0)
  const brassPinMat = new THREE.MeshStandardMaterial({
    color: 0xd9a734,
    roughness: 0.25,
    metalness: 0.78,
  });
  const pinCap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 20), brassPinMat);
  pinCap.rotation.x = Math.PI / 2;
  pinCap.position.set(0, 0, 0.23);
  wingPivot.add(pinCap);

  const pinDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    brassPinMat,
  );
  pinDome.rotation.x = Math.PI / 2;
  pinDome.position.set(0, 0, 0.25);
  wingPivot.add(pinDome);

  tagPigeonPart(wingPivot, 'wing', partObjects);
  wingPivot.traverse((obj) => {
    obj.userData.isPigeonWing = true;
  });
  exportRoot.add(wingPivot);

  // --- EXTERNAL PART BADGES WHEN WING IS CLOSED ---
  const outerBadgesGroup = new THREE.Group();
  const badgePlacements: {
    id: keyof PigeonTextureBundle['outerBadges'] extends never
      ? never
      : 'head_beak' | 'neck' | 'body' | 'wing' | 'legs' | 'tail';
    x: number;
    y: number;
    z: number;
  }[] = [
    { id: 'head_beak', x: -6.25, y: 8.15, z: 0.35 },
    { id: 'neck', x: -5.95, y: 5.8, z: 0.35 },
    { id: 'body', x: -2.4, y: 2.35, z: 0.75 },
    { id: 'wing', x: 0.6, y: 4.5, z: 0.75 },
    { id: 'legs', x: -3.25, y: 0.95, z: 0.35 },
    { id: 'tail', x: 5.35, y: 4.35, z: 0.75 },
  ];
  for (const bp of badgePlacements) {
    const tex = textures.outerBadges.get(bp.id);
    if (!tex) continue;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1.72, 0.54),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true }),
    );
    m.position.set(bp.x, bp.y, bp.z);
    outerBadgesGroup.add(m);
  }
  outerBadgesGroup.visible = false;
  extrasRoot.add(outerBadgesGroup);

  // --- SEED DIGESTION & RESPIRATION PHYSIOLOGY FLOW PARTICLES ---
  const flowGroup = new THREE.Group();
  flowGroup.visible = false;

  const seedMat = new THREE.MeshStandardMaterial({
    color: 0xf6c53b,
    emissive: 0xd99416,
    emissiveIntensity: 0.38,
    roughness: 0.3,
  });
  const o2Mat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });

  const seedCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-6.2, 6.95, 0.4), // Picked at beak
    new THREE.Vector3(-5.15, 7.05, 0.4),
    new THREE.Vector3(-3.82, 6.25, 0.38), // Esophagus
    new THREE.Vector3(-3.72, 4.58, 0.4), // Held & softened inside yellow Crop
    new THREE.Vector3(-3.65, 3.05, 0.38),
    new THREE.Vector3(-1.85, 2.75, 0.38),
    new THREE.Vector3(-0.68, 3.05, 0.4), // Ground inside purple muscular Gizzard
    new THREE.Vector3(0.45, 3.65, 0.38),
    new THREE.Vector3(1.55, 3.62, 0.38), // Absorbed through orange Intestines
    new THREE.Vector3(2.35, 3.05, 0.38),
    new THREE.Vector3(1.45, 2.75, 0.38),
  ]);

  const respCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-6.2, 6.95, 0.42),
    new THREE.Vector3(-4.8, 6.85, 0.42),
    new THREE.Vector3(-3.45, 5.9, 0.42),
    new THREE.Vector3(-1.8, 5.35, 0.42),
    new THREE.Vector3(-0.45, 4.92, 0.44),
    new THREE.Vector3(0.55, 4.75, 0.42),
  ]);

  interface FlowOrb {
    mesh: THREE.Mesh;
    type: PigeonFlowType;
    curve: THREE.CatmullRomCurve3;
    phase: number;
    speed: number;
  }
  const flowOrbs: FlowOrb[] = [];

  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), seedMat);
    m.scale.set(1.25, 0.88, 0.88);
    flowGroup.add(m);
    flowOrbs.push({ mesh: m, type: 'seeds', curve: seedCurve, phase: i / 14, speed: 0.14 });
  }
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), o2Mat);
    flowGroup.add(m);
    flowOrbs.push({ mesh: m, type: 'respiration', curve: respCurve, phase: i / 9, speed: 0.24 });
  }
  extrasRoot.add(flowGroup);

  // --- ANIMATION STATE ---
  let targetWingAmount = 1;
  let currentWingAmount = 1;
  let activeFlow: PigeonFlowType | null = null;

  const cropGroup = organUnits.get('crop')?.root ?? null;
  const heartGroup = organUnits.get('heart')?.root ?? null;
  const lungsGroup = organUnits.get('lungs')?.root ?? null;
  const gizzardGroup = organUnits.get('gizzard')?.root ?? null;

  const applyWingPose = (amt: number) => {
    // 0 = closed (-0.34 rad covering torso cleanly); 1 = raised (+0.28 rad clear of cloud title)
    wingPivot.rotation.z = -0.34 + 0.62 * amt;
    wingPivot.position.y = 6.08 + 0.18 * amt;

    // Soft-felt lower covert layer tucks smoothly inside upper wing without overlapping neck feathers
    lowerCovertPivot.rotation.x = 3.05 * amt;
    lowerCovertPivot.position.x = 2.0 * amt;
    lowerCovertPivot.scale.set(1.0 - 0.58 * amt, Math.max(0.22, 1.0 - 0.76 * amt), 1);
  };
  applyWingPose(currentWingAmount);

  const moveOrganTo = (unit: PigeonOrganUnitRig, target: THREE.Vector3, immediate: boolean) => {
    if (unit.targetPos.distanceToSquared(target) < 0.0001 && !immediate) return;
    if (immediate) {
      unit.currentPos.copy(target);
      unit.startPos.copy(target);
      unit.targetPos.copy(target);
      unit.moveProgress = 1;
      unit.isMoving = false;
      unit.root.position.copy(target);
      unit.root.rotation.x = 0;
      return;
    }
    unit.startPos.copy(unit.currentPos);
    unit.targetPos.copy(target);
    unit.moveProgress = 0;
    unit.isMoving = true;
  };

  return {
    exportRoot,
    extrasRoot,
    organUnits,
    partObjects,
    setWingAmount: (amount, immediate = false) => {
      targetWingAmount = Math.max(0, Math.min(1, amount));
      if (immediate) {
        currentWingAmount = targetWingAmount;
        applyWingPose(currentWingAmount);
      }
    },
    setAssemblyVisuals: (active, state) => {
      socketPads.forEach((s) => {
        s.group.visible = active;
      });
      if (!active) {
        labelCardMeshes.forEach((lc) => {
          lc.mesh.visible = false;
        });
        for (const organ of PIGEON_INTERNAL_ORGANS) {
          const unit = organUnits.get(organ.id);
          if (!unit) continue;
          moveOrganTo(
            unit,
            new THREE.Vector3(organ.targetPos.x, organ.targetPos.y, organ.targetPos.z),
            true,
          );
        }
        return;
      }

      if (!state) return;
      for (const organ of PIGEON_INTERNAL_ORGANS) {
        const unit = organUnits.get(organ.id);
        if (unit) {
          let placedSocket: PigeonOrganId | null = null;
          for (const sid of Object.keys(state.placedOrgans) as PigeonOrganId[]) {
            if (state.placedOrgans[sid] === organ.id) {
              placedSocket = sid;
              break;
            }
          }
          if (placedSocket) {
            const dest = PIGEON_INTERNAL_ORGANS.find((o) => o.id === placedSocket)!;
            moveOrganTo(
              unit,
              new THREE.Vector3(dest.targetPos.x, dest.targetPos.y, dest.targetPos.z + 0.06),
              false,
            );
          } else {
            moveOrganTo(
              unit,
              new THREE.Vector3(organ.trayPos.x, organ.trayPos.y, organ.trayPos.z),
              false,
            );
          }
        }

        const sock = socketPads.get(organ.id);
        if (sock) {
          const status = state.lastValidation?.organResults[organ.id];
          if (status === 'correct') {
            sock.ringMat.color.setHex(0x22c55e);
            sock.ringMat.opacity = 0.95;
          } else if (status === 'wrong') {
            sock.ringMat.color.setHex(0xef4444);
            sock.ringMat.opacity = 0.95;
          } else if (state.selectedOrgan) {
            sock.ringMat.color.setHex(0xf59e0b);
            sock.ringMat.opacity = 0.9;
          } else {
            sock.ringMat.color.setHex(0x2563eb);
            sock.ringMat.opacity = 0.72;
          }
        }

        const labelObj = labelCardMeshes.get(organ.id);
        if (labelObj) {
          const attachedId = state.placedLabels[organ.id];
          if (attachedId) {
            const mat = labelObj.mesh.material as THREE.MeshBasicMaterial;
            mat.map = textures.organLabelCards.get(attachedId) ?? null;
            mat.needsUpdate = true;
            const lStatus = state.lastValidation?.labelResults[organ.id];
            labelObj.borderMat.color.setHex(
              lStatus === 'correct' ? 0x22c55e : lStatus === 'wrong' ? 0xef4444 : 0x2563eb,
            );
            labelObj.mesh.visible = true;
          } else {
            labelObj.mesh.visible = false;
          }
        }
      }
    },
    setActiveFlow: (flow) => {
      activeFlow = flow;
      flowGroup.visible = flow !== null;
      for (const orb of flowOrbs) {
        orb.mesh.visible = flow !== null && orb.type === flow;
      }
    },
    setOuterBadgesVisible: (visible) => {
      outerBadgesGroup.visible = visible;
    },
    update: (dt, elapsed, reducedMotion) => {
      if (reducedMotion) {
        currentWingAmount = targetWingAmount;
        applyWingPose(currentWingAmount);
      } else {
        const diff = targetWingAmount - currentWingAmount;
        if (Math.abs(diff) > 0.002) {
          currentWingAmount += diff * Math.min(1, dt * 6.5);
          applyWingPose(currentWingAmount);
        }
      }

      organUnits.forEach((unit) => {
        if (!unit.isMoving) return;
        unit.moveProgress = Math.min(1, unit.moveProgress + dt * 2.8);
        const t = 1 - Math.pow(1 - unit.moveProgress, 3);
        unit.currentPos.lerpVectors(unit.startPos, unit.targetPos, t);
        const arcZ = Math.sin(unit.moveProgress * Math.PI) * 1.1;
        unit.root.position.set(unit.currentPos.x, unit.currentPos.y, unit.currentPos.z + arcZ);
        unit.root.rotation.x = 0;
        if (unit.moveProgress >= 1) {
          unit.isMoving = false;
          unit.root.position.copy(unit.targetPos);
        }
      });

      if (reducedMotion) return;

      if (heartGroup) {
        const spd = activeFlow === 'respiration' ? 2.8 : 1.1;
        heartGroup.scale.setScalar(1 + Math.abs(Math.sin(elapsed * spd)) * 0.07);
      }
      if (cropGroup) {
        if (activeFlow === 'seeds') {
          const c = 1 + Math.sin(elapsed * 2.4) * 0.055;
          cropGroup.scale.set(c, 1 + Math.sin(elapsed * 2.4) * 0.025, c);
        } else {
          cropGroup.scale.set(1, 1, 1);
        }
      }
      if (gizzardGroup) {
        if (activeFlow === 'seeds') {
          const gx = 1 + Math.sin(elapsed * 4.5) * 0.065;
          const gy = 1 - Math.sin(elapsed * 4.5) * 0.055;
          gizzardGroup.scale.set(gx, gy, 1);
        } else {
          gizzardGroup.scale.set(1, 1, 1);
        }
      }
      if (lungsGroup) {
        if (activeFlow === 'respiration') {
          const l = 1 + Math.sin(elapsed * 3.0) * 0.055;
          lungsGroup.scale.set(1, l, l);
        } else {
          lungsGroup.scale.set(1, 1, 1);
        }
      }

      if (flowGroup.visible && activeFlow) {
        for (const orb of flowOrbs) {
          if (orb.type !== activeFlow) continue;
          const t = (orb.phase + elapsed * orb.speed) % 1;
          orb.curve.getPointAt(t, orb.mesh.position);
          if (orb.type === 'seeds') {
            // Shrink & turn softer nutrient amber after passing gizzard (t > 0.65)
            const s = t > 0.65 ? 0.62 : 0.92 + Math.sin(elapsed * 6 + t * 10) * 0.12;
            orb.mesh.scale.set(s * 1.25, s * 0.9, s * 0.9);
          } else {
            orb.mesh.scale.setScalar(0.78 + Math.sin(t * Math.PI) * 0.36);
          }
        }
      }
    },
    dispose: () => {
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
