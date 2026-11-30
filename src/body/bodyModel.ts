import * as THREE from 'three';
import { buildAnatomyMuscles, type FrontWallMode } from './anatomyMuscles';
import { buildDetailedOrgan } from './anatomyOrgans';
import { buildAnatomySkeleton } from './anatomySkeleton';
import type { BodyAssemblyState } from './bodyAssemblyState';
import { BODY_ORGANS, type BodyOrganId, type CoordinationScenario } from './bodyData';
import type { BodyTextureBundle } from './bodyTextures';

export interface OrganUnitRig {
  id: BodyOrganId;
  root: THREE.Group;
  velcroMat: THREE.MeshStandardMaterial;
  currentPos: THREE.Vector3;
  startPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  moveProgress: number;
  isMoving: boolean;
}

export interface BodyModelRig {
  exportRoot: THREE.Group;
  extrasRoot: THREE.Group;
  organUnits: Map<BodyOrganId, OrganUnitRig>;
  setExplodeFactor: (factor01: number) => void;
  setFrontWallMode: (mode: FrontWallMode) => void;
  setLayerVisibility: (opts: {
    frontWallMode: FrontWallMode;
    showSkeleton: boolean;
    showLabels: boolean;
    hiddenOrgans?: ReadonlySet<BodyOrganId>;
  }) => void;
  setAssemblyModeVisuals: (active: boolean, state?: BodyAssemblyState) => void;
  setReferenceGhost: (visible: boolean) => void;
  setCoordinationVisual: (active: boolean, scenarioId: CoordinationScenario['id'] | null) => void;
  update: (dt: number, elapsed: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

function tagOrganTree(root: THREE.Object3D, organId: BodyOrganId): void {
  root.traverse((obj) => {
    obj.userData.organId = organId;
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

export function buildBodyModel(textures: BodyTextureBundle): BodyModelRig {
  const exportRoot = new THREE.Group();
  const extrasRoot = new THREE.Group();
  const organUnits = new Map<BodyOrganId, OrganUnitRig>();

  // --- Dark studio circular floor pedestal (y = 0) ---
  const pedMat = new THREE.MeshStandardMaterial({
    color: 0x161b24,
    roughness: 0.78,
    metalness: 0.12,
  });
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.7, 0.14, 48), pedMat);
  pedestal.position.y = -0.07;
  pedestal.receiveShadow = true;
  exportRoot.add(pedestal);

  const pedRim = new THREE.Mesh(
    new THREE.TorusGeometry(4.42, 0.028, 10, 64),
    new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.45 }),
  );
  pedRim.rotation.x = Math.PI / 2;
  pedRim.position.y = 0.005;
  exportRoot.add(pedRim);

  // --- Detailed Skeleton + Skull + Sculpted Full-Body Muscles ---
  const { skullGroup, skeletonGroup, vesselPaths } = buildAnatomySkeleton(textures);
  const { structuralMuscles, frontMuscleWall, setFrontWallMode } = buildAnatomyMuscles(textures);

  exportRoot.add(structuralMuscles);
  exportRoot.add(skullGroup);
  exportRoot.add(skeletonGroup);
  exportRoot.add(frontMuscleWall);

  // --- 7 Hyper-Detailed Removable Organs + Velcro Pads + Detachable Name Cards ---
  const labelCards = new Map<BodyOrganId, THREE.Group>();
  const socketPads = new Map<
    BodyOrganId,
    { group: THREE.Group; ringMat: THREE.MeshBasicMaterial }
  >();
  const attachedLabelMeshes = new Map<BodyOrganId, THREE.Mesh>();
  const ghostRoot = new THREE.Group();

  const velcroMatShared = new THREE.MeshStandardMaterial({
    map: textures.velcroTexture,
    roughness: 0.92,
  });

  let lungsLobes: THREE.Object3D[] = [];
  let heartGroupRef: THREE.Group | null = null;

  for (const organ of BODY_ORGANS) {
    const unitGroup = new THREE.Group();
    const built = buildDetailedOrgan(organ.id, textures);
    if (built.lungLobes) {
      lungsLobes = built.lungLobes;
    }
    if (organ.id === 'heart') {
      heartGroupRef = built.group;
    }

    // Physical dark circular Velcro patch on rear (-Z) of each removable organ
    const velcroMat = velcroMatShared.clone();
    const velcroPatch = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 18), velcroMat);
    velcroPatch.rotation.x = Math.PI / 2;
    velcroPatch.position.set(0, 0, -0.36);
    unitGroup.add(velcroPatch);

    unitGroup.add(built.group);
    tagOrganTree(unitGroup, organ.id);

    const target = new THREE.Vector3(organ.targetPos.x, organ.targetPos.y, organ.targetPos.z);
    unitGroup.position.copy(target);
    exportRoot.add(unitGroup);

    organUnits.set(organ.id, {
      id: organ.id,
      root: unitGroup,
      velcroMat,
      currentPos: target.clone(),
      startPos: target.clone(),
      targetPos: target.clone(),
      moveProgress: 1,
      isMoving: false,
    });

    // Explore mode floating white name card (staggered cleanly outside body & clear of top bar)
    const cardGroup = new THREE.Group();
    const cardOffsets: Record<BodyOrganId, THREE.Vector3> = {
      brain: new THREE.Vector3(-2.9, 15.45, 2.0),
      lungs: new THREE.Vector3(-3.45, 13.35, 2.2),
      heart: new THREE.Vector3(3.45, 12.95, 2.9),
      liver: new THREE.Vector3(-3.9, 11.15, 2.5),
      stomach: new THREE.Vector3(3.9, 11.1, 2.6),
      small_intestine: new THREE.Vector3(-3.65, 9.2, 2.9),
      large_intestine: new THREE.Vector3(3.65, 9.1, 2.2),
    };
    const cardPos = cardOffsets[organ.id];

    const cardTex = textures.nameCards.get(organ.id)!;
    const cardGeo = new THREE.BoxGeometry(1.9, 0.62, 0.04);
    const cardEdgeMat = new THREE.MeshStandardMaterial({ color: 0x222834, roughness: 0.7 });
    const cardFrontMat = new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.65 });
    const cardMesh = new THREE.Mesh(cardGeo, [
      cardEdgeMat,
      cardEdgeMat,
      cardEdgeMat,
      cardEdgeMat,
      cardFrontMat,
      cardEdgeMat,
    ]);
    cardMesh.position.copy(cardPos);
    cardMesh.userData.organId = organ.id;
    cardGroup.add(cardMesh);

    const linePts = [
      new THREE.Vector3(organ.targetPos.x, organ.targetPos.y, organ.targetPos.z + 0.34),
      new THREE.Vector3(cardPos.x + (cardPos.x > 0 ? -0.92 : 0.92), cardPos.y, cardPos.z),
    ];
    const lineMat = new THREE.LineBasicMaterial({
      color: organ.colorHex,
      transparent: true,
      opacity: 0.82,
    });
    cardGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePts), lineMat));
    extrasRoot.add(cardGroup);
    labelCards.set(organ.id, cardGroup);

    // Tháo – Ghép body socket pad & validation ring
    const socketGroup = new THREE.Group();
    socketGroup.position.set(organ.targetPos.x, organ.targetPos.y, organ.targetPos.z);

    const socketPad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 0.05, 22),
      velcroMatShared,
    );
    socketPad.rotation.x = Math.PI / 2;
    socketPad.userData.socketId = organ.id;
    socketGroup.add(socketPad);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.6, 28), ringMat);
    ring.position.z = 0.05;
    ring.userData.socketId = organ.id;
    socketGroup.add(ring);

    const attachedCard = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 0.5),
      new THREE.MeshBasicMaterial({ map: cardTex, side: THREE.DoubleSide }),
    );
    attachedCard.position.set(organ.targetPos.x >= 0 ? 1.55 : -1.55, 0.15, 0.85);
    attachedCard.visible = false;
    attachedCard.userData.socketId = organ.id;
    socketGroup.add(attachedCard);
    attachedLabelMeshes.set(organ.id, attachedCard);

    socketGroup.visible = false;
    extrasRoot.add(socketGroup);
    socketPads.set(organ.id, { group: socketGroup, ringMat });

    // Translucent cyan reference ghost silhouette ("Đối chiếu hình mẫu")
    const ghostMesh = built.group.clone();
    const ghostMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
      wireframe: true,
    });
    ghostMesh.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        (c as THREE.Mesh).material = ghostMat;
        (c as THREE.Mesh).castShadow = false;
      }
    });
    ghostMesh.position.copy(target);
    ghostRoot.add(ghostMesh);
  }

  ghostRoot.visible = false;
  extrasRoot.add(ghostRoot);

  // --- Organ Coordination Animated Particle Systems ---
  const coordGroup = new THREE.Group();
  coordGroup.visible = false;
  extrasRoot.add(coordGroup);

  const o2InhaleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 14.9, 0.55),
    new THREE.Vector3(0.0, 13.8, 0.14),
    new THREE.Vector3(-0.75, 12.6, 0.16),
  ]);
  const o2RightCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 14.9, 0.55),
    new THREE.Vector3(0.0, 13.8, 0.14),
    new THREE.Vector3(0.75, 12.6, 0.16),
  ]);
  const neuralLeftArm = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 15.4, 0.05),
    new THREE.Vector3(0.0, 13.8, -0.35),
    new THREE.Vector3(-2.1, 13.5, 0.05),
    new THREE.Vector3(-2.65, 8.4, 0.12),
  ]);
  const neuralRightArm = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 15.4, 0.05),
    new THREE.Vector3(0.0, 13.8, -0.35),
    new THREE.Vector3(2.1, 13.5, 0.05),
    new THREE.Vector3(2.65, 8.4, 0.12),
  ]);
  const neuralLegs = vesselPaths.oxygenCurve.map(
    (c) =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 15.4, -0.1),
        new THREE.Vector3(0.0, 12.0, -0.4),
        ...c.getPoints(6).slice(2),
      ]),
  );

  interface CoordOrb {
    mesh: THREE.Mesh;
    curve: THREE.CatmullRomCurve3;
    phase: number;
    speed: number;
    scenario: CoordinationScenario['id'];
  }
  const coordOrbs: CoordOrb[] = [];

  const addOrbs = (
    curve: THREE.CatmullRomCurve3,
    count: number,
    color: number,
    speed: number,
    scenario: CoordinationScenario['id'],
    radius = 0.11,
  ) => {
    const geo = new THREE.SphereGeometry(radius, 10, 8);
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      coordGroup.add(mesh);
      coordOrbs.push({ mesh, curve, phase: i / count, speed, scenario });
    }
  };

  addOrbs(o2InhaleCurve, 3, 0x38bdf8, 0.55, 'oxygen_to_legs', 0.1);
  addOrbs(o2RightCurve, 3, 0x38bdf8, 0.55, 'oxygen_to_legs', 0.1);
  for (const art of vesselPaths.oxygenCurve) {
    addOrbs(art, 6, 0xff3b4e, 0.34, 'oxygen_to_legs', 0.115);
  }
  for (const vein of vesselPaths.venousCurve) {
    addOrbs(vein, 4, 0x60a5fa, 0.28, 'oxygen_to_legs', 0.09);
  }

  const digestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.64, 11.1, 0.4),
    new THREE.Vector3(0.2, 10.2, 0.42),
    new THREE.Vector3(-0.55, 9.75, 0.42),
    new THREE.Vector3(0.55, 9.35, 0.42),
    new THREE.Vector3(-0.95, 9.0, 0.36),
    new THREE.Vector3(-0.95, 10.35, 0.36),
    new THREE.Vector3(0.95, 10.35, 0.36),
    new THREE.Vector3(0.85, 8.75, 0.32),
  ]);
  const bileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.66, 11.0, 0.45),
    new THREE.Vector3(-0.15, 10.55, 0.42),
    new THREE.Vector3(0.25, 10.2, 0.4),
  ]);
  addOrbs(digestCurve, 7, 0xfbbf24, 0.26, 'digestion_team', 0.11);
  addOrbs(bileCurve, 3, 0x34d399, 0.55, 'digestion_team', 0.09);

  addOrbs(neuralLeftArm, 4, 0xfacc15, 0.48, 'brain_control', 0.1);
  addOrbs(neuralRightArm, 4, 0xfacc15, 0.48, 'brain_control', 0.1);
  for (const legN of neuralLegs) {
    addOrbs(legN, 5, 0xfacc15, 0.38, 'brain_control', 0.105);
  }

  let activeScenario: CoordinationScenario['id'] | null = null;
  let explodeFactor = 0;
  let labelsVisible = true;
  let isAssemblyMode = false;

  const setOrganTarget = (unit: OrganUnitRig, target: THREE.Vector3, immediate: boolean): void => {
    if (unit.targetPos.distanceToSquared(target) < 0.0001 && !immediate) return;
    if (immediate) {
      unit.currentPos.copy(target);
      unit.startPos.copy(target);
      unit.targetPos.copy(target);
      unit.moveProgress = 1;
      unit.isMoving = false;
      unit.root.position.copy(target);
      return;
    }
    unit.startPos.copy(unit.currentPos);
    unit.targetPos.copy(target);
    unit.moveProgress = 0;
    unit.isMoving = true;
  };

  return {
    exportRoot,
    extrasRoot,
    organUnits,
    setFrontWallMode,
    setExplodeFactor: (factor01: number) => {
      explodeFactor = Math.max(0, Math.min(1, factor01));
      if (isAssemblyMode) return;
      frontMuscleWall.position.z = explodeFactor * 2.55;
      skeletonGroup.position.z = -explodeFactor * 0.85;
      for (const organ of BODY_ORGANS) {
        const unit = organUnits.get(organ.id);
        if (!unit) continue;
        const pos = new THREE.Vector3(
          organ.targetPos.x + organ.explodeOffset.x * explodeFactor,
          organ.targetPos.y + organ.explodeOffset.y * explodeFactor,
          organ.targetPos.z + organ.explodeOffset.z * explodeFactor,
        );
        setOrganTarget(unit, pos, true);
      }
    },
    setLayerVisibility: ({ frontWallMode, showSkeleton, showLabels, hiddenOrgans }) => {
      setFrontWallMode(frontWallMode);
      skeletonGroup.visible = showSkeleton;
      labelsVisible = showLabels;
      labelCards.forEach((grp, oid) => {
        grp.visible = !isAssemblyMode && labelsVisible && !(hiddenOrgans?.has(oid) ?? false);
      });
      organUnits.forEach((unit, oid) => {
        unit.root.visible = !(hiddenOrgans?.has(oid) ?? false);
      });
    },
    setAssemblyModeVisuals: (active: boolean, state?: BodyAssemblyState) => {
      isAssemblyMode = active;
      labelCards.forEach((grp) => {
        grp.visible = !active && labelsVisible;
      });
      socketPads.forEach((s) => {
        s.group.visible = active;
      });

      if (!active) {
        frontMuscleWall.position.z = explodeFactor * 2.55;
        skeletonGroup.position.z = -explodeFactor * 0.85;
        for (const organ of BODY_ORGANS) {
          const unit = organUnits.get(organ.id);
          if (!unit) continue;
          unit.root.visible = true;
          const pos = new THREE.Vector3(
            organ.targetPos.x + organ.explodeOffset.x * explodeFactor,
            organ.targetPos.y + organ.explodeOffset.y * explodeFactor,
            organ.targetPos.z + organ.explodeOffset.z * explodeFactor,
          );
          setOrganTarget(unit, pos, true);
        }
        return;
      }

      if (!state) return;
      frontMuscleWall.position.z = 0;
      skeletonGroup.position.z = 0;
      setFrontWallMode('hidden');

      for (const organ of BODY_ORGANS) {
        const unit = organUnits.get(organ.id);
        if (!unit) continue;

        let placedSocketId: BodyOrganId | null = null;
        for (const sid of Object.keys(state.placedOrgans) as BodyOrganId[]) {
          if (state.placedOrgans[sid] === organ.id) {
            placedSocketId = sid;
            break;
          }
        }

        if (placedSocketId) {
          const destOrgan = BODY_ORGANS.find((o) => o.id === placedSocketId)!;
          setOrganTarget(
            unit,
            new THREE.Vector3(
              destOrgan.targetPos.x,
              destOrgan.targetPos.y,
              destOrgan.targetPos.z + 0.15,
            ),
            false,
          );
        } else {
          setOrganTarget(
            unit,
            new THREE.Vector3(organ.trayPos.x, organ.trayPos.y, organ.trayPos.z),
            false,
          );
        }

        const socketEntry = socketPads.get(organ.id);
        if (socketEntry) {
          const status = state.lastValidation?.organResults[organ.id];
          if (status === 'correct') {
            socketEntry.ringMat.color.setHex(0x22c55e);
            socketEntry.ringMat.opacity = 0.95;
          } else if (status === 'wrong') {
            socketEntry.ringMat.color.setHex(0xef4444);
            socketEntry.ringMat.opacity = 0.95;
          } else if (state.selectedOrgan || state.selectedLabel) {
            socketEntry.ringMat.color.setHex(0xf59e0b);
            socketEntry.ringMat.opacity = 0.85;
          } else {
            socketEntry.ringMat.color.setHex(0x38bdf8);
            socketEntry.ringMat.opacity = 0.65;
          }
        }

        const attachedCardMesh = attachedLabelMeshes.get(organ.id);
        if (attachedCardMesh) {
          const labelId = state.attachedLabels[organ.id];
          if (labelId) {
            (attachedCardMesh.material as THREE.MeshBasicMaterial).map =
              textures.nameCards.get(labelId)!;
            (attachedCardMesh.material as THREE.MeshBasicMaterial).needsUpdate = true;
            attachedCardMesh.visible = true;
          } else {
            attachedCardMesh.visible = false;
          }
        }
      }
    },
    setReferenceGhost: (visible: boolean) => {
      ghostRoot.visible = visible;
    },
    setCoordinationVisual: (active, scenarioId) => {
      coordGroup.visible = active;
      activeScenario = active ? scenarioId : null;
      for (const orb of coordOrbs) {
        orb.mesh.visible = active && orb.scenario === scenarioId;
      }
    },
    update: (dt, elapsed, reducedMotion) => {
      organUnits.forEach((unit) => {
        if (!unit.isMoving) return;
        unit.moveProgress = Math.min(1, unit.moveProgress + dt * 3.0);
        const t = 1 - Math.pow(1 - unit.moveProgress, 3);
        unit.currentPos.lerpVectors(unit.startPos, unit.targetPos, t);
        const arcZ = Math.sin(unit.moveProgress * Math.PI) * 1.4;
        unit.root.position.set(unit.currentPos.x, unit.currentPos.y, unit.currentPos.z + arcZ);
        if (unit.moveProgress >= 1) {
          unit.isMoving = false;
          unit.root.position.copy(unit.targetPos);
        }
      });

      if (reducedMotion) return;

      const breathRate = activeScenario === 'oxygen_to_legs' ? 2.8 : 1.7;
      const breath = 1 + Math.sin(elapsed * breathRate) * 0.032;
      for (const lobe of lungsLobes) {
        lobe.scale.set(breath, 1 + (breath - 1) * 0.4, breath);
      }

      if (heartGroupRef) {
        const beatRate = activeScenario === 'oxygen_to_legs' ? 1.45 : 1.05;
        const cycle = (elapsed * beatRate) % 1;
        const lub = Math.exp(-Math.pow((cycle - 0.15) / 0.06, 2)) * 0.08;
        const dub = Math.exp(-Math.pow((cycle - 0.32) / 0.05, 2)) * 0.05;
        heartGroupRef.scale.setScalar(1 + lub + dub);
      }

      if (coordGroup.visible && activeScenario) {
        for (const orb of coordOrbs) {
          if (orb.scenario !== activeScenario) continue;
          const t = (orb.phase + elapsed * orb.speed) % 1;
          orb.curve.getPointAt(t, orb.mesh.position);
          orb.mesh.scale.setScalar(0.8 + Math.sin(t * Math.PI) * 0.4);
        }
      }
    },
    dispose: () => {
      exportRoot.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.isMesh) m.geometry.dispose();
      });
      extrasRoot.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.isMesh) m.geometry.dispose();
      });
    },
  };
}
