import * as THREE from 'three';
import type { CoffeeEquipment } from '../../graphics/CoffeeEquipment';
import type { BaristaHands } from '../../graphics/BaristaHands';
import type { AudioEngine } from '../../core/AudioEngine';
import { triggerHaptic } from '../../core/Storage';

export interface IceStatus {
  cubesAdded: number;
  targetCubes: number;
  coldMilkFill: number; // 0..1
  pouring: boolean;
  canContinue: boolean;
  score: number;
}

interface CubeAnim {
  active: boolean;
  y: number;
  vy: number;
  targetY: number;
  x: number;
  z: number;
  rotY: number;
}

const CUBE_SLOTS: [number, number, number][] = [
  [-0.015, 0.036, 0.012],
  [0.016, 0.038, -0.011],
  [-0.01, 0.058, -0.014],
  [0.014, 0.06, 0.014],
  [-0.012, 0.082, 0.008],
  [0.012, 0.086, -0.009],
];

export class IceStation {
  private cubesAdded = 0;
  private readonly targetCubes = 5;
  private coldMilkFill = 0;
  private pouring = false;
  private readyToAdvance = false;
  private cubeAnims: CubeAnim[] = [];
  private time = 0;

  public enter(equipment: CoffeeEquipment, hands: BaristaHands): void {
    this.cubesAdded = 0;
    this.coldMilkFill = 0;
    this.pouring = false;
    this.readyToAdvance = false;
    this.time = 0;
    this.cubeAnims = CUBE_SLOTS.map(([x, targetY, z], idx) => ({
      active: false,
      y: 0.24,
      vy: 0,
      targetY,
      x,
      z,
      rotY: idx * 0.65,
    }));

    // Swap hero ceramic mug for the tall transparent Iced Latte glass!
    equipment.mugGroup.visible = false;
    equipment.icedGlassGroup.visible = true;
    equipment.icedGlassGroup.position.copy(equipment.pourMugRestWorld);
    equipment.icedGlassGroup.rotation.set(0, 0, 0);
    equipment.icedMilkLayer.visible = false;
    equipment.icedMilkLayer.scale.y = 0.01;
    equipment.icedStraw.visible = false;
    equipment.icedCubes.forEach((c) => (c.visible = false));

    equipment.pitcherGroup.position.set(0.28, 1.09, 0.16);
    equipment.pitcherGroup.rotation.set(0, -0.15, 0.18);
    equipment.updatePourStream(false, new THREE.Vector3(), 0);

    hands.setLeftPose(new THREE.Vector3(), new THREE.Euler(), false);
    hands.setRightPose(
      new THREE.Vector3(0.37, 1.18, 0.17),
      new THREE.Euler(-0.08, 0.28, 0.14),
      true
    );
  }

  public addIceCube(equipment: CoffeeEquipment, audio: AudioEngine): void {
    if (this.cubesAdded >= this.cubeAnims.length) return;
    const idx = this.cubesAdded;
    this.cubesAdded++;
    const anim = this.cubeAnims[idx];
    anim.active = true;
    anim.y = 0.23;
    anim.vy = -0.2;
    const mesh = equipment.icedCubes[idx];
    mesh.visible = true;
    mesh.position.set(anim.x, anim.y, anim.z);
    mesh.rotation.set(idx * 0.4, anim.rotY, idx * 0.25);

    audio.playIceClink();
    triggerHaptic(14);
    if (this.cubesAdded >= this.targetCubes && this.coldMilkFill >= 0.65 && !this.pouring) {
      this.readyToAdvance = true;
    }
  }

  public setPouringMilk(active: boolean): void {
    const wasPouring = this.pouring;
    this.pouring = active && this.coldMilkFill < 1.0;
    if (wasPouring && !this.pouring && this.cubesAdded >= 3 && this.coldMilkFill >= 0.65) {
      this.readyToAdvance = true;
    }
  }

  public update(
    dt: number,
    equipment: CoffeeEquipment,
    hands: BaristaHands,
    audio: AudioEngine
  ): IceStatus {
    this.time += dt;

    if (this.pouring && this.coldMilkFill < 1) {
      this.coldMilkFill = Math.min(1, this.coldMilkFill + dt * 0.36);
      if (this.coldMilkFill >= 1) {
        this.pouring = false;
        if (this.cubesAdded >= 3) {
          this.readyToAdvance = true;
        }
      }
      equipment.icedMilkLayer.visible = true;
      equipment.icedMilkLayer.scale.y = Math.max(0.02, this.coldMilkFill);
      equipment.icedMilkLayer.position.y = 0.052 + this.coldMilkFill * 0.042;
    }

    // Animate ice cubes falling with a cute bounce, then floating visibly at the milk surface!
    const floatBoost = this.coldMilkFill * 0.058;
    for (let i = 0; i < this.cubeAnims.length; i++) {
      const a = this.cubeAnims[i];
      if (!a.active) continue;
      const mesh = equipment.icedCubes[i];
      const restY = a.targetY + floatBoost;
      if (a.y > restY || Math.abs(a.vy) > 0.02) {
        a.vy -= 2.4 * dt;
        a.y += a.vy * dt;
        if (a.y <= restY) {
          a.y = restY;
          a.vy = Math.abs(a.vy) > 0.28 ? -a.vy * 0.28 : 0;
        }
      } else {
        a.y = restY + Math.sin(this.time * 3.2 + i * 1.1) * 0.002;
      }
      mesh.position.set(a.x, a.y, a.z);
    }

    // Pour stream from pitcher into glass
    const glassTop = new THREE.Vector3(
      equipment.icedGlassGroup.position.x,
      equipment.icedGlassGroup.position.y + 0.058 + this.coldMilkFill * 0.06,
      equipment.icedGlassGroup.position.z
    );
    const tiltZ = this.pouring ? 0.85 : 0.18;
    const desiredPitcher = new THREE.Vector3(
      equipment.icedGlassGroup.position.x + 0.135,
      equipment.icedGlassGroup.position.y + (this.pouring ? 0.18 : 0.16),
      equipment.icedGlassGroup.position.z + 0.01
    );
    equipment.pitcherGroup.position.lerp(desiredPitcher, 1 - Math.exp(-12 * dt));
    equipment.pitcherGroup.rotation.z = THREE.MathUtils.lerp(
      equipment.pitcherGroup.rotation.z,
      tiltZ,
      1 - Math.exp(-12 * dt)
    );
    equipment.updatePourStream(this.pouring, glassTop, 0.72);
    audio.setPour(this.pouring, 0.6);

    hands.setRightPose(
      new THREE.Vector3(
        equipment.pitcherGroup.position.x + 0.09,
        equipment.pitcherGroup.position.y + 0.095,
        equipment.pitcherGroup.position.z + 0.015
      ),
      new THREE.Euler(-0.08, 0.28, tiltZ * 0.32),
      true
    );

    const canContinue = this.readyToAdvance;
    if (canContinue) {
      equipment.icedStraw.visible = true;
    }

    const cubeScore = Math.max(40, 100 - Math.abs(this.cubesAdded - this.targetCubes) * 18);
    const milkScore = this.coldMilkFill >= 0.78 && this.coldMilkFill <= 0.98
      ? 100
      : Math.round(THREE.MathUtils.clamp(100 - Math.abs(this.coldMilkFill - 0.88) * 110, 45, 98));
    const score = Math.round(cubeScore * 0.45 + milkScore * 0.55);

    return {
      cubesAdded: this.cubesAdded,
      targetCubes: this.targetCubes,
      coldMilkFill: this.coldMilkFill,
      pouring: this.pouring,
      canContinue,
      score,
    };
  }

  public exit(equipment: CoffeeEquipment, audio: AudioEngine): void {
    this.pouring = false;
    equipment.updatePourStream(false, new THREE.Vector3(), 0);
    audio.setPour(false, 0.5);
  }
}
