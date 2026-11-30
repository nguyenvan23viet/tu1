import * as THREE from 'three';
import {
  DOG_INTERNAL_ORGANS,
  type DogFlowType,
  type DogOrganId,
  type DogOuterPartId,
  type DogPartId,
} from './dogData';
import type { DogAssemblyState } from './dogState';
import type { DogTextureBundle } from './dogTextures';

export interface DogOrganUnitRig {
  id: DogOrganId;
  root: THREE.Group;
  currentPos: THREE.Vector3;
  startPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  moveProgress: number;
  isMoving: boolean;
}

export interface DogModelRig {
  exportRoot: THREE.Group;
  extrasRoot: THREE.Group;
  organUnits: Map<DogOrganId, DogOrganUnitRig>;
  partObjects: Map<DogPartId, THREE.Object3D[]>;
  setFlapAmount: (amount: number, immediate?: boolean) => void;
  setAssemblyVisuals: (active: boolean, state?: DogAssemblyState) => void;
  setActiveFlow: (flow: DogFlowType | null) => void;
  setOuterBadgesVisible: (visible: boolean) => void;
  setRegionBadgesVisible: (visible: boolean) => void;
  update: (dt: number, elapsed: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

function tagDogPart(
  root: THREE.Object3D,
  partId: DogPartId,
  map: Map<DogPartId, THREE.Object3D[]>,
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

function addStitchRim(
  parent: THREE.Group,
  shape: THREE.Shape,
  zPos: number,
  color: number,
  radius = 0.026,
): void {
  const pts = shape.getSpacedPoints(48).map((p) => new THREE.Vector3(p.x, p.y, zPos));
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, radius, 6, true),
    new THREE.MeshStandardMaterial({ color, roughness: 0.88 }),
  );
  parent.add(tube);
}

// --- 5 STITCHED FELT INTERNAL ORGANS ---
function buildDogLungs(bump: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const tracheaMat = new THREE.MeshStandardMaterial({ color: 0xf4a6be, roughness: 0.84 });
  const lungMat = new THREE.MeshStandardMaterial({
    color: 0xf7709d,
    bumpMap: bump,
    bumpScale: 0.015,
    roughness: 0.82,
  });

  // Trachea & rings extending upward toward dorsal thoracic entry
  const trachea = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.05, 14), tracheaMat);
  trachea.scale.z = 0.45;
  trachea.position.set(0, 0.92, -0.02);
  g.add(trachea);

  for (const ry of [0.65, 0.85, 1.05, 1.25]) {
    const ring = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.14), lungMat);
    ring.position.set(0, ry, 0.02);
    g.add(ring);
  }

  // Twin symmetrical pink lung lobes separated slightly for the red heart below-center
  for (const side of [-1, 1]) {
    const ls = new THREE.Shape();
    ls.moveTo(side * 0.16, 0.72);
    ls.quadraticCurveTo(side * 1.05, 0.74, side * 1.3, -0.56);
    ls.quadraticCurveTo(side * 1.22, -1.04, side * 0.68, -1.0);
    ls.quadraticCurveTo(side * 0.2, -0.9, side * 0.22, -0.35);
    ls.quadraticCurveTo(side * 0.18, 0.25, side * 0.16, 0.72);
    ls.closePath();

    const geo = new THREE.ExtrudeGeometry(ls, {
      depth: 0.17,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -0.085);
    g.add(new THREE.Mesh(geo, lungMat));
    addStitchRim(g, ls, 0.11, 0xd84677, 0.024);
  }
  return g;
}

function buildDogHeart(bump: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const hs = new THREE.Shape();
  hs.moveTo(0, -0.56);
  hs.bezierCurveTo(-0.62, -0.14, -0.64, 0.44, -0.24, 0.52);
  hs.bezierCurveTo(-0.06, 0.54, 0, 0.36, 0, 0.26);
  hs.bezierCurveTo(0, 0.36, 0.06, 0.54, 0.24, 0.52);
  hs.bezierCurveTo(0.64, 0.44, 0.62, -0.14, 0, -0.56);
  hs.closePath();

  const geo = new THREE.ExtrudeGeometry(hs, {
    depth: 0.17,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.085);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xde1a24,
    bumpMap: bump,
    bumpScale: 0.015,
    roughness: 0.78,
  });
  g.add(new THREE.Mesh(geo, mat));

  const stub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.12, 0.32, 10),
    new THREE.MeshStandardMaterial({ color: 0xb8141e, roughness: 0.8 }),
  );
  stub.position.set(0, 0.48, -0.02);
  g.add(stub);

  addStitchRim(g, hs, 0.108, 0xfbaab0, 0.024);
  return g;
}

function buildDogLiver(bump: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-0.88, -1.25);
  s.quadraticCurveTo(-1.05, -0.25, -0.52, 0.78);
  s.quadraticCurveTo(0.15, 1.18, 0.85, 0.78);
  s.quadraticCurveTo(1.12, 0.35, 0.35, -0.35);
  s.quadraticCurveTo(-0.28, -1.1, -0.88, -1.25);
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
    color: 0x86451b,
    bumpMap: bump,
    bumpScale: 0.016,
    roughness: 0.84,
  });
  g.add(new THREE.Mesh(geo, mat));

  const subLobe = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 14, 10),
    new THREE.MeshStandardMaterial({ color: 0x623110, roughness: 0.88 }),
  );
  subLobe.scale.set(0.85, 1.1, 0.25);
  subLobe.position.set(-0.22, -0.58, 0.02);
  g.add(subLobe);

  addStitchRim(g, s, 0.11, 0xc78f5d, 0.024);
  return g;
}

function buildDogStomach(bump: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  // Esophagus tube climbing up under dorsal spine + curved orange stomach sac
  const s = new THREE.Shape();
  s.moveTo(-0.18, 1.48);
  s.lineTo(0.12, 1.48);
  s.lineTo(0.28, 0.65);
  s.quadraticCurveTo(0.88, 0.05, 0.68, -0.95);
  s.quadraticCurveTo(0.35, -1.35, -0.58, -1.25);
  s.quadraticCurveTo(-1.18, -1.05, -0.92, -0.62);
  s.quadraticCurveTo(-0.42, -0.35, -0.18, 0.25);
  s.lineTo(-0.18, 1.48);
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
    color: 0xfa9c68,
    bumpMap: bump,
    bumpScale: 0.015,
    roughness: 0.82,
  });
  g.add(new THREE.Mesh(geo, mat));
  addStitchRim(g, s, 0.11, 0xd87544, 0.024);
  return g;
}

function buildDogIntestines(bump: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const largeMat = new THREE.MeshStandardMaterial({
    color: 0xf1d5aa,
    bumpMap: bump,
    bumpScale: 0.015,
    roughness: 0.84,
  });
  const smallMat = new THREE.MeshStandardMaterial({
    color: 0xf9e7c8,
    bumpMap: bump,
    bumpScale: 0.014,
    roughness: 0.82,
  });

  // Outer beaded large-intestine arch around abdomen posterior (matching reference image!)
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.35, -1.1, 0.02),
    new THREE.Vector3(-0.35, -1.12, 0.02),
    new THREE.Vector3(0.95, -0.98, 0.03),
    new THREE.Vector3(1.18, -0.15, 0.03),
    new THREE.Vector3(1.12, 0.85, 0.03),
    new THREE.Vector3(0.25, 1.12, 0.02),
    new THREE.Vector3(-0.92, 0.96, 0.02),
    new THREE.Vector3(-1.12, 0.35, 0.02),
  ]);
  const beadCount = 24;
  for (let i = 0; i < beadCount; i++) {
    const pt = archCurve.getPointAt(i / (beadCount - 1));
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), largeMat);
    bead.scale.set(1.05, 1.05, 0.65);
    bead.position.copy(pt);
    g.add(bead);
  }

  // Inner S-coiled cream small intestine
  const smallCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.75, 0.58, 0.04),
    new THREE.Vector3(0.55, 0.62, 0.05),
    new THREE.Vector3(0.68, 0.16, 0.05),
    new THREE.Vector3(-0.62, 0.12, 0.06),
    new THREE.Vector3(-0.68, -0.34, 0.05),
    new THREE.Vector3(0.62, -0.3, 0.05),
    new THREE.Vector3(0.45, -0.75, 0.04),
    new THREE.Vector3(-0.55, -0.78, 0.03),
  ]);
  const smallMesh = new THREE.Mesh(
    new THREE.TubeGeometry(smallCurve, 84, 0.19, 10, false),
    smallMat,
  );
  smallMesh.scale.z = 0.72;
  g.add(smallMesh);
  return g;
}

// --- SCALLOPED CLOUD TITLE BANNER ---
function createCloudBanner(tex: THREE.CanvasTexture): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.PlaneGeometry(11.0, 1.72),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true }),
  );
}

// --- BEAGLE 4-LEG HELPER ---
function buildStitchedLeg(
  x: number,
  topY: number,
  bottomY: number,
  zPos: number,
  mat: THREE.Material,
  hipOffset: number,
  stepShift: number,
): THREE.Group {
  const leg = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(x - 0.52, topY);
  s.lineTo(x + 0.52, topY);
  s.quadraticCurveTo(
    x + 0.42 + hipOffset,
    (topY + bottomY) * 0.5,
    x + 0.25 + stepShift,
    bottomY + 0.35,
  );
  s.quadraticCurveTo(x + 0.36 + stepShift, bottomY, x + 0.12 + stepShift, bottomY);
  s.lineTo(x - 0.85 + stepShift, bottomY);
  s.quadraticCurveTo(x - 1.05 + stepShift, bottomY + 0.22, x - 0.65 + stepShift, bottomY + 0.44);
  s.lineTo(x - 0.35 + stepShift, bottomY + 0.55);
  s.quadraticCurveTo(x - 0.48 + hipOffset, (topY + bottomY) * 0.5, x - 0.52, topY);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
  });
  normalizeUVs(geo, x - 1.2, x + 1.0, bottomY - 0.1, topY + 0.1);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.z = zPos;
  mesh.castShadow = true;
  leg.add(mesh);

  // Subtle stitched outline + toe divider ticks
  addStitchRim(leg, s, zPos + 0.095, 0xddd4c2, 0.02);
  return leg;
}

export function buildDogModel(textures: DogTextureBundle): DogModelRig {
  const exportRoot = new THREE.Group();
  const extrasRoot = new THREE.Group();
  const partObjects = new Map<DogPartId, THREE.Object3D[]>();
  const organUnits = new Map<DogOrganId, DogOrganUnitRig>();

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

  // --- Mint-Green Felt Board (16.2 × 10.6 × 0.34) + Hanger Loops + Rear Easel ---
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
  const mintEdgeMat = new THREE.MeshStandardMaterial({ color: 0x4db57e, roughness: 0.86 });
  const board = new THREE.Mesh(boardGeo, [mintFeltMat, mintEdgeMat]);
  board.castShadow = true;
  board.receiveShadow = true;
  exportRoot.add(board);

  const wireMat = new THREE.MeshStandardMaterial({
    color: 0x8c7355,
    metalness: 0.6,
    roughness: 0.4,
  });
  for (const hx of [-6.55, 6.55]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 12, Math.PI), wireMat);
    loop.position.set(hx, 10.58, -0.17);
    exportRoot.add(loop);
  }

  const easel = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 7.2, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xb78a58, roughness: 0.9 }),
  );
  easel.position.set(0, 3.45, -1.55);
  easel.rotation.x = 0.36;
  easel.castShadow = true;
  easel.receiveShadow = true;
  exportRoot.add(easel);

  // Cloud Title Banner at top
  const cloudBanner = createCloudBanner(textures.cloudTitle);
  cloudBanner.position.set(0, 9.72, 0.05);
  exportRoot.add(cloudBanner);

  // --- Shared Beagle Felt Materials ---
  const caramelMat = new THREE.MeshStandardMaterial({
    map: textures.caramelFelt,
    bumpMap: textures.feltBump,
    bumpScale: 0.016,
    roughness: 0.85,
  });
  const creamMat = new THREE.MeshStandardMaterial({
    map: textures.creamFelt,
    bumpMap: textures.feltBump,
    bumpScale: 0.015,
    roughness: 0.86,
  });
  const farLegCreamMat = new THREE.MeshStandardMaterial({
    color: 0xe6decb,
    bumpMap: textures.feltBump,
    bumpScale: 0.014,
    roughness: 0.88,
  });
  const tanLiningMat = new THREE.MeshStandardMaterial({
    map: textures.tanLiningFelt,
    bumpMap: textures.feltBump,
    bumpScale: 0.015,
    roughness: 0.86,
  });
  const cavityBurgundyMat = new THREE.MeshStandardMaterial({
    color: 0x861928,
    bumpMap: textures.feltBump,
    bumpScale: 0.015,
    roughness: 0.9,
  });
  const velcroStripMat = new THREE.MeshStandardMaterial({
    color: 0xf7f5ef,
    bumpMap: textures.feltBump,
    bumpScale: 0.012,
    roughness: 0.92,
  });

  // --- OUTER PART: FOUR STAGGERED LEGS ('legs') ---
  const legsGroup = new THREE.Group();
  // Far legs (back depth, slightly recessed left for immediate 4-leg silhouette)
  legsGroup.add(buildStitchedLeg(-3.55, 3.25, 0.42, 0.02, farLegCreamMat, -0.08, -0.18));
  legsGroup.add(buildStitchedLeg(2.48, 3.25, 0.44, 0.02, farLegCreamMat, 0.25, -0.18));
  // Near legs (front plane)
  legsGroup.add(buildStitchedLeg(-2.62, 3.35, 0.42, 0.1, creamMat, -0.05, 0));
  legsGroup.add(buildStitchedLeg(3.62, 3.35, 0.44, 0.1, creamMat, 0.28, 0));

  tagDogPart(legsGroup, 'legs', partObjects);
  exportRoot.add(legsGroup);

  // --- OUTER PART: TORSO SILHOUETTE, CARAMEL COAT & BURGUNDY CAVITY ('body') ---
  const bodyGroup = new THREE.Group();

  const torsoOuterShape = new THREE.Shape();
  torsoOuterShape.moveTo(-4.15, 5.55);
  torsoOuterShape.quadraticCurveTo(-1.85, 6.08, 0.45, 6.12);
  torsoOuterShape.quadraticCurveTo(3.15, 6.1, 4.68, 5.25);
  torsoOuterShape.quadraticCurveTo(5.15, 3.85, 4.35, 2.75);
  torsoOuterShape.quadraticCurveTo(3.1, 2.38, 0.45, 2.48);
  torsoOuterShape.quadraticCurveTo(-2.5, 2.45, -3.95, 2.78);
  torsoOuterShape.quadraticCurveTo(-4.65, 3.95, -4.15, 5.55);
  torsoOuterShape.closePath();

  const torsoGeo = new THREE.ExtrudeGeometry(torsoOuterShape, {
    depth: 0.09,
    bevelEnabled: false,
  });
  normalizeUVs(torsoGeo, -4.8, 5.2, 2.3, 6.2);
  const torsoRim = new THREE.Mesh(torsoGeo, creamMat);
  torsoRim.position.z = 0.02; // front face at z = 0.11
  torsoRim.castShadow = true;
  bodyGroup.add(torsoRim);

  // Caramel shoulder & rump saddle patches blending legs into torso (photo faithful)
  const shoulderPatch = new THREE.Shape();
  shoulderPatch.moveTo(-4.25, 5.52);
  shoulderPatch.quadraticCurveTo(-3.65, 4.55, -3.55, 3.18);
  shoulderPatch.quadraticCurveTo(-2.55, 3.15, -2.55, 4.45);
  shoulderPatch.quadraticCurveTo(-3.15, 5.55, -4.25, 5.52);
  shoulderPatch.closePath();
  const sGeo = new THREE.ExtrudeGeometry(shoulderPatch, { depth: 0.04, bevelEnabled: false });
  normalizeUVs(sGeo, -4.4, -2.4, 3.0, 5.6);
  const sMesh = new THREE.Mesh(sGeo, caramelMat);
  sMesh.position.z = 0.115;
  bodyGroup.add(sMesh);

  const rumpPatch = new THREE.Shape();
  rumpPatch.moveTo(4.02, 5.55);
  rumpPatch.quadraticCurveTo(4.92, 4.85, 4.78, 3.25);
  rumpPatch.quadraticCurveTo(3.85, 3.15, 3.82, 4.35);
  rumpPatch.quadraticCurveTo(3.95, 5.15, 4.02, 5.55);
  rumpPatch.closePath();
  const rGeo = new THREE.ExtrudeGeometry(rumpPatch, { depth: 0.04, bevelEnabled: false });
  normalizeUVs(rGeo, 3.7, 5.0, 3.1, 5.6);
  const rMesh = new THREE.Mesh(rGeo, caramelMat);
  rMesh.position.z = 0.115;
  bodyGroup.add(rMesh);

  // Recessed Burgundy Thoracic + Abdominal Cavity (front face at z = 0.135 > 0.11 => zero z-fighting!)
  const cavityShape = new THREE.Shape();
  cavityShape.moveTo(-3.35, 5.62);
  cavityShape.quadraticCurveTo(0.45, 5.75, 4.18, 5.42);
  cavityShape.quadraticCurveTo(4.48, 4.15, 4.02, 2.95);
  cavityShape.quadraticCurveTo(0.45, 2.68, -3.15, 2.92);
  cavityShape.quadraticCurveTo(-3.65, 4.15, -3.35, 5.62);
  cavityShape.closePath();

  const cavityMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(cavityShape, { depth: 0.06, bevelEnabled: false }),
    cavityBurgundyMat,
  );
  cavityMesh.position.z = 0.075;
  cavityMesh.receiveShadow = true;
  bodyGroup.add(cavityMesh);

  addStitchRim(bodyGroup, cavityShape, 0.142, 0xe8dfd0, 0.025);

  // 3 White Rectangular Velcro Strips along lower belly rim (matching photo!)
  for (const vx of [-1.72, 0.45, 2.62]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.05), velcroStripMat);
    strip.position.set(vx, 2.68, 0.145);
    bodyGroup.add(strip);
  }

  tagDogPart(bodyGroup, 'body', partObjects);
  exportRoot.add(bodyGroup);

  // --- OUTER PART: NECK ('neck') ---
  const neckGroup = new THREE.Group();
  const neckWhiteShape = new THREE.Shape();
  neckWhiteShape.moveTo(-5.85, 5.95);
  neckWhiteShape.quadraticCurveTo(-5.15, 4.25, -3.55, 3.45);
  neckWhiteShape.lineTo(-3.35, 5.75);
  neckWhiteShape.quadraticCurveTo(-4.35, 6.45, -5.85, 5.95);
  neckWhiteShape.closePath();
  const nwGeo = new THREE.ExtrudeGeometry(neckWhiteShape, { depth: 0.11, bevelEnabled: false });
  normalizeUVs(nwGeo, -6.0, -3.2, 3.4, 6.5);
  const nwMesh = new THREE.Mesh(nwGeo, creamMat);
  nwMesh.position.z = 0.06;
  neckGroup.add(nwMesh);

  const neckCaramelShape = new THREE.Shape();
  neckCaramelShape.moveTo(-4.55, 6.95);
  neckCaramelShape.quadraticCurveTo(-3.65, 6.35, -3.35, 5.75);
  neckCaramelShape.lineTo(-4.35, 4.95);
  neckCaramelShape.quadraticCurveTo(-4.95, 5.85, -4.55, 6.95);
  neckCaramelShape.closePath();
  const ncGeo = new THREE.ExtrudeGeometry(neckCaramelShape, { depth: 0.06, bevelEnabled: false });
  normalizeUVs(ncGeo, -5.0, -3.2, 4.9, 7.0);
  const ncMesh = new THREE.Mesh(ncGeo, caramelMat);
  ncMesh.position.z = 0.13;
  neckGroup.add(ncMesh);

  tagDogPart(neckGroup, 'neck', partObjects);
  exportRoot.add(neckGroup);

  // --- OUTER PART: BEAGLE HEAD & FLOPPY EAR ('head') ---
  const headGroup = new THREE.Group();

  // Cream white skull & muzzle silhouette
  const muzzleShape = new THREE.Shape();
  muzzleShape.moveTo(-7.22, 6.55);
  muzzleShape.quadraticCurveTo(-6.75, 6.95, -6.15, 7.08);
  muzzleShape.quadraticCurveTo(-5.68, 8.08, -4.65, 8.12);
  muzzleShape.quadraticCurveTo(-3.75, 7.82, -3.72, 6.45);
  muzzleShape.quadraticCurveTo(-4.35, 5.65, -5.45, 5.65);
  muzzleShape.quadraticCurveTo(-6.85, 5.45, -7.28, 6.08);
  muzzleShape.closePath();
  const mGeo = new THREE.ExtrudeGeometry(muzzleShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
  });
  normalizeUVs(mGeo, -7.4, -3.6, 5.4, 8.2);
  const muzzleMesh = new THREE.Mesh(mGeo, creamMat);
  muzzleMesh.position.z = 0.1;
  headGroup.add(muzzleMesh);

  // Caramel crown & upper cheek masking half of skull (classic Beagle blaze)
  const capShape = new THREE.Shape();
  capShape.moveTo(-6.22, 6.85);
  capShape.quadraticCurveTo(-5.82, 7.98, -4.65, 8.12);
  capShape.quadraticCurveTo(-3.82, 7.75, -3.75, 6.42);
  capShape.quadraticCurveTo(-4.45, 6.05, -5.35, 6.32);
  capShape.quadraticCurveTo(-5.95, 6.45, -6.22, 6.85);
  capShape.closePath();
  const cGeo = new THREE.ExtrudeGeometry(capShape, { depth: 0.05, bevelEnabled: false });
  normalizeUVs(cGeo, -6.3, -3.7, 6.0, 8.2);
  const capMesh = new THREE.Mesh(cGeo, caramelMat);
  capMesh.position.z = 0.22;
  headGroup.add(capMesh);

  // Glossy black felt nose
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0x171920, roughness: 0.45 }),
  );
  nose.scale.set(1.05, 0.85, 0.52);
  nose.position.set(-7.15, 6.46, 0.24);
  headGroup.add(nose);

  // Stitched cute curved smile on white muzzle
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-7.05, 5.82, 0.265),
    new THREE.Vector3(-6.45, 5.65, 0.265),
    new THREE.Vector3(-5.95, 5.88, 0.265),
  ]);
  headGroup.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(smileCurve, 16, 0.025, 6, false),
      new THREE.MeshStandardMaterial({ color: 0x1d2028, roughness: 0.7 }),
    ),
  );

  // Brown glossy button eye + glint
  const eyeBall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23, 0.23, 0.08, 18),
    new THREE.MeshStandardMaterial({ color: 0x2a1810, roughness: 0.28 }),
  );
  eyeBall.rotation.x = Math.PI / 2;
  eyeBall.position.set(-5.68, 7.1, 0.28);
  headGroup.add(eyeBall);

  const eyeGlint = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  eyeGlint.position.set(-5.74, 7.18, 0.32);
  headGroup.add(eyeGlint);

  // Large Floppy Stitched Caramel Beagle Ear
  const earShape = new THREE.Shape();
  earShape.moveTo(-4.72, 7.45);
  earShape.quadraticCurveTo(-3.95, 7.42, -3.55, 6.28);
  earShape.quadraticCurveTo(-3.32, 4.95, -4.15, 4.65);
  earShape.quadraticCurveTo(-4.88, 4.78, -4.85, 6.18);
  earShape.quadraticCurveTo(-4.85, 6.95, -4.72, 7.45);
  earShape.closePath();
  const earGeo = new THREE.ExtrudeGeometry(earShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
  });
  normalizeUVs(earGeo, -5.0, -3.3, 4.6, 7.5);
  const earMesh = new THREE.Mesh(earGeo, caramelMat);
  earMesh.position.z = 0.26;
  earMesh.castShadow = true;
  headGroup.add(earMesh);
  addStitchRim(headGroup, earShape, 0.38, 0xead8be, 0.022);

  tagDogPart(headGroup, 'head', partObjects);
  exportRoot.add(headGroup);

  // --- OUTER PART: BEAGLE TAIL ('tail') ---
  const tailGroup = new THREE.Group();
  const tailCaramelShape = new THREE.Shape();
  tailCaramelShape.moveTo(4.02, 5.12);
  tailCaramelShape.quadraticCurveTo(6.1, 5.85, 6.72, 7.02);
  tailCaramelShape.lineTo(6.1, 7.38);
  tailCaramelShape.quadraticCurveTo(5.45, 6.22, 3.92, 5.62);
  tailCaramelShape.closePath();
  const tcGeo = new THREE.ExtrudeGeometry(tailCaramelShape, { depth: 0.11, bevelEnabled: false });
  normalizeUVs(tcGeo, 3.9, 6.8, 5.1, 7.4);
  const tcMesh = new THREE.Mesh(tcGeo, caramelMat);
  tcMesh.position.z = 0.055;
  tailGroup.add(tcMesh);

  const tailTipShape = new THREE.Shape();
  tailTipShape.moveTo(6.1, 7.38);
  tailTipShape.lineTo(6.72, 7.02);
  tailTipShape.quadraticCurveTo(7.42, 7.82, 7.25, 8.28);
  tailTipShape.quadraticCurveTo(6.65, 8.05, 6.1, 7.38);
  tailTipShape.closePath();
  const ttGeo = new THREE.ExtrudeGeometry(tailTipShape, { depth: 0.11, bevelEnabled: false });
  normalizeUVs(ttGeo, 6.0, 7.5, 7.0, 8.3);
  const ttMesh = new THREE.Mesh(ttGeo, creamMat);
  ttMesh.position.z = 0.085;
  tailGroup.add(ttMesh);

  tagDogPart(tailGroup, 'tail', partObjects);
  exportRoot.add(tailGroup);

  // --- 5 VELCRO SOCKETS + 5 DETACHABLE INTERNAL ORGANS ---
  const socketPads = new Map<
    DogOrganId,
    { group: THREE.Group; ringMat: THREE.MeshBasicMaterial }
  >();
  const velcroMat = new THREE.MeshStandardMaterial({
    map: textures.velcroTexture,
    roughness: 0.96,
  });
  const organBuilders: Record<DogOrganId, () => THREE.Group> = {
    lungs: () => buildDogLungs(textures.feltBump),
    heart: () => buildDogHeart(textures.feltBump),
    liver: () => buildDogLiver(textures.feltBump),
    stomach: () => buildDogStomach(textures.feltBump),
    intestines: () => buildDogIntestines(textures.feltBump),
  };

  for (const organ of DOG_INTERNAL_ORGANS) {
    const sg = new THREE.Group();
    sg.position.set(organ.targetPos.x, organ.targetPos.y, 0.148);
    sg.visible = false;

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 24), velcroMat);
    pad.rotation.x = Math.PI / 2;
    pad.userData.dogSocketId = organ.id;
    sg.add(pad);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.8,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.56, 28), ringMat);
    ring.position.z = 0.03;
    ring.userData.dogSocketId = organ.id;
    sg.add(ring);

    exportRoot.add(sg);
    socketPads.set(organ.id, { group: sg, ringMat });

    const organGroup = organBuilders[organ.id]();
    organGroup.position.set(organ.targetPos.x, organ.targetPos.y, organ.targetPos.z);
    tagDogPart(organGroup, organ.id, partObjects);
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
  }

  // --- DORSAL HINGED BODY FLAP ("Nắp thân dọc lưng", 3 hinge tabs + 3 Velcro strips) ---
  // Pivot along dorsal spine (x = 0.45, y = 5.85, z = 0.44) -> clears all organs at z <= 0.36 when closed!
  const bodyFlapPivot = new THREE.Group();
  bodyFlapPivot.position.set(0.45, 5.85, 0.44);

  // 3 Stationary Stitched Tan Hinge Tabs along back seam
  for (const hx of [-2.35, 0.0, 2.45]) {
    const hTab = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.14), tanLiningMat);
    hTab.position.set(0.45 + hx, 5.88, 0.38);
    exportRoot.add(hTab);
  }

  // Local Flap Contour covering entire cavity cleanly when hanging down (y = 0..-3.18)
  const flapShape = new THREE.Shape();
  flapShape.moveTo(-4.12, 0.04);
  flapShape.quadraticCurveTo(0.0, 0.25, 3.72, -0.15);
  flapShape.quadraticCurveTo(3.88, -1.65, 3.42, -2.98);
  flapShape.quadraticCurveTo(0.0, -3.35, -3.96, -3.0);
  flapShape.quadraticCurveTo(-4.35, -1.55, -4.12, 0.04);
  flapShape.closePath();

  const flapOuterGeo = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.07,
    bevelEnabled: false,
  });
  normalizeUVs(flapOuterGeo, -4.4, 4.0, -3.4, 0.3);
  const flapOuterMesh = new THREE.Mesh(flapOuterGeo, caramelMat);
  flapOuterMesh.position.z = 0.04;
  flapOuterMesh.castShadow = true;
  bodyFlapPivot.add(flapOuterMesh);

  // Cream belly lower stripe on outer face of flap for coat realism when closed
  const flapBellyShape = new THREE.Shape();
  flapBellyShape.moveTo(-4.1, -2.05);
  flapBellyShape.lineTo(3.68, -2.05);
  flapBellyShape.lineTo(3.42, -2.98);
  flapBellyShape.quadraticCurveTo(0.0, -3.35, -3.96, -3.0);
  flapBellyShape.closePath();
  const fbGeo = new THREE.ExtrudeGeometry(flapBellyShape, { depth: 0.03, bevelEnabled: false });
  normalizeUVs(fbGeo, -4.2, 3.8, -3.4, -2.0);
  const flapBellyMesh = new THREE.Mesh(fbGeo, creamMat);
  flapBellyMesh.position.z = 0.105;
  bodyFlapPivot.add(flapBellyMesh);

  // Inner back face of flap (tan felt + 3 white Velcro tabs visible when flipped UP!)
  const flapInnerGeo = new THREE.ExtrudeGeometry(flapShape, { depth: 0.04, bevelEnabled: false });
  normalizeUVs(flapInnerGeo, -4.4, 4.0, -3.4, 0.3);
  const flapInnerMesh = new THREE.Mesh(flapInnerGeo, tanLiningMat);
  flapInnerMesh.position.z = 0.0;
  bodyFlapPivot.add(flapInnerMesh);
  addStitchRim(bodyFlapPivot, flapShape, 0.0, 0xe8d9be, 0.026);

  for (const vx of [-2.17, 0.0, 2.17]) {
    const innerVelcro = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.04), velcroStripMat);
    innerVelcro.position.set(vx, -2.72, -0.02);
    bodyFlapPivot.add(innerVelcro);
  }

  tagDogPart(bodyFlapPivot, 'body', partObjects);
  bodyFlapPivot.traverse((obj) => {
    obj.userData.isDogFlap = true;
  });
  exportRoot.add(bodyFlapPivot);

  // --- EXTERNAL BADGES WHEN FLAP IS CLOSED ---
  const outerBadgesGroup = new THREE.Group();
  const badgeCoords: { id: DogOuterPartId; x: number; y: number; z: number }[] = [
    { id: 'head', x: -6.15, y: 8.2, z: 0.55 },
    { id: 'neck', x: -6.15, y: 4.95, z: 0.55 },
    { id: 'body', x: 0.45, y: 4.45, z: 0.72 },
    { id: 'legs', x: 0.55, y: 1.35, z: 0.55 },
    { id: 'tail', x: 5.75, y: 7.55, z: 0.55 },
  ];
  for (const bc of badgeCoords) {
    const tex = textures.outerBadges.get(bc.id);
    if (!tex) continue;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1.56, 0.5),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true }),
    );
    m.position.set(bc.x, bc.y, bc.z);
    outerBadgesGroup.add(m);
  }
  outerBadgesGroup.visible = false;
  extrasRoot.add(outerBadgesGroup);

  // --- THORAX / ABDOMEN REGION BADGES WHEN OPEN IN EXPLORE MODE ---
  const regionBadgesGroup = new THREE.Group();
  const thoraxTex = textures.regionBadges.get('thorax')!;
  const abdomenTex = textures.regionBadges.get('abdomen')!;
  const thoraxTag = new THREE.Mesh(
    new THREE.PlaneGeometry(1.52, 0.44),
    new THREE.MeshBasicMaterial({ map: thoraxTex, transparent: true }),
  );
  thoraxTag.position.set(-2.25, 2.18, 0.35);
  const abdomenTag = new THREE.Mesh(
    new THREE.PlaneGeometry(1.52, 0.44),
    new THREE.MeshBasicMaterial({ map: abdomenTex, transparent: true }),
  );
  abdomenTag.position.set(1.55, 2.18, 0.35);
  regionBadgesGroup.add(thoraxTag, abdomenTag);
  extrasRoot.add(regionBadgesGroup);

  // --- PHYSIOLOGY FLOWS: RUNNING O2->HEART->LEGS & DIGESTION ---
  const flowGroup = new THREE.Group();
  flowGroup.visible = false;

  const o2Mat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.48,
    roughness: 0.25,
  });
  const bloodMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.5,
    roughness: 0.28,
  });
  const foodMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.4,
    roughness: 0.3,
  });

  // 1a. Nose -> Trachea -> Pink Lungs
  const airCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-7.15, 6.46, 0.38),
    new THREE.Vector3(-5.8, 6.25, 0.38),
    new THREE.Vector3(-3.8, 5.4, 0.38),
    new THREE.Vector3(-2.02, 5.32, 0.4),
    new THREE.Vector3(-2.02, 4.54, 0.42),
  ]);
  // 1b. Heart -> Front Legs Muscle
  const frontLegBlood = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.02, 4.2, 0.42),
    new THREE.Vector3(-2.02, 3.4, 0.44), // Heart
    new THREE.Vector3(-2.65, 2.35, 0.38),
    new THREE.Vector3(-2.95, 0.95, 0.32),
  ]);
  // 1c. Heart -> Hind Legs Muscle
  const hindLegBlood = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.02, 4.2, 0.42),
    new THREE.Vector3(-2.02, 3.4, 0.44),
    new THREE.Vector3(-0.2, 2.7, 0.38),
    new THREE.Vector3(2.9, 2.55, 0.36),
    new THREE.Vector3(3.45, 0.95, 0.32),
  ]);
  // 2. Mouth -> Stomach -> Intestines
  const foodCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-6.8, 5.95, 0.38),
    new THREE.Vector3(-4.5, 5.45, 0.38),
    new THREE.Vector3(0.4, 5.5, 0.38),
    new THREE.Vector3(1.18, 4.18, 0.4), // Orange Stomach
    new THREE.Vector3(2.35, 4.4, 0.38),
    new THREE.Vector3(3.35, 3.9, 0.38), // Cream Intestines
    new THREE.Vector3(2.6, 3.45, 0.38),
  ]);

  interface FlowOrb {
    mesh: THREE.Mesh;
    type: DogFlowType;
    curve: THREE.CatmullRomCurve3;
    phase: number;
    speed: number;
  }
  const flowOrbs: FlowOrb[] = [];

  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), o2Mat);
    flowGroup.add(m);
    flowOrbs.push({ mesh: m, type: 'running_oxygen', curve: airCurve, phase: i / 8, speed: 0.25 });
  }
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), bloodMat);
    flowGroup.add(m);
    flowOrbs.push({
      mesh: m,
      type: 'running_oxygen',
      curve: frontLegBlood,
      phase: i / 8,
      speed: 0.22,
    });
  }
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), bloodMat);
    flowGroup.add(m);
    flowOrbs.push({
      mesh: m,
      type: 'running_oxygen',
      curve: hindLegBlood,
      phase: i / 10,
      speed: 0.2,
    });
  }
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), foodMat);
    flowGroup.add(m);
    flowOrbs.push({ mesh: m, type: 'digestion', curve: foodCurve, phase: i / 12, speed: 0.16 });
  }
  extrasRoot.add(flowGroup);

  // --- ANIMATION STATE ---
  let targetFlapAmount = 1;
  let currentFlapAmount = 1;
  let activeFlow: DogFlowType | null = null;

  const lungsGroup = organUnits.get('lungs')?.root ?? null;
  const heartGroup = organUnits.get('heart')?.root ?? null;
  const stomachGroup = organUnits.get('stomach')?.root ?? null;

  const applyFlapPose = (amt: number) => {
    bodyFlapPivot.rotation.x = -2.28 * amt;
    bodyFlapPivot.position.z = 0.44 + 0.04 * amt;
  };
  applyFlapPose(currentFlapAmount);

  const moveOrganTo = (unit: DogOrganUnitRig, target: THREE.Vector3, immediate: boolean) => {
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
    setFlapAmount: (amount, immediate = false) => {
      targetFlapAmount = Math.max(0, Math.min(1, amount));
      if (immediate) {
        currentFlapAmount = targetFlapAmount;
        applyFlapPose(currentFlapAmount);
      }
    },
    setAssemblyVisuals: (active, state) => {
      socketPads.forEach((s) => {
        s.group.visible = active;
      });
      if (!active) {
        for (const organ of DOG_INTERNAL_ORGANS) {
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
      for (const organ of DOG_INTERNAL_ORGANS) {
        const unit = organUnits.get(organ.id);
        if (!unit) continue;

        let placedSocket: DogOrganId | null = null;
        for (const sid of Object.keys(state.placed) as DogOrganId[]) {
          if (state.placed[sid] === organ.id) {
            placedSocket = sid;
            break;
          }
        }

        if (placedSocket) {
          const dest = DOG_INTERNAL_ORGANS.find((o) => o.id === placedSocket)!;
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

        const sock = socketPads.get(organ.id);
        if (sock) {
          const status = state.lastValidation?.results[organ.id];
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
    setRegionBadgesVisible: (visible) => {
      regionBadgesGroup.visible = visible;
    },
    update: (dt, elapsed, reducedMotion) => {
      if (reducedMotion) {
        currentFlapAmount = targetFlapAmount;
        applyFlapPose(currentFlapAmount);
      } else {
        const diff = targetFlapAmount - currentFlapAmount;
        if (Math.abs(diff) > 0.002) {
          currentFlapAmount += diff * Math.min(1, dt * 6.5);
          applyFlapPose(currentFlapAmount);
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
        const spd = activeFlow === 'running_oxygen' ? 3.2 : 1.1;
        heartGroup.scale.setScalar(1 + Math.abs(Math.sin(elapsed * spd)) * 0.08);
      }
      if (lungsGroup) {
        const amp = activeFlow === 'running_oxygen' ? 0.065 : 0.015;
        const l = 1 + Math.sin(elapsed * 2.8) * amp;
        lungsGroup.scale.set(l, l, 1);
      }
      if (stomachGroup) {
        if (activeFlow === 'digestion') {
          const sx = 1 + Math.sin(elapsed * 3.8) * 0.06;
          const sy = 1 - Math.sin(elapsed * 3.8) * 0.05;
          stomachGroup.scale.set(sx, sy, 1);
        } else {
          stomachGroup.scale.set(1, 1, 1);
        }
      }

      if (flowGroup.visible && activeFlow) {
        for (const orb of flowOrbs) {
          if (orb.type !== activeFlow) continue;
          const t = (orb.phase + elapsed * orb.speed) % 1;
          orb.curve.getPointAt(t, orb.mesh.position);
          orb.mesh.scale.setScalar(0.8 + Math.sin(t * Math.PI) * 0.36);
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
