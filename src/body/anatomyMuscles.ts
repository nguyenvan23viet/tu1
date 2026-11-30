import * as THREE from 'three';
import type { BodyTextureBundle } from './bodyTextures';

export type FrontWallMode = 'translucent' | 'solid' | 'hidden';

export interface AnatomyMusclesResult {
  structuralMuscles: THREE.Group;
  frontMuscleWall: THREE.Group;
  setFrontWallMode: (mode: FrontWallMode) => void;
}

/**
 * Lofts an anatomical fusiform muscle belly with smooth elliptical cross-sections
 * and twist-free parallel-transport frames so muscle fibers & tendon ends align accurately.
 */
function createMuscleBelly(
  curve: THREE.Curve<THREE.Vector3>,
  widthAt: (t: number) => number,
  depthAt: (t: number) => number,
  tubularSegs: number,
  radialSegs: number,
  material: THREE.Material,
): THREE.Mesh {
  const pts = curve.getSpacedPoints(tubularSegs);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const worldZ = new THREE.Vector3(0, 0, 1);
  const worldX = new THREE.Vector3(1, 0, 0);

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const tangent = curve.getTangentAt(t).normalize();
    const ref = Math.abs(tangent.dot(worldZ)) < 0.92 ? worldZ : worldX;
    const right = new THREE.Vector3().crossVectors(ref, tangent).normalize();
    const forward = new THREE.Vector3().crossVectors(tangent, right).normalize();

    const w = widthAt(t);
    const d = depthAt(t);
    const c = pts[i];

    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const cos = Math.cos(a);
      const sin = Math.sin(a);

      const vx = right.x * cos * w + forward.x * sin * d;
      const vy = right.y * cos * w + forward.y * sin * d;
      const vz = right.z * cos * w + forward.z * sin * d;

      const nx = right.x * (cos / Math.max(0.01, w)) + forward.x * (sin / Math.max(0.01, d));
      const ny = right.y * (cos / Math.max(0.01, w)) + forward.y * (sin / Math.max(0.01, d));
      const nz = right.z * (cos / Math.max(0.01, w)) + forward.z * (sin / Math.max(0.01, d));
      const nLen = Math.hypot(nx, ny, nz) || 1;

      positions.push(c.x + vx, c.y + vy, c.z + vz);
      normals.push(nx / nLen, ny / nLen, nz / nLen);
      uvs.push(j / radialSegs, t);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

const fusiform =
  (peak: number, tip = 0.25) =>
  (t: number) =>
    peak * (tip + (1 - tip) * Math.sin(t * Math.PI));

export function buildAnatomyMuscles(textures: BodyTextureBundle): AnatomyMusclesResult {
  const structuralMuscles = new THREE.Group();
  const frontMuscleWall = new THREE.Group();

  const muscleMat = new THREE.MeshStandardMaterial({
    map: textures.muscleAlbedo,
    bumpMap: textures.muscleBump,
    bumpScale: 0.032,
    roughness: 0.56,
    metalness: 0.02,
  });

  const tendonMat = new THREE.MeshStandardMaterial({
    color: 0xe8e0d5,
    roughness: 0.44,
    metalness: 0.04,
  });

  const arteryMat = new THREE.MeshStandardMaterial({ color: 0xca2c3a, roughness: 0.45 });
  const veinMat = new THREE.MeshStandardMaterial({ color: 0x386ec2, roughness: 0.48 });

  // --- 1. NECK & HEAD MUSCLES ---
  for (const side of [-1, 1]) {
    // Sternocleidomastoid (V-shaped neck strap from behind ear to sternum)
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.62, 14.88, -0.18),
          new THREE.Vector3(side * 0.42, 14.3, 0.22),
          new THREE.Vector3(side * 0.14, 13.75, 0.58),
        ]),
        fusiform(0.14, 0.38),
        fusiform(0.11, 0.38),
        14,
        10,
        muscleMat,
      ),
    );

    // Upper Trapezius neck-to-shoulder slope
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.34, 14.82, -0.45),
          new THREE.Vector3(side * 1.05, 14.12, -0.34),
          new THREE.Vector3(side * 1.88, 13.82, -0.08),
        ]),
        fusiform(0.24, 0.3),
        fusiform(0.18, 0.3),
        14,
        10,
        muscleMat,
      ),
    );

    // Jaw Masseter
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.54, 14.95, 0.4),
          new THREE.Vector3(side * 0.56, 14.62, 0.32),
        ]),
        fusiform(0.12, 0.55),
        fusiform(0.08, 0.55),
        8,
        8,
        muscleMat,
      ),
    );
  }

  // Deep inner neck core
  const neckCore = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 1.1, 14), muscleMat);
  neckCore.position.set(0, 14.28, -0.12);
  structuralMuscles.add(neckCore);

  // --- 2. BACK TORSO, SPINE MUSCLES & GLUTES (visible in Mặt sau & Phối cảnh) ---
  // Deep muscular back core recessed cleanly inside so trapezius/latissimus/spine ridges stand out
  const backCore = new THREE.Mesh(new THREE.SphereGeometry(1.36, 20, 16), muscleMat);
  backCore.scale.set(0.94, 1.64, 0.2);
  backCore.position.set(0, 11.45, -0.32);
  structuralMuscles.add(backCore);

  for (const side of [-1, 1]) {
    // Mid/Lower Trapezius diamond
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.14, 14.25, -0.68),
          new THREE.Vector3(side * 0.95, 13.15, -0.78),
          new THREE.Vector3(side * 0.16, 11.75, -0.68),
        ]),
        fusiform(0.36, 0.35),
        fusiform(0.16, 0.35),
        14,
        10,
        muscleMat,
      ),
    );

    // Latissimus Dorsi sweeping from lower back to armpit
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.32, 9.55, -0.65),
          new THREE.Vector3(side * 1.12, 11.2, -0.62),
          new THREE.Vector3(side * 1.65, 12.85, -0.25),
        ]),
        fusiform(0.46, 0.32),
        fusiform(0.22, 0.32),
        16,
        12,
        muscleMat,
      ),
    );

    // Erector Spinae columns flanking lumbar spine
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.28, 8.75, -0.58),
          new THREE.Vector3(side * 0.26, 11.1, -0.62),
        ]),
        fusiform(0.22, 0.5),
        fusiform(0.18, 0.5),
        12,
        10,
        muscleMat,
      ),
    );

    // Gluteus Maximus & Medius
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.24, 8.85, -0.45),
          new THREE.Vector3(side * 0.72, 8.22, -0.68),
          new THREE.Vector3(side * 0.88, 7.55, -0.35),
        ]),
        fusiform(0.56, 0.45),
        fusiform(0.44, 0.45),
        14,
        12,
        muscleMat,
      ),
    );
  }

  // Pelvic floor / hip core
  const pelvicCore = new THREE.Mesh(new THREE.SphereGeometry(1.16, 18, 14), muscleMat);
  pelvicCore.scale.set(1.15, 0.72, 0.62);
  pelvicCore.position.set(0, 8.38, -0.1);
  structuralMuscles.add(pelvicCore);

  // --- 3. SHOULDERS, ARMS & ANATOMICAL 5-FINGER HANDS ---
  for (const side of [-1, 1]) {
    // 3-Head Deltoid cap (anterior, lateral, posterior)
    const deltoidHeads = [
      { zOff: 0.22, xOff: -0.14 },
      { zOff: 0.0, xOff: 0.05 },
      { zOff: -0.22, xOff: -0.1 },
    ];
    for (const h of deltoidHeads) {
      structuralMuscles.add(
        createMuscleBelly(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * (1.82 + h.xOff), 13.86, h.zOff),
            new THREE.Vector3(side * (2.18 + h.xOff * 0.4), 13.38, h.zOff * 0.65),
            new THREE.Vector3(side * 2.15, 12.68, 0.0),
          ]),
          fusiform(0.24, 0.34),
          fusiform(0.22, 0.34),
          12,
          10,
          muscleMat,
        ),
      );
    }

    // Biceps Brachii (front upper arm)
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 2.08, 13.32, 0.14),
          new THREE.Vector3(side * 2.24, 12.22, 0.2),
          new THREE.Vector3(side * 2.36, 11.15, 0.12),
        ]),
        fusiform(0.26, 0.32),
        fusiform(0.24, 0.32),
        14,
        12,
        muscleMat,
      ),
    );

    // Triceps Brachii (rear upper arm)
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 2.06, 13.32, -0.16),
          new THREE.Vector3(side * 2.24, 12.2, -0.2),
          new THREE.Vector3(side * 2.36, 11.12, -0.14),
        ]),
        fusiform(0.25, 0.3),
        fusiform(0.23, 0.3),
        14,
        12,
        muscleMat,
      ),
    );

    // Forearm Brachioradialis + Flexors + Extensors
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 2.42, 11.28, 0.08),
          new THREE.Vector3(side * 2.58, 10.22, 0.14),
          new THREE.Vector3(side * 2.66, 8.88, 0.08),
        ]),
        fusiform(0.24, 0.32),
        fusiform(0.2, 0.32),
        14,
        12,
        muscleMat,
      ),
    );
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 2.34, 11.08, -0.06),
          new THREE.Vector3(side * 2.46, 10.05, -0.08),
          new THREE.Vector3(side * 2.6, 8.86, 0.0),
        ]),
        fusiform(0.2, 0.32),
        fusiform(0.18, 0.32),
        14,
        10,
        muscleMat,
      ),
    );

    // Wrist tendon band & forearm blood vessels
    const wristBand = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.14, 0.22, 12), tendonMat);
    wristBand.scale.set(0.8, 1.0, 1.2);
    wristBand.position.set(side * 2.64, 8.82, 0.04);
    wristBand.rotation.z = side * 0.12;
    structuralMuscles.add(wristBand);

    const armArtery = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 2.08, 13.0, 0.22),
      new THREE.Vector3(side * 2.32, 11.15, 0.22),
      new THREE.Vector3(side * 2.58, 9.0, 0.18),
    ]);
    structuralMuscles.add(
      new THREE.Mesh(new THREE.TubeGeometry(armArtery, 14, 0.02, 6, false), arteryMat),
    );
    const armVein = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 2.16, 13.0, 0.18),
      new THREE.Vector3(side * 2.4, 11.15, 0.18),
      new THREE.Vector3(side * 2.64, 9.0, 0.14),
    ]);
    structuralMuscles.add(
      new THREE.Mesh(new THREE.TubeGeometry(armVein, 14, 0.02, 6, false), veinMat),
    );

    // Anatomical 5-Finger Hand
    const handGroup = new THREE.Group();
    handGroup.position.set(side * 2.7, 8.48, 0.06);
    handGroup.rotation.z = side * 0.1;

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.36), muscleMat);
    handGroup.add(palm);
    const dorsalTendons = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.36, 0.26), tendonMat);
    dorsalTendons.position.y = 0.04;
    handGroup.add(dorsalTendons);

    // Thumb (anterior) + 4 articulated fingers
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.24, 6, 8), tendonMat);
    thumb.position.set(side * -0.02, -0.14, 0.24);
    thumb.rotation.x = 0.42;
    handGroup.add(thumb);

    const fingerLens = [0.34, 0.4, 0.37, 0.29];
    const fingerZs = [0.13, 0.045, -0.045, -0.13];
    for (let f = 0; f < 4; f++) {
      const finger = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.032, fingerLens[f], 6, 8),
        tendonMat,
      );
      finger.position.set(0, -0.26 - fingerLens[f] * 0.5, fingerZs[f]);
      handGroup.add(finger);
    }
    structuralMuscles.add(handGroup);
  }

  // --- 4. THIGHS, KNEES, CALVES & 5-TOE ANATOMICAL FEET ---
  for (const side of [-1, 1]) {
    // Rectus Femoris (central anterior thigh)
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.84, 8.28, 0.26),
          new THREE.Vector3(side * 0.8, 6.45, 0.42),
          new THREE.Vector3(side * 0.76, 4.78, 0.34),
        ]),
        fusiform(0.28, 0.32),
        fusiform(0.24, 0.32),
        16,
        12,
        muscleMat,
      ),
    );

    // Vastus Lateralis (outer sweeping quad)
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 1.15, 7.95, 0.05),
          new THREE.Vector3(side * 1.12, 6.25, 0.16),
          new THREE.Vector3(side * 0.94, 4.75, 0.24),
        ]),
        fusiform(0.26, 0.3),
        fusiform(0.32, 0.3),
        16,
        12,
        muscleMat,
      ),
    );

    // Vastus Medialis (teardrop above inner knee)
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.62, 7.2, 0.16),
          new THREE.Vector3(side * 0.54, 5.55, 0.28),
          new THREE.Vector3(side * 0.58, 4.65, 0.3),
        ]),
        fusiform(0.24, 0.34),
        fusiform(0.24, 0.34),
        14,
        12,
        muscleMat,
      ),
    );

    // Diagonal Sartorius strap (outer hip -> inner knee)
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 1.18, 8.38, 0.3),
          new THREE.Vector3(side * 0.74, 6.55, 0.44),
          new THREE.Vector3(side * 0.48, 4.55, 0.12),
        ]),
        fusiform(0.11, 0.65),
        fusiform(0.08, 0.65),
        16,
        8,
        muscleMat,
      ),
    );

    // Inner thigh Adductors
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.28, 7.95, 0.1),
          new THREE.Vector3(side * 0.42, 6.75, 0.12),
          new THREE.Vector3(side * 0.5, 5.2, 0.06),
        ]),
        fusiform(0.26, 0.32),
        fusiform(0.26, 0.32),
        14,
        10,
        muscleMat,
      ),
    );

    // Rear Hamstrings (Biceps Femoris + Semitendinosus)
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.76, 7.85, -0.34),
          new THREE.Vector3(side * 0.84, 6.15, -0.36),
          new THREE.Vector3(side * 0.88, 4.52, -0.22),
        ]),
        fusiform(0.32, 0.32),
        fusiform(0.28, 0.32),
        16,
        12,
        muscleMat,
      ),
    );
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.56, 7.85, -0.32),
          new THREE.Vector3(side * 0.58, 6.15, -0.34),
          new THREE.Vector3(side * 0.54, 4.52, -0.2),
        ]),
        fusiform(0.26, 0.32),
        fusiform(0.24, 0.32),
        16,
        10,
        muscleMat,
      ),
    );

    // Pale Iliotibial (IT) Band along outer thigh
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 1.24, 8.2, 0.02),
          new THREE.Vector3(side * 1.18, 6.3, 0.06),
          new THREE.Vector3(side * 1.0, 4.45, 0.14),
        ]),
        () => 0.1,
        () => 0.06,
        14,
        8,
        tendonMat,
      ),
    );

    // Knee Quadriceps Tendon & Patellar Ligament
    const patLig = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.65, 10), tendonMat);
    patLig.scale.set(1.2, 1.0, 0.45);
    patLig.position.set(side * 0.76, 4.22, 0.34);
    structuralMuscles.add(patLig);

    // Lower leg: Tibialis Anterior (beside ivory tibia shin bone)
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.88, 4.05, 0.14),
          new THREE.Vector3(side * 0.9, 2.95, 0.2),
          new THREE.Vector3(side * 0.74, 1.1, 0.24),
        ]),
        fusiform(0.18, 0.28),
        fusiform(0.19, 0.28),
        14,
        10,
        muscleMat,
      ),
    );

    // Outer Peroneus Longus
    structuralMuscles.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.98, 4.0, -0.02),
          new THREE.Vector3(side * 1.0, 2.75, 0.0),
          new THREE.Vector3(side * 0.88, 0.98, 0.02),
        ]),
        fusiform(0.15, 0.26),
        fusiform(0.15, 0.26),
        14,
        10,
        muscleMat,
      ),
    );

    // Rear Calf: Twin-headed Gastrocnemius + Soleus tapering to Achilles Tendon!
    for (const headSide of [-1, 1]) {
      structuralMuscles.add(
        createMuscleBelly(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.74 + headSide * 0.13, 4.25, -0.18),
            new THREE.Vector3(side * 0.74 + headSide * 0.14, 3.35, -0.3),
            new THREE.Vector3(side * 0.72, 2.25, -0.22),
          ]),
          fusiform(0.19, 0.32),
          fusiform(0.22, 0.32),
          14,
          10,
          muscleMat,
        ),
      );
    }

    // Crisp Achilles Tendon connecting calf to heel
    const achilles = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.085, 1.75, 10), tendonMat);
    achilles.scale.set(0.85, 1.0, 0.75);
    achilles.position.set(side * 0.72, 1.35, -0.18);
    structuralMuscles.add(achilles);

    // Surface leg arteries & veins matching reference screenshot
    const thighVein = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.45, 7.8, 0.32),
      new THREE.Vector3(side * 0.52, 5.8, 0.36),
      new THREE.Vector3(side * 0.56, 3.8, 0.32),
      new THREE.Vector3(side * 0.58, 1.4, 0.26),
    ]);
    structuralMuscles.add(
      new THREE.Mesh(new THREE.TubeGeometry(thighVein, 16, 0.022, 6, false), veinMat),
    );
    const thighArt = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.54, 7.8, 0.34),
      new THREE.Vector3(side * 0.62, 5.8, 0.38),
      new THREE.Vector3(side * 0.64, 3.8, 0.34),
      new THREE.Vector3(side * 0.64, 1.4, 0.28),
    ]);
    structuralMuscles.add(
      new THREE.Mesh(new THREE.TubeGeometry(thighArt, 16, 0.022, 6, false), arteryMat),
    );

    // 5-Toe Anatomical Foot resting flush on y = 0.0
    const footGroup = new THREE.Group();
    footGroup.position.set(side * 0.7, 0.0, 0.16);
    footGroup.rotation.y = side * 0.07;

    const heel = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), tendonMat);
    heel.scale.set(0.9, 0.85, 1.15);
    heel.position.set(0, 0.17, -0.26);
    footGroup.add(heel);

    const instep = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.62), muscleMat);
    instep.position.set(0, 0.14, 0.05);
    instep.rotation.x = 0.14;
    footGroup.add(instep);

    // Pale extensor tendon fan on top of foot
    const dorsum = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.56), tendonMat);
    dorsum.position.set(0, 0.22, 0.08);
    dorsum.rotation.x = 0.18;
    footGroup.add(dorsum);

    // 5 distinct toes (big toe on inner side)
    for (let t = 0; t < 5; t++) {
      const toeX = side * (-0.14 + t * 0.072);
      const toeLen = t === 0 ? 0.24 : 0.22 - t * 0.022;
      const toeRad = t === 0 ? 0.055 : 0.036;
      const toe = new THREE.Mesh(new THREE.CapsuleGeometry(toeRad, toeLen, 6, 8), tendonMat);
      toe.rotation.x = Math.PI / 2;
      toe.position.set(toeX, toeRad + 0.01, 0.42 + (t === 0 ? 0.02 : -t * 0.015));
      footGroup.add(toe);
    }

    structuralMuscles.add(footGroup);
  }

  // --- 5. FRONT MUSCLE WALL (Pectoralis Major, Serratus, 6-Pack Abs, Obliques, Cranium Dome) ---
  // Materials managed dynamically for 3-mode toggle ('translucent' | 'solid' | 'hidden')
  const frontMuscleMat = new THREE.MeshStandardMaterial({
    map: textures.muscleAlbedo,
    bumpMap: textures.muscleBump,
    bumpScale: 0.03,
    roughness: 0.56,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const frontTendonMat = new THREE.MeshStandardMaterial({
    color: 0xe8e0d5,
    roughness: 0.44,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  const frontDomeMat = new THREE.MeshPhysicalMaterial({
    color: 0xead8cf,
    transparent: true,
    opacity: 0.2,
    roughness: 0.24,
    depthWrite: false,
  });

  // Bilateral Pectoralis Major (upper clavicular & lower sternocostal fans)
  for (const side of [-1, 1]) {
    frontMuscleWall.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.16, 13.52, 0.92),
          new THREE.Vector3(side * 0.96, 13.42, 0.9),
          new THREE.Vector3(side * 1.78, 13.28, 0.34),
        ]),
        fusiform(0.36, 0.38),
        fusiform(0.2, 0.38),
        14,
        10,
        frontMuscleMat,
      ),
    );
    frontMuscleWall.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.16, 12.66, 0.92),
          new THREE.Vector3(side * 0.98, 12.76, 0.9),
          new THREE.Vector3(side * 1.78, 13.16, 0.28),
        ]),
        fusiform(0.46, 0.34),
        fusiform(0.22, 0.34),
        14,
        10,
        frontMuscleMat,
      ),
    );

    // 3 Serratus Anterior rib digitations on side chest
    for (let s = 0; s < 3; s++) {
      frontMuscleWall.add(
        createMuscleBelly(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 1.58, 12.2 - s * 0.35, -0.02),
            new THREE.Vector3(side * 1.28, 11.95 - s * 0.35, 0.56),
          ]),
          fusiform(0.14, 0.45),
          fusiform(0.1, 0.45),
          8,
          8,
          frontMuscleMat,
        ),
      );
    }

    // 4 pairs of Rectus Abdominis (6-pack bellies) + tendinous intersections
    for (let r = 0; r < 4; r++) {
      const yTop = 11.65 - r * 0.78;
      const yBot = yTop - 0.66;
      frontMuscleWall.add(
        createMuscleBelly(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.34, yTop, 0.84),
            new THREE.Vector3(side * 0.32, yBot, 0.82),
          ]),
          fusiform(0.34, 0.54),
          fusiform(0.18, 0.54),
          8,
          10,
          frontMuscleMat,
        ),
      );

      if (r < 3) {
        const tendBand = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.085, 0.14), frontTendonMat);
        tendBand.position.set(side * 0.33, yBot - 0.05, 0.84);
        frontMuscleWall.add(tendBand);
      }
    }

    // External Obliques flanking waist cleanly outside colon/liver
    frontMuscleWall.add(
      createMuscleBelly(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 1.44, 11.4, 0.2),
          new THREE.Vector3(side * 1.24, 10.0, 0.46),
          new THREE.Vector3(side * 0.96, 8.72, 0.58),
        ]),
        fusiform(0.48, 0.42),
        fusiform(0.24, 0.42),
        14,
        10,
        frontMuscleMat,
      ),
    );
  }

  // Central silvery-white Linea Alba matching the uploaded reference photo
  const lineaAlba = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.35, 0.16), frontTendonMat);
  lineaAlba.position.set(0, 10.12, 0.88);
  frontMuscleWall.add(lineaAlba);

  // Translucent upper cranium dome over Brain
  const craniumDome = new THREE.Mesh(new THREE.SphereGeometry(0.96, 20, 16), frontDomeMat);
  craniumDome.scale.set(0.95, 1.12, 0.98);
  craniumDome.position.set(0, 15.72, 0.04);
  frontMuscleWall.add(craniumDome);

  const setFrontWallMode = (mode: FrontWallMode) => {
    if (mode === 'hidden') {
      frontMuscleWall.visible = false;
      return;
    }
    frontMuscleWall.visible = true;
    const isSolid = mode === 'solid';

    frontMuscleMat.transparent = !isSolid;
    frontMuscleMat.opacity = isSolid ? 1.0 : 0.24;
    frontMuscleMat.depthWrite = isSolid;
    frontMuscleMat.needsUpdate = true;

    frontTendonMat.transparent = !isSolid;
    frontTendonMat.opacity = isSolid ? 1.0 : 0.28;
    frontTendonMat.depthWrite = isSolid;
    frontTendonMat.needsUpdate = true;

    frontDomeMat.opacity = isSolid ? 0.42 : 0.18;
    frontDomeMat.needsUpdate = true;

    frontMuscleWall.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.renderOrder = isSolid ? 0 : 2;
      }
    });
  };

  setFrontWallMode('translucent');

  return { structuralMuscles, frontMuscleWall, setFrontWallMode };
}
