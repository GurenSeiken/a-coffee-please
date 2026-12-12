import * as THREE from 'three';
import type { CoffeeEquipment } from '../../graphics/CoffeeEquipment';
import type { BaristaHands } from '../../graphics/BaristaHands';
import type { AtmosphereParticles } from '../../graphics/SteamParticles';
import type { AudioEngine } from '../../core/AudioEngine';
import { triggerHaptic } from '../../core/Storage';

export class ServeStation {
  private rung = false;
  private bellAnim = 0;
  private steamAccum = 0;
  private isIced = false;

  public enter(equipment: CoffeeEquipment, hands: BaristaHands, isIced: boolean): void {
    this.rung = false;
    this.bellAnim = 0;
    this.steamAccum = 0;
    this.isIced = isIced;

    if (isIced) {
      equipment.mugGroup.visible = false;
      equipment.icedGlassGroup.visible = true;
      equipment.icedGlassGroup.position.copy(equipment.serveMugWorld);
      equipment.icedGlassGroup.rotation.set(0, -0.2, 0);
      equipment.icedStraw.visible = true;
    } else {
      equipment.icedGlassGroup.visible = false;
      equipment.mugGroup.visible = true;
      equipment.mugGroup.position.copy(equipment.serveMugWorld);
      equipment.mugGroup.rotation.set(0, -0.25, 0);
    }

    equipment.pitcherGroup.position.set(0.24, 0.90, -0.08);
    equipment.pitcherGroup.rotation.set(0, 0.35, 0);
    equipment.pourStreamMesh.visible = false;

    hands.hideBoth();
  }

  public ringBell(audio: AudioEngine): boolean {
    if (this.rung) return false;
    this.rung = true;
    this.bellAnim = 1.0;
    audio.playBell();
    triggerHaptic([14, 30, 14]);
    return true;
  }

  public update(
    dt: number,
    equipment: CoffeeEquipment,
    hands: BaristaHands,
    particles: AtmosphereParticles
  ): void {
    if (this.bellAnim > 0) {
      this.bellAnim = Math.max(0, this.bellAnim - dt * 3.5);
      const press = Math.sin(this.bellAnim * Math.PI);
      equipment.bellButton.position.y = 0.066 - press * 0.008;
      hands.setRightPose(
        new THREE.Vector3(0.79, 1.06 - press * 0.045, 0.18),
        new THREE.Euler(-0.25, 0.35, 0),
        true
      );
    } else if (this.rung) {
      hands.hideBoth();
    }

    if (!this.isIced) {
      this.steamAccum += dt;
      if (this.steamAccum > 0.24) {
        this.steamAccum = 0;
        particles.emitSteam(
          new THREE.Vector3(
            equipment.serveMugWorld.x,
            equipment.serveMugWorld.y + 0.105,
            equipment.serveMugWorld.z
          ),
          0.65,
          0.025,
          0.12,
          0.82
        );
      }
    }
  }
}
