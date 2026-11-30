import * as THREE from 'three';
import { createClayMaterial, createGooglyEye, tagSubtreePart } from './shared';

function createBentLeg(
  points: THREE.Vector3[],
  radii: number[],
  material: THREE.Material,
): THREE.Group {
  const legGroup = new THREE.Group();
  for (let i = 0; i < points.length - 1; i++) {
    const segCurve = new THREE.LineCurve3(points[i], points[i + 1]);
    const r = radii[i];
    const tube = new THREE.TubeGeometry(segCurve, 6, r, 8, false);
    const mesh = new THREE.Mesh(tube, material);
    legGroup.add(mesh);

    const joint = new THREE.Mesh(new THREE.SphereGeometry(r * 1.06, 10, 8), material);
    joint.position.copy(points[i]);
    legGroup.add(joint);
  }

  const foot = new THREE.Mesh(
    new THREE.SphereGeometry(radii[radii.length - 1] * 1.25, 10, 8),
    material,
  );
  foot.scale.set(1.25, 0.65, 1.1);
  foot.position.copy(points[points.length - 1]);
  foot.position.y = Math.max(radii[radii.length - 1] * 0.6, foot.position.y);
  legGroup.add(foot);

  return legGroup;
}

export function createGrasshopper(): THREE.Group {
  const group = new THREE.Group();

  const bodyGreen = createClayMaterial(0x36b538, 0.68);
  const brightGreen = createClayMaterial(0x56cc44, 0.66);
  const wingLime = createClayMaterial(0x8be252, 0.62);
  const darkGreen = createClayMaterial(0x218026, 0.72);

  // Facing -X (toward the rice plant, matching the reference photo)
  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0.02, 0.36, 0);
  bodyGroup.rotation.z = -0.14; // slight upward tilt toward head on -X

  // Thorax
  const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), bodyGreen);
  thorax.scale.set(1.32, 0.96, 0.92);
  thorax.position.set(-0.22, 0.04, 0);
  bodyGroup.add(thorax);

  // Segmented tapering abdomen extending toward +X
  const segments = 5;
  for (let i = 0; i < segments; i++) {
    const t = i / (segments - 1);
    const radius = 0.21 * (1 - t * 0.56);
    const seg = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 16, 12),
      i % 2 === 0 ? bodyGreen : brightGreen,
    );
    seg.scale.set(1.22, 0.94, 0.88);
    seg.position.set(0.06 + i * 0.16, -0.02 - t * 0.04, 0);
    bodyGroup.add(seg);
  }

  // Folded lime-green wing sheaths on top/sides
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), wingLime);
    wing.scale.set(2.35, 0.58, 0.38);
    wing.position.set(0.22, 0.11, side * 0.12);
    wing.rotation.z = -0.06;
    wing.rotation.y = side * -0.08;
    bodyGroup.add(wing);
  }

  // Head on -X end
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 16), brightGreen);
  head.scale.set(0.95, 1.18, 0.94);
  head.position.set(-0.56, 0.09, 0);
  head.rotation.z = 0.28;
  bodyGroup.add(head);

  // Googly eyes on both sides of head
  for (const side of [-1, 1]) {
    const eye = createGooglyEye(0.095);
    eye.position.set(-0.62, 0.16, side * 0.17);
    eye.rotation.y = side > 0 ? 0.45 : Math.PI - 0.45;
    bodyGroup.add(eye);
  }

  // Cute curved clay mouth line
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.73, 0.01, -0.06),
    new THREE.Vector3(-0.77, -0.02, 0),
    new THREE.Vector3(-0.73, 0.01, 0.06),
  ]);
  const smile = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 8, 0.012, 6, false), darkGreen);
  bodyGroup.add(smile);

  // Two curved antennae sweeping up-left
  for (const side of [-1, 1]) {
    const antCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.62, 0.26, side * 0.06),
      new THREE.Vector3(-0.67, 0.5, side * 0.11),
      new THREE.Vector3(-0.58, 0.68, side * 0.15),
    ]);
    const ant = new THREE.Mesh(new THREE.TubeGeometry(antCurve, 12, 0.02, 7, false), brightGreen);
    bodyGroup.add(ant);
  }

  group.add(bodyGroup);

  // Front and middle walking legs planted cleanly at y = 0
  for (const side of [-1, 1]) {
    const frontLeg = createBentLeg(
      [
        new THREE.Vector3(-0.34, 0.32, side * 0.15),
        new THREE.Vector3(-0.46, 0.16, side * 0.26),
        new THREE.Vector3(-0.49, 0.025, side * 0.29),
      ],
      [0.04, 0.032, 0.028],
      bodyGreen,
    );
    group.add(frontLeg);

    const midLeg = createBentLeg(
      [
        new THREE.Vector3(-0.08, 0.3, side * 0.17),
        new THREE.Vector3(-0.05, 0.16, side * 0.29),
        new THREE.Vector3(0.02, 0.025, side * 0.31),
      ],
      [0.042, 0.032, 0.028],
      bodyGreen,
    );
    group.add(midLeg);

    // Iconic tall V-folded jumping hind legs rising high behind wings
    const hip = new THREE.Vector3(0.18, 0.32, side * 0.17);
    const knee = new THREE.Vector3(0.42, 0.94, side * 0.26);
    const ankle = new THREE.Vector3(0.76, 0.08, side * 0.24);
    const toe = new THREE.Vector3(0.84, 0.025, side * 0.24);

    // Muscular femur
    const femurCurve = new THREE.LineCurve3(hip, knee);
    const femur = new THREE.Mesh(
      new THREE.TubeGeometry(femurCurve, 8, 0.068, 10, false),
      bodyGreen,
    );
    group.add(femur);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), brightGreen);
    kneeCap.position.copy(knee);
    group.add(kneeCap);

    // Slender tibia + foot reaching down to y = 0
    const tibiaLeg = createBentLeg([knee, ankle, toe], [0.038, 0.028, 0.026], darkGreen);
    group.add(tibiaLeg);
  }

  tagSubtreePart(group, 'part-4');
  return group;
}
