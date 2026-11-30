import * as THREE from 'three';
import type { VietnamTextureBundle } from './vietnamTextures';

function setShadowRecursive(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function makeWoodExtrudePair(
  textures: VietnamTextureBundle,
  topTone: 'walnut' | 'oak' | 'maple' | 'birch' | 'ash' | 'amber',
): [THREE.MeshStandardMaterial, THREE.MeshStandardMaterial] {
  return [
    new THREE.MeshStandardMaterial({
      map: textures.woods[topTone],
      roughness: 0.72,
      metalness: 0.04,
    }),
    new THREE.MeshStandardMaterial({
      map: textures.laserEdge,
      roughness: 0.85,
      metalness: 0.02,
    }),
  ];
}

/**
 * 3D laser-cut wooden compass rose with N/E/S/W carved wood letters matching the photo's left ornament.
 */
export function createWoodenCompassRose(textures: VietnamTextureBundle): THREE.Group {
  const group = new THREE.Group();
  const darkMats = makeWoodExtrudePair(textures, 'walnut');
  const lightMats = makeWoodExtrudePair(textures, 'amber');

  const extrudeShape = (pts: Array<[number, number]>, depth: number, mats: THREE.Material[]) => {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      shape.lineTo(pts[i][0], pts[i][1]);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.008,
      bevelSegments: 1,
    });
    return new THREE.Mesh(geo, mats);
  };

  // Diagonal 4 minor points (NE, SE, SW, NW)
  for (let i = 0; i < 4; i++) {
    const angle = Math.PI / 4 + (i * Math.PI) / 2;
    const arm = new THREE.Group();
    arm.rotation.z = angle;
    arm.add(
      extrudeShape(
        [
          [0, 0],
          [0.76, 0],
          [0.16, 0.14],
        ],
        0.11,
        lightMats,
      ),
    );
    arm.add(
      extrudeShape(
        [
          [0, 0],
          [0.16, -0.14],
          [0.76, 0],
        ],
        0.11,
        darkMats,
      ),
    );
    group.add(arm);
  }

  // Cardinal 4 major points (E, N, W, S)
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const arm = new THREE.Group();
    arm.rotation.z = angle;
    arm.add(
      extrudeShape(
        [
          [0, 0],
          [1.22, 0],
          [0.22, 0.2],
        ],
        0.16,
        darkMats,
      ),
    );
    arm.add(
      extrudeShape(
        [
          [0, 0],
          [0.22, -0.2],
          [1.22, 0],
        ],
        0.16,
        lightMats,
      ),
    );
    group.add(arm);
  }

  // Ring collar & center boss
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 8, 32), darkMats[0]);
  ring.position.z = 0.09;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 16), darkMats[0]);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 0.11;
  group.add(ring, hub);

  // Cardinal N/E/S/W crisp wooden letters
  const letterConfigs: Array<{ key: 'N' | 'E' | 'S' | 'W'; x: number; y: number }> = [
    { key: 'N', x: 0, y: 1.48 },
    { key: 'E', x: 1.48, y: 0 },
    { key: 'S', x: 0, y: -1.48 },
    { key: 'W', x: -1.52, y: 0 },
  ];
  for (const cfg of letterConfigs) {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.48, 0.48),
      new THREE.MeshBasicMaterial({
        map: textures.compassLetterTextures[cfg.key],
        transparent: true,
        alphaTest: 0.15,
      }),
    );
    plane.position.set(cfg.x, cfg.y, 0.1);
    group.add(plane);
  }

  setShadowRecursive(group);
  return group;
}

/**
 * Builds a small wooden airplane wall cutout matching the reference map ornaments.
 */
export function createWoodenAirplane(textures: VietnamTextureBundle, scale = 0.85): THREE.Group {
  const group = new THREE.Group();
  const mats = makeWoodExtrudePair(textures, 'maple');

  const shape = new THREE.Shape();
  shape.moveTo(0, 0.52);
  shape.lineTo(0.08, 0.2);
  shape.lineTo(0.56, -0.05);
  shape.lineTo(0.54, -0.16);
  shape.lineTo(0.08, -0.04);
  shape.lineTo(0.06, -0.34);
  shape.lineTo(0.24, -0.46);
  shape.lineTo(0.22, -0.53);
  shape.lineTo(0, -0.44);
  shape.lineTo(-0.22, -0.53);
  shape.lineTo(-0.24, -0.46);
  shape.lineTo(-0.06, -0.34);
  shape.lineTo(-0.08, -0.04);
  shape.lineTo(-0.54, -0.16);
  shape.lineTo(-0.56, -0.05);
  shape.lineTo(-0.08, 0.2);
  shape.closePath();

  const mesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.008,
    }),
    mats,
  );
  group.add(mesh);
  group.scale.setScalar(scale);
  setShadowRecursive(group);
  return group;
}

/**
 * Builds a stylized dual-sail wooden sailboat cutout floating in Biển Đông.
 */
export function createWoodenSailboat(textures: VietnamTextureBundle, scale = 0.9): THREE.Group {
  const group = new THREE.Group();
  const hullMats = makeWoodExtrudePair(textures, 'walnut');
  const sailMats = makeWoodExtrudePair(textures, 'maple');

  const hull = new THREE.Shape();
  hull.moveTo(-0.55, -0.12);
  hull.lineTo(0.55, -0.12);
  hull.lineTo(0.36, -0.36);
  hull.lineTo(-0.38, -0.36);
  hull.closePath();
  group.add(
    new THREE.Mesh(
      new THREE.ExtrudeGeometry(hull, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.008,
      }),
      hullMats,
    ),
  );

  const mainSail = new THREE.Shape();
  mainSail.moveTo(-0.36, -0.04);
  mainSail.lineTo(-0.02, -0.04);
  mainSail.lineTo(-0.06, 0.56);
  mainSail.closePath();
  group.add(
    new THREE.Mesh(
      new THREE.ExtrudeGeometry(mainSail, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.008,
      }),
      sailMats,
    ),
  );

  const jibSail = new THREE.Shape();
  jibSail.moveTo(0.05, -0.04);
  jibSail.lineTo(0.46, -0.04);
  jibSail.lineTo(0.06, 0.44);
  jibSail.closePath();
  group.add(
    new THREE.Mesh(
      new THREE.ExtrudeGeometry(jibSail, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.008,
      }),
      sailMats,
    ),
  );

  group.scale.setScalar(scale);
  setShadowRecursive(group);
  return group;
}

/**
 * Builds a sleek wooden shark/sea creature cutout silhouette matching the reference map ornaments.
 */
export function createWoodenShark(textures: VietnamTextureBundle, scale = 0.85): THREE.Group {
  const group = new THREE.Group();
  const mats = makeWoodExtrudePair(textures, 'oak');

  const shape = new THREE.Shape();
  shape.moveTo(-0.62, 0.02);
  shape.quadraticCurveTo(-0.32, 0.19, -0.02, 0.14);
  shape.lineTo(0.08, 0.34);
  shape.lineTo(0.16, 0.12);
  shape.quadraticCurveTo(0.38, 0.08, 0.56, 0.04);
  shape.lineTo(0.72, 0.2);
  shape.lineTo(0.62, 0.0);
  shape.lineTo(0.72, -0.18);
  shape.lineTo(0.55, -0.04);
  shape.quadraticCurveTo(0.25, -0.1, -0.05, -0.1);
  shape.lineTo(-0.18, -0.22);
  shape.lineTo(-0.22, -0.08);
  shape.quadraticCurveTo(-0.44, -0.08, -0.62, 0.02);

  group.add(
    new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.008,
      }),
      mats,
    ),
  );
  group.scale.setScalar(scale);
  setShadowRecursive(group);
  return group;
}

/**
 * Builds crisp cutout wooden wall typography ("Biển Đông", "Hoàng Sa", "Trường Sa").
 */
export function createWoodenCutoutLabel(texture: THREE.Texture, w: number, h: number): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      alphaTest: 0.15,
    }),
  );
  return mesh;
}
