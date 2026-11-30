import * as THREE from 'three';
import type { BodyOrganId } from './bodyData';
import type { BodyTextureBundle } from './bodyTextures';

export interface DetailedOrganResult {
  group: THREE.Group;
  lungLobes?: THREE.Object3D[];
}

function createHaustratedTube(
  curve: THREE.CatmullRomCurve3,
  baseRadius: number,
  bulgeAmp: number,
  bulgeCount: number,
  tubularSegs: number,
  radialSegs: number,
  material: THREE.Material,
): THREE.Mesh {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const pts = curve.getSpacedPoints(tubularSegs);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const r = baseRadius + Math.abs(Math.sin(t * Math.PI * bulgeCount)) * bulgeAmp;
    const c = pts[i];
    const n = frames.normals[i];
    const b = frames.binormals[i];
    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const cos = -Math.cos(a);
      const sin = Math.sin(a);
      const nx = cos * n.x + sin * b.x;
      const ny = cos * n.y + sin * b.y;
      const nz = cos * n.z + sin * b.z;
      positions.push(c.x + r * nx, c.y + r * ny, c.z + r * nz);
      normals.push(nx, ny, nz);
      uvs.push(t, j / radialSegs);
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
  return new THREE.Mesh(geo, material);
}

function buildDetailedBrain(textures: BodyTextureBundle): THREE.Group {
  const g = new THREE.Group();
  const cortexMat = new THREE.MeshStandardMaterial({
    map: textures.brainAlbedo,
    bumpMap: textures.brainBump,
    bumpScale: 0.038,
    roughness: 0.56,
  });
  const gyrusMat = new THREE.MeshStandardMaterial({
    color: 0xf49ba7,
    bumpMap: textures.brainBump,
    bumpScale: 0.025,
    roughness: 0.58,
  });
  const cerebMat = new THREE.MeshStandardMaterial({ color: 0xde7a8a, roughness: 0.65 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0xf2cfc5, roughness: 0.62 });

  for (const side of [-1, 1]) {
    // Cerebral hemisphere base (frontal, parietal, occipital)
    const hemi = new THREE.Mesh(new THREE.SphereGeometry(0.48, 22, 18), cortexMat);
    hemi.scale.set(0.84, 0.9, 1.18);
    hemi.position.set(side * 0.27, 0.08, 0.0);
    g.add(hemi);

    // Temporal lobe protrusion
    const temporal = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), cortexMat);
    temporal.scale.set(0.82, 0.72, 1.25);
    temporal.position.set(side * 0.36, -0.12, 0.14);
    g.add(temporal);

    // 8 dense sculpted 3D gyri folds wrapping each hemisphere
    const gyriPaths = [
      [
        [0.14, 0.44, 0.35],
        [0.36, 0.4, 0.25],
        [0.24, 0.25, 0.46],
        [0.44, 0.15, 0.35],
      ],
      [
        [0.15, 0.48, -0.05],
        [0.42, 0.38, 0.05],
        [0.48, 0.18, -0.1],
        [0.22, 0.36, -0.35],
      ],
      [
        [0.2, 0.25, -0.45],
        [0.44, 0.12, -0.32],
        [0.38, -0.08, -0.42],
        [0.18, 0.04, -0.5],
      ],
      [
        [0.16, 0.05, 0.52],
        [0.38, 0.0, 0.42],
        [0.48, -0.14, 0.22],
        [0.26, -0.22, 0.35],
      ],
    ];

    for (const rawPts of gyriPaths) {
      const curve = new THREE.CatmullRomCurve3(
        rawPts.map(([x, y, z]) => new THREE.Vector3(side * x, y, z)),
      );
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.072, 8, false), gyrusMat));
    }

    // Cerebellar lobe with horizontal folia rings
    const cereb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), cerebMat);
    cereb.scale.set(1.05, 0.82, 0.92);
    cereb.position.set(side * 0.2, -0.3, -0.26);
    g.add(cereb);
  }

  // Pons & Medulla Brainstem
  const pons = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), stemMat);
  pons.scale.set(1.1, 0.9, 1.0);
  pons.position.set(0, -0.32, 0.02);
  g.add(pons);

  const medulla = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.42, 12), stemMat);
  medulla.position.set(0, -0.54, -0.08);
  medulla.rotation.x = 0.2;
  g.add(medulla);

  return g;
}

function buildDetailedLungs(textures: BodyTextureBundle): {
  group: THREE.Group;
  lobes: THREE.Object3D[];
} {
  const g = new THREE.Group();
  const lobes: THREE.Object3D[] = [];

  const lungMat = new THREE.MeshStandardMaterial({
    map: textures.lungAlbedo,
    bumpMap: textures.lungBump,
    bumpScale: 0.028,
    roughness: 0.58,
  });
  const fissureMat = new THREE.MeshStandardMaterial({ color: 0xc25b6d, roughness: 0.68 });
  const tracheaMat = new THREE.MeshStandardMaterial({ color: 0xe9dcd6, roughness: 0.52 });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xdadfe6, roughness: 0.44 });

  // Larynx & 10-ring C-cartilage Trachea + Carina
  const larynx = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.145, 0.28, 14), ringMat);
  larynx.position.set(0, 1.58, 0.04);
  g.add(larynx);

  const trachea = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 1.25, 14), tracheaMat);
  trachea.position.set(0, 0.96, 0.04);
  g.add(trachea);

  for (let i = 0; i < 9; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.022, 8, 16), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.42 + i * 0.13, 0.04);
    g.add(ring);
  }

  for (const side of [-1, 1]) {
    const bronchus = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.LineCurve3(
          new THREE.Vector3(0, 0.36, 0.04),
          new THREE.Vector3(side * 0.54, 0.12, 0.03),
        ),
        6,
        0.092,
        10,
        false,
      ),
      ringMat,
    );
    g.add(bronchus);

    const lobeGroup = new THREE.Group();

    // Superior lobe (apical cone tapering into upper thorax)
    const superior = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 16), lungMat);
    superior.scale.set(0.88, 1.28, 0.85);
    superior.position.set(side * 0.72, 0.32, 0.0);
    lobeGroup.add(superior);

    if (side < 0) {
      // RIGHT LUNG (-X, viewer's left): 3 distinct lobes (Superior, Middle, Inferior)
      const middle = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 14), lungMat);
      middle.scale.set(0.95, 0.72, 0.9);
      middle.position.set(-0.78, -0.18, 0.08);
      lobeGroup.add(middle);

      const inferior = new THREE.Mesh(new THREE.SphereGeometry(0.52, 20, 16), lungMat);
      inferior.scale.set(1.0, 0.82, 0.92);
      inferior.position.set(-0.84, -0.52, -0.05);
      lobeGroup.add(inferior);

      // Horizontal & oblique interlobar fissure lines
      const hFissure = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.42, 0.02, 0.28),
            new THREE.Vector3(-0.78, -0.02, 0.38),
            new THREE.Vector3(-1.12, 0.04, 0.16),
          ]),
          12,
          0.018,
          6,
          false,
        ),
        fissureMat,
      );
      lobeGroup.add(hFissure);
    } else {
      // LEFT LUNG (+X, viewer's right): 2 lobes + cardiac notch accommodating Heart
      const inferior = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 16), lungMat);
      inferior.scale.set(0.88, 0.92, 0.88);
      inferior.position.set(0.9, -0.44, -0.04);
      lobeGroup.add(inferior);

      const obFissure = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.48, 0.18, 0.24),
            new THREE.Vector3(0.84, -0.05, 0.36),
            new THREE.Vector3(1.16, -0.28, 0.16),
          ]),
          12,
          0.018,
          6,
          false,
        ),
        fissureMat,
      );
      lobeGroup.add(obFissure);
    }

    g.add(lobeGroup);
    lobes.push(lobeGroup);
  }

  return { group: g, lobes };
}

function buildDetailedHeart(): THREE.Group {
  const g = new THREE.Group();
  const myocardiumMat = new THREE.MeshStandardMaterial({ color: 0xcf2f40, roughness: 0.44 });
  const auricleMat = new THREE.MeshStandardMaterial({ color: 0xa62332, roughness: 0.48 });
  const arteryMat = new THREE.MeshStandardMaterial({ color: 0xd93844, roughness: 0.42 });
  const veinMat = new THREE.MeshStandardMaterial({ color: 0x3b74d1, roughness: 0.45 });
  const pulmMat = new THREE.MeshStandardMaterial({ color: 0x5c80d6, roughness: 0.48 });

  // Left & right muscular ventricular mass tilted toward +X (character's left)
  const ventricles = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 18), myocardiumMat);
  ventricles.scale.set(0.92, 1.18, 0.82);
  ventricles.rotation.z = -0.38;
  g.add(ventricles);

  const apex = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.48, 16), myocardiumMat);
  apex.position.set(0.18, -0.28, 0.03);
  apex.rotation.z = 2.68;
  g.add(apex);

  // Right & Left Auricles (Atria)
  const rightAuricle = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), auricleMat);
  rightAuricle.scale.set(1.1, 0.9, 0.85);
  rightAuricle.position.set(-0.24, 0.2, 0.08);
  g.add(rightAuricle);

  const leftAuricle = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), auricleMat);
  leftAuricle.position.set(0.22, 0.24, 0.04);
  g.add(leftAuricle);

  // Aortic Arch + 3 Superior Arterial Branches
  const aortaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.2, 0.04),
    new THREE.Vector3(0.05, 0.56, 0.04),
    new THREE.Vector3(0.18, 0.62, -0.04),
    new THREE.Vector3(0.2, 0.26, -0.18),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(aortaCurve, 18, 0.095, 10, false), arteryMat));

  for (const [bx, bz] of [
    [-0.04, 0.04],
    [0.05, 0.03],
    [0.14, 0.01],
  ]) {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.22, 8), arteryMat);
    branch.position.set(bx, 0.68, bz);
    g.add(branch);
  }

  // Pulmonary Trunk branching out from anterior right ventricle
  const pulmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.16, 0.18),
    new THREE.Vector3(0.04, 0.42, 0.14),
    new THREE.Vector3(0.26, 0.42, 0.02),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(pulmCurve, 12, 0.08, 10, false), pulmMat));

  // Superior & Inferior Vena Cava
  const svc = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.088, 0.48, 10), veinMat);
  svc.position.set(-0.22, 0.46, -0.02);
  g.add(svc);

  const ivc = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.088, 0.34, 10), veinMat);
  ivc.position.set(-0.2, -0.26, -0.08);
  g.add(ivc);

  // Branching Anterior Coronary Artery & Cardiac Vein along interventricular sulcus
  const corArtCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, 0.24, 0.28),
    new THREE.Vector3(0.06, 0.02, 0.34),
    new THREE.Vector3(0.14, -0.22, 0.26),
    new THREE.Vector3(0.18, -0.38, 0.14),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(corArtCurve, 14, 0.018, 6, false), arteryMat));

  const corVeinCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, 0.22, 0.28),
    new THREE.Vector3(0.1, -0.02, 0.34),
    new THREE.Vector3(0.18, -0.24, 0.25),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(corVeinCurve, 14, 0.016, 6, false), veinMat));

  return g;
}

function buildDetailedLiver(): THREE.Group {
  const g = new THREE.Group();
  const liverMat = new THREE.MeshStandardMaterial({ color: 0x99382b, roughness: 0.42 });
  const ligMat = new THREE.MeshStandardMaterial({ color: 0xe6ddd0, roughness: 0.55 });
  const gallMat = new THREE.MeshStandardMaterial({ color: 0x2d9b4d, roughness: 0.42 });

  // Domed Right Lobe (-X, viewer's left)
  const rightLobe = new THREE.Mesh(new THREE.SphereGeometry(0.56, 22, 18), liverMat);
  rightLobe.scale.set(1.22, 0.8, 0.76);
  rightLobe.position.set(-0.24, 0.06, 0.0);
  rightLobe.rotation.z = 0.18;
  g.add(rightLobe);

  // Tapering Left Lobe extending across midline (+X)
  const leftLobe = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 14), liverMat);
  leftLobe.scale.set(1.38, 0.54, 0.64);
  leftLobe.position.set(0.36, 0.14, 0.02);
  leftLobe.rotation.z = 0.12;
  g.add(leftLobe);

  // Pale Falciform Ligament separating right & left lobes
  const falciform = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.48, 0.32), ligMat);
  falciform.position.set(0.08, 0.12, 0.24);
  falciform.rotation.z = -0.14;
  g.add(falciform);

  // Emerald pear-shaped Gallbladder + cystic bile duct tucked beneath right lobe
  const gallBody = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), gallMat);
  gallBody.scale.set(0.84, 1.4, 0.84);
  gallBody.position.set(-0.16, -0.26, 0.22);
  gallBody.rotation.z = -0.35;
  g.add(gallBody);

  const bileDuct = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.12, -0.18, 0.18),
        new THREE.Vector3(0.06, -0.28, 0.12),
        new THREE.Vector3(0.24, -0.45, 0.08),
      ]),
      10,
      0.024,
      6,
      false,
    ),
    gallMat,
  );
  g.add(bileDuct);

  return g;
}

function buildDetailedStomach(): THREE.Group {
  const g = new THREE.Group();
  const stomachMat = new THREE.MeshStandardMaterial({ color: 0xf4a076, roughness: 0.54 });
  const vesselMat = new THREE.MeshStandardMaterial({ color: 0xc93b44, roughness: 0.48 });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.44, 0.02),
    new THREE.Vector3(-0.12, 0.26, 0.05),
    new THREE.Vector3(0.25, 0.02, 0.06),
    new THREE.Vector3(0.18, -0.34, 0.02),
    new THREE.Vector3(-0.28, -0.38, 0.0),
    new THREE.Vector3(-0.52, -0.22, -0.02),
  ]);
  g.add(createHaustratedTube(curve, 0.24, 0.14, 1, 32, 16, stomachMat));

  // Upper dome Fundus
  const fundus = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 14), stomachMat);
  fundus.scale.set(1.06, 1.15, 0.86);
  fundus.position.set(0.14, 0.1, 0.04);
  g.add(fundus);

  // Subtle gastric surface vessel along greater curvature
  const gastricVessel = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.26, 0.28, 0.24),
        new THREE.Vector3(0.4, 0.02, 0.26),
        new THREE.Vector3(0.24, -0.32, 0.2),
        new THREE.Vector3(-0.18, -0.36, 0.16),
      ]),
      14,
      0.015,
      6,
      false,
    ),
    vesselMat,
  );
  g.add(gastricVessel);

  return g;
}

function buildDetailedSmallIntestine(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xf28d8b, roughness: 0.54 });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 0.62, 0.02),
    new THREE.Vector3(0.56, 0.58, 0.09),
    new THREE.Vector3(0.68, 0.3, 0.02),
    new THREE.Vector3(-0.62, 0.28, 0.09),
    new THREE.Vector3(-0.7, 0.0, 0.02),
    new THREE.Vector3(0.64, -0.02, 0.09),
    new THREE.Vector3(0.68, -0.32, 0.02),
    new THREE.Vector3(-0.64, -0.36, 0.09),
    new THREE.Vector3(0.45, -0.58, 0.04),
    new THREE.Vector3(-0.48, -0.66, -0.02),
  ]);

  const coils = new THREE.Mesh(new THREE.TubeGeometry(curve, 140, 0.168, 12, false), mat);
  g.add(coils);
  return g;
}

function buildDetailedLargeIntestine(): THREE.Group {
  const g = new THREE.Group();
  const colonMat = new THREE.MeshStandardMaterial({ color: 0xde9a42, roughness: 0.52 });
  const taeniaMat = new THREE.MeshStandardMaterial({ color: 0xf2dfc2, roughness: 0.62 });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.02, -0.82, 0.04), // Cecum (-X bottom)
    new THREE.Vector3(-1.08, 0.15, 0.05),
    new THREE.Vector3(-1.0, 0.85, 0.06), // Hepatic flexure
    new THREE.Vector3(-0.3, 0.92, 0.07),
    new THREE.Vector3(0.45, 0.94, 0.07),
    new THREE.Vector3(1.02, 0.8, 0.06), // Splenic flexure
    new THREE.Vector3(1.06, -0.1, 0.05),
    new THREE.Vector3(0.92, -0.84, 0.02),
    new THREE.Vector3(0.25, -1.04, 0.0),
    new THREE.Vector3(0.0, -1.32, 0.0), // Sigmoid -> Rectum
  ]);

  const colon = createHaustratedTube(curve, 0.22, 0.068, 24, 150, 14, colonMat);
  g.add(colon);

  // Longitudinal pale Taenia Coli ribbon along front face
  const taeniaPts = curve.getSpacedPoints(80).map((p) => new THREE.Vector3(p.x, p.y, p.z + 0.23));
  g.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(taeniaPts), 80, 0.026, 6, false),
      taeniaMat,
    ),
  );

  // Tiny Vermiform Appendix dangling beneath Cecum (-X bottom)
  const appendixCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.0, -0.95, 0.04),
    new THREE.Vector3(-0.92, -1.16, 0.08),
    new THREE.Vector3(-0.74, -1.22, 0.1),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(appendixCurve, 10, 0.036, 8, false), colonMat));

  return g;
}

export function buildDetailedOrgan(
  id: BodyOrganId,
  textures: BodyTextureBundle,
): DetailedOrganResult {
  switch (id) {
    case 'brain':
      return { group: buildDetailedBrain(textures) };
    case 'lungs': {
      const res = buildDetailedLungs(textures);
      return { group: res.group, lungLobes: res.lobes };
    }
    case 'heart':
      return { group: buildDetailedHeart() };
    case 'liver':
      return { group: buildDetailedLiver() };
    case 'stomach':
      return { group: buildDetailedStomach() };
    case 'small_intestine':
      return { group: buildDetailedSmallIntestine() };
    case 'large_intestine':
      return { group: buildDetailedLargeIntestine() };
  }
}
