import * as THREE from 'three';
import type { CoffeeEquipment } from '../../graphics/CoffeeEquipment';
import type { BaristaHands } from '../../graphics/BaristaHands';
import type { CameraRig } from '../../core/CameraRig';
import type { AudioEngine } from '../../core/AudioEngine';

export interface GrindStatus {
  grams: number;
  grinding: boolean;
  canContinue: boolean;
  inSweetSpot: boolean;
  score: number;
}

export class GrindStation {
  private grams = 0;
  private grinding = false;
  private time = 0;
  private readonly maxGrams = 23.0;
  private readonly targetCenter = 18.15;

  public enter(equipment: CoffeeEquipment, hands: BaristaHands): void {
    this.grams = 0;
    this.grinding = false;
    equipment.portafilterGroup.position.copy(equipment.grinderCradleWorld);
    equipment.portafilterGroup.rotation.set(0, 0.1, 0);
    equipment.coffeeMound.visible = false;
    equipment.coffeeMound.scale.set(1, 0.01, 1);
    equipment.setGrinderBeanFill(1, 0, false);
    equipment.updateGrinderLcd(0, false);

    hands.setLeftPose(
      new THREE.Vector3(-0.44, 1.045, 0.24),
      new THREE.Euler(0.08, 0.12, 0.06),
      true
    );
    hands.setRightPose(
      new THREE.Vector3(-0.30, 1.15, 0.16),
      new THREE.Euler(-0.1, -0.22, 0),
      true
    );
  }

  public setGrinding(active: boolean): void {
    this.grinding = active && this.grams < this.maxGrams;
  }

  public update(
    dt: number,
    equipment: CoffeeEquipment,
    hands: BaristaHands,
    cameraRig: CameraRig,
    audio: AudioEngine
  ): GrindStatus {
    this.time += dt;

    if (this.grinding && this.grams < this.maxGrams) {
      // ~5.6 g/s so hitting 18g takes ~3.2 satisfying seconds
      this.grams = Math.min(this.maxGrams, this.grams + dt * 5.6);
      if (this.grams >= this.maxGrams) {
        this.grinding = false;
      }
      cameraRig.addShake(0.0045);

      // Vibrate grinder & visibly consume/drop beans inside hopper!
      equipment.grinder.position.x = -0.46 + Math.sin(this.time * 65) * 0.002;
      const beanRemain = 1 - (this.grams / this.maxGrams) * 0.68;
      equipment.setGrinderBeanFill(beanRemain, this.time, true);
      equipment.grindStream.visible = true;
      equipment.grindStream.scale.x = 0.9 + Math.sin(this.time * 40) * 0.15;

      // Grow coffee mound inside portafilter
      equipment.coffeeMound.visible = true;
      const fillRatio = THREE.MathUtils.clamp(this.grams / 20, 0.05, 1.25);
      equipment.coffeeMound.scale.set(0.95, fillRatio * 0.95, 0.95);
      equipment.coffeeMound.position.y = 0.042;

      hands.setRightPose(
        new THREE.Vector3(-0.35, 1.14, 0.08),
        new THREE.Euler(-0.12, -0.26, 0),
        true
      );
      audio.setGrind(true);
    } else {
      equipment.grinder.position.x = -0.46;
      equipment.setGrinderBeanFill(1 - (this.grams / this.maxGrams) * 0.68, this.time, false);
      equipment.grindStream.visible = false;
      hands.setRightPose(
        new THREE.Vector3(-0.27, 1.12, 0.20),
        new THREE.Euler(-0.08, -0.22, 0),
        true
      );
      audio.setGrind(false);
    }

    equipment.updateGrinderLcd(this.grams, this.grinding);

    const diff = Math.abs(this.grams - this.targetCenter);
    const inSweetSpot = this.grams >= 17.5 && this.grams <= 18.8;
    const score = inSweetSpot
      ? 100
      : Math.round(THREE.MathUtils.clamp(100 - Math.max(0, diff - 0.65) * 18, 20, 99));

    return {
      grams: this.grams,
      grinding: this.grinding,
      canContinue: this.grams >= 12.0 && !this.grinding,
      inSweetSpot,
      score,
    };
  }

  public exit(equipment: CoffeeEquipment, audio: AudioEngine): void {
    this.grinding = false;
    equipment.grindStream.visible = false;
    equipment.grinder.position.x = -0.46;
    audio.setGrind(false);
  }
}
