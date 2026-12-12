import * as THREE from 'three';
import type { CoffeeEquipment } from '../../graphics/CoffeeEquipment';
import type { BaristaHands } from '../../graphics/BaristaHands';
import type { CameraRig } from '../../core/CameraRig';
import type { AudioEngine } from '../../core/AudioEngine';
import { triggerHaptic } from '../../core/Storage';

export interface TampStatus {
  pressure: number; // 0..1
  tiltOffset: number; // -1..1 (0 is perfectly level)
  completed: boolean;
  score: number;
}

export class TampStation {
  private pressing = false;
  private pressure = 0;
  private tiltOffset = 0;
  private completed = false;
  private lockedTilt = 0;
  private initialMoundHeight = 0.85;

  public enter(equipment: CoffeeEquipment, hands: BaristaHands): void {
    this.pressing = false;
    this.pressure = 0;
    this.tiltOffset = 0;
    this.completed = false;
    this.lockedTilt = 0;
    this.initialMoundHeight = Math.max(0.55, equipment.coffeeMound.scale.y || 0.85);

    // Move portafilter onto rubber tamping mat
    equipment.portafilterGroup.position.copy(equipment.tampMatWorld);
    equipment.portafilterGroup.rotation.set(0, 0, 0);
    equipment.coffeeMound.visible = true;

    // Position tamper neatly above basket
    equipment.tamperGroup.position.set(
      equipment.tampMatWorld.x,
      equipment.tampMatWorld.y + 0.115,
      equipment.tampMatWorld.z
    );
    equipment.tamperGroup.rotation.set(0, 0, 0);

    hands.setLeftPose(
      new THREE.Vector3(equipment.tampMatWorld.x - 0.04, equipment.tampMatWorld.y + 0.035, equipment.tampMatWorld.z + 0.16),
      new THREE.Euler(0.1, 0.22, 0.08),
      true
    );
    hands.setRightPose(
      new THREE.Vector3(equipment.tampMatWorld.x + 0.045, equipment.tampMatWorld.y + 0.22, equipment.tampMatWorld.z + 0.03),
      new THREE.Euler(-0.22, 0.35, -0.1),
      true
    );
  }

  public setPressing(active: boolean): void {
    if (this.completed) return;
    this.pressing = active;
  }

  public setPointerX(nx: number): void {
    if (this.completed) return;
    // Gentle wobble that player naturally centers near middle
    this.tiltOffset = THREE.MathUtils.clamp(nx * 0.75, -1, 1);
  }

  public update(
    dt: number,
    equipment: CoffeeEquipment,
    hands: BaristaHands,
    cameraRig: CameraRig,
    audio: AudioEngine
  ): TampStatus {
    const base = equipment.tampMatWorld;

    if (!this.completed) {
      if (this.pressing) {
        this.pressure = Math.min(1, this.pressure + dt * 0.95);
        if (this.pressure >= 1) {
          this.completed = true;
          this.pressing = false;
          this.lockedTilt = Math.abs(this.tiltOffset);
          cameraRig.addShake(0.012);
          audio.playThud(160);
          audio.playChime();
          triggerHaptic([16, 20, 12]);
        }
      } else {
        this.pressure = Math.max(0, this.pressure - dt * 1.4);
      }

      // Move tamper smoothly down into basket
      const tampY = THREE.MathUtils.lerp(base.y + 0.115, base.y + 0.046, this.pressure);
      const tiltAngle = this.tiltOffset * 0.22 * (1 - this.pressure * 0.45);
      equipment.tamperGroup.position.set(base.x + this.tiltOffset * 0.014, tampY, base.z);
      equipment.tamperGroup.rotation.z = -tiltAngle;

      // Flatten coffee mound cleanly as tamper presses down!
      const compress = Math.max(0, (this.pressure - 0.32) / 0.68);
      equipment.coffeeMound.scale.y = THREE.MathUtils.lerp(this.initialMoundHeight, 0.12, compress);
      equipment.coffeeMound.scale.x = THREE.MathUtils.lerp(0.95, 1.0, compress);
      equipment.coffeeMound.scale.z = THREE.MathUtils.lerp(0.95, 1.0, compress);

      hands.setRightPose(
        new THREE.Vector3(base.x + 0.045 + this.tiltOffset * 0.014, tampY + 0.105, base.z + 0.03),
        new THREE.Euler(-0.22, 0.35, -tiltAngle * 0.5),
        true
      );
    } else {
      // Lift tamper back to resting spot to reveal sleek compacted puck!
      equipment.tamperGroup.position.lerp(equipment.tamperRestPos, 1 - Math.exp(-8 * dt));
      equipment.tamperGroup.rotation.z = THREE.MathUtils.lerp(equipment.tamperGroup.rotation.z, 0, 1 - Math.exp(-8 * dt));
      hands.setRightPose(
        new THREE.Vector3(base.x + 0.18, base.y + 0.18, base.z + 0.22),
        new THREE.Euler(-0.2, -0.25, 0),
        true
      );
    }

    const absTilt = this.completed ? this.lockedTilt : Math.abs(this.tiltOffset);
    const levelScore = Math.round(THREE.MathUtils.clamp(100 - Math.max(0, absTilt - 0.22) * 85, 55, 100));

    return {
      pressure: this.pressure,
      tiltOffset: this.tiltOffset,
      completed: this.completed,
      score: this.completed ? levelScore : 0,
    };
  }

  public exit(equipment: CoffeeEquipment): void {
    this.pressing = false;
    equipment.tamperGroup.position.copy(equipment.tamperRestPos);
    equipment.tamperGroup.rotation.set(0, 0, 0);
  }
}
