import * as THREE from 'three';
import type { CoffeeEquipment } from '../../graphics/CoffeeEquipment';
import type { BaristaHands } from '../../graphics/BaristaHands';
import type { CameraRig } from '../../core/CameraRig';
import type { AudioEngine } from '../../core/AudioEngine';
import { triggerHaptic } from '../../core/Storage';

export interface KnockStatus {
  knocked: boolean;
  done: boolean;
}

export class KnockStation {
  private knocked = false;
  private animT = 0;
  private puckVel = new THREE.Vector3();

  public enter(equipment: CoffeeEquipment, hands: BaristaHands): void {
    this.knocked = false;
    this.animT = 0;

    const kb = equipment.knockBoxWorld;
    equipment.portafilterGroup.position.set(kb.x, kb.y + 0.14, kb.z + 0.02);
    // Inverted upside-down over the knock-bar
    equipment.portafilterGroup.rotation.set(Math.PI, 0.12, 0);
    equipment.coffeeMound.visible = true;
    equipment.coffeeMound.scale.set(1, 0.14, 1);
    equipment.spentPuckMesh.visible = false;

    hands.setLeftPose(
      new THREE.Vector3(kb.x - 0.02, kb.y + 0.14, kb.z + 0.18),
      new THREE.Euler(0.1, 0.1, 0),
      true
    );
    hands.setRightPose(new THREE.Vector3(), new THREE.Euler(), false);
  }

  public triggerKnock(equipment: CoffeeEquipment, cameraRig: CameraRig, audio: AudioEngine): void {
    if (this.knocked) return;
    this.knocked = true;
    this.animT = 0;
    audio.playKnockBox();
    cameraRig.addShake(0.015);
    triggerHaptic([18, 28, 22]);

    // Pop compacted coffee puck out into the knock-box!
    equipment.coffeeMound.visible = false;
    equipment.spentPuckMesh.visible = true;
    equipment.spentPuckMesh.position.set(
      equipment.knockBoxWorld.x,
      equipment.knockBoxWorld.y + 0.04,
      equipment.knockBoxWorld.z
    );
    equipment.spentPuckMesh.rotation.set(0.2, 0, 0.15);
    this.puckVel.set((Math.random() - 0.5) * 0.08, -0.35, (Math.random() - 0.5) * 0.06);
  }

  public update(dt: number, equipment: CoffeeEquipment, hands: BaristaHands): KnockStatus {
    const kb = equipment.knockBoxWorld;

    if (this.knocked) {
      this.animT = Math.min(1, this.animT + dt * 2.6);
      // Crisp downward smack onto knock-bar then bounce cleanly back up
      const whack = this.animT < 0.35 ? Math.sin((this.animT / 0.35) * Math.PI) : 0;
      const pfY = kb.y + 0.14 - whack * 0.11;
      equipment.portafilterGroup.position.y = pfY;

      hands.setLeftPose(
        new THREE.Vector3(kb.x - 0.02, pfY, kb.z + 0.18),
        new THREE.Euler(0.1 + whack * 0.2, 0.1, 0),
        true
      );

      // Animate spent puck tumbling down inside knock-box
      if (equipment.spentPuckMesh.visible) {
        this.puckVel.y -= 2.8 * dt;
        equipment.spentPuckMesh.position.addScaledVector(this.puckVel, dt);
        equipment.spentPuckMesh.rotation.x += dt * 7;
        equipment.spentPuckMesh.rotation.z += dt * 4;
        if (equipment.spentPuckMesh.position.y < 0.92) {
          equipment.spentPuckMesh.visible = false;
        }
      }
    }

    return {
      knocked: this.knocked,
      done: this.knocked && this.animT >= 0.72,
    };
  }

  public exit(equipment: CoffeeEquipment): void {
    equipment.spentPuckMesh.visible = false;
    equipment.portafilterGroup.rotation.set(0, 0, 0);
  }
}
