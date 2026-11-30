import * as THREE from 'three';
import type { FoodChainLinkInfo, PartId } from '../../data/stemData';
import { WORLD_LAYOUT } from '../../data/stemData';
import type { TextureBundle } from '../textures';

export function createClayMaterial(color: number, roughness = 0.72): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.02,
  });
}

export function createPaperMaterial(color: number, roughness = 0.86): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
}

export function tagSubtreePart(root: THREE.Object3D, partId: PartId): void {
  root.traverse((obj) => {
    obj.userData.partId = partId;
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

/**
 * Creates a playful googly eye matching clay craft figures.
 * Eye forward axis is +Z.
 */
export function createGooglyEye(radius = 0.09): THREE.Group {
  const eye = new THREE.Group();

  const scleraGeo = new THREE.SphereGeometry(radius, 18, 14);
  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.0,
  });
  const sclera = new THREE.Mesh(scleraGeo, scleraMat);
  sclera.scale.set(1, 1, 0.72);
  eye.add(sclera);

  const pupilGeo = new THREE.SphereGeometry(radius * 0.52, 14, 12);
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x15181c,
    roughness: 0.14,
    metalness: 0.05,
  });
  const pupil = new THREE.Mesh(pupilGeo, pupilMat);
  pupil.scale.set(1, 1, 0.55);
  pupil.position.set(0, 0, radius * 0.54);
  eye.add(pupil);

  const glintGeo = new THREE.SphereGeometry(radius * 0.15, 8, 8);
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const glint = new THREE.Mesh(glintGeo, glintMat);
  glint.position.set(radius * 0.2, radius * 0.2, radius * 0.78);
  eye.add(glint);

  return eye;
}

export interface CardboardStandResult {
  group: THREE.Group;
  labelMesh: THREE.Mesh;
}

/**
 * Builds a double-layer corrugated cardboard stand (height = WORLD_LAYOUT.standHeight = 0.24)
 * with an angled rounded yellow Vietnamese label plaque mounted on its front face.
 */
export function createCardboardStand(
  linkInfo: FoodChainLinkInfo,
  labelTexture: THREE.CanvasTexture,
  textures: TextureBundle,
): CardboardStandResult {
  const group = new THREE.Group();
  const { standWidth: W, standHeight: H, standDepth: D } = WORLD_LAYOUT;

  const kraftMat = new THREE.MeshStandardMaterial({
    map: textures.kraftSurface,
    roughness: 0.9,
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    map: textures.corrugatedEdge,
    roughness: 0.92,
  });

  const layerH = H / 2;

  const bottomGeo = new THREE.BoxGeometry(W, layerH, D);
  const bottomPad = new THREE.Mesh(bottomGeo, [
    edgeMat,
    edgeMat,
    kraftMat,
    kraftMat,
    edgeMat,
    edgeMat,
  ]);
  bottomPad.position.set(0, layerH / 2, 0);
  bottomPad.userData.partId = 'part-9';
  bottomPad.castShadow = true;
  bottomPad.receiveShadow = true;
  group.add(bottomPad);

  const topGeo = new THREE.BoxGeometry(W - 0.06, layerH, D - 0.06);
  const topPad = new THREE.Mesh(topGeo, [edgeMat, edgeMat, kraftMat, kraftMat, edgeMat, edgeMat]);
  topPad.position.set(0, layerH + layerH / 2, 0);
  topPad.userData.partId = 'part-9';
  topPad.castShadow = true;
  topPad.receiveShadow = true;
  group.add(topPad);

  // Label card mounted cleanly on the front rim, tilted upward for full readability above front box lip
  const labelHolder = new THREE.Group();
  labelHolder.position.set(0, H * 0.72, D / 2 + 0.11);
  labelHolder.rotation.x = -0.56;

  const labelW = linkInfo.labelLine2 ? 1.88 : 1.56;
  const labelH = linkInfo.labelLine2 ? 0.62 : 0.52;

  const backingGeo = new THREE.BoxGeometry(labelW + 0.04, labelH + 0.04, 0.045);
  const backingMat = new THREE.MeshStandardMaterial({
    color: 0x255c2b,
    roughness: 0.78,
  });
  const backingMesh = new THREE.Mesh(backingGeo, backingMat);
  backingMesh.userData.partId = 'part-9';
  backingMesh.castShadow = true;
  backingMesh.receiveShadow = true;
  labelHolder.add(backingMesh);

  const frontGeo = new THREE.PlaneGeometry(labelW, labelH);
  const frontMat = new THREE.MeshStandardMaterial({
    map: labelTexture,
    roughness: 0.7,
    metalness: 0.0,
  });
  const labelMesh = new THREE.Mesh(frontGeo, frontMat);
  labelMesh.position.z = 0.025;
  labelMesh.userData.partId = 'part-9';
  labelMesh.userData.linkId = linkInfo.id;
  labelHolder.add(labelMesh);

  group.add(labelHolder);

  return { group, labelMesh };
}
