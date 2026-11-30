import * as THREE from 'three';
import type { DigestiveOrganId, DigestivePathwayId } from './digestiveData';
import type { DigestiveTextureBundle } from './digestiveTextures';
import { STAGE_BANDS } from './journeyState';

export interface DigestiveModelRig {
  exportRoot: THREE.Group;
  extrasRoot: THREE.Group;
  organMeshes: Map<DigestiveOrganId, THREE.Object3D[]>;
  updatePeristalsis: (bolusT: number, squeezePulse: number) => void;
  updateStomachChurn: (churnPulse: number, elapsed: number) => void;
  updateMouthChew: (chewPulse: number, elapsed: number) => void;
  setFoodProgress: (progress01: number, visible: boolean) => void;
  setArrowsVisible: (visible: boolean) => void;
  updateParticles: (
    dt: number,
    progress01: number,
    active: boolean,
    reducedMotion: boolean,
  ) => void;
  dispose: () => void;
}

function tagOrgan(
  obj: THREE.Object3D,
  organId: DigestiveOrganId,
  organMeshes: Map<DigestiveOrganId, THREE.Object3D[]>,
): void {
  const list = organMeshes.get(organId) ?? [];
  list.push(obj);
  organMeshes.set(organId, list);
  obj.traverse((child) => {
    child.userData.organId = organId;
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function normalizePlanarXYUVs(
  geometry: THREE.BufferGeometry,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): void {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  if (!pos || !uv) return;
  const spanX = Math.max(0.0001, maxX - minX);
  const spanY = Math.max(0.0001, maxY - minY);
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - minX) / spanX, (pos.getY(i) - minY) / spanY);
  }
  uv.needsUpdate = true;
}

/**
 * Builds the scalloped cloud banner plaque ("HỆ TIÊU HÓA") matching the photo.
 */
function createCloudBanner(titleTexture: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();

  const buildCloudShape = (scale = 1): THREE.Shape => {
    const shape = new THREE.Shape();
    const rx = 3.35 * scale;
    const ry = 0.78 * scale;
    const lobes = 14;
    const pts: THREE.Vector2[] = [];
    const steps = 140;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const lobeAmp = 0.14 * scale * Math.abs(Math.sin(a * (lobes / 2)));
      const x = Math.cos(a) * (rx + lobeAmp * 1.1);
      const y = Math.sin(a) * (ry + lobeAmp * 1.45);
      pts.push(new THREE.Vector2(x, y));
    }
    shape.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      shape.lineTo(pts[i].x, pts[i].y);
    }
    shape.closePath();
    return shape;
  };

  // Yellow scalloped backing border
  const borderGeo = new THREE.ExtrudeGeometry(buildCloudShape(1.04), {
    depth: 0.08,
    bevelEnabled: false,
  });
  const borderMat = new THREE.MeshStandardMaterial({
    color: 0xf4c41f,
    roughness: 0.72,
  });
  const borderMesh = new THREE.Mesh(borderGeo, borderMat);
  borderMesh.castShadow = true;
  borderMesh.receiveShadow = true;
  group.add(borderMesh);

  // Cream front face with crisp crimson-maroon text
  const frontGeo = new THREE.ExtrudeGeometry(buildCloudShape(0.97), {
    depth: 0.06,
    bevelEnabled: false,
  });
  normalizePlanarXYUVs(frontGeo, -3.2, 3.2, -0.95, 0.95);
  const frontMat = new THREE.MeshStandardMaterial({
    map: titleTexture,
    roughness: 0.75,
  });
  const frontMesh = new THREE.Mesh(frontGeo, [frontMat, borderMat]);
  frontMesh.position.z = 0.06;
  frontMesh.castShadow = true;
  frontMesh.receiveShadow = true;
  group.add(frontMesh);

  return group;
}

/**
 * Symmetric human head-and-torso craft silhouette + dark brown outline matching the photo.
 */
function createHumanSilhouette(): THREE.Group {
  const group = new THREE.Group();

  // Smooth rounded crown points generated via circular arc
  const headCenterY = 11.78;
  const headRx = 1.42;
  const headRy = 1.42;
  const crownPts: [number, number][] = [];
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * (Math.PI * 0.55); // from side temple (0) to top crown (PI/2)
    crownPts.push([Math.cos(a) * headRx, headCenterY + Math.sin(a) * headRy]);
  }

  // Build full clean closed silhouette trace (right half from bottom-right up to crown, then mirror)
  const pts: [number, number][] = [
    [3.02, 0.0],
    [3.12, 2.5],
    [3.12, 6.2],
    // Inner gap up into armpit, then outer arm downward
    [3.18, 7.6],
    [3.24, 5.4],
    [3.3, 2.75],
    // Hand with thumb on inside
    [3.12, 2.1],
    [3.38, 1.52],
    [3.68, 1.48],
    [3.92, 1.85],
    [4.12, 2.65],
    // Outer arm rising to rounded shoulder
    [4.28, 5.8],
    [4.24, 7.9],
    [4.05, 8.75],
    [3.62, 9.35],
    [2.82, 9.75],
    [1.45, 10.05],
    [0.95, 10.22],
    [0.92, 10.52],
    // Smooth jaw & rounded ear
    [1.15, 10.82],
    [1.36, 11.15],
    [1.58, 11.24],
    [1.64, 11.55],
    [1.56, 11.82],
    ...crownPts,
    [0.0, headCenterY + headRy],
  ];

  const fullPts: [number, number][] = [...pts];
  for (let i = pts.length - 2; i >= 0; i--) {
    fullPts.push([-pts[i][0], pts[i][1]]);
  }

  const shape = new THREE.Shape();
  shape.moveTo(fullPts[0][0], fullPts[0][1]);
  for (let i = 1; i < fullPts.length; i++) {
    shape.lineTo(fullPts[i][0], fullPts[i][1]);
  }
  shape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.045,
    bevelEnabled: false,
    curveSegments: 10,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xeedbc2,
    roughness: 0.88,
    metalness: 0.0,
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, skinMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // Dark brown hand-drawn marker outline along silhouette perimeter + inner arm crease lines
  const outlineMat = new THREE.LineBasicMaterial({ color: 0x5c3f27 });
  const borderPts = fullPts.map(([x, y]) => new THREE.Vector3(x, y, 0.05));
  borderPts.push(borderPts[0].clone());
  const borderLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(borderPts),
    outlineMat,
  );
  group.add(borderLine);

  // Inner arm-to-torso contour creases on both sides matching photo
  for (const side of [-1, 1]) {
    const armLinePts = [
      new THREE.Vector3(side * 3.12, 0.0, 0.052),
      new THREE.Vector3(side * 3.14, 3.2, 0.052),
      new THREE.Vector3(side * 3.18, 6.2, 0.052),
      new THREE.Vector3(side * 3.2, 7.65, 0.052),
    ];
    const armLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(armLinePts),
      outlineMat,
    );
    group.add(armLine);
  }

  return group;
}

/**
 * Creates a custom variable-radius corrugated accordion yellow hose for the large intestine.
 */
function createAccordionHoseMesh(
  curve: THREE.CatmullRomCurve3,
  baseRadius: number,
  ridgeAmp: number,
  ridgeCount: number,
  tubularSegments: number,
  radialSegments: number,
  material: THREE.Material,
): THREE.Mesh {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const points = curve.getSpacedPoints(tubularSegments);

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const pleat = Math.sin(t * Math.PI * 2 * ridgeCount);
    const r = baseRadius + pleat * ridgeAmp;
    const center = points[i];
    const n = frames.normals[i];
    const b = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const cos = -Math.cos(v);
      const sin = Math.sin(v);
      const nx = cos * n.x + sin * b.x;
      const ny = cos * n.y + sin * b.y;
      const nz = cos * n.z + sin * b.z;

      positions.push(center.x + r * nx, center.y + r * ny, center.z + r * nz);
      normals.push(nx, ny, nz);
      uvs.push(t, j / radialSegments);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  return new THREE.Mesh(geo, material);
}

interface DeformableTube {
  mesh: THREE.Mesh;
  update: (bolusT: number, squeezePulse: number) => void;
}

/**
 * Creates a deformable knitted-fabric esophagus tube whose vertices pinch behind
 * the food bolus and bulge around it in real time during peristalsis.
 */
function createDeformableEsophagus(
  curve: THREE.CatmullRomCurve3,
  baseRadius: number,
  material: THREE.Material,
): DeformableTube {
  const tubularSegments = 48;
  const radialSegments = 16;
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const points = curve.getSpacedPoints(tubularSegments);

  const positions = new Float32Array((tubularSegments + 1) * (radialSegments + 1) * 3);
  const normals = new Float32Array(positions.length);
  const uvs = new Float32Array((tubularSegments + 1) * (radialSegments + 1) * 2);
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    for (let j = 0; j <= radialSegments; j++) {
      const idx2 = (i * (radialSegments + 1) + j) * 2;
      uvs[idx2] = j / radialSegments;
      uvs[idx2 + 1] = t;
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  const update = (bolusT: number, squeezePulse: number) => {
    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    const normAttr = geo.attributes.normal as THREE.BufferAttribute;

    for (let i = 0; i <= tubularSegments; i++) {
      const t = i / tubularSegments;
      let r = baseRadius + Math.sin(t * 28) * 0.008;

      if (bolusT >= 0 && bolusT <= 1) {
        // Bulge where the food pellet sits
        const distBolus = (t - bolusT) / 0.095;
        const bulge = Math.exp(-distBolus * distBolus) * 0.135;

        // Peristaltic pinch right behind (above) the food pellet
        const pinchCenter = bolusT - 0.1;
        const distPinch = (t - pinchCenter) / 0.075;
        const pinch = Math.exp(-distPinch * distPinch) * (0.06 + squeezePulse * 0.055);

        r = Math.max(0.085, r + bulge - pinch);
      }

      const center = points[i];
      const n = frames.normals[i];
      const b = frames.binormals[i];

      for (let j = 0; j <= radialSegments; j++) {
        const v = (j / radialSegments) * Math.PI * 2;
        const cos = -Math.cos(v);
        const sin = Math.sin(v);
        const nx = cos * n.x + sin * b.x;
        const ny = cos * n.y + sin * b.y;
        const nz = cos * n.z + sin * b.z;

        const idx = i * stride + j;
        posAttr.setXYZ(idx, center.x + r * nx, center.y + r * ny, center.z + r * nz);
        normAttr.setXYZ(idx, nx, ny, nz);
      }
    }

    posAttr.needsUpdate = true;
    normAttr.needsUpdate = true;
  };

  update(-1, 0);
  const mesh = new THREE.Mesh(geo, material);
  return { mesh, update };
}

function createWhiteLabelCallout(
  pathwayId: DigestivePathwayId,
  organId: DigestiveOrganId,
  texture: THREE.CanvasTexture,
  labelPos: THREE.Vector3,
  targetPos: THREE.Vector3,
): THREE.Group {
  const group = new THREE.Group();

  const cardW = 1.65;
  const cardH = 0.56;
  const cardGeo = new THREE.BoxGeometry(cardW, cardH, 0.04);
  const sideMat = new THREE.MeshStandardMaterial({ color: 0xe6e3d8, roughness: 0.78 });
  const frontMat = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.7 });
  const card = new THREE.Mesh(cardGeo, [sideMat, sideMat, sideMat, sideMat, frontMat, sideMat]);
  card.position.copy(labelPos);
  card.castShadow = true;
  card.receiveShadow = true;
  card.userData.organId = organId;
  card.userData.pathwayId = pathwayId;
  group.add(card);

  // Determine neat anchor point on side of label card closest to targetPos
  const anchorX =
    targetPos.x < labelPos.x - 0.5
      ? labelPos.x - cardW * 0.44
      : targetPos.x > labelPos.x + 0.5
        ? labelPos.x + cardW * 0.44
        : labelPos.x;
  const anchor = new THREE.Vector3(anchorX, labelPos.y, labelPos.z);

  const dir = targetPos.clone().sub(anchor);
  const len = dir.length();
  const wireGeo = new THREE.CylinderGeometry(0.018, 0.018, len, 6);
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x1b1e21, roughness: 0.55 });
  const wire = new THREE.Mesh(wireGeo, wireMat);
  wire.position.copy(anchor.clone().add(targetPos).multiplyScalar(0.5));
  wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  group.add(wire);

  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), wireMat);
  dot.position.copy(targetPos);
  group.add(dot);

  return group;
}

export function buildDigestiveModel(textures: DigestiveTextureBundle): DigestiveModelRig {
  const exportRoot = new THREE.Group();
  const extrasRoot = new THREE.Group();
  const organMeshes = new Map<DigestiveOrganId, THREE.Object3D[]>();

  // --- Wooden classroom desk (y = 0) ---
  const deskGeo = new THREE.PlaneGeometry(52, 36);
  deskGeo.rotateX(-Math.PI / 2);
  const deskMat = new THREE.MeshStandardMaterial({
    map: textures.woodDesk,
    roughness: 0.84,
  });
  const desk = new THREE.Mesh(deskGeo, deskMat);
  desk.position.set(0, 0, 2.0);
  desk.receiveShadow = true;
  exportRoot.add(desk);

  // --- Mint-green foamboard (10.6 × 14.6 × 0.36) standing upright from y = 0 ---
  const boardMat = new THREE.MeshStandardMaterial({
    map: textures.mintBoard,
    roughness: 0.88,
  });
  const boardEdgeMat = new THREE.MeshStandardMaterial({
    color: 0x87c8a0,
    roughness: 0.9,
  });
  const boardGeo = new THREE.BoxGeometry(10.6, 14.6, 0.36);
  const board = new THREE.Mesh(boardGeo, [
    boardEdgeMat,
    boardEdgeMat,
    boardEdgeMat,
    boardEdgeMat,
    boardMat,
    boardEdgeMat,
  ]);
  board.position.set(0, 7.3, -0.18);
  board.castShadow = true;
  board.receiveShadow = true;
  exportRoot.add(board);

  // Rear cardboard easel prop supporting the upright board
  const easelGeo = new THREE.BoxGeometry(4.2, 8.6, 0.2);
  const easelMat = new THREE.MeshStandardMaterial({ color: 0xb78a58, roughness: 0.9 });
  const easel = new THREE.Mesh(easelGeo, easelMat);
  easel.position.set(0, 4.1, -1.75);
  easel.rotation.x = 0.32;
  easel.castShadow = true;
  easel.receiveShadow = true;
  exportRoot.add(easel);

  // --- Cloud Title Plaque ("HỆ TIÊU HÓA") ---
  const cloudBanner = createCloudBanner(textures.cloudTitle);
  cloudBanner.position.set(0, 13.72, 0.04);
  exportRoot.add(cloudBanner);

  // --- Peach-cream human silhouette cutout ---
  const silhouette = createHumanSilhouette();
  silhouette.position.set(0, 0, 0.002);
  exportRoot.add(silhouette);

  // --- 1. MIỆNG (Mouth) ---
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0.0, 11.15, 0.06);

  const lipMat = new THREE.MeshStandardMaterial({ color: 0xee4c5d, roughness: 0.72 });
  const cavityMat = new THREE.MeshStandardMaterial({ color: 0x4d141c, roughness: 0.85 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xd9616f, roughness: 0.75 });
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.55 });

  // Oral cavity dark background + subtle tongue dome
  const cavityGeo = new THREE.CircleGeometry(0.68, 28);
  cavityGeo.scale(1.18, 0.72, 1);
  const cavity = new THREE.Mesh(cavityGeo, cavityMat);
  cavity.position.z = 0.01;
  mouthGroup.add(cavity);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), tongueMat);
  tongue.scale.set(1.3, 0.52, 0.32);
  tongue.position.set(0, -0.2, 0.04);
  mouthGroup.add(tongue);

  // Sculpted coral-red upper & lower lips
  const upperLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.84, 0.02, 0.06),
    new THREE.Vector3(-0.42, 0.42, 0.09),
    new THREE.Vector3(0.0, 0.34, 0.1),
    new THREE.Vector3(0.42, 0.42, 0.09),
    new THREE.Vector3(0.84, 0.02, 0.06),
  ]);
  const upperLip = new THREE.Mesh(
    new THREE.TubeGeometry(upperLipCurve, 22, 0.13, 10, false),
    lipMat,
  );
  mouthGroup.add(upperLip);

  const lowerLipGroup = new THREE.Group();
  const lowerLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.84, 0.02, 0.06),
    new THREE.Vector3(-0.45, -0.44, 0.09),
    new THREE.Vector3(0.0, -0.52, 0.1),
    new THREE.Vector3(0.45, -0.44, 0.09),
    new THREE.Vector3(0.84, 0.02, 0.06),
  ]);
  const lowerLip = new THREE.Mesh(
    new THREE.TubeGeometry(lowerLipCurve, 22, 0.135, 10, false),
    lipMat,
  );
  lowerLipGroup.add(lowerLip);

  // Upper teeth (5 crisp paper teeth)
  for (let i = -2; i <= 2; i++) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.17, 0.045), toothMat);
    tooth.position.set(i * 0.175, 0.24 - Math.abs(i) * 0.02, 0.06);
    mouthGroup.add(tooth);
  }
  // Lower teeth (4 crisp paper teeth inside lower jaw group)
  for (let i = -1.5; i <= 1.5; i += 1) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.045), toothMat);
    tooth.position.set(i * 0.18, -0.34 + Math.abs(i) * 0.02, 0.06);
    lowerLipGroup.add(tooth);
  }
  mouthGroup.add(lowerLipGroup);

  tagOrgan(mouthGroup, 'mouth', organMeshes);
  exportRoot.add(mouthGroup);

  // --- 2. THỰC QUẢN (Esophagus) ---
  const esophGroup = new THREE.Group();
  const fabricMat = new THREE.MeshStandardMaterial({
    map: textures.fabricBeige,
    roughness: 0.88,
  });

  const esophCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 10.62, 0.21),
    new THREE.Vector3(0.0, 9.5, 0.22),
    new THREE.Vector3(0.02, 8.2, 0.23),
    new THREE.Vector3(0.22, 7.62, 0.27),
    new THREE.Vector3(0.62, 7.22, 0.34),
  ]);
  const deformableEsoph = createDeformableEsophagus(esophCurve, 0.21, fabricMat);
  esophGroup.add(deformableEsoph.mesh);

  // 2 paper strap bands ("hai quai giấy") securing esophagus while leaving middle free to squeeze
  const strapMat = new THREE.MeshStandardMaterial({ color: 0xe8d0ae, roughness: 0.85 });
  for (const sy of [9.98, 8.48]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.38), strapMat);
    strap.position.set(0.01, sy, 0.14);
    esophGroup.add(strap);
  }

  tagOrgan(esophGroup, 'esophagus', organMeshes);
  exportRoot.add(esophGroup);

  // --- 3. DẠ DÀY (Stomach zip-lock bag) ---
  const stomachGroup = new THREE.Group();

  // Crumpled pink paper food bits inside the lower stomach pouch
  const foodBitsGroup = new THREE.Group();
  const bitColors = [0xf88fb0, 0xf47199, 0xf9a4bf];
  const bitMeshes: { mesh: THREE.Mesh; basePos: THREE.Vector3; phase: number }[] = [];
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2;
    const rad = (i % 4) * 0.22;
    const bx = 0.88 + Math.cos(angle) * rad * 1.35 + (i % 3) * 0.08;
    const by = 6.32 + Math.sin(angle) * rad * 0.42 + (i % 2) * 0.12;
    const bz = 0.34 + ((i % 3) - 1) * 0.06;
    const bitGeo = new THREE.DodecahedronGeometry(0.11 + (i % 3) * 0.02, 0);
    const bitMat = new THREE.MeshStandardMaterial({
      color: bitColors[i % bitColors.length],
      roughness: 0.82,
    });
    const bit = new THREE.Mesh(bitGeo, bitMat);
    bit.position.set(bx, by, bz);
    bit.rotation.set(i * 0.7, i * 1.1, i * 0.5);
    foodBitsGroup.add(bit);
    bitMeshes.push({ mesh: bit, basePos: bit.position.clone(), phase: i * 0.65 });
  }
  stomachGroup.add(foodBitsGroup);

  // Subtle golden gastric-juice pool inside bottom of pouch (glows during churn)
  const juiceMat = new THREE.MeshBasicMaterial({
    color: 0xffd56b,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const juicePool = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), juiceMat);
  juicePool.scale.set(1.25, 0.5, 0.36);
  juicePool.position.set(0.88, 6.28, 0.34);
  stomachGroup.add(juicePool);

  // Translucent glossy J-shaped zip-lock pouch
  const bagPivot = new THREE.Group();
  bagPivot.position.set(0.95, 6.78, 0.35);

  const bagShape = new THREE.Shape();
  bagShape.moveTo(-0.85, 0.78);
  bagShape.lineTo(0.82, 1.06);
  bagShape.lineTo(1.12, -0.15);
  bagShape.quadraticCurveTo(1.05, -0.82, 0.15, -0.84);
  bagShape.quadraticCurveTo(-0.92, -0.8, -1.12, -0.25);
  bagShape.quadraticCurveTo(-0.95, 0.25, -0.85, 0.78);
  bagShape.closePath();

  const bagGeo = new THREE.ExtrudeGeometry(bagShape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3,
  });
  bagGeo.translate(0, 0, -0.18);

  const plasticMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fbff,
    transparent: true,
    opacity: 0.36,
    roughness: 0.14,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const bagMesh = new THREE.Mesh(bagGeo, plasticMat);
  bagMesh.renderOrder = 2;
  bagPivot.add(bagMesh);

  // Zip-lock double seal lines along top tilted edge
  const zipRedMat = new THREE.MeshStandardMaterial({ color: 0xe3566a, roughness: 0.45 });
  const zipWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const zipTrack1 = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.045, 0.22), zipRedMat);
  zipTrack1.position.set(0.0, 0.88, 0.02);
  zipTrack1.rotation.z = 0.165;
  bagPivot.add(zipTrack1);

  const zipTrack2 = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.035, 0.22), zipWhiteMat);
  zipTrack2.position.set(0.0, 0.82, 0.02);
  zipTrack2.rotation.z = 0.165;
  bagPivot.add(zipTrack2);

  stomachGroup.add(bagPivot);
  tagOrgan(stomachGroup, 'stomach', organMeshes);
  exportRoot.add(stomachGroup);

  // --- 4. RUỘT NON (Small intestine braided pink cord loops) ---
  const smallIntestineGroup = new THREE.Group();
  const pinkMat = new THREE.MeshStandardMaterial({
    map: textures.braidPink,
    roughness: 0.86,
  });

  const smallIntestineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.35, 6.08, 0.24),
    new THREE.Vector3(0.05, 5.28, 0.22),
    new THREE.Vector3(-1.42, 5.18, 0.23),
    new THREE.Vector3(-1.52, 4.78, 0.23),
    new THREE.Vector3(1.26, 4.78, 0.23),
    new THREE.Vector3(1.36, 4.32, 0.23),
    new THREE.Vector3(-1.44, 4.28, 0.23),
    new THREE.Vector3(-1.5, 3.82, 0.23),
    new THREE.Vector3(1.28, 3.82, 0.23),
    new THREE.Vector3(1.34, 3.35, 0.23),
    new THREE.Vector3(-1.45, 3.32, 0.23),
    new THREE.Vector3(-1.52, 2.84, 0.23),
    new THREE.Vector3(1.18, 2.82, 0.23),
    new THREE.Vector3(0.65, 2.48, 0.24),
    new THREE.Vector3(-1.62, 2.45, 0.26),
    new THREE.Vector3(-2.15, 2.48, 0.3),
  ]);

  const smallIntestineGeo = new THREE.TubeGeometry(smallIntestineCurve, 220, 0.195, 12, false);
  const smallIntestineMesh = new THREE.Mesh(smallIntestineGeo, pinkMat);
  smallIntestineGroup.add(smallIntestineMesh);

  tagOrgan(smallIntestineGroup, 'small_intestine', organMeshes);
  exportRoot.add(smallIntestineGroup);

  // --- 5. RUỘT GIÀ (Large intestine corrugated mustard-yellow accordion hose) ---
  const largeIntestineGroup = new THREE.Group();
  const yellowHoseMat = new THREE.MeshStandardMaterial({
    color: 0xe3a826,
    roughness: 0.56,
    metalness: 0.04,
  });

  const largeIntestineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.18, 2.42, 0.34),
    new THREE.Vector3(-2.34, 3.8, 0.34),
    new THREE.Vector3(-2.28, 5.45, 0.34),
    new THREE.Vector3(-1.75, 5.88, 0.34),
    new THREE.Vector3(-0.35, 5.76, 0.34),
    new THREE.Vector3(1.25, 5.85, 0.34),
    new THREE.Vector3(2.15, 5.55, 0.34),
    new THREE.Vector3(2.3, 4.2, 0.34),
    new THREE.Vector3(2.22, 2.7, 0.34),
    new THREE.Vector3(1.45, 2.02, 0.34),
    new THREE.Vector3(0.32, 1.88, 0.32),
    new THREE.Vector3(-0.15, 1.54, 0.32),
  ]);

  const largeHoseMesh = createAccordionHoseMesh(
    largeIntestineCurve,
    0.345,
    0.055,
    78,
    240,
    18,
    yellowHoseMat,
  );
  largeIntestineGroup.add(largeHoseMesh);

  tagOrgan(largeIntestineGroup, 'large_intestine', organMeshes);
  exportRoot.add(largeIntestineGroup);

  // --- 6. TRỰC TRÀNG VÀ HẬU MÔN (Rectum & Anus) ---
  const rectumGroup = new THREE.Group();
  const rectumCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.15, 1.56, 0.31),
    new THREE.Vector3(-0.15, 1.0, 0.3),
    new THREE.Vector3(-0.15, 0.42, 0.3),
  ]);
  const rectumMesh = new THREE.Mesh(
    new THREE.TubeGeometry(rectumCurve, 20, 0.27, 14, false),
    fabricMat,
  );
  rectumGroup.add(rectumMesh);

  // Rolled rim + dark anus opening at bottom end
  const anusRimMat = new THREE.MeshStandardMaterial({ color: 0xc29b6c, roughness: 0.78 });
  const anusRim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.085, 12, 22), anusRimMat);
  anusRim.position.set(-0.15, 0.38, 0.3);
  anusRim.rotation.x = Math.PI / 2 - 0.35;
  rectumGroup.add(anusRim);

  const anusHole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.1, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b1f15, roughness: 0.92 }),
  );
  anusHole.position.set(-0.15, 0.36, 0.3);
  anusHole.rotation.x = -0.35;
  rectumGroup.add(anusHole);

  tagOrgan(rectumGroup, 'rectum_anus', organMeshes);
  exportRoot.add(rectumGroup);

  // --- 7 White Callout Label Cards matching the reference photo ---
  const calloutSpecs: {
    pathwayId: DigestivePathwayId;
    organId: DigestiveOrganId;
    labelPos: THREE.Vector3;
    targetPos: THREE.Vector3;
  }[] = [
    {
      pathwayId: 'mouth',
      organId: 'mouth',
      labelPos: new THREE.Vector3(-2.6, 11.65, 0.56),
      targetPos: new THREE.Vector3(-0.82, 11.2, 0.2),
    },
    {
      pathwayId: 'esophagus',
      organId: 'esophagus',
      labelPos: new THREE.Vector3(2.05, 9.55, 0.56),
      targetPos: new THREE.Vector3(0.18, 9.25, 0.42),
    },
    {
      pathwayId: 'stomach',
      organId: 'stomach',
      labelPos: new THREE.Vector3(3.15, 7.25, 0.58),
      targetPos: new THREE.Vector3(1.52, 6.72, 0.56),
    },
    {
      pathwayId: 'small_intestine',
      organId: 'small_intestine',
      labelPos: new THREE.Vector3(-1.25, 4.18, 0.64),
      targetPos: new THREE.Vector3(-0.42, 3.68, 0.44),
    },
    {
      pathwayId: 'large_intestine',
      organId: 'large_intestine',
      labelPos: new THREE.Vector3(3.55, 4.2, 0.58),
      targetPos: new THREE.Vector3(2.28, 3.72, 0.66),
    },
    {
      pathwayId: 'rectum',
      organId: 'rectum_anus',
      labelPos: new THREE.Vector3(1.55, 1.25, 0.58),
      targetPos: new THREE.Vector3(0.08, 1.0, 0.54),
    },
    {
      pathwayId: 'anus',
      organId: 'rectum_anus',
      labelPos: new THREE.Vector3(1.55, 0.45, 0.58),
      targetPos: new THREE.Vector3(-0.04, 0.36, 0.46),
    },
  ];

  for (const spec of calloutSpecs) {
    const tex = textures.organLabels.get(spec.pathwayId)!;
    const callout = createWhiteLabelCallout(
      spec.pathwayId,
      spec.organId,
      tex,
      spec.labelPos,
      spec.targetPos,
    );
    exportRoot.add(callout);
  }

  // --- Continuous Food Bolus Curve + Moving Bolus + Absorption Particles + Arrows ---
  const mouthCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 11.2, 0.72),
    new THREE.Vector3(0.0, 11.12, 0.26),
    new THREE.Vector3(0.0, 10.62, 0.21),
  ]);
  const stomachCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.62, 7.22, 0.34),
    new THREE.Vector3(1.15, 6.75, 0.35),
    new THREE.Vector3(0.88, 6.28, 0.32),
    new THREE.Vector3(0.35, 6.08, 0.24),
  ]);

  const sampleOverallPath = (p01: number): THREE.Vector3 => {
    const p = Math.max(0, Math.min(1, p01));
    if (p <= STAGE_BANDS.mouthEnd) {
      return mouthCurve.getPointAt(p / STAGE_BANDS.mouthEnd);
    }
    if (p <= STAGE_BANDS.esophagusEnd) {
      const t = (p - STAGE_BANDS.mouthEnd) / (STAGE_BANDS.esophagusEnd - STAGE_BANDS.mouthEnd);
      return esophCurve.getPointAt(t);
    }
    if (p <= STAGE_BANDS.stomachEnd) {
      const t =
        (p - STAGE_BANDS.esophagusEnd) / (STAGE_BANDS.stomachEnd - STAGE_BANDS.esophagusEnd);
      return stomachCurve.getPointAt(t);
    }
    if (p <= STAGE_BANDS.smallIntestineEnd) {
      const t =
        (p - STAGE_BANDS.stomachEnd) / (STAGE_BANDS.smallIntestineEnd - STAGE_BANDS.stomachEnd);
      return smallIntestineCurve.getPointAt(t);
    }
    if (p <= STAGE_BANDS.largeIntestineEnd) {
      const t =
        (p - STAGE_BANDS.smallIntestineEnd) /
        (STAGE_BANDS.largeIntestineEnd - STAGE_BANDS.smallIntestineEnd);
      return largeIntestineCurve.getPointAt(t);
    }
    const t =
      (p - STAGE_BANDS.largeIntestineEnd) / (STAGE_BANDS.rectumEnd - STAGE_BANDS.largeIntestineEnd);
    return rectumCurve.getPointAt(t);
  };

  // Moving crinkled paper bolus / chyme / waste
  const bolusMat = new THREE.MeshStandardMaterial({
    color: 0xff6b97,
    roughness: 0.6,
    emissive: 0x380c19,
    emissiveIntensity: 0.35,
  });
  const bolusMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), bolusMat);
  bolusMesh.castShadow = true;
  bolusMesh.visible = false;
  extrasRoot.add(bolusMesh);

  // Nutrient & Water Absorption Particles radiating from small & large intestines
  const nutrientParticles: {
    mesh: THREE.Mesh;
    base: THREE.Vector3;
    dir: THREE.Vector3;
    phase: number;
  }[] = [];
  const waterParticles: {
    mesh: THREE.Mesh;
    base: THREE.Vector3;
    dir: THREE.Vector3;
    phase: number;
  }[] = [];

  const nutrientMat = new THREE.MeshBasicMaterial({
    color: 0xffcb38,
    transparent: true,
    opacity: 0.9,
  });
  for (let i = 0; i < 14; i++) {
    const t = 0.08 + (i / 14) * 0.84;
    const base = smallIntestineCurve.getPointAt(t);
    const angle = i * 2.1;
    const dir = new THREE.Vector3(Math.cos(angle) * 0.45, Math.sin(angle) * 0.35, 0.45);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), nutrientMat);
    mesh.visible = false;
    extrasRoot.add(mesh);
    nutrientParticles.push({ mesh, base, dir, phase: i / 14 });
  }

  const waterMat = new THREE.MeshBasicMaterial({
    color: 0x2ec3ff,
    transparent: true,
    opacity: 0.9,
  });
  for (let i = 0; i < 14; i++) {
    const t = 0.08 + (i / 14) * 0.84;
    const base = largeIntestineCurve.getPointAt(t);
    const angle = i * 1.9;
    const dir = new THREE.Vector3(Math.cos(angle) * 0.55, Math.sin(angle) * 0.4, 0.5);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), waterMat);
    mesh.visible = false;
    extrasRoot.add(mesh);
    waterParticles.push({ mesh, base, dir, phase: i / 14 });
  }

  // Toggleable orange directional arrows showing food flow ("thêm mũi tên theo chiều di chuyển")
  const arrowsGroup = new THREE.Group();
  const arrowMat = new THREE.MeshStandardMaterial({
    color: 0xff6e1f,
    roughness: 0.5,
    emissive: 0x551e00,
    emissiveIntensity: 0.25,
  });
  const arrowPoints = [
    { pos: new THREE.Vector3(0.0, 9.0, 0.52), dir: new THREE.Vector3(0, -1, 0) },
    { pos: new THREE.Vector3(0.85, 6.72, 0.65), dir: new THREE.Vector3(-0.35, -0.92, 0) },
    { pos: new THREE.Vector3(-1.85, 2.55, 0.62), dir: new THREE.Vector3(-1, 0, 0) },
    { pos: new THREE.Vector3(-2.32, 4.2, 0.72), dir: new THREE.Vector3(0, 1, 0) },
    { pos: new THREE.Vector3(0.0, 5.84, 0.72), dir: new THREE.Vector3(1, 0, 0) },
    { pos: new THREE.Vector3(2.28, 4.1, 0.72), dir: new THREE.Vector3(0, -1, 0) },
    { pos: new THREE.Vector3(-0.15, 0.95, 0.66), dir: new THREE.Vector3(0, -1, 0) },
  ];
  for (const ap of arrowPoints) {
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 10), arrowMat);
    arrow.position.copy(ap.pos);
    arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ap.dir.clone().normalize());
    arrowsGroup.add(arrow);
  }
  arrowsGroup.visible = false;
  extrasRoot.add(arrowsGroup);

  let particleClock = 0;

  return {
    exportRoot,
    extrasRoot,
    organMeshes,
    updatePeristalsis: (bolusT: number, squeezePulse: number) => {
      deformableEsoph.update(bolusT, squeezePulse);
    },
    updateStomachChurn: (churnPulse: number, elapsed: number) => {
      const squish = Math.sin(elapsed * 8) * churnPulse * 0.1;
      bagPivot.scale.set(1 - squish, 1 + squish * 0.7, 1 + squish * 0.6);
      juiceMat.opacity = 0.14 + churnPulse * 0.25;
      for (const b of bitMeshes) {
        const jiggle = churnPulse * 0.11;
        b.mesh.position.set(
          b.basePos.x + Math.sin(elapsed * 7 + b.phase) * jiggle,
          b.basePos.y + Math.abs(Math.cos(elapsed * 9 + b.phase)) * jiggle * 1.4,
          b.basePos.z,
        );
        b.mesh.rotation.z += churnPulse * 0.08;
      }
    },
    updateMouthChew: (chewPulse: number, elapsed: number) => {
      const drop = Math.abs(Math.sin(elapsed * 8)) * chewPulse * 0.16;
      lowerLipGroup.position.y = -drop;
    },
    setFoodProgress: (progress01: number, visible: boolean) => {
      bolusMesh.visible = visible;
      if (!visible) return;
      const pos = sampleOverallPath(progress01);
      bolusMesh.position.copy(pos);
      // Slight forward offset on curved intestine tubes so the bolus peeks out visibly
      bolusMesh.position.z += 0.18;

      if (progress01 < STAGE_BANDS.stomachEnd) {
        bolusMat.color.setHex(0xff6b97);
        bolusMat.emissive.setHex(0x3a0c1b);
        bolusMesh.scale.setScalar(1.0);
      } else if (progress01 < STAGE_BANDS.largeIntestineEnd) {
        bolusMat.color.setHex(0xf3a35c);
        bolusMat.emissive.setHex(0x422108);
        bolusMesh.scale.setScalar(0.95);
      } else {
        bolusMat.color.setHex(0x7c4f24);
        bolusMat.emissive.setHex(0x281708);
        bolusMesh.scale.setScalar(1.08);
      }
    },
    setArrowsVisible: (visible: boolean) => {
      arrowsGroup.visible = visible;
    },
    updateParticles: (dt: number, progress01: number, active: boolean, reducedMotion: boolean) => {
      if (!reducedMotion) {
        particleClock += dt;
      }
      const showNutrients =
        active &&
        progress01 >= STAGE_BANDS.stomachEnd &&
        progress01 <= STAGE_BANDS.smallIntestineEnd + 0.04;
      const showWater =
        active &&
        progress01 >= STAGE_BANDS.smallIntestineEnd &&
        progress01 <= STAGE_BANDS.largeIntestineEnd + 0.04;

      for (const np of nutrientParticles) {
        np.mesh.visible = showNutrients;
        if (!showNutrients) continue;
        const t = (np.phase + particleClock * 0.75) % 1;
        np.mesh.position.copy(np.base).addScaledVector(np.dir, t * 0.9);
        np.mesh.scale.setScalar(Math.sin(t * Math.PI) * 1.15);
      }

      for (const wp of waterParticles) {
        wp.mesh.visible = showWater;
        if (!showWater) continue;
        const t = (wp.phase + particleClock * 0.7) % 1;
        wp.mesh.position.copy(wp.base).addScaledVector(wp.dir, t * 1.0);
        wp.mesh.scale.setScalar(Math.sin(t * Math.PI) * 1.15);
      }
    },
    dispose: () => {
      exportRoot.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
        }
      });
      extrasRoot.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
        }
      });
    },
  };
}
