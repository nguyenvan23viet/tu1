import * as THREE from 'three';
import type { TrungTextureBundle } from './trungTextures';

export interface FlutteringFlag {
  group: THREE.Group;
  cloth: THREE.Mesh;
  basePhase: number;
}

export interface RiverBoatRig {
  group: THREE.Group;
  sail: THREE.Mesh;
  phase: number;
}

function makeMat(
  color: number,
  roughness = 0.72,
  metalness = 0.04,
  extra?: Partial<THREE.MeshStandardMaterialParameters>,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra,
  });
}

function setShadowRecursive(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

/**
 * Builds a clay-style war elephant aligned along local +Z, with feet grounded cleanly at y = 0.
 * Saddle top rests near y = 1.46 for mounting riders.
 */
export function createWarElephant(
  textures: TrungTextureBundle,
  options: { bodyColor: number; isHan?: boolean; tuskScale?: number },
): THREE.Group {
  const group = new THREE.Group();
  const skinMat = makeMat(options.bodyColor, 0.84, 0.02);
  const innerEarMat = makeMat(options.isHan ? 0x45454b : 0x9e8f8a, 0.88, 0.01);
  const ivoryMat = makeMat(0xf8f3e4, 0.36, 0.05);
  const nailMat = makeMat(0xebe3cf, 0.52, 0.02);
  const eyeMat = makeMat(0x111827, 0.2, 0.1);
  const goldMat = makeMat(0xeab308, 0.32, 0.55);

  // Barrel torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.68, 22, 18), skinMat);
  torso.scale.set(0.88, 0.92, 1.38);
  torso.position.set(0, 0.92, 0);
  group.add(torso);

  // Sculpted shoulder & hip mass
  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.56, 18, 14), skinMat);
  shoulder.scale.set(0.92, 0.95, 0.9);
  shoulder.position.set(0, 0.96, 0.44);
  group.add(shoulder);

  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.53, 18, 14), skinMat);
  rump.scale.set(0.92, 0.92, 0.95);
  rump.position.set(0, 0.9, -0.48);
  group.add(rump);

  // Draped crimson-and-gold caparison saddle blanket
  const saddleClothMat = new THREE.MeshStandardMaterial({
    map: textures.caparisonCloth,
    roughness: 0.78,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const saddleArch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.66, 1.05, 22, 1, true, -Math.PI * 0.62, Math.PI * 1.24),
    saddleClothMat,
  );
  saddleArch.rotation.z = Math.PI / 2;
  saddleArch.rotation.y = Math.PI / 2;
  saddleArch.position.set(0, 0.94, -0.02);
  saddleArch.scale.set(1.02, 0.94, 0.98);
  group.add(saddleArch);

  const saddleSeat = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.11, 0.78),
    makeMat(0xb91c1c, 0.72),
  );
  saddleSeat.position.set(0, 1.48, 0.02);
  group.add(saddleSeat);

  const saddleRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 8, 18), goldMat);
  saddleRim.rotation.x = Math.PI / 2;
  saddleRim.position.set(0, 1.54, 0.02);
  group.add(saddleRim);

  // 4 thick columnar legs grounded accurately at y = 0
  const legOffsets: Array<[number, number]> = [
    [-0.31, 0.48],
    [0.31, 0.48],
    [-0.29, -0.45],
    [0.29, -0.45],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.72, 14), skinMat);
    leg.position.set(lx, 0.36, lz);
    group.add(leg);

    const footPad = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.09, 14), skinMat);
    footPad.position.set(lx, 0.045, lz);
    group.add(footPad);

    for (const tx of [-0.08, 0, 0.08]) {
      const nail = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), nailMat);
      nail.scale.set(1, 0.7, 0.8);
      nail.position.set(lx + tx, 0.045, lz + 0.18);
      group.add(nail);
    }
  }

  // Head assembly
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.12, 0.88);
  group.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 16), skinMat);
  cranium.scale.set(0.95, 1.04, 0.96);
  headGroup.add(cranium);

  // Decorative head harness / ceremonial brow cloth
  const headCloth = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.36, 0.22),
    makeMat(options.isHan ? 0xdc2626 : 0xb91c1c, 0.68),
  );
  headCloth.position.set(0, 0.2, 0.28);
  headCloth.rotation.x = -0.35;
  headGroup.add(headCloth);

  const crownBoss = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), goldMat);
  crownBoss.scale.set(1.2, 1, 0.6);
  crownBoss.position.set(0, 0.25, 0.4);
  headGroup.add(crownBoss);

  // Eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 10), eyeMat);
    eye.position.set(side * 0.34, 0.08, 0.28);
    headGroup.add(eye);

    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.42, 0.06, -0.08);
    earGroup.rotation.y = side * -0.45;
    earGroup.rotation.z = side * -0.14;
    const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), skinMat);
    earOuter.scale.set(0.18, 1.12, 0.85);
    const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), innerEarMat);
    earInner.scale.set(0.14, 0.9, 0.72);
    earInner.position.set(side * 0.025, 0, 0.02);
    earGroup.add(earOuter, earInner);
    headGroup.add(earGroup);
  }

  // Upward curled heroic trunk
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.08, 0.38),
    new THREE.Vector3(0, -0.26, 0.66),
    new THREE.Vector3(0, -0.15, 0.94),
    new THREE.Vector3(0, 0.22, 1.05),
    new THREE.Vector3(0, 0.48, 0.92),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 18, 0.11, 10, false), skinMat);
  headGroup.add(trunk);

  const trunkTip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), skinMat);
  trunkTip.position.set(0, 0.48, 0.91);
  headGroup.add(trunkTip);

  // Curved ivory tusks
  const tScale = options.tuskScale ?? 1.0;
  for (const side of [-1, 1]) {
    const tuskCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.2, -0.16, 0.34),
      new THREE.Vector3(side * 0.26, -0.18, 0.68 * tScale),
      new THREE.Vector3(side * 0.23, 0.04, 0.94 * tScale),
    ]);
    const tusk = new THREE.Mesh(
      new THREE.TubeGeometry(tuskCurve, 12, 0.048 * tScale, 10, false),
      ivoryMat,
    );
    headGroup.add(tusk);
  }

  // Short rope tail
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.44, 8), skinMat);
  tail.position.set(0, 0.68, -1.0);
  tail.rotation.x = 0.25;
  group.add(tail);

  setShadowRecursive(group);
  return group;
}

/**
 * Builds seated sculpted figurine of Trưng Trắc or Trưng Nhị with armor, golden cape, and weapons.
 */
export function createTrungSister(options: { sister: 'trung-trac' | 'trung-nhi' }): THREE.Group {
  const group = new THREE.Group();
  const isTrac = options.sister === 'trung-trac';

  const skinMat = makeMat(0xf4c4a2, 0.68, 0.02);
  const hairMat = makeMat(0x1e1b18, 0.65, 0.04);
  const armorGoldMat = makeMat(0xe5a922, 0.35, 0.48);
  const tunicRedMat = makeMat(isTrac ? 0xc81e1e : 0xb91c1c, 0.72, 0.05);
  const skirtTealMat = makeMat(isTrac ? 0x15808d : 0x0f766e, 0.72, 0.05);
  const capeGoldMat = makeMat(0xfacc15, 0.62, 0.06, { side: THREE.DoubleSide });
  const shaftMat = makeMat(0x7c4a22, 0.75, 0.04);
  const steelMat = makeMat(0xe2e8f0, 0.24, 0.78);
  const leatherMat = makeMat(0x4b2e1b, 0.78, 0.05);

  // Seated legs straddling the elephant saddle
  for (const side of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.36, 10), skirtTealMat);
    thigh.position.set(side * 0.22, -0.06, 0.06);
    thigh.rotation.z = side * 0.58;
    thigh.rotation.x = 0.35;
    group.add(thigh);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.36, 10), leatherMat);
    shin.position.set(side * 0.34, -0.32, 0.13);
    shin.rotation.z = side * 0.1;
    group.add(shin);
  }

  // Layered ceremonial battle skirt
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.31, 0.36, 14), skirtTealMat);
  skirt.position.set(0, 0.14, 0);
  group.add(skirt);

  const redApron = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.28), tunicRedMat);
  redApron.position.set(0, 0.15, 0.03);
  group.add(redApron);

  // Torso & golden armored cuirass
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.44, 14), tunicRedMat);
  torso.position.set(0, 0.48, 0);
  group.add(torso);

  const armorChest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.26), armorGoldMat);
  armorChest.position.set(0, 0.5, 0.02);
  group.add(armorChest);

  // Shoulder pauldrons
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), armorGoldMat);
    pauldron.scale.set(1.1, 0.7, 1.0);
    pauldron.position.set(side * 0.2, 0.65, 0);
    group.add(pauldron);
  }

  // Billowing golden-yellow silk cape behind shoulders
  const capeGeo = new THREE.PlaneGeometry(0.74, 0.92, 6, 8);
  const pos = capeGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const t = (0.46 - py) / 0.92;
    const flutterZ = -t * 0.55 - Math.sin(px * 4.5) * 0.08 * t;
    pos.setZ(i, flutterZ);
  }
  capeGeo.computeVertexNormals();
  const cape = new THREE.Mesh(capeGeo, capeGoldMat);
  cape.position.set(0, 0.35, -0.2);
  cape.rotation.x = 0.45;
  group.add(cape);

  // Head & facial detail
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.1, 10), skinMat);
  neck.position.set(0, 0.73, 0.01);
  group.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 14), skinMat);
  head.scale.set(0.95, 1.05, 0.95);
  head.position.set(0, 0.89, 0.02);
  group.add(head);

  const eyeMat = makeMat(0x111827, 0.25, 0.05);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeMat);
    eye.position.set(side * 0.055, 0.91, 0.155);
    group.add(eye);
  }
  const lips = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.018, 0.02), makeMat(0xdc2626, 0.45));
  lips.position.set(0, 0.83, 0.16);
  group.add(lips);

  // Hair & royal red-gold war headdress
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), hairMat);
  hairBack.position.set(0, 0.91, -0.02);
  group.add(hairBack);

  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), hairMat);
  bun.position.set(0, 1.09, -0.03);
  group.add(bun);

  const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.165, 0.11, 14), tunicRedMat);
  crownBand.position.set(0, 1.01, 0.01);
  group.add(crownBand);

  const crownCrest = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 6), armorGoldMat);
  crownCrest.position.set(0, 1.15, 0.03);
  group.add(crownCrest);

  // Arms & heroic weapons
  // Right raised arm holding tall spear
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.22, 0.62, 0.02);
  rightArm.rotation.z = -0.65;
  rightArm.rotation.x = -0.4;
  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.42, 10), skinMat);
  rUpper.position.set(0, 0.18, 0.06);
  rightArm.add(rUpper);

  const spear = new THREE.Group();
  spear.position.set(0, 0.34, 0.09);
  spear.rotation.x = 0.25;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.85, 8), shaftMat);
  spear.add(shaft);
  const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 6), steelMat);
  spearTip.position.set(0, 1.02, 0);
  spear.add(spearTip);
  rightArm.add(spear);
  group.add(rightArm);

  // Left arm: Trưng Trắc holds reins/command gesture; Trưng Nhị raises curved broadsword!
  const leftArm = new THREE.Group();
  leftArm.position.set(0.22, 0.6, 0.02);
  if (isTrac) {
    leftArm.rotation.x = 0.72;
    leftArm.rotation.z = 0.22;
    const lArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.38, 10), skinMat);
    lArmMesh.position.set(0, -0.14, 0.1);
    leftArm.add(lArmMesh);
  } else {
    leftArm.rotation.z = 0.55;
    leftArm.rotation.x = -0.35;
    const lArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.4, 10), skinMat);
    lArmMesh.position.set(0, 0.18, 0.05);
    leftArm.add(lArmMesh);

    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8), armorGoldMat);
    hilt.position.set(0, 0.36, 0.08);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.04), armorGoldMat);
    guard.position.set(0, 0.46, 0.08);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.018), steelMat);
    blade.position.set(0.02, 0.8, 0.08);
    blade.rotation.z = -0.12;
    leftArm.add(hilt, guard, blade);
  }
  group.add(leftArm);

  setShadowRecursive(group);
  return group;
}

/**
 * Builds a handcrafted clay soldier figurine grounded accurately at y = 0.
 */
export function createSoldier(options: {
  faction: 'rebel' | 'han';
  hasShield?: boolean;
  weapon: 'spear' | 'sword';
  poseSeed: number;
}): THREE.Group {
  const group = new THREE.Group();
  const isHan = options.faction === 'han';

  const rebelTunics = [0xa16227, 0xb91c1c, 0x3f6212, 0xc2410c, 0x7c2d12];
  const tunicHex = isHan ? 0x334155 : rebelTunics[options.poseSeed % rebelTunics.length];

  const skinMat = makeMat(0xefc09e, 0.72, 0.02);
  const tunicMat = makeMat(tunicHex, 0.78, isHan ? 0.14 : 0.03);
  const pantsMat = makeMat(isHan ? 0x1e293b : 0x5c3d28, 0.82, 0.02);
  const helmetMat = makeMat(isHan ? 0x475569 : 0x1c1917, isHan ? 0.38 : 0.75, isHan ? 0.55 : 0.05);
  const shaftMat = makeMat(0x855327, 0.76, 0.04);
  const steelMat = makeMat(0xdbeafe, 0.26, 0.76);
  const accentRedMat = makeMat(0xb91c1c, 0.72, 0.04);

  // Two legs grounded at y = 0
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.04, 0.34, 8), pantsMat);
    leg.position.set(side * 0.065, 0.17, side * ((options.poseSeed % 3) - 1) * 0.03);
    group.add(leg);
  }

  // Body tunic / armor
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.36, 10), tunicMat);
  body.position.set(0, 0.48, 0);
  group.add(body);

  if (isHan) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.19), accentRedMat);
    trim.position.set(0, 0.36, 0);
    group.add(trim);
  }

  // Head + hair / helmet
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), skinMat);
  head.position.set(0, 0.76, 0);
  group.add(head);

  if (isHan) {
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.118, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
      helmetMat,
    );
    helmet.position.set(0, 0.78, 0);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.145, 0.03, 12), helmetMat);
    brim.position.set(0, 0.78, 0);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 6), accentRedMat);
    crest.position.set(0, 0.92, 0);
    group.add(helmet, brim, crest);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
      helmetMat,
    );
    hair.position.set(0, 0.78, -0.01);
    const headband = new THREE.Mesh(
      new THREE.CylinderGeometry(0.108, 0.108, 0.04, 12),
      accentRedMat,
    );
    headband.position.set(0, 0.81, 0);
    const topknot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), helmetMat);
    topknot.position.set(0, 0.9, -0.02);
    group.add(hair, headband, topknot);
  }

  // Right weapon arm angled forward-upward
  const weaponArm = new THREE.Group();
  weaponArm.position.set(-0.13, 0.58, 0);
  weaponArm.rotation.x = -0.58 + (options.poseSeed % 3) * 0.18;
  weaponArm.rotation.z = -0.15;

  const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.26, 8), skinMat);
  rArm.position.set(0, 0.06, 0.08);
  rArm.rotation.x = Math.PI / 2;
  weaponArm.add(rArm);

  if (options.weapon === 'spear') {
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.08, 6), shaftMat);
    spear.position.set(0, 0.24, 0.24);
    spear.rotation.x = 0.45;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 5), steelMat);
    tip.position.set(0, 0.74, 0.49);
    tip.rotation.x = 0.45;
    weaponArm.add(spear, tip);
  } else {
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.42, 0.014), steelMat);
    sword.position.set(0, 0.24, 0.18);
    sword.rotation.x = 0.25;
    weaponArm.add(sword);
  }
  group.add(weaponArm);

  // Left arm (+ optional round shield for Han defenders)
  const leftArm = new THREE.Group();
  leftArm.position.set(0.13, 0.56, 0);
  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.24, 8), skinMat);
  lArm.position.set(0, -0.06, 0.08);
  lArm.rotation.x = 0.8;
  leftArm.add(lArm);

  if (options.hasShield) {
    const shieldMat = makeMat(0x6b2c20, 0.65, 0.18);
    const bossMat = makeMat(0xd4a337, 0.35, 0.62);
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 16), shieldMat);
    shield.rotation.x = Math.PI / 2;
    shield.position.set(0.04, -0.02, 0.22);
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), bossMat);
    boss.position.set(0.04, -0.02, 0.24);
    leftArm.add(shield, boss);
  }
  group.add(leftArm);

  setShadowRecursive(group);
  return group;
}

/**
 * Builds a wooden flagpole with double-sided textured war banner cloth.
 */
export function createBattleFlag(
  texture: THREE.Texture,
  poleHeight: number,
  flagW: number,
  flagH: number,
  phase = 0,
): FlutteringFlag {
  const group = new THREE.Group();
  const poleMat = makeMat(0x784a22, 0.72, 0.05);
  const finialMat = makeMat(0xeab308, 0.32, 0.5);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, poleHeight, 8), poleMat);
  pole.position.y = poleHeight / 2;
  group.add(pole);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), finialMat);
  finial.position.y = poleHeight + 0.03;
  group.add(finial);

  const clothGeo = new THREE.PlaneGeometry(flagW, flagH, 8, 4);
  clothGeo.translate(flagW / 2, 0, 0);
  const clothMat = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.68,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const cloth = new THREE.Mesh(clothGeo, clothMat);
  cloth.position.set(0, poleHeight - flagH / 2 - 0.06, 0);
  group.add(cloth);

  setShadowRecursive(group);
  return { group, cloth, basePhase: phase };
}

/**
 * Builds a folded paper/wood boat with white billowing triangular sail grounded near water line.
 */
export function createRiverBoat(phase = 0): RiverBoatRig {
  const group = new THREE.Group();
  const paperMat = makeMat(0xd6c7a9, 0.8, 0.02, { side: THREE.DoubleSide });
  const hullDarkMat = makeMat(0x8e6b43, 0.82, 0.02);
  const mastMat = makeMat(0x784a22, 0.75, 0.04);
  const sailMat = makeMat(0xf8fafc, 0.65, 0.02, { side: THREE.DoubleSide });

  // Tapered folded paper boat hull along local X axis
  const hullCenter = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.56, 4), paperMat);
  hullCenter.rotation.z = Math.PI / 2;
  hullCenter.rotation.x = Math.PI / 4;
  hullCenter.scale.set(0.65, 1, 1.35);
  hullCenter.position.set(0.24, 0.08, 0);

  const hullStern = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.56, 4), paperMat);
  hullStern.rotation.z = -Math.PI / 2;
  hullStern.rotation.x = Math.PI / 4;
  hullStern.scale.set(0.65, 1, 1.35);
  hullStern.position.set(-0.24, 0.08, 0);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.24), hullDarkMat);
  deck.position.set(0, 0.14, 0);
  group.add(hullCenter, hullStern, deck);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.72, 6), mastMat);
  mast.position.set(-0.02, 0.48, 0);
  group.add(mast);

  // Triangular folded white paper sail
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0.16);
  sailShape.lineTo(0.42, 0.24);
  sailShape.lineTo(0.02, 0.82);
  sailShape.closePath();
  const sailGeo = new THREE.ShapeGeometry(sailShape);
  const sail = new THREE.Mesh(sailGeo, sailMat);
  sail.position.set(-0.02, 0.02, 0.01);
  group.add(sail);

  // Two slender oars
  for (const side of [-1, 1]) {
    const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.42, 6), mastMat);
    oar.position.set(0.05, 0.1, side * 0.2);
    oar.rotation.x = side * 1.15;
    group.add(oar);
  }

  setShadowRecursive(group);
  return { group, sail, phase };
}

/**
 * Builds a ringed-trunk craft palm tree with 7 radiating drooping paper palm fronds (y = 0 at base).
 */
export function createPalmTree(height = 2.15): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = makeMat(0x7c4a24, 0.85, 0.02);
  const frondLightMat = makeMat(0x2fb344, 0.65, 0.02, { side: THREE.DoubleSide });
  const frondDarkMat = makeMat(0x1f8e34, 0.68, 0.02, { side: THREE.DoubleSide });

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.06, height * 0.4, 0.04),
    new THREE.Vector3(-0.02, height * 0.78, 0.02),
    new THREE.Vector3(0, height, 0),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.095, 8, false), trunkMat);
  group.add(trunk);

  // Paper palm fronds curving outward & drooping softly
  const frondCount = 7;
  for (let i = 0; i < frondCount; i++) {
    const angle = (i / frondCount) * Math.PI * 2 + 0.2;
    const frondHolder = new THREE.Group();
    frondHolder.position.set(0, height - 0.03, 0);
    frondHolder.rotation.y = angle;

    const frondGeo = new THREE.PlaneGeometry(0.28, 1.08, 2, 7);
    const pos = frondGeo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const px = pos.getX(k);
      const py = pos.getY(k); // -0.54 .. +0.54
      const t = (py + 0.54) / 1.08; // 0 base -> 1 tip
      const taper = Math.sin(t * Math.PI) * 1.15;
      pos.setX(k, px * Math.max(0.18, taper));
      pos.setZ(k, t * 0.92);
      pos.setY(k, Math.sin(t * Math.PI * 0.8) * 0.22 - t * t * 0.45);
    }
    frondGeo.computeVertexNormals();
    const frond = new THREE.Mesh(frondGeo, i % 2 === 0 ? frondLightMat : frondDarkMat);
    frond.position.set(0, 0.02, 0);
    frondHolder.add(frond);
    group.add(frondHolder);
  }

  setShadowRecursive(group);
  return group;
}

/**
 * Builds a gnarled multi-branched broadleaf tree covered with craft-sponge green foliage puffs.
 */
export function createBroadleafTree(scale = 1.0, seed = 1): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = makeMat(0x6b4122, 0.88, 0.02);
  const leafPalette = [
    makeMat(0x2c9436, 0.88, 0.01),
    makeMat(0x47b43c, 0.86, 0.01),
    makeMat(0x1e6f29, 0.9, 0.01),
  ];

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.45, 9), trunkMat);
  trunk.position.y = 0.72;
  group.add(trunk);

  const roots = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.26, 8), trunkMat);
  roots.position.y = 0.13;
  group.add(roots);

  const canopyCenters: Array<[number, number, number, number]> = [
    [0, 1.85, 0, 0.68],
    [-0.55, 1.58, 0.28, 0.52],
    [0.58, 1.56, -0.22, 0.54],
    [0.12, 1.62, 0.56, 0.48],
    [-0.24, 1.68, -0.52, 0.5],
    [0.24, 2.28, 0.12, 0.44],
    [-0.36, 2.15, -0.14, 0.42],
  ];

  canopyCenters.forEach(([cx, cy, cz, cr], idx) => {
    const puff = new THREE.Mesh(
      new THREE.IcosahedronGeometry(cr, 1),
      leafPalette[(idx + seed) % leafPalette.length],
    );
    puff.position.set(cx, cy, cz);
    puff.rotation.set(idx * 0.7, seed * 0.9 + idx, idx * 0.4);
    puff.scale.set(1.12, 0.9, 1.06);
    group.add(puff);
  });

  group.scale.setScalar(scale);
  setShadowRecursive(group);
  return group;
}
