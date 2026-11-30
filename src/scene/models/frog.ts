import * as THREE from 'three';
import { createClayMaterial, createGooglyEye, tagSubtreePart } from './shared';

function createToeFoot(
  center: THREE.Vector3,
  dirAngleY: number,
  toeLength: number,
  material: THREE.Material,
): THREE.Group {
  const foot = new THREE.Group();
  foot.position.copy(center);
  foot.rotation.y = dirAngleY;

  for (const spread of [-0.36, 0, 0.36]) {
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), material);
    toe.scale.set(0.85, 0.65, 1.85);
    toe.position.set(Math.sin(spread) * toeLength * 0.5, 0.028, Math.cos(spread) * toeLength * 0.5);
    toe.rotation.y = spread;
    foot.add(toe);
  }
  return foot;
}

export function createFrog(): THREE.Group {
  const group = new THREE.Group();

  const mainGreen = createClayMaterial(0x28a437, 0.68);
  const bellyLime = createClayMaterial(0xa3e54b, 0.7);
  const mouthDark = createClayMaterial(0x165a21, 0.75);

  // Plump seated body facing +Z
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.46, 22, 18), mainGreen);
  torso.scale.set(1.06, 0.94, 0.96);
  torso.position.set(0, 0.44, -0.04);
  group.add(torso);

  // Bright yellow-green oval belly patch
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.35, 18, 16), bellyLime);
  belly.scale.set(0.95, 0.88, 0.52);
  belly.position.set(0, 0.42, 0.25);
  group.add(belly);

  // Wide frog head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 22, 18), mainGreen);
  head.scale.set(1.18, 0.78, 0.98);
  head.position.set(0, 0.86, 0.06);
  group.add(head);

  // Friendly sculpted smile curve across front face
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.27, 0.82, 0.35),
    new THREE.Vector3(-0.12, 0.76, 0.46),
    new THREE.Vector3(0, 0.74, 0.48),
    new THREE.Vector3(0.12, 0.76, 0.46),
    new THREE.Vector3(0.27, 0.82, 0.35),
  ]);
  const smile = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 16, 0.015, 7, false), mouthDark);
  group.add(smile);

  // Two prominent eye turrets + forward googly eyes
  for (const side of [-1, 1]) {
    const turret = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), mainGreen);
    turret.position.set(side * 0.22, 1.15, 0.14);
    group.add(turret);

    const eye = createGooglyEye(0.115);
    eye.position.set(side * 0.23, 1.16, 0.24);
    eye.rotation.y = side * 0.16;
    group.add(eye);
  }

  // Front arms resting downward with 3 cute splayed toes touching y = 0
  for (const side of [-1, 1]) {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.32, 0.62, 0.14),
      new THREE.Vector3(side * 0.34, 0.34, 0.29),
      new THREE.Vector3(side * 0.25, 0.06, 0.36),
    ]);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.085, 10, false), mainGreen);
    group.add(arm);

    const frontFoot = createToeFoot(
      new THREE.Vector3(side * 0.24, 0, 0.37),
      side * 0.18,
      0.11,
      mainGreen,
    );
    group.add(frontFoot);
  }

  // Folded muscular hind thighs & splayed webbed feet sitting flush at y = 0
  for (const side of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), mainGreen);
    thigh.scale.set(0.88, 1.25, 1.18);
    thigh.position.set(side * 0.44, 0.3, -0.02);
    thigh.rotation.z = side * -0.45;
    thigh.rotation.y = side * 0.32;
    group.add(thigh);

    const shinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.51, 0.2, 0.08),
      new THREE.Vector3(side * 0.56, 0.08, 0.24),
      new THREE.Vector3(side * 0.52, 0.055, 0.34),
    ]);
    const shin = new THREE.Mesh(new THREE.TubeGeometry(shinCurve, 10, 0.095, 10, false), mainGreen);
    group.add(shin);

    const hindFoot = createToeFoot(
      new THREE.Vector3(side * 0.52, 0, 0.36),
      side * 0.42,
      0.14,
      mainGreen,
    );
    group.add(hindFoot);
  }

  tagSubtreePart(group, 'part-5');
  return group;
}
