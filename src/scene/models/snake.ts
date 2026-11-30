import * as THREE from 'three';
import { createClayMaterial, createGooglyEye, tagSubtreePart } from './shared';

/**
 * Generates a variable-radius smooth tubular geometry along a CatmullRomCurve3
 * so the snake tail tapers naturally and the base coil rests flush on y = 0.
 */
function buildTaperedSnakeMesh(
  curve: THREE.CatmullRomCurve3,
  radialSegments: number,
  tubularSegments: number,
  radiusAt: (t: number) => number,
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
    const r = radiusAt(t);
    const center = points[i];
    const normal = frames.normals[i];
    const binormal = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      const nx = cos * normal.x + sin * binormal.x;
      const ny = cos * normal.y + sin * binormal.y;
      const nz = cos * normal.z + sin * binormal.z;

      const px = center.x + r * nx;
      // Keep bottom of coils from dipping below y = 0
      const py = Math.max(0.002, center.y + r * ny);
      const pz = center.z + r * nz;

      positions.push(px, py, pz);
      normals.push(nx, ny, nz);
      uvs.push(t, j / radialSegments);
    }
  }

  const ringCount = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * ringCount + j;
      const b = (i + 1) * ringCount + j;
      const c = (i + 1) * ringCount + (j + 1);
      const d = i * ringCount + (j + 1);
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

export function createSnake(): THREE.Group {
  const group = new THREE.Group();

  const brownClay = createClayMaterial(0x7c4a2d, 0.64);
  const darkBrown = createClayMaterial(0x522e1a, 0.7);
  const redTongue = createClayMaterial(0xe53636, 0.55);

  // Coiled path: 1.5 flat outer/inner coils resting at y = 0.145, rising into S-curve neck
  const pts: THREE.Vector3[] = [];
  const coilTurns = 1.65;
  const coilSteps = 22;

  for (let i = 0; i <= coilSteps; i++) {
    const t = i / coilSteps;
    const angle = t * Math.PI * 2 * coilTurns + 0.35;
    const radius = 0.62 - t * 0.34;
    const yBase = 0.08 + t * 0.095 + (t > 0.72 ? (t - 0.72) * 0.48 : 0);
    pts.push(new THREE.Vector3(Math.cos(angle) * radius, yBase, Math.sin(angle) * radius));
  }

  // S-curve neck lifting head toward front-left (-X, +Z) matching photo
  pts.push(new THREE.Vector3(-0.08, 0.56, -0.05));
  pts.push(new THREE.Vector3(-0.02, 0.86, 0.08));
  pts.push(new THREE.Vector3(-0.18, 1.04, 0.18));

  const snakeCurve = new THREE.CatmullRomCurve3(pts);

  const radiusAt = (t: number): number => {
    if (t < 0.12) {
      // Tapered tail tip
      return 0.045 + (t / 0.12) * 0.085;
    }
    if (t < 0.72) {
      return 0.13 + Math.sin(t * Math.PI) * 0.025;
    }
    // Neck tapers slightly before head
    return 0.135 - (t - 0.72) * 0.1;
  };

  const bodyMesh = buildTaperedSnakeMesh(snakeCurve, 16, 76, radiusAt, brownClay);
  group.add(bodyMesh);

  // Rounded tail cap
  const tailCap = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), brownClay);
  tailCap.position.copy(pts[0]);
  group.add(tailCap);

  // Sculpted snake head
  const headGroup = new THREE.Group();
  headGroup.position.set(-0.22, 1.05, 0.2);
  headGroup.rotation.y = 0.35;
  headGroup.rotation.z = 0.08;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 18, 14), brownClay);
  head.scale.set(1.22, 0.86, 0.96);
  headGroup.add(head);

  // Cute subtle nostrils
  for (const side of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), darkBrown);
    nostril.position.set(-0.19, 0.02, side * 0.055);
    headGroup.add(nostril);
  }

  // Googly eyes on sides of head facing forward-left
  for (const side of [-1, 1]) {
    const eye = createGooglyEye(0.072);
    eye.position.set(-0.04, 0.09, side * 0.135);
    eye.rotation.y = side > 0 ? 0.38 : Math.PI - 0.38;
    headGroup.add(eye);
  }

  // Bright red forked tongue extending left-forward
  const tongueStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.2, 8), redTongue);
  tongueStem.rotation.z = Math.PI / 2 - 0.18;
  tongueStem.position.set(-0.26, -0.02, 0);
  headGroup.add(tongueStem);

  for (const forkSide of [-1, 1]) {
    const fork = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.085, 8), redTongue);
    fork.rotation.z = Math.PI / 2 - 0.15;
    fork.rotation.y = forkSide * -0.45;
    fork.position.set(-0.37, -0.04, forkSide * 0.032);
    headGroup.add(fork);
  }

  group.add(headGroup);

  tagSubtreePart(group, 'part-6');
  return group;
}
