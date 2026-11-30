import * as THREE from 'three';
import { createClayMaterial, createGooglyEye, tagSubtreePart } from './shared';

function createFeatherPaddle(
  length: number,
  width: number,
  thickness: number,
  material: THREE.Material,
): THREE.Mesh {
  const geo = new THREE.SphereGeometry(0.5, 14, 12);
  geo.scale(length, width, thickness);
  // Shift pivot toward inner base so feathers fan outward from wing root
  geo.translate(length * 0.42, 0, 0);
  return new THREE.Mesh(geo, material);
}

export function createEagle(): THREE.Group {
  const group = new THREE.Group();

  const bodyBrown = createClayMaterial(0x7d4c29, 0.72);
  const wingLightBrown = createClayMaterial(0x945b33, 0.7);
  const wingDarkBrown = createClayMaterial(0x693e20, 0.74);
  const whiteClay = createClayMaterial(0xf6f4ed, 0.68);
  const beakYellow = createClayMaterial(0xf7c522, 0.56);
  const darkInk = createClayMaterial(0x1f1e1c, 0.45);

  // Upright brown oval torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 18), bodyBrown);
  torso.scale.set(0.95, 1.32, 0.85);
  torso.position.set(0, 0.64, 0);
  group.add(torso);

  // Fanned brown tail at rear (-Z)
  for (let i = -2; i <= 2; i++) {
    const tailFeather = createFeatherPaddle(0.42, 0.13, 0.05, wingDarkBrown);
    tailFeather.position.set(i * 0.06, 0.34, -0.22);
    tailFeather.rotation.y = Math.PI / 2 + i * 0.18;
    tailFeather.rotation.z = -0.35;
    group.add(tailFeather);
  }

  // Scalloped white feather-collar overlapping chest & back
  const collarCount = 10;
  for (let i = 0; i < collarCount; i++) {
    const angle = (i / collarCount) * Math.PI * 2;
    const scallop = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), whiteClay);
    scallop.scale.set(0.92, 1.35, 0.72);
    scallop.position.set(Math.sin(angle) * 0.24, 0.96, Math.cos(angle) * 0.22);
    scallop.rotation.y = angle;
    scallop.rotation.x = 0.25;
    group.add(scallop);
  }

  // White eagle head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 18), whiteClay);
  head.scale.set(1.0, 1.05, 1.02);
  head.position.set(0, 1.24, 0.04);
  group.add(head);

  // Expressive dark brow ridges & googly eyes
  for (const side of [-1, 1]) {
    const eye = createGooglyEye(0.082);
    eye.position.set(side * 0.16, 1.28, 0.23);
    eye.rotation.y = side * 0.42;
    group.add(eye);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.036, 0.06), darkInk);
    brow.position.set(side * 0.15, 1.35, 0.25);
    brow.rotation.y = side * 0.36;
    brow.rotation.z = side * 0.22;
    group.add(brow);
  }

  // Open bright yellow hooked beak pointing forward-left like photo
  const beakGroup = new THREE.Group();
  beakGroup.position.set(-0.04, 1.18, 0.28);
  beakGroup.rotation.y = -0.22;

  const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 12), beakYellow);
  upperBeak.rotation.x = Math.PI / 2 + 0.18;
  upperBeak.position.set(0, 0.04, 0.09);
  beakGroup.add(upperBeak);

  const hookTip = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.09, 10), beakYellow);
  hookTip.rotation.x = Math.PI - 0.15;
  hookTip.position.set(0, -0.02, 0.185);
  beakGroup.add(hookTip);

  const lowerBeak = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.17, 10), beakYellow);
  lowerBeak.rotation.x = Math.PI / 2 + 0.48;
  lowerBeak.position.set(0, -0.055, 0.065);
  beakGroup.add(lowerBeak);

  const mouthInner = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), darkInk);
  mouthInner.position.set(0, -0.01, 0.04);
  beakGroup.add(mouthInner);

  group.add(beakGroup);

  // Two tiers of wide sculpted brown clay wing feathers per side
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(side * 0.22, 0.88, -0.04);

    // Shoulder covert ridge
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), wingDarkBrown);
    shoulder.scale.set(1.5, 0.9, 0.8);
    shoulder.position.set(side * 0.16, 0.05, 0.02);
    wing.add(shoulder);

    // Outer primary feathers (7 layered paddles)
    const primaryCount = 7;
    for (let i = 0; i < primaryCount; i++) {
      const t = i / (primaryCount - 1);
      const len = 0.62 + Math.sin(t * Math.PI * 0.78) * 0.28;
      const angleZ = -0.35 + t * 0.98;
      const feather = createFeatherPaddle(
        len,
        0.16,
        0.055,
        i % 2 === 0 ? wingLightBrown : bodyBrown,
      );
      feather.scale.x = side;
      feather.rotation.z = side * angleZ;
      feather.rotation.y = side * (-0.15 + t * 0.12);
      feather.position.set(side * 0.06, -0.08 + t * 0.12, -i * 0.014);
      wing.add(feather);
    }

    // Inner secondary feather tier overlapping slightly in front
    const secondaryCount = 5;
    for (let i = 0; i < secondaryCount; i++) {
      const t = i / (secondaryCount - 1);
      const feather = createFeatherPaddle(0.45 + t * 0.1, 0.14, 0.05, wingDarkBrown);
      feather.scale.x = side;
      feather.rotation.z = side * (-0.28 + t * 0.72);
      feather.position.set(side * 0.03, -0.06 + t * 0.08, 0.045 - i * 0.01);
      wing.add(feather);
    }

    group.add(wing);
  }

  // Feathered legs and bright yellow 4-toed talons firmly on y = 0
  for (const side of [-1, 1]) {
    const legUpper = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), bodyBrown);
    legUpper.scale.set(0.95, 1.3, 0.95);
    legUpper.position.set(side * 0.16, 0.24, 0.05);
    group.add(legUpper);

    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 0.14, 10), beakYellow);
    ankle.position.set(side * 0.16, 0.09, 0.06);
    group.add(ankle);

    // 3 forward talons + 1 rear talon sitting flat on y = 0
    for (const spread of [-0.42, 0, 0.42]) {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), beakYellow);
      toe.scale.set(0.85, 0.75, 2.25);
      toe.position.set(
        side * 0.16 + Math.sin(spread) * 0.085,
        0.026,
        0.06 + Math.cos(spread) * 0.105,
      );
      toe.rotation.y = spread;
      group.add(toe);
    }
    const rearToe = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), beakYellow);
    rearToe.scale.set(0.85, 0.75, 1.7);
    rearToe.position.set(side * 0.16, 0.026, -0.02);
    group.add(rearToe);
  }

  tagSubtreePart(group, 'part-7');
  return group;
}
