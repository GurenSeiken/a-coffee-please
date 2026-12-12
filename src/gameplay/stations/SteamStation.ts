import * as THREE from 'three';
import type { CoffeeEquipment } from '../../graphics/CoffeeEquipment';
import type { BaristaHands } from '../../graphics/BaristaHands';
import type { AtmosphereParticles } from '../../graphics/SteamParticles';
import type { AudioEngine } from '../../core/AudioEngine';

export type SteamZone = 'too_high' | 'vortex' | 'too_deep';

export interface SteamStatus {
  steaming: boolean;
  canContinue: boolean;
  tempC: number;
  microfoam: number; // 0..100
  depthNorm: number; // 0..1 (0.30..0.68 = vortex sweet spot)
  zone: SteamZone;
  inTempSweetSpot: boolean;
  score: number;
}

export class SteamStation {
  private steaming = false;
  private tempC = 18;
  private microfoam = 0;
  private depthNorm = 0.48;
  private steamTime = 0;
  private emitAccum = 0;
  private chimePlayed = false;

  public enter(equipment: CoffeeEquipment, hands: BaristaHands): void {
    this.steaming = false;
    this.tempC = 18;
    this.microfoam = 0;
    this.depthNorm = 0.48;
    this.steamTime = 0;
    this.emitAccum = 0;
    this.chimePlayed = false;

    const tip = equipment.steamWandTipWorld;
    equipment.pitcherGroup.position.set(tip.x + 0.006, tip.y - 0.105, tip.z + 0.006);
    equipment.pitcherGroup.rotation.set(0.05, -0.18, 0.08);
    equipment.milkSurfaceMesh.position.y = 0.075;

    hands.setLeftPose(new THREE.Vector3(), new THREE.Euler(), false);
    hands.setRightPose(
      new THREE.Vector3(tip.x + 0.11, tip.y - 0.025, tip.z + 0.05),
      new THREE.Euler(-0.08, 0.25, 0.08),
      true
    );
  }

  /**
   * Hold-and-release steam control: press & hold while sliding up/down to keep in vortex, release to close!
   */
  public setSteaming(active: boolean, audio: AudioEngine): void {
    if (active && this.tempC < 76) {
      if (!this.steaming) {
        audio.playThud(290);
      }
      this.steaming = true;
    } else {
      if (this.steaming) {
        this.steaming = false;
        audio.setSteam(false, this.depthNorm);
        if (this.tempC >= 56 && this.tempC <= 67 && !this.chimePlayed) {
          this.chimePlayed = true;
          audio.playChime();
        }
      }
    }
  }

  public setPointerY(ny: number): void {
    // Moving cursor/finger UP lifts pitcher deeper onto wand; DOWN lowers pitcher
    this.depthNorm = THREE.MathUtils.clamp(0.5 - ny * 0.62, 0.05, 0.95);
  }

  public update(
    dt: number,
    equipment: CoffeeEquipment,
    hands: BaristaHands,
    particles: AtmosphereParticles,
    audio: AudioEngine
  ): SteamStatus {
    const tip = equipment.steamWandTipWorld;

    const desiredY = THREE.MathUtils.lerp(tip.y - 0.135, tip.y - 0.072, this.depthNorm);
    equipment.pitcherGroup.position.y = THREE.MathUtils.lerp(
      equipment.pitcherGroup.position.y,
      desiredY,
      1 - Math.exp(-14 * dt)
    );

    const zone: SteamZone =
      this.depthNorm < 0.3
        ? 'too_high'
        : this.depthNorm <= 0.68
          ? 'vortex'
          : 'too_deep';

    if (this.steaming && this.tempC < 76) {
      this.steamTime += dt;
      equipment.steamKnob.rotation.z = THREE.MathUtils.lerp(
        equipment.steamKnob.rotation.z,
        1.4,
        1 - Math.exp(-8 * dt)
      );

      // Smooth heating: ~6.8°C/s -> reaches 62°C in ~6.4 seconds
      this.tempC = Math.min(76, this.tempC + dt * 6.8);

      if (zone === 'vortex') {
        this.microfoam = Math.min(100, this.microfoam + dt * 21.5);
      } else if (zone === 'too_high') {
        this.microfoam = Math.min(100, this.microfoam + dt * 5.0);
      } else {
        this.microfoam = Math.min(100, this.microfoam + dt * 7.5);
      }

      equipment.milkSurfaceMesh.rotation.z += dt * (zone === 'vortex' ? 11 : 4.5);
      equipment.milkSurfaceMesh.position.y = 0.075 + (this.microfoam / 100) * 0.024;
      equipment.pitcherGroup.position.x = tip.x + 0.006 + Math.sin(this.steamTime * 55) * 0.0014;

      this.emitAccum += dt;
      const emitInterval = zone === 'too_high' ? 0.055 : 0.095;
      if (this.emitAccum >= emitInterval) {
        this.emitAccum = 0;
        particles.emitSteam(
          new THREE.Vector3(tip.x + 0.004, equipment.pitcherGroup.position.y + 0.125, tip.z + 0.006),
          zone === 'too_high' ? 1.4 : 0.95,
          0.032,
          0.22,
          zone === 'too_high' ? 1.15 : 0.85
        );
      }

      audio.setSteam(true, this.depthNorm);

      if (this.tempC >= 76) {
        this.steaming = false;
        audio.setSteam(false, this.depthNorm);
      }
    } else {
      equipment.steamKnob.rotation.z = THREE.MathUtils.lerp(
        equipment.steamKnob.rotation.z,
        0,
        1 - Math.exp(-8 * dt)
      );
      equipment.pitcherGroup.position.x = tip.x + 0.006;
      audio.setSteam(false, this.depthNorm);
    }

    // Clean, natural side-grip pose with shoulder-anchored forearm
    hands.setRightPose(
      new THREE.Vector3(
        equipment.pitcherGroup.position.x + 0.092,
        equipment.pitcherGroup.position.y + 0.082,
        equipment.pitcherGroup.position.z + 0.025
      ),
      new THREE.Euler(-0.08, 0.25, 0.08),
      true
    );

    const inTempSweetSpot = this.tempC >= 58 && this.tempC <= 66;
    const tempDiff = Math.abs(this.tempC - 62);
    const tempScore = inTempSweetSpot
      ? 100
      : THREE.MathUtils.clamp(100 - Math.max(0, tempDiff - 4) * 6.5, 25, 98);
    const canContinue = !this.steaming && this.tempC >= 42;
    const score = Math.round(tempScore * 0.5 + THREE.MathUtils.clamp(this.microfoam, 20, 100) * 0.5);

    return {
      steaming: this.steaming,
      canContinue,
      tempC: this.tempC,
      microfoam: Math.round(this.microfoam),
      depthNorm: this.depthNorm,
      zone,
      inTempSweetSpot,
      score,
    };
  }

  public exit(equipment: CoffeeEquipment, audio: AudioEngine): void {
    this.steaming = false;
    equipment.steamKnob.rotation.z = 0;
    audio.setSteam(false, 0.5);
  }
}
