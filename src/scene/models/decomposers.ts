import * as THREE from 'three';
import { createClayMaterial, createPaperMaterial, tagSubtreePart } from './shared';

export interface DecomposerRig {
  group: THREE.Group;
  microbes: THREE.Object3D[];
}

function createFallenFeather(
  length: number,
  width: number,
  quillColor: number,
  vaneColor: number,
): THREE.Group {
  const feather = new THREE.Group();

  const vaneShape = new THREE.Shape();
  vaneShape.moveTo(-length * 0.45, 0);
  vaneShape.quadraticCurveTo(-length * 0.1, width * 0.52, length * 0.48, width * 0.18);
  vaneShape.quadraticCurveTo(length * 0.56, 0, length * 0.48, -width * 0.18);
  vaneShape.quadraticCurveTo(-length * 0.1, -width * 0.52, -length * 0.45, 0);
  vaneShape.closePath();

  const vaneGeo = new THREE.ExtrudeGeometry(vaneShape, {
    depth: 0.025,
    bevelEnabled: false,
  });
  vaneGeo.rotateX(-Math.PI / 2);
  const vane = new THREE.Mesh(vaneGeo, createClayMaterial(vaneColor, 0.8));
  feather.add(vane);

  const quillGeo = new THREE.CylinderGeometry(0.015, 0.022, length * 1.02, 8);
  quillGeo.rotateZ(Math.PI / 2);
  const quill = new THREE.Mesh(quillGeo, createClayMaterial(quillColor, 0.65));
  quill.position.y = 0.022;
  feather.add(quill);

  return feather;
}

function createDryLeaf(scale: number, color: number): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(-0.24 * scale, 0);
  shape.quadraticCurveTo(0, 0.17 * scale, 0.26 * scale, 0);
  shape.quadraticCurveTo(0, -0.17 * scale, -0.24 * scale, 0);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape, 10);
  geo.rotateX(-Math.PI / 2);
  const leaf = new THREE.Mesh(geo, createPaperMaterial(color, 0.85));
  return leaf;
}

function createBacteriumRod(color: number, speckColor: number): THREE.Group {
  const rod = new THREE.Group();
  const bodyMat = createClayMaterial(color, 0.58);
  const speckMat = createClayMaterial(speckColor, 0.55);
  const ciliaMat = createClayMaterial(0xf3eef8, 0.65);

  const capsuleGeo = new THREE.CapsuleGeometry(0.075, 0.22, 8, 14);
  capsuleGeo.rotateZ(Math.PI / 2);
  const capsule = new THREE.Mesh(capsuleGeo, bodyMat);
  capsule.scale.z = 0.72;
  rod.add(capsule);

  // Subtle decorative dots on rod
  for (const [dx, dy] of [
    [-0.07, 0.02],
    [0.01, -0.02],
    [0.08, 0.025],
    [-0.02, 0.035],
  ]) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), speckMat);
    dot.position.set(dx, dy, 0.05);
    rod.add(dot);
  }

  // Fine white cilia/flagella rays around rod matching photo illustration
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const rx = Math.cos(angle) * 0.16;
    const ry = Math.sin(angle) * 0.095;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 5), ciliaMat);
    cyl.position.set(rx * 1.15, ry * 1.15, 0);
    cyl.rotation.z = angle - Math.PI / 2;
    rod.add(cyl);
  }

  return rod;
}

function createFungiTree(): THREE.Group {
  const fungi = new THREE.Group();
  const stemMat = createClayMaterial(0xf2efe7, 0.65);
  const sporeMat = createClayMaterial(0xffffff, 0.55);

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.26, 0.02),
    new THREE.Vector3(0.02, -0.05, 0.03),
    new THREE.Vector3(0.04, 0.14, 0.03),
  ]);
  fungi.add(new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.024, 8, false), stemMat));

  const branchTargets = [
    new THREE.Vector3(-0.18, 0.24, 0.04),
    new THREE.Vector3(-0.08, 0.36, 0.04),
    new THREE.Vector3(0.06, 0.39, 0.04),
    new THREE.Vector3(0.22, 0.31, 0.04),
    new THREE.Vector3(0.26, 0.14, 0.04),
    new THREE.Vector3(-0.22, 0.04, 0.04),
  ];

  for (const tip of branchTargets) {
    const start = new THREE.Vector3(0.02, tip.y > 0.18 ? 0.08 : -0.06, 0.03);
    const mid = start
      .clone()
      .lerp(tip, 0.55)
      .add(new THREE.Vector3(0, 0.03, 0));
    const branchCurve = new THREE.CatmullRomCurve3([start, mid, tip]);
    fungi.add(new THREE.Mesh(new THREE.TubeGeometry(branchCurve, 8, 0.016, 7, false), stemMat));

    const spore = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), sporeMat);
    spore.position.copy(tip);
    fungi.add(spore);
  }

  return fungi;
}

export function createDecomposers(): DecomposerRig {
  const group = new THREE.Group();
  const microbes: THREE.Object3D[] = [];

  // --- 1. Fallen eagle remains & dry autumn leaves on the cardboard stand (y = 0) ---
  const remainsGroup = new THREE.Group();

  const mainFeather = createFallenFeather(1.18, 0.3, 0xe7dfd1, 0x9b775c);
  mainFeather.position.set(-0.02, 0.015, 0.14);
  mainFeather.rotation.y = 0.25;
  remainsGroup.add(mainFeather);

  const smallFeather = createFallenFeather(0.74, 0.21, 0xded4c5, 0x7c573c);
  smallFeather.position.set(0.38, 0.018, -0.25);
  smallFeather.rotation.y = -0.62;
  remainsGroup.add(smallFeather);

  const leafSpecs = [
    { x: -0.56, z: 0.25, rot: 0.5, scale: 1.0, color: 0x8f5b2c },
    { x: -0.42, z: -0.32, rot: -0.4, scale: 0.9, color: 0xd9a126 },
    { x: 0.44, z: 0.34, rot: 0.22, scale: 1.05, color: 0xe3b12c },
    { x: 0.62, z: 0.04, rot: -0.8, scale: 0.82, color: 0x8a582b },
    { x: 0.08, z: -0.45, rot: 0.9, scale: 0.85, color: 0x754a24 },
  ];

  for (const lf of leafSpecs) {
    const leaf = createDryLeaf(lf.scale, lf.color);
    leaf.position.set(lf.x, 0.012, lf.z);
    leaf.rotation.y = lf.rot;
    remainsGroup.add(leaf);
  }

  // Humus & soil crumbs scattered on stand
  const soilMat = createClayMaterial(0x5b3d24, 0.92);
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const dist = 0.35 + (i % 3) * 0.2;
    const crumb = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.055 + (i % 2) * 0.02, 0),
      soilMat,
    );
    crumb.scale.set(1.2, 0.5, 1.0);
    crumb.position.set(Math.cos(angle) * dist, 0.02, Math.sin(angle) * dist * 0.85);
    remainsGroup.add(crumb);
  }

  group.add(remainsGroup);

  // --- 2. Magnifying glass with 3D bacteria & fungi relief inside ---
  const magGroup = new THREE.Group();
  magGroup.position.set(0, 1.08, 0.04);

  const yellowFrameMat = createClayMaterial(0xf6cf26, 0.46);
  const soilDiscMat = createClayMaterial(0x64462c, 0.88);
  const rimRadius = 0.72;

  // Yellow ring frame
  const ring = new THREE.Mesh(new THREE.TorusGeometry(rimRadius, 0.068, 16, 40), yellowFrameMat);
  magGroup.add(ring);

  // Pointed yellow callout foot anchoring down toward the fallen eagle feather
  const pointerShape = new THREE.Shape();
  pointerShape.moveTo(-0.11, 0);
  pointerShape.lineTo(0.11, 0);
  pointerShape.lineTo(-0.04, -0.44);
  pointerShape.closePath();
  const pointerGeo = new THREE.ExtrudeGeometry(pointerShape, { depth: 0.07, bevelEnabled: false });
  pointerGeo.translate(0, 0, -0.035);
  const pointer = new THREE.Mesh(pointerGeo, yellowFrameMat);
  pointer.position.set(-0.28, -rimRadius + 0.08, 0);
  magGroup.add(pointer);

  // Yellow magnifying glass handle going down-right
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.44, 8, 12), yellowFrameMat);
  handle.position.set(0.68, -0.68, 0);
  handle.rotation.z = Math.PI / 4;
  magGroup.add(handle);

  // Brown soil backdrop cylinder inside the lens
  const discGeo = new THREE.CylinderGeometry(rimRadius - 0.04, rimRadius - 0.04, 0.07, 32);
  discGeo.rotateX(Math.PI / 2);
  const disc = new THREE.Mesh(discGeo, soilDiscMat);
  magGroup.add(disc);

  // Miniature feather & dry leaves inside bottom of magnified circle
  const miniFeather = createFallenFeather(0.42, 0.13, 0xe7dfd1, 0x9b775c);
  miniFeather.rotation.x = Math.PI / 2;
  miniFeather.rotation.z = -0.3;
  miniFeather.position.set(-0.12, -0.34, 0.05);
  magGroup.add(miniFeather);

  const miniLeaf = createDryLeaf(0.62, 0xdca428);
  miniLeaf.rotation.x = Math.PI / 2;
  miniLeaf.rotation.z = 0.4;
  miniLeaf.position.set(0.24, -0.34, 0.05);
  magGroup.add(miniLeaf);

  // Bacteria rods (lavender purple) & small purple cocci spheres on left/top
  const rod1 = createBacteriumRod(0xa67ae0, 0x7647b5);
  rod1.position.set(-0.24, 0.31, 0.08);
  rod1.rotation.z = 0.35;
  magGroup.add(rod1);
  microbes.push(rod1);

  const rod2 = createBacteriumRod(0x9a6cd8, 0x6c3dad);
  rod2.position.set(-0.32, 0.05, 0.08);
  rod2.rotation.z = -0.22;
  magGroup.add(rod2);
  microbes.push(rod2);

  const coccusMat = createClayMaterial(0xb48be8, 0.56);
  for (const [cx, cy, cr] of [
    [-0.02, 0.42, 0.042],
    [0.14, 0.34, 0.032],
    [-0.48, -0.14, 0.036],
  ]) {
    const coccus = new THREE.Mesh(new THREE.SphereGeometry(cr, 12, 10), coccusMat);
    coccus.position.set(cx, cy, 0.075);
    magGroup.add(coccus);
    microbes.push(coccus);
  }

  // White branching fungi mycelium on right half
  const fungi = createFungiTree();
  fungi.position.set(0.18, 0.02, 0.05);
  magGroup.add(fungi);
  microbes.push(fungi);

  // Subtle glossy magnifying glass lens tint over front
  const glassGeo = new THREE.CircleGeometry(rimRadius - 0.045, 32);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf8ff,
    transparent: true,
    opacity: 0.14,
    roughness: 0.1,
    metalness: 0.05,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.position.z = 0.15;
  magGroup.add(glass);

  group.add(magGroup);

  tagSubtreePart(group, 'part-8');
  return { group, microbes };
}
