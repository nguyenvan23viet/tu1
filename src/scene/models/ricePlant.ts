import * as THREE from 'three';
import { createClayMaterial, createPaperMaterial, tagSubtreePart } from './shared';

export interface RicePlantRig {
  group: THREE.Group;
  swayParts: THREE.Object3D[];
}

function createPaperRiceBlade(
  length: number,
  width: number,
  bend: number,
  color: number,
): THREE.Mesh {
  const segs = 12;
  const positions: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const taper = Math.sin(Math.min(1, t * 1.05) * Math.PI * 0.5) * (1 - t * 0.88);
    const halfW = width * 0.5 * Math.max(0.02, taper);
    const y = t * length;
    const zCurve = Math.pow(t, 1.85) * bend;
    // Slight V-fold along center rib for authentic folded construction paper look
    const ribDrop = halfW * 0.28;

    positions.push(-halfW, y, zCurve + ribDrop);
    positions.push(0, y, zCurve);
    positions.push(halfW, y, zCurve + ribDrop);

    uvs.push(0, t, 0.5, t, 1, t);

    if (i < segs) {
      const row = i * 3;
      const next = (i + 1) * 3;
      indices.push(row, row + 1, next, row + 1, next + 1, next);
      indices.push(row + 1, row + 2, next + 1, row + 2, next + 2, next + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  return new THREE.Mesh(geo, createPaperMaterial(color));
}

function createRicePanicle(
  startPos: THREE.Vector3,
  midPos: THREE.Vector3,
  tipPos: THREE.Vector3,
  grainCount: number,
  stalkMat: THREE.Material,
  grainMatLight: THREE.Material,
  grainMatWarm: THREE.Material,
): THREE.Group {
  const panicle = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    startPos,
    midPos,
    midPos
      .clone()
      .lerp(tipPos, 0.55)
      .add(new THREE.Vector3(0, 0.16, 0)),
    tipPos,
  ]);

  const stemGeo = new THREE.TubeGeometry(curve, 18, 0.024, 7, false);
  const stem = new THREE.Mesh(stemGeo, stalkMat);
  panicle.add(stem);

  // Plump golden rice grains along upper 58% of arching stalk
  const grainGeo = new THREE.SphereGeometry(0.044, 9, 8);
  grainGeo.scale(0.68, 1.48, 0.68);

  for (let i = 0; i < grainCount; i++) {
    const t = 0.42 + (i / Math.max(1, grainCount - 1)) * 0.57;
    const pt = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();

    const side = i % 2 === 0 ? 1 : -1;
    const depthSide = i % 3 === 0 ? 1 : -1;
    const offset = new THREE.Vector3(side * (0.04 + (i % 3) * 0.015), -0.025, depthSide * 0.032);

    const grain = new THREE.Mesh(grainGeo, i % 3 === 0 ? grainMatWarm : grainMatLight);
    grain.position.copy(pt).add(offset);

    const droopDir = tangent
      .clone()
      .add(new THREE.Vector3(side * 0.35, -0.55, depthSide * 0.25))
      .normalize();
    grain.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), droopDir);
    panicle.add(grain);
  }

  return panicle;
}

export function createRicePlant(): RicePlantRig {
  const group = new THREE.Group();
  const swayParts: THREE.Object3D[] = [];

  // Compact low flared base core hidden smoothly inside the overlapping leaf sheaths
  const baseMat = createPaperMaterial(0x1f8c37);
  const collarGeo = new THREE.CylinderGeometry(0.14, 0.24, 0.16, 12);
  const collar = new THREE.Mesh(collarGeo, baseMat);
  collar.position.y = 0.08;
  group.add(collar);

  const leafColors = [0x1c8a36, 0x2ea641, 0x5dc438, 0x77d33d];

  // 14 fan-arranged paper rice leaves
  const leafSpecs = [
    { angleY: -0.25, tiltZ: 0.48, len: 1.45, bend: 0.48, colorIdx: 2 },
    { angleY: 0.35, tiltZ: 0.52, len: 1.38, bend: 0.52, colorIdx: 3 },
    { angleY: 0.9, tiltZ: 0.36, len: 1.62, bend: 0.44, colorIdx: 1 },
    { angleY: 1.55, tiltZ: 0.38, len: 1.55, bend: 0.45, colorIdx: 0 },
    { angleY: 2.15, tiltZ: 0.44, len: 1.42, bend: 0.5, colorIdx: 2 },
    { angleY: 2.8, tiltZ: 0.5, len: 1.46, bend: 0.54, colorIdx: 1 },
    { angleY: 3.45, tiltZ: 0.42, len: 1.6, bend: 0.48, colorIdx: 3 },
    { angleY: 4.1, tiltZ: 0.35, len: 1.58, bend: 0.42, colorIdx: 0 },
    { angleY: 4.75, tiltZ: 0.46, len: 1.35, bend: 0.5, colorIdx: 2 },
    { angleY: 5.4, tiltZ: 0.48, len: 1.48, bend: 0.46, colorIdx: 1 },
    // Tall central upright leaves
    { angleY: 0.1, tiltZ: 0.16, len: 1.85, bend: 0.25, colorIdx: 0 },
    { angleY: 1.9, tiltZ: 0.18, len: 1.78, bend: 0.28, colorIdx: 1 },
    { angleY: 3.8, tiltZ: 0.15, len: 1.88, bend: 0.22, colorIdx: 2 },
    { angleY: 5.1, tiltZ: 0.2, len: 1.72, bend: 0.3, colorIdx: 3 },
  ];

  for (const spec of leafSpecs) {
    const blade = createPaperRiceBlade(spec.len, 0.25, spec.bend, leafColors[spec.colorIdx]);
    const holder = new THREE.Group();
    holder.position.set(Math.cos(spec.angleY) * 0.09, 0.01, Math.sin(spec.angleY) * 0.09);
    holder.rotation.y = spec.angleY;
    blade.rotation.x = spec.tiltZ;
    holder.add(blade);
    group.add(holder);
    swayParts.push(holder);
  }

  // 5 arching golden rice panicles drooping predominantly right-forward like the photo
  const stalkMat = createClayMaterial(0x7cb82e, 0.78);
  const grainMatLight = createClayMaterial(0xf7c325, 0.62);
  const grainMatWarm = createClayMaterial(0xe39614, 0.65);

  const panicleConfigs = [
    {
      start: new THREE.Vector3(0.02, 0.12, 0.02),
      mid: new THREE.Vector3(0.18, 1.38, 0.06),
      tip: new THREE.Vector3(0.86, 1.28, 0.22),
      grains: 26,
    },
    {
      start: new THREE.Vector3(-0.04, 0.12, -0.02),
      mid: new THREE.Vector3(0.08, 1.56, -0.08),
      tip: new THREE.Vector3(0.76, 1.54, -0.14),
      grains: 28,
    },
    {
      start: new THREE.Vector3(0.05, 0.12, 0.06),
      mid: new THREE.Vector3(0.28, 1.2, 0.16),
      tip: new THREE.Vector3(0.95, 0.96, 0.32),
      grains: 24,
    },
    {
      start: new THREE.Vector3(-0.06, 0.12, 0.05),
      mid: new THREE.Vector3(-0.22, 1.48, 0.12),
      tip: new THREE.Vector3(0.42, 1.62, 0.25),
      grains: 24,
    },
    {
      start: new THREE.Vector3(0.0, 0.12, -0.05),
      mid: new THREE.Vector3(-0.34, 1.32, -0.12),
      tip: new THREE.Vector3(-0.74, 1.15, 0.08),
      grains: 20,
    },
  ];

  for (const cfg of panicleConfigs) {
    const panicle = createRicePanicle(
      cfg.start,
      cfg.mid,
      cfg.tip,
      cfg.grains,
      stalkMat,
      grainMatLight,
      grainMatWarm,
    );
    group.add(panicle);
    swayParts.push(panicle);
  }

  tagSubtreePart(group, 'part-3');
  return { group, swayParts };
}
