import * as THREE from 'three';
import type { BachDangTextureBundle } from './bachDangTextures';

export interface FlutteringShipFlag {
  cloth: THREE.Mesh;
  phase: number;
}

export interface StakeProp {
  group: THREE.Group;
  foamRing: THREE.Mesh;
  baseY: number;
  tipY: number;
}

export interface WarshipRig {
  group: THREE.Group;
  flags: FlutteringShipFlag[];
  draftOffset: number;
}

function makeMat(
  color: number,
  roughness = 0.78,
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
 * Mangrove tree with arching stilt roots and layered clay-green foliage pads (y = 0 at ground).
 */
export function createMangroveTree(scale = 1.0, seed = 1): THREE.Group {
  const group = new THREE.Group();
  const rootWoodMat = makeMat(0x6b4426, 0.88, 0.02);
  const foliagePalette = [
    makeMat(0x228b3b, 0.82, 0.02),
    makeMat(0x4ade80, 0.78, 0.02),
    makeMat(0x166534, 0.86, 0.02),
    makeMat(0x65a30d, 0.8, 0.02),
  ];

  // Central trunk suspended slightly above stilt roots
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.05, 8), rootWoodMat);
  trunk.position.y = 0.92;
  trunk.rotation.z = ((seed % 3) - 1) * 0.08;
  group.add(trunk);

  // 6 arching stilt/prop roots anchoring into tidal mudflat
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + seed * 0.45;
    const reach = 0.42 + (i % 2) * 0.14;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(angle) * 0.05, 0.54, Math.sin(angle) * 0.05),
      new THREE.Vector3(Math.cos(angle) * (reach * 0.55), 0.34, Math.sin(angle) * (reach * 0.55)),
      new THREE.Vector3(Math.cos(angle) * reach, -0.05, Math.sin(angle) * reach),
    ]);
    const rootMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.036, 6, false), rootWoodMat);
    group.add(rootMesh);
  }

  // Forked upper limbs & sculpted flat clay leaf clusters
  const crownNodes: Array<[number, number, number, number]> = [
    [0, 1.56, 0, 0.52],
    [-0.45, 1.38, 0.25, 0.42],
    [0.48, 1.4, -0.18, 0.44],
    [0.12, 1.44, 0.48, 0.38],
    [-0.18, 1.48, -0.44, 0.4],
    [0.24, 1.78, 0.08, 0.36],
  ];

  crownNodes.forEach(([cx, cy, cz, cr], idx) => {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.052, 0.55, 6), rootWoodMat);
    branch.position.set(cx * 0.5, (1.1 + cy) * 0.5, cz * 0.5);
    branch.lookAt(cx, cy, cz);
    branch.rotateX(Math.PI / 2);
    group.add(branch);

    const pad = new THREE.Mesh(
      new THREE.SphereGeometry(cr, 12, 10),
      foliagePalette[(idx + seed) % foliagePalette.length],
    );
    pad.scale.set(1.25, 0.38, 1.08);
    pad.position.set(cx, cy, cz);
    pad.rotation.set((idx % 2) * 0.14, seed * 0.6 + idx, ((idx % 3) - 1) * 0.12);
    group.add(pad);
  });

  group.scale.setScalar(scale);
  setShadowRecursive(group);
  return group;
}

/**
 * Sharpened iron-tipped wooden river stake anchored at y = 0 up to totalHeight, with dynamic foam ring.
 */
export function createWoodenStake(
  totalHeight: number,
  tiltX: number,
  tiltZ: number,
  barkTexture: THREE.Texture,
  baseY: number,
): StakeProp {
  const group = new THREE.Group();
  group.rotation.set(tiltX, 0, tiltZ);

  const woodMat = new THREE.MeshStandardMaterial({
    map: barkTexture,
    color: 0xa47a4d,
    roughness: 0.86,
  });
  const ironTipMat = makeMat(0x5c4028, 0.58, 0.18);

  const tipLen = 0.38;
  const shaftLen = Math.max(0.4, totalHeight - tipLen);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.088, shaftLen, 9), woodMat);
  shaft.position.y = shaftLen / 2;
  group.add(shaft);

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, tipLen, 8), ironTipMat);
  tip.position.y = shaftLen + tipLen / 2;
  group.add(tip);

  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const foamRing = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.165, 18), foamMat);
  foamRing.rotation.x = -Math.PI / 2;
  foamRing.visible = false;

  setShadowRecursive(group);
  const cosTilt = Math.cos(tiltX) * Math.cos(tiltZ);
  return {
    group,
    foamRing,
    baseY,
    tipY: baseY + totalHeight * cosTilt,
  };
}

function addDeckFlag(
  parent: THREE.Group,
  texture: THREE.Texture,
  x: number,
  y: number,
  z: number,
  poleH: number,
  w: number,
  h: number,
  phase: number,
  doubleFacingText = false,
): FlutteringShipFlag {
  const poleMat = makeMat(0x6b4121, 0.75);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, poleH, 7), poleMat);
  pole.position.set(x, y + poleH / 2, z);
  parent.add(pole);

  let cloth: THREE.Mesh;
  if (doubleFacingText) {
    const clothGeo = new THREE.BoxGeometry(w, h, 0.016);
    clothGeo.translate(w / 2, 0, 0);
    const edgeMat = makeMat(0x991b1b, 0.7);
    const faceMat = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.65,
    });
    cloth = new THREE.Mesh(clothGeo, [edgeMat, edgeMat, edgeMat, edgeMat, faceMat, faceMat]);
  } else {
    const clothGeo = new THREE.PlaneGeometry(w, h, 6, 3);
    clothGeo.translate(w / 2, 0, 0);
    cloth = new THREE.Mesh(
      clothGeo,
      new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.65,
        side: THREE.DoubleSide,
      }),
    );
  }
  cloth.position.set(x, y + poleH - h / 2 - 0.04, z);
  parent.add(cloth);
  return { cloth, phase };
}

/**
 * Miniature warrior figure on ship deck or riverbank ambush (y = 0 at feet).
 */
export function createAmbushWarrior(seed: number, faction: 'viet' | 'han' = 'viet'): THREE.Group {
  const group = new THREE.Group();
  const isHan = faction === 'han';
  const vietColors = [0x9a3412, 0x3f6212, 0xb45309, 0x7c2d12, 0x15803d];
  const tunicHex = isHan ? 0x334155 : vietColors[seed % vietColors.length];

  const skinMat = makeMat(0xf1c29b, 0.72);
  const tunicMat = makeMat(tunicHex, 0.8);
  const darkMat = makeMat(0x1f2937, 0.78);
  const crimsonMat = makeMat(0xdc2626, 0.68);
  const woodMat = makeMat(0x855327, 0.76);
  const steelMat = makeMat(0xe2e8f0, 0.28, 0.75);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.34, 9), tunicMat);
  torso.position.y = 0.25;
  group.add(torso);

  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.095, 0.07, 9), crimsonMat);
  sash.position.y = 0.2;
  group.add(sash);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), skinMat);
  head.position.y = 0.49;
  group.add(head);

  if (isHan) {
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.096, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
      darkMat,
    );
    helmet.position.y = 0.51;
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 6), crimsonMat);
    crest.position.y = 0.62;
    group.add(helmet, crest);
  } else {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), darkMat);
    hair.position.set(0, 0.51, -0.01);
    const headband = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.088, 0.032, 10),
      crimsonMat,
    );
    headband.position.y = 0.53;
    group.add(hair, headband);
  }

  // Raised arm + long bamboo spear
  const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.92, 6), woodMat);
  spear.position.set(0.1, 0.45, 0.14);
  spear.rotation.x = 0.52 - (seed % 3) * 0.14;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.12, 5), steelMat);
  tip.position.set(0.1, 0.87, 0.34);
  tip.rotation.x = spear.rotation.x;
  group.add(spear, tip);

  setShadowRecursive(group);
  return group;
}

/**
 * Builds either a nimble light Ngô Quyền boat or a heavy timber Southern Han warship.
 */
export function createWarship(
  textures: BachDangTextureBundle,
  options: {
    size: 'small' | 'large';
    faction: 'viet' | 'han';
    bannerType: 'viet' | 'nam-viet' | 'han';
    crewCount: number;
    phase: number;
  },
): WarshipRig {
  const group = new THREE.Group();
  const flags: FlutteringShipFlag[] = [];
  const isLarge = options.size === 'large';

  const hullWoodMat = makeMat(isLarge ? 0x7c4e29 : 0x8f5d34, 0.8, 0.04);
  const deckWoodMat = makeMat(0xb68a59, 0.82, 0.02);
  const trimWoodMat = makeMat(0x523117, 0.85, 0.04);
  const cabinMat = makeMat(isLarge ? 0xa3784a : 0x9c6e42, 0.84);

  const hullLen = isLarge ? 3.25 : 1.75;
  const hullW = isLarge ? 1.05 : 0.58;
  const hullH = isLarge ? 0.54 : 0.34;

  // Curved wooden hull boat body (aligned along X: bow +X, stern -X)
  const hullMid = new THREE.Mesh(new THREE.BoxGeometry(hullLen * 0.62, hullH, hullW), hullWoodMat);
  hullMid.position.y = hullH * 0.42;
  group.add(hullMid);

  const bow = new THREE.Mesh(new THREE.ConeGeometry(hullW * 0.52, hullLen * 0.38, 4), hullWoodMat);
  bow.rotation.z = -Math.PI / 2;
  bow.rotation.x = Math.PI / 4;
  bow.scale.set(0.75, 1, 1.0);
  bow.position.set(hullLen * 0.44, hullH * 0.55, 0);
  bow.rotation.y = -0.05;
  group.add(bow);

  const stern = new THREE.Mesh(new THREE.ConeGeometry(hullW * 0.5, hullLen * 0.34, 4), hullWoodMat);
  stern.rotation.z = Math.PI / 2;
  stern.rotation.x = Math.PI / 4;
  stern.scale.set(0.78, 1, 1.0);
  stern.position.set(-hullLen * 0.42, hullH * 0.58, 0);
  group.add(stern);

  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(hullLen * 0.68, 0.06, hullW * 0.92),
    deckWoodMat,
  );
  deck.position.y = hullH * 0.88;
  group.add(deck);

  // Gunwale rails along sides
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(hullLen * 0.66, 0.1, 0.05), trimWoodMat);
    rail.position.set(0, hullH * 0.94, side * (hullW * 0.44));
    group.add(rail);
  }

  // Deck cabin / roof shelter
  const cabinW = isLarge ? 1.08 : 0.56;
  const cabinH = isLarge ? 0.48 : 0.28;
  const cabinD = isLarge ? 0.62 : 0.36;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(cabinW, cabinH, cabinD), cabinMat);
  cabin.position.set(isLarge ? -0.22 : -0.06, hullH * 0.9 + cabinH / 2, 0);
  group.add(cabin);

  const cabinRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(
      cabinD * 0.56,
      cabinD * 0.56,
      cabinW + 0.08,
      10,
      1,
      false,
      0,
      Math.PI,
    ),
    trimWoodMat,
  );
  cabinRoof.rotation.z = Math.PI / 2;
  cabinRoof.position.set(cabin.position.x, hullH * 0.9 + cabinH, 0);
  group.add(cabinRoof);

  // Wooden oars extending down along both sides
  const oarCount = isLarge ? 4 : 2;
  for (let i = 0; i < oarCount; i++) {
    const ox = -hullLen * 0.22 + (i / Math.max(1, oarCount - 1)) * (hullLen * 0.44);
    for (const side of [-1, 1]) {
      const oar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.02, isLarge ? 0.72 : 0.48, 6),
        trimWoodMat,
      );
      oar.position.set(ox, hullH * 0.45, side * (hullW * 0.54));
      oar.rotation.x = side * 0.75;
      group.add(oar);
    }
  }

  // Warriors on deck
  for (let i = 0; i < options.crewCount; i++) {
    const warrior = createAmbushWarrior(i + (isLarge ? 10 : 1), options.faction);
    warrior.scale.setScalar(isLarge ? 0.76 : 0.68);
    const wx = -hullLen * 0.2 + ((i + 1) / (options.crewCount + 1)) * (hullLen * 0.52);
    const wz = ((i % 2) * 2 - 1) * (hullW * 0.22);
    warrior.position.set(wx, hullH * 0.9, wz);
    warrior.rotation.y = options.faction === 'viet' ? Math.PI / 2 : -Math.PI / 2;
    group.add(warrior);
  }

  // Flags & Banners matching photo
  if (options.bannerType === 'viet') {
    flags.push(
      addDeckFlag(
        group,
        textures.vietFlag,
        0.1,
        hullH * 0.9,
        0,
        isLarge ? 1.65 : 1.05,
        isLarge ? 0.95 : 0.62,
        isLarge ? 0.65 : 0.44,
        options.phase,
      ),
    );
  } else if (options.bannerType === 'nam-viet') {
    flags.push(
      addDeckFlag(
        group,
        textures.hanFlag,
        -0.3,
        hullH * 0.9 + cabinH * 0.85,
        0,
        1.25,
        0.78,
        0.78,
        options.phase,
      ),
    );
    flags.push(
      addDeckFlag(
        group,
        textures.namVietBanner,
        0.48,
        hullH * 0.9,
        0.08,
        1.85,
        0.58,
        0.95,
        options.phase + 1.2,
        true,
      ),
    );
  } else {
    flags.push(
      addDeckFlag(
        group,
        textures.hanFlag,
        -0.25,
        hullH * 0.9 + cabinH * 0.85,
        -0.06,
        1.2,
        0.75,
        0.75,
        options.phase,
      ),
    );
    flags.push(
      addDeckFlag(
        group,
        textures.hanPennant,
        0.48,
        hullH * 0.9,
        0.12,
        1.35,
        0.78,
        0.48,
        options.phase + 2.1,
        true,
      ),
    );
  }

  setShadowRecursive(group);
  return {
    group,
    flags,
    draftOffset: isLarge ? 0.24 : 0.1,
  };
}

/**
 * Builds a crisp angled tactical white label placard on a slim bamboo stand (y = 0 at base).
 */
export function createTacticalPlacard(
  texture: THREE.Texture,
  width: number,
  height: number,
  poleH: number,
): THREE.Group {
  const group = new THREE.Group();
  const stick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.02, poleH, 6),
    makeMat(0x855327, 0.8),
  );
  stick.position.y = poleH / 2;
  group.add(stick);

  const card = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.036), [
    makeMat(0xdbe2ea, 0.7),
    makeMat(0xdbe2ea, 0.7),
    makeMat(0xdbe2ea, 0.7),
    makeMat(0xdbe2ea, 0.7),
    new THREE.MeshBasicMaterial({ map: texture }),
    new THREE.MeshBasicMaterial({ map: texture }),
  ]);
  card.position.y = poleH + height * 0.35;
  card.rotation.x = -0.18;
  group.add(card);

  return group;
}
