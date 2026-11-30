import * as THREE from 'three';
import { ENERGY_FLOW_STEPS, WORLD_LAYOUT } from '../data/stemData';
import type { OrangeArrowMesh } from './models/arrows';

interface MovingOrb {
  mesh: THREE.Mesh;
  curve: THREE.Curve<THREE.Vector3>;
  phase: number;
  speed: number;
}

export class EnergyFlowVisuals {
  public readonly root = new THREE.Group();

  private readonly sunGroup = new THREE.Group();
  private readonly sunMotes: { mesh: THREE.Mesh; offset: number }[] = [];

  private readonly arcGroups: THREE.Group[] = [];
  private readonly arcOrbs: MovingOrb[][] = [];

  private readonly cycleGroup = new THREE.Group();
  private readonly mineralOrbs: MovingOrb[] = [];

  private active = false;
  private stepIndex = 0;
  private fullCycle = false;
  private elapsed = 0;

  constructor() {
    this.root.visible = false;
    this.buildSunbeams();
    this.buildTrophicArcs();
    this.buildMineralCycle();
  }

  private buildSunbeams(): void {
    const start = new THREE.Vector3(-8.4, 4.4, 1.15);
    const target = new THREE.Vector3(WORLD_LAYOUT.slotX[0], 1.25, WORLD_LAYOUT.slotZ);

    // Warm sun orb at upper-left corner
    const sunCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xffdf4d }),
    );
    sunCore.position.copy(start);
    this.sunGroup.add(sunCore);

    const sunHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 20, 16),
      new THREE.MeshBasicMaterial({
        color: 0xffe97d,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
    );
    sunHalo.position.copy(start);
    this.sunGroup.add(sunHalo);

    // 3 translucent golden sunbeam cones pointing at rice plant
    const rayOffsets = [
      new THREE.Vector3(-0.22, 0.1, -0.05),
      new THREE.Vector3(0, 0, 0.05),
      new THREE.Vector3(0.24, -0.1, 0.12),
    ];
    for (const off of rayOffsets) {
      const rayStart = start.clone().add(off.clone().multiplyScalar(0.4));
      const rayEnd = target.clone().add(off);
      const dir = rayEnd.clone().sub(rayStart);
      const len = dir.length();
      const coneGeo = new THREE.CylinderGeometry(0.08, 0.42, len, 14, 1, true);
      const coneMat = new THREE.MeshBasicMaterial({
        color: 0xffe46b,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.copy(rayStart.clone().add(rayEnd).multiplyScalar(0.5));
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      this.sunGroup.add(cone);
    }

    // Photon motes falling onto leaves
    const moteGeo = new THREE.SphereGeometry(0.065, 10, 8);
    const moteMat = new THREE.MeshBasicMaterial({ color: 0xfff18a });
    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(moteGeo, moteMat);
      this.sunGroup.add(mesh);
      this.sunMotes.push({ mesh, offset: i / 6 });
    }

    this.root.add(this.sunGroup);
  }

  private buildTrophicArcs(): void {
    const orbGeo = new THREE.SphereGeometry(0.11, 12, 10);
    const orbMat = new THREE.MeshBasicMaterial({ color: 0xff9d2e });
    const trailMat = new THREE.MeshBasicMaterial({
      color: 0xff7b1c,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });

    for (let i = 0; i < 5; i++) {
      const arcGroup = new THREE.Group();
      const x1 = WORLD_LAYOUT.slotX[i];
      const x2 = WORLD_LAYOUT.slotX[i + 1];
      const xm = (x1 + x2) / 2;

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x1, 1.05, WORLD_LAYOUT.slotZ),
        new THREE.Vector3(xm, 1.88, WORLD_LAYOUT.slotZ + 0.18),
        new THREE.Vector3(x2, 1.05, WORLD_LAYOUT.slotZ),
      ]);

      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.036, 8, false), trailMat);
      arcGroup.add(tube);

      const orbs: MovingOrb[] = [];
      for (let k = 0; k < 3; k++) {
        const mesh = new THREE.Mesh(orbGeo, orbMat);
        arcGroup.add(mesh);
        orbs.push({ mesh, curve, phase: k / 3, speed: 0.55 });
      }

      this.arcGroups.push(arcGroup);
      this.arcOrbs.push(orbs);
      this.root.add(arcGroup);
    }
  }

  private buildMineralCycle(): void {
    // Glowing mineral pathway returning from Decomposers (slot 5) through the soil/canal back to Rice roots (slot 0)
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(WORLD_LAYOUT.slotX[5], 1.15, WORLD_LAYOUT.slotZ),
      new THREE.Vector3(WORLD_LAYOUT.slotX[5] - 0.5, 0.48, -0.35),
      new THREE.Vector3(3.6, 0.36, -0.95),
      new THREE.Vector3(0.0, 0.36, -1.08),
      new THREE.Vector3(-3.8, 0.36, -0.92),
      new THREE.Vector3(WORLD_LAYOUT.slotX[0] + 0.3, 0.42, -0.2),
      new THREE.Vector3(WORLD_LAYOUT.slotX[0], 0.65, WORLD_LAYOUT.slotZ),
    ]);

    const tubeMat = new THREE.MeshBasicMaterial({
      color: 0x16d492,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.042, 8, false), tubeMat);
    this.cycleGroup.add(tube);

    const mineralGeo = new THREE.SphereGeometry(0.095, 12, 10);
    const mineralMat = new THREE.MeshBasicMaterial({ color: 0x3ef2b2 });
    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(mineralGeo, mineralMat);
      this.cycleGroup.add(mesh);
      this.mineralOrbs.push({ mesh, curve, phase: i / 6, speed: 0.28 });
    }

    this.root.add(this.cycleGroup);
  }

  public configure(active: boolean, stepIndex: number, fullCycle: boolean): void {
    this.active = active;
    this.stepIndex = stepIndex;
    this.fullCycle = fullCycle;
    this.root.visible = active;

    if (!active) return;

    const currentStep = ENERGY_FLOW_STEPS[stepIndex];
    this.sunGroup.visible = fullCycle || Boolean(currentStep?.isPhotosynthesis);
    this.cycleGroup.visible = fullCycle || Boolean(currentStep?.isCycleReturn);

    for (let i = 0; i < this.arcGroups.length; i++) {
      this.arcGroups[i].visible = fullCycle || currentStep?.arrowIndex === i;
    }
  }

  public update(dt: number, arrows: OrangeArrowMesh[], reducedMotion: boolean): void {
    if (!this.active) return;

    const timeStep = reducedMotion ? 0 : dt;
    this.elapsed += timeStep;

    // Update sunbeams motes
    if (this.sunGroup.visible) {
      const start = new THREE.Vector3(-8.4, 4.4, 1.15);
      const target = new THREE.Vector3(WORLD_LAYOUT.slotX[0], 1.1, WORLD_LAYOUT.slotZ);
      for (let i = 0; i < this.sunMotes.length; i++) {
        const mote = this.sunMotes[i];
        const t = (mote.offset + this.elapsed * 0.45) % 1;
        const spreadX = Math.sin(i * 2.1) * 0.3 * t;
        const spreadZ = Math.cos(i * 1.7) * 0.2 * t;
        mote.mesh.position.lerpVectors(start, target, t);
        mote.mesh.position.x += spreadX;
        mote.mesh.position.z += spreadZ;
        const scale = 0.65 + Math.sin(t * Math.PI) * 0.55;
        mote.mesh.scale.setScalar(scale);
      }
    }

    // Update trophic energy orbs
    for (let i = 0; i < this.arcOrbs.length; i++) {
      if (!this.arcGroups[i].visible) continue;
      for (const orb of this.arcOrbs[i]) {
        const t = (orb.phase + this.elapsed * orb.speed) % 1;
        orb.curve.getPointAt(t, orb.mesh.position);
        const pulse = 0.75 + Math.sin(t * Math.PI) * 0.45;
        orb.mesh.scale.setScalar(pulse);
      }
    }

    // Update mineral return orbs
    if (this.cycleGroup.visible) {
      for (const orb of this.mineralOrbs) {
        const t = (orb.phase + this.elapsed * orb.speed) % 1;
        orb.curve.getPointAt(t, orb.mesh.position);
        const pulse = 0.8 + Math.sin(t * Math.PI) * 0.35;
        orb.mesh.scale.setScalar(pulse);
      }
    }

    // Pulse matching orange arrows
    const currentStep = ENERGY_FLOW_STEPS[this.stepIndex];
    const pulseWave = 0.5 + 0.5 * Math.sin(this.elapsed * 5.2);
    for (let i = 0; i < arrows.length; i++) {
      const shouldPulse = this.fullCycle || currentStep?.arrowIndex === i;
      arrows[i].material.emissive.setHex(shouldPulse ? 0xff7722 : 0x000000);
      arrows[i].material.emissiveIntensity = shouldPulse ? 0.32 + pulseWave * 0.35 : 0;
    }
  }
}
