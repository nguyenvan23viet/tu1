import * as THREE from 'three';

export interface OrangeArrowMesh {
  index: number;
  group: THREE.Group;
  material: THREE.MeshStandardMaterial;
}

/**
 * Creates a chunky beveled 3D orange arrow pointing toward +X.
 */
export function createOrangeArrow(index: number): OrangeArrowMesh {
  const group = new THREE.Group();

  const shape = new THREE.Shape();
  // Centered vertically on Y, pointing right (+X)
  shape.moveTo(-0.32, -0.15);
  shape.lineTo(0.06, -0.15);
  shape.lineTo(0.06, -0.32);
  shape.lineTo(0.4, 0);
  shape.lineTo(0.06, 0.32);
  shape.lineTo(0.06, 0.15);
  shape.lineTo(-0.32, 0.15);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  // Lay flat on XZ plane so arrow points +X and rests cleanly above floor
  geo.rotateX(-Math.PI / 2);

  const material = new THREE.MeshStandardMaterial({
    color: 0xff6b1a,
    roughness: 0.56,
    metalness: 0.04,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.partId = 'part-10';
  mesh.userData.arrowIndex = index;

  group.add(mesh);
  group.userData.partId = 'part-10';
  group.userData.arrowIndex = index;

  return { index, group, material };
}

export interface PracticeMarkers {
  root: THREE.Group;
  slotPlates: THREE.Mesh[];
  slotRings: THREE.Mesh[];
  arrowSlots: THREE.Mesh[];
}

function createDashedRectOutline(width: number, depth: number, color: number): THREE.LineLoop {
  const hw = width / 2;
  const hd = depth / 2;
  const pts = [
    new THREE.Vector3(-hw, 0, -hd),
    new THREE.Vector3(hw, 0, -hd),
    new THREE.Vector3(hw, 0, hd),
    new THREE.Vector3(-hw, 0, hd),
  ];
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.85,
  });
  return new THREE.LineLoop(geo, mat);
}

/**
 * Practice mode visual targets: 6 diorama slot pads, 6 front desk staging outlines,
 * and 5 interactive orange arrow placement pads.
 */
export function createPracticeMarkers(
  slotX: readonly number[],
  arrowX: readonly number[],
  slotZ: number,
  stagingZ: number,
  floorY: number,
): PracticeMarkers {
  const root = new THREE.Group();
  const slotPlates: THREE.Mesh[] = [];
  const slotRings: THREE.Mesh[] = [];
  const arrowSlots: THREE.Mesh[] = [];

  for (let i = 0; i < slotX.length; i++) {
    const x = slotX[i];

    // Clickable invisible/subtle slot plate on diorama floor
    const plateGeo = new THREE.PlaneGeometry(2.15, 2.05);
    plateGeo.rotateX(-Math.PI / 2);
    const plateMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.set(x, floorY + 0.008, slotZ);
    plate.userData.practiceSlotIndex = i;
    root.add(plate);
    slotPlates.push(plate);

    // Outline border on diorama floor
    const outline = createDashedRectOutline(2.15, 2.05, 0xf8f3d4);
    outline.position.set(x, floorY + 0.012, slotZ);
    root.add(outline);

    // Validation status ring around diorama slot
    const ringGeo = new THREE.RingGeometry(1.06, 1.18, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x2ec75a,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(x, floorY + 0.015, slotZ);
    root.add(ring);
    slotRings.push(ring);

    // Staging tray outline directly on wooden table (y = 0)
    const trayOutline = createDashedRectOutline(2.1, 1.98, 0x8e673e);
    trayOutline.position.set(x, 0.01, stagingZ);
    root.add(trayOutline);
  }

  for (let i = 0; i < arrowX.length; i++) {
    const shape = new THREE.Shape();
    shape.moveTo(-0.32, -0.15);
    shape.lineTo(0.06, -0.15);
    shape.lineTo(0.06, -0.32);
    shape.lineTo(0.4, 0);
    shape.lineTo(0.06, 0.32);
    shape.lineTo(0.06, 0.15);
    shape.lineTo(-0.32, 0.15);
    shape.closePath();

    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff8c42,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const arrowTarget = new THREE.Mesh(geo, mat);
    arrowTarget.position.set(arrowX[i], floorY + 0.014, slotZ);
    arrowTarget.userData.practiceArrowIndex = i;
    root.add(arrowTarget);
    arrowSlots.push(arrowTarget);
  }

  return { root, slotPlates, slotRings, arrowSlots };
}
