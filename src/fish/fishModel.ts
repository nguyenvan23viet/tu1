import * as THREE from 'three';
import {
  FISH_INTERNAL_ORGANS,
  type FishFlowType,
  type FishOrganId,
  type FishPartId,
} from './fishData';
import type { FishAssemblyState, FlapState } from './fishState';
import type { FishTextureBundle } from './fishTextures';

export interface FishOrganUnitRig {
  id: FishOrganId;
  root: THREE.Group;
  currentPos: THREE.Vector3;
  startPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  moveProgress: number;
  isMoving: boolean;
}

export interface FishModelRig {
  exportRoot: THREE.Group;
  extrasRoot: THREE.Group;
  organUnits: Map<FishOrganId, FishOrganUnitRig>;
  setFlaps: (flaps: FlapState, immediate?: boolean) => void;
  setAssemblyVisuals: (active: boolean, state?: FishAssemblyState) => void;
  setPhysiologyFlow: (flow: FishFlowType | null) => void;
  setExternalRegionsVisible: (visible: boolean) => void;
  partObjects: Map<FishPartId, THREE.Object3D[]>;
  update: (dt: number, elapsed: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

function tagFishPart(
  root: THREE.Object3D,
  partId: FishPartId,
  partObjects: Map<FishPartId, THREE.Object3D[]>,
): void {
  const list = partObjects.get(partId) ?? [];
  list.push(root);
  partObjects.set(partId, list);
  root.traverse((obj) => {
    obj.userData.partId = partId;
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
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
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;
  const sx = Math.max(0.0001, maxX - minX);
  const sy = Math.max(0.0001, maxY - minY);
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - minX) / sx, (pos.getY(i) - minY) / sy);
  }
  uv.needsUpdate = true;
}

function createRoundedBoardShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, 0);
  shape.lineTo(hw - r, 0);
  shape.quadraticCurveTo(hw, 0, hw, r);
  shape.lineTo(hw, h - r);
  shape.quadraticCurveTo(hw, h, hw - r, h);
  shape.lineTo(-hw + r, h);
  shape.quadraticCurveTo(-hw, h, -hw, h - r);
  shape.lineTo(-hw, r);
  shape.quadraticCurveTo(-hw, 0, -hw + r, 0);
  shape.closePath();
  return shape;
}

function createCloudBanner(titleTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const buildCloud = (scale = 1): THREE.Shape => {
    const s = new THREE.Shape();
    const rx = 4.65 * scale;
    const ry = 0.85 * scale;
    const lobes = 18;
    const steps = 160;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const amp = 0.16 * scale * Math.abs(Math.sin(a * (lobes / 2)));
      const x = Math.cos(a) * (rx + amp * 1.15);
      const y = Math.sin(a) * (ry + amp * 1.35);
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    s.closePath();
    return s;
  };

  const borderMat = new THREE.MeshStandardMaterial({ color: 0xf6cf28, roughness: 0.78 });
  const borderMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(buildCloud(1.03), { depth: 0.08, bevelEnabled: false }),
    borderMat,
  );
  borderMesh.castShadow = true;
  borderMesh.receiveShadow = true;
  g.add(borderMesh);

  const frontGeo = new THREE.ExtrudeGeometry(buildCloud(0.97), {
    depth: 0.06,
    bevelEnabled: false,
  });
  normalizeUVs(frontGeo, -4.5, 4.5, -1.0, 1.0);
  const frontMat = new THREE.MeshStandardMaterial({ map: titleTex, roughness: 0.8 });
  const frontMesh = new THREE.Mesh(frontGeo, [frontMat, borderMat]);
  frontMesh.position.z = 0.06;
  frontMesh.castShadow = true;
  frontMesh.receiveShadow = true;
  g.add(frontMesh);

  return g;
}

function createSeabedDecor(): THREE.Group {
  const g = new THREE.Group();

  // Wavy tan sand strip across bottom of board
  const sandShape = new THREE.Shape();
  sandShape.moveTo(-7.8, 0.12);
  sandShape.lineTo(7.8, 0.12);
  sandShape.lineTo(7.8, 0.62);
  for (let x = 7.8; x >= -7.8; x -= 0.8) {
    const y = 0.56 + Math.sin(x * 1.1) * 0.14;
    sandShape.lineTo(x, y);
  }
  sandShape.closePath();

  const sandMat = new THREE.MeshStandardMaterial({ color: 0xb6864c, roughness: 0.92 });
  const sand = new THREE.Mesh(
    new THREE.ExtrudeGeometry(sandShape, { depth: 0.05, bevelEnabled: false }),
    sandMat,
  );
  sand.position.z = 0.02;
  sand.receiveShadow = true;
  g.add(sand);

  // Seaweed ribbons & grey pebbles at bottom-left and bottom-right
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8b929a, roughness: 0.9 });
  const lightGreen = new THREE.MeshStandardMaterial({ color: 0x67bd2d, roughness: 0.85 });
  const darkGreen = new THREE.MeshStandardMaterial({ color: 0x26822d, roughness: 0.85 });

  for (const side of [-1, 1]) {
    const baseX = side * 6.55;

    // 3 wavy seaweed blades
    for (let b = 0; b < 3; b++) {
      const bx = baseX + (b - 1) * 0.55;
      const h = 1.45 + (b === 1 ? 0.5 : 0.0);
      const bladeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx, 0.55, 0.05),
        new THREE.Vector3(bx + side * 0.22, 0.55 + h * 0.38, 0.06),
        new THREE.Vector3(bx - side * 0.16, 0.55 + h * 0.72, 0.07),
        new THREE.Vector3(bx + side * 0.12, 0.55 + h, 0.06),
      ]);
      const blade = new THREE.Mesh(
        new THREE.TubeGeometry(bladeCurve, 14, 0.14, 7, false),
        b === 1 ? lightGreen : darkGreen,
      );
      blade.scale.z = 0.28;
      blade.castShadow = true;
      g.add(blade);
    }

    // 2 overlapping grey felt rocks
    for (const [rx, ry, sc] of [
      [baseX - 0.35, 0.44, 0.65],
      [baseX + 0.4, 0.38, 0.52],
    ]) {
      const rock = new THREE.Mesh(new THREE.SphereGeometry(sc, 14, 10), rockMat);
      rock.scale.set(1.25, 0.68, 0.16);
      rock.position.set(rx, ry, 0.08);
      rock.castShadow = true;
      g.add(rock);
    }
  }

  return g;
}

// --- 4 REMOVABLE FELT INTERNAL ORGANS ---
function buildFeltGills(): THREE.Group {
  const g = new THREE.Group();
  const gillColors = [0xc91e26, 0xd9252d, 0xe52d36, 0xd4222a, 0xbf1a22];

  // 5 layered crescent red felt gill arches
  for (let i = 0; i < 5; i++) {
    const xOff = -0.34 + i * 0.18;
    const h = 1.9 - Math.abs(i - 2) * 0.14;
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xOff - 0.18, h * 0.5, 0.02),
      new THREE.Vector3(xOff + 0.22, h * 0.15, 0.05),
      new THREE.Vector3(xOff + 0.24, -h * 0.15, 0.05),
      new THREE.Vector3(xOff - 0.22, -h * 0.5, 0.02),
    ]);
    const mat = new THREE.MeshStandardMaterial({
      color: gillColors[i],
      roughness: 0.86,
    });
    const arch = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 20, 0.125, 10, false), mat);
    arch.scale.z = 0.55;
    arch.position.z = i * 0.014;
    g.add(arch);
  }
  return g;
}

function buildFeltHeart(): THREE.Group {
  const g = new THREE.Group();
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -0.38);
  heartShape.bezierCurveTo(-0.46, -0.1, -0.45, 0.36, -0.18, 0.38);
  heartShape.bezierCurveTo(-0.04, 0.39, 0, 0.24, 0, 0.2);
  heartShape.bezierCurveTo(0, 0.24, 0.04, 0.39, 0.18, 0.38);
  heartShape.bezierCurveTo(0.45, 0.36, 0.46, -0.1, 0, -0.38);

  const geo = new THREE.ExtrudeGeometry(heartShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.07);
  const mat = new THREE.MeshStandardMaterial({ color: 0xe02632, roughness: 0.82 });
  g.add(new THREE.Mesh(geo, mat));
  return g;
}

function buildFeltLiverAndIntestines(): THREE.Group {
  const g = new THREE.Group();

  // Brown felt liver lobe on left side of abdominal cavity
  const liverShape = new THREE.Shape();
  liverShape.moveTo(-2.15, -0.42);
  liverShape.quadraticCurveTo(-2.22, 0.36, -1.35, 0.68);
  liverShape.quadraticCurveTo(-0.42, 0.86, -0.38, 0.46);
  liverShape.quadraticCurveTo(-0.45, 0.1, -1.25, -0.25);
  liverShape.quadraticCurveTo(-1.82, -0.64, -2.15, -0.42);
  liverShape.closePath();

  const liverGeo = new THREE.ExtrudeGeometry(liverShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  liverGeo.translate(0, 0, -0.08);
  const liverMat = new THREE.MeshStandardMaterial({ color: 0x8f4318, roughness: 0.88 });
  const liverMesh = new THREE.Mesh(liverGeo, liverMat);
  liverMesh.position.z = 0.06;
  g.add(liverMesh);

  // Peach-orange stuffed felt coiled intestine winding across cavity
  const intCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.35, -0.18, 0.02),
    new THREE.Vector3(-0.92, -0.58, 0.04),
    new THREE.Vector3(-0.55, -0.05, 0.05),
    new THREE.Vector3(-0.18, -0.52, 0.04),
    new THREE.Vector3(1.62, -0.44, 0.04),
    new THREE.Vector3(1.72, -0.04, 0.06),
    new THREE.Vector3(0.25, 0.04, 0.06),
    new THREE.Vector3(0.22, 0.36, 0.05),
    new THREE.Vector3(1.7, 0.34, 0.05),
    new THREE.Vector3(2.25, 0.04, 0.04),
    new THREE.Vector3(2.95, 0.38, 0.02),
  ]);
  const intMat = new THREE.MeshStandardMaterial({ color: 0xf7ac82, roughness: 0.84 });
  const intMesh = new THREE.Mesh(new THREE.TubeGeometry(intCurve, 96, 0.2, 12, false), intMat);
  intMesh.scale.z = 0.72;
  g.add(intMesh);

  return g;
}

function buildFeltSwimBladder(): THREE.Group {
  const g = new THREE.Group();
  const bladderShape = new THREE.Shape();
  bladderShape.moveTo(-2.35, 0.02); // slender anterior pneumatic duct
  bladderShape.lineTo(-1.75, 0.04);
  bladderShape.quadraticCurveTo(-1.45, 0.42, -0.35, 0.48);
  bladderShape.quadraticCurveTo(0.85, 0.52, 1.75, 0.14);
  bladderShape.lineTo(2.85, 0.03);
  bladderShape.lineTo(2.85, -0.05);
  bladderShape.lineTo(1.75, -0.14);
  bladderShape.quadraticCurveTo(0.85, -0.4, -0.35, -0.38);
  bladderShape.quadraticCurveTo(-1.45, -0.36, -1.75, -0.04);
  bladderShape.lineTo(-2.35, -0.02);
  bladderShape.closePath();

  const geo = new THREE.ExtrudeGeometry(bladderShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.08);
  const mat = new THREE.MeshStandardMaterial({ color: 0xf8e8c8, roughness: 0.8 });
  g.add(new THREE.Mesh(geo, mat));

  const stitchPts = bladderShape.getSpacedPoints(48).map((p) => new THREE.Vector3(p.x, p.y, 0.095));
  const stitchMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stitchPts, true), 64, 0.032, 6, true),
    new THREE.MeshStandardMaterial({ color: 0xc2a16b, roughness: 0.85 }),
  );
  g.add(stitchMesh);
  return g;
}

export function buildFishModel(textures: FishTextureBundle): FishModelRig {
  const exportRoot = new THREE.Group();
  const extrasRoot = new THREE.Group();
  const partObjects = new Map<FishPartId, THREE.Object3D[]>();
  const organUnits = new Map<FishOrganId, FishOrganUnitRig>();

  // --- Wooden Desk (y = 0) ---
  const deskGeo = new THREE.PlaneGeometry(52, 36);
  deskGeo.rotateX(-Math.PI / 2);
  const desk = new THREE.Mesh(
    deskGeo,
    new THREE.MeshStandardMaterial({ map: textures.woodDesk, roughness: 0.84 }),
  );
  desk.position.set(0, 0, 2.0);
  desk.receiveShadow = true;
  exportRoot.add(desk);

  // --- Sky-Blue Felt Board (16.2 × 10.6 × 0.34) with Cobalt Piping & Rear Easel ---
  const boardShape = createRoundedBoardShape(16.2, 10.6, 0.55);
  const boardGeo = new THREE.ExtrudeGeometry(boardShape, { depth: 0.34, bevelEnabled: false });
  boardGeo.translate(0, 0, -0.34);
  normalizeUVs(boardGeo, -8.1, 8.1, 0, 10.6);

  const skyFeltMat = new THREE.MeshStandardMaterial({
    map: textures.feltSkyBoard,
    bumpMap: textures.feltBump,
    bumpScale: 0.015,
    roughness: 0.9,
  });
  const cobaltMat = new THREE.MeshStandardMaterial({ color: 0x1567c0, roughness: 0.82 });
  const board = new THREE.Mesh(boardGeo, [skyFeltMat, cobaltMat]);
  board.castShadow = true;
  board.receiveShadow = true;
  exportRoot.add(board);

  // Cobalt stitched piping perimeter around board
  const rimPts = boardShape.getSpacedPoints(80).map((p) => new THREE.Vector3(p.x, p.y, -0.02));
  const piping = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 96, 0.11, 8, true),
    cobaltMat,
  );
  piping.castShadow = true;
  exportRoot.add(piping);

  // Rear cardboard easel prop
  const easel = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 7.2, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xb78a58, roughness: 0.9 }),
  );
  easel.position.set(0, 3.45, -1.55);
  easel.rotation.x = 0.36;
  easel.castShadow = true;
  easel.receiveShadow = true;
  exportRoot.add(easel);

  // Seabed + rocks + seaweed & Cloud title banner
  exportRoot.add(createSeabedDecor());
  const cloudBanner = createCloudBanner(textures.cloudTitle);
  cloudBanner.position.set(0, 9.68, 0.05);
  exportRoot.add(cloudBanner);

  // --- FISH BASE SILHOUETTE & OUTER PARTS (Facing LEFT -X) ---
  const lightBlueFelt = new THREE.MeshStandardMaterial({
    color: 0x9bd2f4,
    bumpMap: textures.feltBump,
    bumpScale: 0.015,
    roughness: 0.88,
  });
  const creamCavityMat = new THREE.MeshStandardMaterial({
    color: 0xeee0cc,
    bumpMap: textures.feltBump,
    bumpScale: 0.014,
    roughness: 0.9,
  });
  const finMat = new THREE.MeshStandardMaterial({
    map: textures.finCobaltTexture,
    bumpMap: textures.feltBump,
    bumpScale: 0.016,
    roughness: 0.85,
  });
  const scalesMat = new THREE.MeshStandardMaterial({
    map: textures.scalesTexture,
    bumpMap: textures.feltBump,
    bumpScale: 0.02,
    roughness: 0.86,
  });

  // Outer Fish Body Contour Outline + Cream Recessed Cavity
  const fishOuterShape = new THREE.Shape();
  fishOuterShape.moveTo(-4.4, 6.2);
  fishOuterShape.quadraticCurveTo(-1.0, 7.35, 3.8, 5.7);
  fishOuterShape.lineTo(4.7, 5.25);
  fishOuterShape.lineTo(4.7, 3.55);
  fishOuterShape.lineTo(3.8, 2.9);
  fishOuterShape.quadraticCurveTo(-1.0, 1.55, -4.4, 2.75);
  fishOuterShape.closePath();

  const outerRimGeo = new THREE.ExtrudeGeometry(fishOuterShape, {
    depth: 0.08,
    bevelEnabled: false,
  });
  const outerRim = new THREE.Mesh(outerRimGeo, lightBlueFelt);
  outerRim.position.z = 0.02;
  outerRim.castShadow = true;
  outerRim.receiveShadow = true;
  exportRoot.add(outerRim);

  // Cream internal abdominal cavity pad
  const cavityShape = new THREE.Shape();
  cavityShape.moveTo(-4.1, 5.95);
  cavityShape.quadraticCurveTo(-1.0, 6.8, 3.65, 5.45);
  cavityShape.lineTo(3.75, 3.15);
  cavityShape.quadraticCurveTo(-1.0, 1.95, -4.1, 2.95);
  cavityShape.closePath();
  const cavity = new THREE.Mesh(
    new THREE.ExtrudeGeometry(cavityShape, { depth: 0.05, bevelEnabled: false }),
    creamCavityMat,
  );
  cavity.position.z = 0.065;
  cavity.receiveShadow = true;
  exportRoot.add(cavity);

  // Tail peduncle scales patch (x = +3.7..+4.85)
  const peduncleShape = new THREE.Shape();
  peduncleShape.moveTo(3.65, 5.65);
  peduncleShape.lineTo(4.85, 5.28);
  peduncleShape.lineTo(4.85, 3.55);
  peduncleShape.lineTo(3.75, 3.05);
  peduncleShape.closePath();
  const pedGeo = new THREE.ExtrudeGeometry(peduncleShape, { depth: 0.1, bevelEnabled: false });
  normalizeUVs(pedGeo, 3.5, 5.0, 2.8, 5.8);
  const peduncle = new THREE.Mesh(pedGeo, scalesMat);
  peduncle.position.z = 0.07;
  exportRoot.add(peduncle);
  tagFishPart(peduncle, 'scales', partObjects);

  // --- PART 1: MẮT VÀ MIỆNG (Head, Eye, Pink Lips & Mouth) ---
  const headGroup = new THREE.Group();

  // Upper cobalt head
  const upperHeadShape = new THREE.Shape();
  upperHeadShape.moveTo(-7.2, 4.75);
  upperHeadShape.quadraticCurveTo(-6.2, 6.15, -4.3, 6.35);
  upperHeadShape.lineTo(-4.15, 4.15);
  upperHeadShape.lineTo(-6.25, 4.3);
  upperHeadShape.closePath();
  const upperHead = new THREE.Mesh(
    new THREE.ExtrudeGeometry(upperHeadShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.02,
    }),
    cobaltMat,
  );
  upperHead.position.z = 0.04;
  headGroup.add(upperHead);

  // Lower pale-blue jaw/chin
  const lowerHeadShape = new THREE.Shape();
  lowerHeadShape.moveTo(-7.1, 4.05);
  lowerHeadShape.lineTo(-6.25, 4.3);
  lowerHeadShape.lineTo(-4.15, 4.15);
  lowerHeadShape.lineTo(-4.35, 2.7);
  lowerHeadShape.quadraticCurveTo(-6.1, 2.95, -7.1, 4.05);
  lowerHeadShape.closePath();
  const lowerHead = new THREE.Mesh(
    new THREE.ExtrudeGeometry(lowerHeadShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.02,
    }),
    lightBlueFelt,
  );
  lowerHead.position.z = 0.04;
  headGroup.add(lowerHead);

  // Stitched white/black Eye
  const eyeWhite = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.08, 22),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }),
  );
  eyeWhite.rotation.x = Math.PI / 2;
  eyeWhite.position.set(-5.78, 5.18, 0.18);
  headGroup.add(eyeWhite);

  const eyePupil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.06, 18),
    new THREE.MeshStandardMaterial({ color: 0x151922, roughness: 0.35 }),
  );
  eyePupil.rotation.x = Math.PI / 2;
  eyePupil.position.set(-5.8, 5.18, 0.22);
  headGroup.add(eyePupil);

  const eyeGlint = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  eyeGlint.position.set(-5.9, 5.28, 0.25);
  headGroup.add(eyeGlint);

  // Open stitched pink Lips & coral Mouth interior
  const mouthCavityShape = new THREE.Shape();
  mouthCavityShape.moveTo(-7.22, 4.65);
  mouthCavityShape.lineTo(-6.05, 4.38);
  mouthCavityShape.lineTo(-7.15, 4.05);
  mouthCavityShape.closePath();
  const mouthCavity = new THREE.Mesh(
    new THREE.ExtrudeGeometry(mouthCavityShape, { depth: 0.06, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: 0xd9485a, roughness: 0.85 }),
  );
  mouthCavity.position.z = 0.15;
  headGroup.add(mouthCavity);

  const lipMat = new THREE.MeshStandardMaterial({ color: 0xf48fb0, roughness: 0.8 });
  const upperLip = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.LineCurve3(new THREE.Vector3(-7.26, 4.72, 0.2), new THREE.Vector3(-6.02, 4.4, 0.2)),
      8,
      0.09,
      8,
      false,
    ),
    lipMat,
  );
  headGroup.add(upperLip);
  const lowerLip = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.LineCurve3(new THREE.Vector3(-7.18, 4.0, 0.2), new THREE.Vector3(-6.02, 4.36, 0.2)),
      8,
      0.09,
      8,
      false,
    ),
    lipMat,
  );
  headGroup.add(lowerLip);

  tagFishPart(headGroup, 'eye_mouth', partObjects);
  exportRoot.add(headGroup);

  // --- PART 3: VÂY VÀ ĐUÔI (Dorsal, Pectoral, Pelvic, Forked Caudal Tail) ---
  const finsGroup = new THREE.Group();

  const makeFinMesh = (
    pts: [number, number][],
    uvBounds: [number, number, number, number],
    zPos: number,
  ): THREE.Mesh => {
    const s = new THREE.Shape();
    s.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
    });
    normalizeUVs(geo, uvBounds[0], uvBounds[1], uvBounds[2], uvBounds[3]);
    const m = new THREE.Mesh(geo, finMat);
    m.position.z = zPos;
    return m;
  };

  // Dorsal Fin
  finsGroup.add(
    makeFinMesh(
      [
        [-2.0, 6.72],
        [-0.3, 7.82],
        [1.45, 7.65],
        [1.95, 6.5],
        [-0.2, 6.65],
      ],
      [-2.1, 2.0, 6.4, 7.9],
      0.05,
    ),
  );

  // Pectoral Fin (below gill flap)
  finsGroup.add(
    makeFinMesh(
      [
        [-4.45, 3.05],
        [-4.1, 1.35],
        [-2.95, 1.1],
        [-2.92, 2.25],
      ],
      [-4.6, -2.8, 1.0, 3.1],
      0.24,
    ),
  );

  // Pelvic / Anal Fin
  finsGroup.add(
    makeFinMesh(
      [
        [0.65, 2.45],
        [1.75, 1.65],
        [3.15, 1.7],
        [2.95, 2.68],
      ],
      [0.6, 3.2, 1.6, 2.7],
      0.05,
    ),
  );

  // Forked Caudal Tail Fin
  finsGroup.add(
    makeFinMesh(
      [
        [4.65, 5.1],
        [7.45, 7.15],
        [7.75, 6.75],
        [6.35, 4.45],
        [7.85, 2.45],
        [7.4, 2.05],
        [4.65, 3.65],
      ],
      [4.6, 7.9, 2.0, 7.2],
      0.05,
    ),
  );

  tagFishPart(finsGroup, 'fins_tail', partObjects);
  exportRoot.add(finsGroup);

  // --- PART 2: VẢY & TWO HINGED FLAPS (Nắp mang + Nắp thân phủ vảy) ---
  // Fixed upper scaled dorsal mantle under dorsal fin
  const upperMantleShape = new THREE.Shape();
  upperMantleShape.moveTo(-4.35, 6.18);
  upperMantleShape.quadraticCurveTo(-0.5, 7.15, 3.9, 5.65);
  upperMantleShape.lineTo(3.75, 5.38);
  upperMantleShape.quadraticCurveTo(-0.5, 6.45, -4.15, 5.65);
  upperMantleShape.closePath();
  const upperMantleGeo = new THREE.ExtrudeGeometry(upperMantleShape, {
    depth: 0.1,
    bevelEnabled: false,
  });
  normalizeUVs(upperMantleGeo, -4.4, 4.0, 5.2, 7.2);
  const upperMantle = new THREE.Mesh(upperMantleGeo, scalesMat);
  upperMantle.position.z = 0.14;
  exportRoot.add(upperMantle);
  tagFishPart(upperMantle, 'scales', partObjects);

  // Hinged Scaled Body Flap ("Nắp thân phủ vảy", 2-segment soft-felt curl so clasp tabs match photo!)
  const bodyFlapUpperPivot = new THREE.Group();
  bodyFlapUpperPivot.position.set(0, 5.82, 0.28);

  const upperFlapShape = new THREE.Shape();
  upperFlapShape.moveTo(-4.2, 0.05);
  upperFlapShape.quadraticCurveTo(0, 0.45, 3.85, -0.25);
  upperFlapShape.lineTo(3.92, -1.75);
  upperFlapShape.lineTo(-4.2, -1.75);
  upperFlapShape.closePath();
  const upperFlapGeo = new THREE.ExtrudeGeometry(upperFlapShape, {
    depth: 0.09,
    bevelEnabled: false,
  });
  normalizeUVs(upperFlapGeo, -4.3, 4.0, -3.6, 0.5);
  const upperFlapMesh = new THREE.Mesh(upperFlapGeo, scalesMat);
  bodyFlapUpperPivot.add(upperFlapMesh);

  const bodyFlapLowerPivot = new THREE.Group();
  bodyFlapLowerPivot.position.set(0, -1.72, 0.02);

  const lowerFlapShape = new THREE.Shape();
  lowerFlapShape.moveTo(-4.2, 0.02);
  lowerFlapShape.lineTo(3.92, 0.02);
  lowerFlapShape.lineTo(3.85, -1.52);
  lowerFlapShape.quadraticCurveTo(-0.2, -2.44, -4.18, -1.48);
  lowerFlapShape.closePath();
  const lowerFlapGeo = new THREE.ExtrudeGeometry(lowerFlapShape, {
    depth: 0.09,
    bevelEnabled: false,
  });
  normalizeUVs(lowerFlapGeo, -4.3, 4.0, -2.2, 1.8);
  const lowerFlapMesh = new THREE.Mesh(lowerFlapGeo, scalesMat);
  bodyFlapLowerPivot.add(lowerFlapMesh);

  // Two tan felt + brass snap-button clasp tabs on lower edge of scaled body flap (matching photo!)
  const tabMat = new THREE.MeshStandardMaterial({ color: 0xe6d3a7, roughness: 0.8 });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a438,
    roughness: 0.3,
    metalness: 0.7,
  });
  for (const tx of [-2.85, 2.35]) {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.14), tabMat);
    tab.position.set(tx, -1.78, 0.05);
    bodyFlapLowerPivot.add(tab);

    const snap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.18, 12), brassMat);
    snap.rotation.x = Math.PI / 2;
    snap.position.set(tx, -1.78, 0.08);
    bodyFlapLowerPivot.add(snap);
  }

  bodyFlapUpperPivot.add(bodyFlapLowerPivot);
  tagFishPart(bodyFlapUpperPivot, 'scales', partObjects);
  bodyFlapUpperPivot.traverse((obj) => {
    obj.userData.flapType = 'body';
  });
  exportRoot.add(bodyFlapUpperPivot);

  // Hinged Gill Cover ("Nắp mang", hinged along front vertical edge near eye x = -4.85)
  const gillFlapPivot = new THREE.Group();
  gillFlapPivot.position.set(-4.85, 4.38, 0.28);

  const gillCoverShape = new THREE.Shape();
  gillCoverShape.moveTo(0.0, 1.55);
  gillCoverShape.quadraticCurveTo(1.55, 0.95, 1.62, -0.08);
  gillCoverShape.quadraticCurveTo(1.45, -1.18, 0.0, -1.55);
  gillCoverShape.quadraticCurveTo(0.55, 0.0, 0.0, 1.55);
  gillCoverShape.closePath();

  const gillCoverMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(gillCoverShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
    }),
    lightBlueFelt,
  );
  gillFlapPivot.add(gillCoverMesh);
  gillFlapPivot.traverse((obj) => {
    obj.userData.flapType = 'gill';
    obj.userData.partId = 'eye_mouth';
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  exportRoot.add(gillFlapPivot);

  // --- 4 REMOVABLE VELCRO-BACKED INTERNAL ORGANS ---
  const velcroMat = new THREE.MeshStandardMaterial({
    map: textures.velcroTexture,
    roughness: 0.92,
  });
  const socketPads = new Map<
    FishOrganId,
    { group: THREE.Group; ringMat: THREE.MeshBasicMaterial }
  >();

  let gillsGroupRef: THREE.Group | null = null;
  let heartGroupRef: THREE.Group | null = null;
  let bladderGroupRef: THREE.Group | null = null;

  for (const organ of FISH_INTERNAL_ORGANS) {
    const unitGroup = new THREE.Group();
    let organMesh: THREE.Group;

    switch (organ.id) {
      case 'gills':
        organMesh = buildFeltGills();
        gillsGroupRef = organMesh;
        break;
      case 'heart':
        organMesh = buildFeltHeart();
        heartGroupRef = organMesh;
        break;
      case 'liver_intestines':
        organMesh = buildFeltLiverAndIntestines();
        break;
      case 'swim_bladder':
        organMesh = buildFeltSwimBladder();
        bladderGroupRef = organMesh;
        break;
    }

    // Physical dark circular Velcro patch on rear (-Z)
    const vPatch = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 16), velcroMat);
    vPatch.rotation.x = Math.PI / 2;
    vPatch.position.z = -0.1;
    unitGroup.add(vPatch);

    unitGroup.add(organMesh);
    tagFishPart(unitGroup, organ.id, partObjects);

    const pos = new THREE.Vector3(organ.targetPos.x, organ.targetPos.y, organ.targetPos.z);
    unitGroup.position.copy(pos);
    exportRoot.add(unitGroup);

    organUnits.set(organ.id, {
      id: organ.id,
      root: unitGroup,
      currentPos: pos.clone(),
      startPos: pos.clone(),
      targetPos: pos.clone(),
      moveProgress: 1,
      isMoving: false,
    });

    // Cavity Velcro socket for Tháo – Lắp mode
    const socketGroup = new THREE.Group();
    socketGroup.position.set(organ.targetPos.x, organ.targetPos.y, organ.targetPos.z - 0.04);

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 20), velcroMat);
    pad.rotation.x = Math.PI / 2;
    pad.userData.fishSocketId = organ.id;
    socketGroup.add(pad);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.57, 26), ringMat);
    ring.position.z = 0.04;
    ring.userData.fishSocketId = organ.id;
    socketGroup.add(ring);

    socketGroup.visible = false;
    extrasRoot.add(socketGroup);
    socketPads.set(organ.id, { group: socketGroup, ringMat });
  }

  // --- 3 External Region Badges ("Phần đầu", "Phần thân", "Phần đuôi") when flaps closed ---
  const regionsGroup = new THREE.Group();
  const regionConfigs: { key: 'head' | 'body' | 'tail'; x: number; y: number }[] = [
    { key: 'head', x: -5.45, y: 7.1 },
    { key: 'body', x: 0.1, y: 4.55 },
    { key: 'tail', x: 5.95, y: 7.4 },
  ];
  for (const cfg of regionConfigs) {
    const tex = textures.regionLabels.get(cfg.key)!;
    const badge = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 0.74),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true }),
    );
    badge.position.set(cfg.x, cfg.y, 0.65);
    regionsGroup.add(badge);
  }
  regionsGroup.visible = false;
  extrasRoot.add(regionsGroup);

  // --- Physiological Flow Animations ("respiration", "buoyancy", "digestion", "swimming") ---
  const flowGroup = new THREE.Group();
  flowGroup.visible = false;
  extrasRoot.add(flowGroup);

  interface FlowOrb {
    mesh: THREE.Mesh;
    curve: THREE.CatmullRomCurve3;
    phase: number;
    speed: number;
    type: FishFlowType;
  }
  const flowOrbs: FlowOrb[] = [];

  const addFlowOrbs = (
    curve: THREE.CatmullRomCurve3,
    count: number,
    color: number,
    speed: number,
    type: FishFlowType,
    radius = 0.14,
  ) => {
    const geo = new THREE.SphereGeometry(radius, 12, 10);
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      flowGroup.add(mesh);
      flowOrbs.push({ mesh, curve, phase: i / count, speed, type });
    }
  };

  // Water & O2 entering mouth -> flowing across red gills -> exiting gill opening
  const respCurve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-7.75, 4.4, 0.45),
    new THREE.Vector3(-6.2, 4.38, 0.45),
    new THREE.Vector3(-4.5, 4.55, 0.42),
    new THREE.Vector3(-3.3, 4.95, 0.42),
    new THREE.Vector3(-2.45, 5.2, 0.55),
  ]);
  const respCurve2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-7.75, 4.25, 0.45),
    new THREE.Vector3(-6.1, 4.2, 0.45),
    new THREE.Vector3(-4.5, 4.1, 0.42),
    new THREE.Vector3(-3.3, 3.8, 0.42),
    new THREE.Vector3(-2.45, 3.55, 0.55),
  ]);
  addFlowOrbs(respCurve1, 5, 0x0ea5e9, 0.55, 'respiration', 0.14);
  addFlowOrbs(respCurve2, 5, 0x38bdf8, 0.52, 'respiration', 0.12);

  // Digestion flow through liver & coiled intestine
  const digestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-6.8, 4.35, 0.42),
    new THREE.Vector3(-3.5, 4.2, 0.42),
    new THREE.Vector3(-0.7, 3.45, 0.42),
    new THREE.Vector3(0.4, 3.1, 0.42),
    new THREE.Vector3(1.8, 3.5, 0.42),
    new THREE.Vector3(3.4, 3.7, 0.42),
  ]);
  addFlowOrbs(digestCurve, 6, 0xf59e0b, 0.4, 'digestion', 0.14);

  // Buoyancy air bubbles inside swim bladder
  const buoyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.3, 5.18, 0.42),
    new THREE.Vector3(0.2, 5.24, 0.45),
    new THREE.Vector3(1.8, 5.18, 0.42),
  ]);
  addFlowOrbs(buoyCurve, 4, 0x7dd3fc, 0.45, 'buoyancy', 0.13);

  // Swimming propulsion shimmer along tail
  const swimCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(3.8, 4.4, 0.35),
    new THREE.Vector3(6.8, 5.8, 0.45),
    new THREE.Vector3(7.2, 4.4, 0.45),
    new THREE.Vector3(6.8, 2.8, 0.45),
  ]);
  addFlowOrbs(swimCurve, 5, 0x38bdf8, 0.6, 'swimming', 0.14);

  // Flap animation interpolation targets (default: both open matching reference photo)
  let targetBodyOpen = 1;
  let currentBodyOpen = 1;
  let targetGillOpen = 1;
  let currentGillOpen = 1;
  let activeFlow: FishFlowType | null = null;

  const applyFlapPose = (bodyAmt: number, gillAmt: number) => {
    // Closed: flat hanging scaled flap cleanly clearing cavity organs (z = 0.37)
    // Open: lifts forward & up above the dorsal cavity so all 4 organs + swim bladder are clear
    bodyFlapUpperPivot.rotation.x = -2.28 * bodyAmt;
    bodyFlapLowerPivot.rotation.x = 0.95 * bodyAmt;
    bodyFlapUpperPivot.position.z = 0.37 + bodyAmt * 0.05;

    // Gill cover hinges along its front vertical edge near eye (-4.85)
    gillFlapPivot.rotation.y = -1.62 * gillAmt;
  };
  applyFlapPose(currentBodyOpen, currentGillOpen);

  const moveOrganTo = (unit: FishOrganUnitRig, target: THREE.Vector3, immediate: boolean) => {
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
    setFlaps: (flaps, immediate = false) => {
      targetBodyOpen = flaps.bodyOpen ? 1 : 0;
      targetGillOpen = flaps.gillOpen ? 1 : 0;
      if (immediate) {
        currentBodyOpen = targetBodyOpen;
        currentGillOpen = targetGillOpen;
        applyFlapPose(currentBodyOpen, currentGillOpen);
      }
    },
    setAssemblyVisuals: (active, state) => {
      socketPads.forEach((s) => {
        s.group.visible = active;
      });
      if (!active) {
        for (const organ of FISH_INTERNAL_ORGANS) {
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
      for (const organ of FISH_INTERNAL_ORGANS) {
        const unit = organUnits.get(organ.id);
        if (!unit) continue;

        let placedSocket: FishOrganId | null = null;
        for (const sid of Object.keys(state.placed) as FishOrganId[]) {
          if (state.placed[sid] === organ.id) {
            placedSocket = sid;
            break;
          }
        }

        if (placedSocket) {
          const dest = FISH_INTERNAL_ORGANS.find((o) => o.id === placedSocket)!;
          moveOrganTo(
            unit,
            new THREE.Vector3(dest.targetPos.x, dest.targetPos.y, dest.targetPos.z + 0.08),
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
            sock.ringMat.opacity = 0.85;
          } else {
            sock.ringMat.color.setHex(0x2563eb);
            sock.ringMat.opacity = 0.65;
          }
        }
      }
    },
    setPhysiologyFlow: (flow) => {
      activeFlow = flow;
      flowGroup.visible = flow !== null;
      for (const orb of flowOrbs) {
        orb.mesh.visible = flow !== null && orb.type === flow;
      }
    },
    setExternalRegionsVisible: (visible) => {
      regionsGroup.visible = visible;
    },
    update: (dt, elapsed, reducedMotion) => {
      if (reducedMotion) {
        currentBodyOpen = targetBodyOpen;
        currentGillOpen = targetGillOpen;
        applyFlapPose(currentBodyOpen, currentGillOpen);
      } else {
        const diffB = targetBodyOpen - currentBodyOpen;
        const diffG = targetGillOpen - currentGillOpen;
        if (Math.abs(diffB) > 0.002 || Math.abs(diffG) > 0.002) {
          currentBodyOpen += diffB * Math.min(1, dt * 7);
          currentGillOpen += diffG * Math.min(1, dt * 7);
          applyFlapPose(currentBodyOpen, currentGillOpen);
        }
      }

      // Arc fly-in for Tháo – Lắp organs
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

      // Living physiological animations when active
      if (heartGroupRef) {
        const beatSpeed = activeFlow === 'respiration' ? 2.6 : 1.1;
        const s = 1 + Math.abs(Math.sin(elapsed * beatSpeed)) * 0.07;
        heartGroupRef.scale.setScalar(s);
      }
      if (gillsGroupRef && activeFlow === 'respiration') {
        gillsGroupRef.scale.x = 1 + Math.sin(elapsed * 4.2) * 0.04;
      } else if (gillsGroupRef) {
        gillsGroupRef.scale.x = 1;
      }
      if (bladderGroupRef && activeFlow === 'buoyancy') {
        const b = 1 + Math.sin(elapsed * 3.0) * 0.06;
        bladderGroupRef.scale.set(1, b, b);
      } else if (bladderGroupRef) {
        bladderGroupRef.scale.set(1, 1, 1);
      }

      if (flowGroup.visible && activeFlow) {
        for (const orb of flowOrbs) {
          if (orb.type !== activeFlow) continue;
          const t = (orb.phase + elapsed * orb.speed) % 1;
          orb.curve.getPointAt(t, orb.mesh.position);
          orb.mesh.scale.setScalar(0.78 + Math.sin(t * Math.PI) * 0.38);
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
