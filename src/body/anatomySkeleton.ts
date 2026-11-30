import * as THREE from 'three';
import type { BodyTextureBundle } from './bodyTextures';

export interface AnatomySkeletonResult {
  skullGroup: THREE.Group;
  skeletonGroup: THREE.Group;
  vesselPaths: {
    oxygenCurve: THREE.CatmullRomCurve3[];
    venousCurve: THREE.CatmullRomCurve3[];
  };
}

export function buildAnatomySkeleton(textures: BodyTextureBundle): AnatomySkeletonResult {
  const skullGroup = new THREE.Group();
  const skeletonGroup = new THREE.Group();

  const boneMat = new THREE.MeshStandardMaterial({
    map: textures.boneAlbedo,
    bumpMap: textures.boneBump,
    bumpScale: 0.018,
    roughness: 0.56,
    metalness: 0.03,
  });
  const cartilageMat = new THREE.MeshStandardMaterial({
    color: 0xd6d9e0,
    roughness: 0.48,
    metalness: 0.02,
  });
  const cavityMat = new THREE.MeshStandardMaterial({ color: 0x1b1e26, roughness: 0.9 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ed, roughness: 0.3 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x45586e, roughness: 0.25 });
  const discMat = new THREE.MeshStandardMaterial({ color: 0xb7c2d0, roughness: 0.6 });

  // --- 1. DETAILED ANATOMICAL SKULL (leaving upper cranium open/cutaway for Brain) ---
  // Rear & lower occipital vault behind the brain
  const occiput = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 22, 18, 0, Math.PI * 2, Math.PI * 0.22, Math.PI * 0.65),
    boneMat,
  );
  occiput.scale.set(0.92, 1.08, 0.52);
  occiput.position.set(0, 15.62, -0.52);
  skullGroup.add(occiput);

  // Temporal side cradles
  for (const side of [-1, 1]) {
    const temporal = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), boneMat);
    temporal.scale.set(0.45, 1.2, 1.15);
    temporal.position.set(side * 0.78, 15.48, -0.15);
    skullGroup.add(temporal);
  }

  // Facial bone mask (brow ridge, cheekbones, maxilla, mandible, teeth arch)
  const browCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.62, 15.28, 0.52),
    new THREE.Vector3(-0.28, 15.36, 0.72),
    new THREE.Vector3(0.0, 15.32, 0.74),
    new THREE.Vector3(0.28, 15.36, 0.72),
    new THREE.Vector3(0.62, 15.28, 0.52),
  ]);
  skullGroup.add(new THREE.Mesh(new THREE.TubeGeometry(browCurve, 16, 0.085, 8, false), boneMat));

  // Cheekbones (zygomatic arches)
  for (const side of [-1, 1]) {
    const zygoma = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), boneMat);
    zygoma.scale.set(1.25, 0.78, 0.85);
    zygoma.position.set(side * 0.48, 14.98, 0.56);
    skullGroup.add(zygoma);

    // Recessed dark orbital socket + subtle anatomical eyeball
    const orbitRim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 10, 18), boneMat);
    orbitRim.position.set(side * 0.28, 15.16, 0.68);
    orbitRim.rotation.y = side * 0.16;
    skullGroup.add(orbitRim);

    const orbitDeep = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), cavityMat);
    orbitDeep.scale.z = 0.5;
    orbitDeep.position.set(side * 0.28, 15.16, 0.62);
    skullGroup.add(orbitDeep);

    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), eyeMat);
    eyeball.position.set(side * 0.28, 15.16, 0.66);
    skullGroup.add(eyeball);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), irisMat);
    iris.position.set(side * 0.28, 15.16, 0.735);
    skullGroup.add(iris);
  }

  // Nasal bridge & dark piriform nasal cavity
  const nasalBridge = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 8), boneMat);
  nasalBridge.rotation.x = 0.4;
  nasalBridge.position.set(0, 15.08, 0.76);
  skullGroup.add(nasalBridge);

  const nasalHole = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.18, 6), cavityMat);
  nasalHole.position.set(0, 14.95, 0.74);
  skullGroup.add(nasalHole);

  // Maxilla & upper teeth + Mandible jawline & chin
  const maxilla = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 0.24, 16), boneMat);
  maxilla.scale.set(1.0, 1.0, 0.92);
  maxilla.position.set(0, 14.78, 0.44);
  skullGroup.add(maxilla);

  const mandibleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.58, 14.96, 0.15),
    new THREE.Vector3(-0.48, 14.52, 0.36),
    new THREE.Vector3(0.0, 14.42, 0.68),
    new THREE.Vector3(0.48, 14.52, 0.36),
    new THREE.Vector3(0.58, 14.96, 0.15),
  ]);
  skullGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(mandibleCurve, 18, 0.12, 10, false), boneMat),
  );

  // Teeth arch (upper & lower crisp ivory teeth)
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xfbf8f0, roughness: 0.35 });
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.19;
    const upperTooth = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.08, 0.05), toothMat);
    upperTooth.position.set(Math.sin(a) * 0.42, 14.68, 0.34 + Math.cos(a) * 0.42);
    upperTooth.rotation.y = a;
    skullGroup.add(upperTooth);

    const lowerTooth = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.075, 0.05), toothMat);
    lowerTooth.position.set(Math.sin(a) * 0.4, 14.58, 0.32 + Math.cos(a) * 0.4);
    lowerTooth.rotation.y = a;
    skullGroup.add(lowerTooth);
  }

  // --- 2. THORACIC CAGE, SPINE, CLAVICLES, PELVIS & LIMB BONES ---
  // 22-segment vertebral column (cervical -> thoracic -> lumbar) with spinous processes
  for (let i = 0; i < 22; i++) {
    const t = i / 21;
    const y = 8.48 + t * 6.15;
    const zCurve = -0.58 + Math.sin(t * Math.PI * 1.8) * 0.1;
    const radius = 0.18 - t * 0.05;

    const vertBody = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 1.05, 0.2, 12),
      boneMat,
    );
    vertBody.position.set(0, y, zCurve);
    skeletonGroup.add(vertBody);

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.96, radius * 0.96, 0.055, 10),
      discMat,
    );
    disc.position.set(0, y + 0.13, zCurve);
    skeletonGroup.add(disc);

    // Dorsal spinous process sticking out the back
    const spineTip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.24), boneMat);
    spineTip.position.set(0, y - 0.02, zCurve - radius - 0.08);
    spineTip.rotation.x = 0.35;
    skeletonGroup.add(spineTip);
  }

  // Twin S-curved clavicles
  for (const side of [-1, 1]) {
    const clavCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.14, 13.72, 0.62),
      new THREE.Vector3(side * 0.65, 13.84, 0.56),
      new THREE.Vector3(side * 1.28, 13.76, 0.24),
      new THREE.Vector3(side * 1.88, 13.78, -0.02),
    ]);
    skeletonGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(clavCurve, 16, 0.072, 8, false), boneMat),
    );
  }

  // Sculpted Sternum (Manubrium + Body + Xiphoid process)
  const manubrium = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.44, 6), boneMat);
  manubrium.scale.set(1.0, 1.0, 0.32);
  manubrium.position.set(0, 13.52, 0.68);
  skeletonGroup.add(manubrium);

  const sternumBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.48, 0.11), boneMat);
  sternumBody.position.set(0, 12.6, 0.72);
  skeletonGroup.add(sternumBody);

  const xiphoid = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 6), cartilageMat);
  xiphoid.rotation.x = Math.PI;
  xiphoid.position.set(0, 11.74, 0.7);
  skeletonGroup.add(xiphoid);

  // 10 pairs of curved ribs + costal cartilage bridges to sternum
  for (let i = 0; i < 10; i++) {
    const ySpine = 13.52 - i * 0.24;
    const yFront = 13.38 - i * 0.235;
    const widthScale = Math.sin(((i + 2.2) / 13.5) * Math.PI);
    const rx = 1.15 + widthScale * 0.48;

    for (const side of [-1, 1]) {
      const boneCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.16, ySpine, -0.52),
        new THREE.Vector3(side * rx * 0.85, ySpine - 0.04, -0.32),
        new THREE.Vector3(side * rx, (ySpine + yFront) * 0.5, 0.12),
        new THREE.Vector3(side * rx * 0.72, yFront, 0.56),
      ]);
      skeletonGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(boneCurve, 14, 0.046, 7, false), boneMat),
      );

      // Costal cartilage joining sternum (ribs 1-7) or subcostal arch (8-10)
      const sternalY = i < 7 ? yFront + 0.02 : 11.88;
      const sternalX = i < 7 ? side * 0.13 : side * (0.25 + (i - 7) * 0.22);
      const cartCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * rx * 0.72, yFront, 0.56),
        new THREE.Vector3(side * rx * 0.42, (yFront + sternalY) * 0.5 - 0.03, 0.68),
        new THREE.Vector3(sternalX, sternalY, 0.7),
      ]);
      skeletonGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(cartCurve, 8, 0.04, 6, false), cartilageMat),
      );
    }
  }

  // Sculpted Pelvic Girdle (iliac crests, sacrum, pubic symphysis)
  const sacrum = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.82, 8), boneMat);
  sacrum.scale.set(1.1, 1.0, 0.5);
  sacrum.rotation.x = Math.PI;
  sacrum.position.set(0, 8.28, -0.46);
  skeletonGroup.add(sacrum);

  for (const side of [-1, 1]) {
    const ilium = new THREE.Mesh(new THREE.SphereGeometry(0.54, 14, 12), boneMat);
    ilium.scale.set(0.92, 1.05, 0.38);
    ilium.position.set(side * 0.82, 8.52, -0.05);
    ilium.rotation.y = side * 0.45;
    ilium.rotation.z = side * -0.24;
    skeletonGroup.add(ilium);

    const crestCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.22, 8.6, -0.42),
      new THREE.Vector3(side * 1.25, 8.82, -0.02),
      new THREE.Vector3(side * 1.24, 8.38, 0.34),
      new THREE.Vector3(side * 0.22, 7.82, 0.38),
    ]);
    skeletonGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(crestCurve, 14, 0.095, 8, false), boneMat),
    );
  }

  // Patella (kneecaps), Anterior Tibia Shin Crests & Ankle Malleoli
  for (const side of [-1, 1]) {
    const patella = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), boneMat);
    patella.scale.set(1.0, 1.15, 0.58);
    patella.position.set(side * 0.76, 4.46, 0.39);
    skeletonGroup.add(patella);

    const tibiaCrest = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.062, 2.95, 10), boneMat);
    tibiaCrest.position.set(side * 0.72, 2.55, 0.27);
    skeletonGroup.add(tibiaCrest);

    const innerMalleolus = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), boneMat);
    innerMalleolus.position.set(side * 0.52, 0.92, 0.02);
    skeletonGroup.add(innerMalleolus);

    const outerMalleolus = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), boneMat);
    outerMalleolus.position.set(side * 0.88, 0.86, -0.04);
    skeletonGroup.add(outerMalleolus);
  }

  // --- 3. ARTERIAL & VENOUS PATHWAYS DOWN TO BOTH FEET ---
  const oxygenCurve: THREE.CatmullRomCurve3[] = [];
  const venousCurve: THREE.CatmullRomCurve3[] = [];

  for (const side of [-1, 1]) {
    oxygenCurve.push(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.24, 12.35, 0.36),
        new THREE.Vector3(0.08, 10.6, 0.05),
        new THREE.Vector3(side * 0.32, 8.5, 0.14),
        new THREE.Vector3(side * 0.72, 6.4, 0.28),
        new THREE.Vector3(side * 0.74, 4.4, 0.25),
        new THREE.Vector3(side * 0.7, 2.4, 0.26),
        new THREE.Vector3(side * 0.68, 0.42, 0.44),
      ]),
    );
    venousCurve.push(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.64, 0.44, 0.38),
        new THREE.Vector3(side * 0.66, 2.4, 0.2),
        new THREE.Vector3(side * 0.68, 4.4, 0.18),
        new THREE.Vector3(side * 0.64, 6.4, 0.2),
        new THREE.Vector3(-0.18, 8.5, 0.05),
        new THREE.Vector3(-0.18, 12.4, 0.18),
      ]),
    );
  }

  skeletonGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  skullGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return { skullGroup, skeletonGroup, vesselPaths: { oxygenCurve, venousCurve } };
}
