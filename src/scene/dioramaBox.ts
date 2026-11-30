import * as THREE from 'three';
import { WORLD_LAYOUT, type PartId } from '../data/stemData';
import type { TextureBundle } from './textures';

export interface DioramaBoxResult {
  group: THREE.Group;
  waterShimmerMat: THREE.MeshBasicMaterial;
  partMeshes: Map<PartId, THREE.Object3D[]>;
}

function tagPart(
  root: THREE.Object3D,
  partId: PartId,
  partMeshes: Map<PartId, THREE.Object3D[]>,
): void {
  const list = partMeshes.get(partId) ?? [];
  list.push(root);
  partMeshes.set(partId, list);
  root.traverse((obj) => {
    obj.userData.partId = partId;
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

function normalizePlanarXYUVs(
  geometry: THREE.BufferGeometry,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): void {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  if (!pos || !uv) return;
  const spanX = Math.max(0.0001, maxX - minX);
  const spanY = Math.max(0.0001, maxY - minY);
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) - minX) / spanX;
    const v = (pos.getY(i) - minY) / spanY;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}

function createSideWallTrapezoid(
  zBack: number,
  zFront: number,
  yBottom: number,
  yBack: number,
  yFront: number,
  thickness: number,
): THREE.ExtrudeGeometry {
  // Shape in XY where X maps to -Z after rotateY(Math.PI/2) or we build directly:
  // If we rotateY(-Math.PI/2): local +X -> +Z, local +Y -> +Y, local +Z -> -X.
  const shape = new THREE.Shape();
  shape.moveTo(zBack, yBottom);
  shape.lineTo(zFront, yBottom);
  shape.lineTo(zFront, yFront);
  shape.lineTo(zBack, yBack);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 4,
  });
  // Center extrusion along Z before rotation
  geo.translate(0, 0, -thickness / 2);
  // Rotate so shape X becomes world +Z and shape Z becomes world -X
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createPaperBushCutout(width: number, height: number, color: number): THREE.Mesh {
  const shape = new THREE.Shape();
  const halfW = width / 2;
  shape.moveTo(-halfW, 0);
  const bumps = 18;
  for (let i = 0; i < bumps; i++) {
    const x1 = -halfW + (i / bumps) * width;
    const x2 = -halfW + ((i + 1) / bumps) * width;
    const xm = (x1 + x2) * 0.5;
    const bumpH = height * (0.58 + 0.36 * Math.abs(Math.sin(i * 1.45 + 0.4)));
    shape.quadraticCurveTo(xm, bumpH, x2, height * 0.34);
  }
  shape.lineTo(halfW, 0);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape, 8);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createGrassTuft(scale = 1): THREE.Group {
  const tuft = new THREE.Group();
  const bladeCount = 5;
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1d8a3b,
    roughness: 0.84,
    side: THREE.DoubleSide,
  });
  const brightMat = new THREE.MeshStandardMaterial({
    color: 0x33ad4a,
    roughness: 0.84,
    side: THREE.DoubleSide,
  });

  for (let i = 0; i < bladeCount; i++) {
    const t = (i / (bladeCount - 1)) * 2 - 1; // -1..1
    const h = (0.52 + (1 - Math.abs(t)) * 0.24) * scale;
    const w = 0.14 * scale;

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-w * 0.5, 0);
    bladeShape.quadraticCurveTo(-w * 0.22 + t * 0.06 * scale, h * 0.55, t * 0.22 * scale, h);
    bladeShape.quadraticCurveTo(w * 0.25 + t * 0.04 * scale, h * 0.5, w * 0.5, 0);
    bladeShape.closePath();

    const geo = new THREE.ShapeGeometry(bladeShape, 6);
    const blade = new THREE.Mesh(geo, i % 2 === 0 ? darkMat : brightMat);
    blade.position.set(t * 0.09 * scale, 0, (i % 2 === 0 ? 0.015 : -0.015) * scale);
    blade.rotation.y = t * 0.18;
    blade.rotation.x = -0.1 + (i % 2) * 0.08;
    blade.castShadow = true;
    blade.receiveShadow = true;
    tuft.add(blade);
  }

  return tuft;
}

function createTitleBanner(bannerTexture: THREE.CanvasTexture): THREE.Group {
  const bannerGroup = new THREE.Group();
  const w = 10.4;
  const h = 1.16;
  const radius = h / 2;
  const straightHalf = w / 2 - radius;

  const pill = new THREE.Shape();
  pill.moveTo(-straightHalf, -radius);
  pill.lineTo(straightHalf, -radius);
  pill.absarc(straightHalf, 0, radius, -Math.PI / 2, Math.PI / 2, false);
  pill.lineTo(-straightHalf, radius);
  pill.absarc(-straightHalf, 0, radius, Math.PI / 2, (Math.PI * 3) / 2, false);
  pill.closePath();

  const geo = new THREE.ExtrudeGeometry(pill, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 20,
  });

  // Normalize front face UVs to match bannerTexture cleanly
  normalizePlanarXYUVs(geo, -w / 2, w / 2, -h / 2, h / 2);

  const frontMat = new THREE.MeshStandardMaterial({
    map: bannerTexture,
    roughness: 0.72,
    metalness: 0.0,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xe2c75e,
    roughness: 0.8,
  });

  const mesh = new THREE.Mesh(geo, [frontMat, rimMat]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  bannerGroup.add(mesh);

  return bannerGroup;
}

export function buildDioramaBox(textures: TextureBundle): DioramaBoxResult {
  const group = new THREE.Group();
  const partMeshes = new Map<PartId, THREE.Object3D[]>();

  // Classroom wooden tabletop (not tagged as a STEM part)
  const deskGeo = new THREE.PlaneGeometry(58, 38);
  deskGeo.rotateX(-Math.PI / 2);
  const deskMat = new THREE.MeshStandardMaterial({
    map: textures.woodDesk,
    roughness: 0.82,
    metalness: 0.02,
  });
  const deskMesh = new THREE.Mesh(deskGeo, deskMat);
  deskMesh.position.set(0, 0, 1.5);
  deskMesh.receiveShadow = true;
  group.add(deskMesh);

  // --- PART 1: Corrugated cardboard frame and base ---
  const boxGroup = new THREE.Group();
  const { boxWidth, boxDepth, wallThickness, baseHeight, backWallHeight, frontRimHeight } =
    WORLD_LAYOUT;

  const kraftMat = new THREE.MeshStandardMaterial({
    map: textures.kraftSurface,
    roughness: 0.9,
    metalness: 0.0,
  });
  const corrugatedMat = new THREE.MeshStandardMaterial({
    map: textures.corrugatedEdge,
    roughness: 0.92,
    metalness: 0.0,
  });

  // Base cardboard slab: [+X, -X, +Y, -Y, +Z, -Z]
  const baseGeo = new THREE.BoxGeometry(boxWidth, baseHeight, boxDepth);
  const baseMesh = new THREE.Mesh(baseGeo, [
    corrugatedMat,
    corrugatedMat,
    kraftMat,
    kraftMat,
    corrugatedMat,
    corrugatedMat,
  ]);
  baseMesh.position.set(0, baseHeight / 2, 0);
  boxGroup.add(baseMesh);

  // Back wall
  const backWallGeo = new THREE.BoxGeometry(boxWidth, backWallHeight, wallThickness);
  const backWall = new THREE.Mesh(backWallGeo, [
    corrugatedMat,
    corrugatedMat,
    corrugatedMat, // top cut edge shows flutes!
    kraftMat,
    kraftMat,
    kraftMat,
  ]);
  backWall.position.set(0, backWallHeight / 2, -boxDepth / 2 + wallThickness / 2);
  boxGroup.add(backWall);

  // Front low lip
  const frontLipGeo = new THREE.BoxGeometry(boxWidth, frontRimHeight, wallThickness);
  const frontLip = new THREE.Mesh(frontLipGeo, [
    corrugatedMat,
    corrugatedMat,
    corrugatedMat, // top cut edge shows flutes!
    kraftMat,
    kraftMat,
    kraftMat,
  ]);
  frontLip.position.set(0, frontRimHeight / 2, boxDepth / 2 - wallThickness / 2);
  boxGroup.add(frontLip);

  // Left & right trapezoidal walls
  const zBack = -boxDepth / 2;
  const zFront = boxDepth / 2;
  const sideWallGeo = createSideWallTrapezoid(
    zBack,
    zFront,
    0,
    backWallHeight,
    frontRimHeight,
    wallThickness,
  );
  const leftWall = new THREE.Mesh(sideWallGeo, kraftMat);
  leftWall.position.set(-boxWidth / 2 + wallThickness / 2, 0, 0);
  boxGroup.add(leftWall);

  const rightWall = new THREE.Mesh(sideWallGeo, kraftMat);
  rightWall.position.set(boxWidth / 2 - wallThickness / 2, 0, 0);
  boxGroup.add(rightWall);

  // Exposed corrugated strips along the sloped top edges of left & right side walls
  const slopeDz = boxDepth;
  const slopeDy = backWallHeight - frontRimHeight;
  const slopeLen = Math.hypot(slopeDz, slopeDy);
  const slopeAngle = Math.atan2(slopeDy, slopeDz);
  const rimStripGeo = new THREE.BoxGeometry(wallThickness + 0.01, 0.04, slopeLen);
  const rimLeft = new THREE.Mesh(rimStripGeo, corrugatedMat);
  rimLeft.position.set(
    -boxWidth / 2 + wallThickness / 2,
    (backWallHeight + frontRimHeight) / 2 + 0.005,
    0,
  );
  rimLeft.rotation.x = slopeAngle;
  boxGroup.add(rimLeft);

  const rimRight = rimLeft.clone();
  rimRight.position.x = boxWidth / 2 - wallThickness / 2;
  boxGroup.add(rimRight);

  // Inner cardboard corner reinforcing tabs (matching craft box realism)
  const cornerGeo = new THREE.BoxGeometry(0.06, frontRimHeight - 0.12, 0.25);
  const cornerLeft = new THREE.Mesh(cornerGeo, kraftMat);
  cornerLeft.position.set(-boxWidth / 2 + wallThickness + 0.03, frontRimHeight / 2, zFront - 0.3);
  boxGroup.add(cornerLeft);
  const cornerRight = cornerLeft.clone();
  cornerRight.position.x = boxWidth / 2 - wallThickness - 0.03;
  boxGroup.add(cornerRight);

  tagPart(boxGroup, 'part-1', partMeshes);
  group.add(boxGroup);

  // --- PART 2: Rice-field backdrop, canal, grass tufts, and yellow title banner ---
  const backdropGroup = new THREE.Group();
  const innerWidth = boxWidth - wallThickness * 2 - 0.02;
  const innerDepth = boxDepth - wallThickness * 2 - 0.02;

  // Grass & water canal diorama floor
  const floorGeo = new THREE.PlaneGeometry(innerWidth, innerDepth);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.floor,
    roughness: 0.88,
    metalness: 0.0,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.set(0, WORLD_LAYOUT.floorY, 0);
  backdropGroup.add(floorMesh);

  // Animated water shimmer overlay across canal band (z in [-1.65, -0.65])
  const shimmerGeo = new THREE.PlaneGeometry(innerWidth, 0.92);
  shimmerGeo.rotateX(-Math.PI / 2);
  const waterShimmerMat = new THREE.MeshBasicMaterial({
    map: textures.waterShimmer,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const shimmerMesh = new THREE.Mesh(shimmerGeo, waterShimmerMat);
  shimmerMesh.position.set(0, WORLD_LAYOUT.floorY + 0.004, -1.12);
  shimmerMesh.userData.partId = 'part-2';
  backdropGroup.add(shimmerMesh);

  // Inner painted back backdrop
  const backInnerH = backWallHeight - WORLD_LAYOUT.floorY - 0.02;
  const backBackdropGeo = new THREE.PlaneGeometry(innerWidth, backInnerH);
  const backBackdropMat = new THREE.MeshStandardMaterial({
    map: textures.backdrop,
    roughness: 0.86,
    metalness: 0.0,
  });
  const backBackdrop = new THREE.Mesh(backBackdropGeo, backBackdropMat);
  backBackdrop.position.set(
    0,
    WORLD_LAYOUT.floorY + backInnerH / 2,
    -boxDepth / 2 + wallThickness + 0.015,
  );
  backdropGroup.add(backBackdrop);

  // Inner trapezoidal sky-and-bushes side liners
  const innerSideGeo = createSideWallTrapezoid(
    -innerDepth / 2,
    innerDepth / 2,
    WORLD_LAYOUT.floorY,
    backWallHeight - 0.03,
    frontRimHeight - 0.03,
    0.02,
  );
  // Map UVs so side liners preserve horizontal bush proportions without squishing
  const sidePos = innerSideGeo.attributes.position;
  const sideUv = innerSideGeo.attributes.uv;
  for (let i = 0; i < sidePos.count; i++) {
    const zVal = sidePos.getZ(i);
    const yVal = sidePos.getY(i);
    sideUv.setXY(
      i,
      ((zVal + innerDepth / 2) / innerDepth) * 0.28,
      (yVal - WORLD_LAYOUT.floorY) / backInnerH,
    );
  }
  sideUv.needsUpdate = true;

  const sideLeftLiner = new THREE.Mesh(innerSideGeo, backBackdropMat);
  sideLeftLiner.position.set(-boxWidth / 2 + wallThickness + 0.015, 0, 0);
  backdropGroup.add(sideLeftLiner);

  const sideRightLiner = new THREE.Mesh(innerSideGeo, backBackdropMat);
  sideRightLiner.position.set(boxWidth / 2 - wallThickness - 0.015, 0, 0);
  backdropGroup.add(sideRightLiner);

  // Raised 3D paper-cut scalloped bush relief layer in front of the painted sky
  const bushLayer = createPaperBushCutout(innerWidth - 0.08, 1.35, 0x229942);
  bushLayer.position.set(0, WORLD_LAYOUT.floorY + 0.01, -boxDepth / 2 + wallThickness + 0.06);
  backdropGroup.add(bushLayer);

  // 3D paper grass tufts along the canal rear bank and foreground edge
  const backTuftX = [-5.5, -2.7, 0.0, 2.8, 5.6];
  for (const tx of backTuftX) {
    const tuft = createGrassTuft(1.05);
    tuft.position.set(tx, WORLD_LAYOUT.floorY, -1.78);
    backdropGroup.add(tuft);
  }

  const frontTuftX = [-7.8, -5.6, -2.8, 0.0, 2.8, 5.6, 8.0];
  for (const tx of frontTuftX) {
    const tuft = createGrassTuft(0.88);
    tuft.position.set(tx, WORLD_LAYOUT.floorY, 2.16);
    backdropGroup.add(tuft);
  }

  // 3D pill-shaped yellow title banner mounted near top of back wall
  const banner = createTitleBanner(textures.titleBanner);
  banner.position.set(0, 3.68, -boxDepth / 2 + wallThickness + 0.07);
  backdropGroup.add(banner);

  tagPart(backdropGroup, 'part-2', partMeshes);
  group.add(backdropGroup);

  return { group, waterShimmerMat, partMeshes };
}
