import * as THREE from 'three';
import type { PourToolId } from '../../core/i18n';
import type { BaseFlavor } from '../../core/GameState';
import type { CoffeeEquipment } from '../../graphics/CoffeeEquipment';
import type { BaristaHands } from '../../graphics/BaristaHands';
import type { AtmosphereParticles } from '../../graphics/SteamParticles';
import type { AudioEngine } from '../../core/AudioEngine';
import type { LatteArtSim } from '../LatteArtSim';

export interface PourStatus {
  pouring: boolean;
  tool: PourToolId;
  milkRemaining: number;
  cupFill: number;
  aimX: number;
  aimY: number;
  canFinish: boolean;
}

export class PourStation {
  private active = false;
  private tool: PourToolId = 'foam';
  private milkRemaining = 1.0;
  private cupFill = 0.66;
  private aimCupX = 0;
  private aimCupY = 0;
  private smoothAimX = 0;
  private smoothAimY = 0;
  private microfoamQuality = 0.85;
  private baseFlavor: BaseFlavor = 'espresso';
  private steamAccum = 0;
  private hasDrawnAny = false;

  private raycaster = new THREE.Raycaster();
  private surfacePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.03);
  private hitPoint = new THREE.Vector3();

  public enter(
    equipment: CoffeeEquipment,
    hands: BaristaHands,
    latteSim: LatteArtSim,
    microfoamQuality: number,
    extractScore: number,
    flavor: BaseFlavor
  ): void {
    this.active = false;
    this.tool = 'foam';
    this.milkRemaining = 1.0;
    this.cupFill = 0.66;
    this.aimCupX = 0;
    this.aimCupY = 0;
    this.smoothAimX = 0;
    this.smoothAimY = 0;
    this.hasDrawnAny = false;
    this.baseFlavor = flavor;
    this.microfoamQuality = THREE.MathUtils.clamp(microfoamQuality / 100, 0.45, 1);

    latteSim.reset(0.82 + (extractScore / 100) * 0.22, flavor);

    equipment.mugGroup.visible = true;
    equipment.icedGlassGroup.visible = false;
    equipment.mugGroup.position.copy(equipment.pourMugRestWorld);
    equipment.mugGroup.position.y = 0.935;
    equipment.mugGroup.rotation.set(0, 0, -0.09);
    equipment.setCoffeeLevel(this.cupFill, latteSim.texture, latteSim.bumpTexture);

    equipment.pitcherGroup.position.set(0.28, 1.12, 0.16);
    equipment.pitcherGroup.rotation.set(0, 0, 0.22);
    equipment.updatePourStream(false, new THREE.Vector3(), 0);

    hands.setLeftPose(
      new THREE.Vector3(
        equipment.mugGroup.position.x - 0.105,
        equipment.mugGroup.position.y + 0.058,
        equipment.mugGroup.position.z + 0.02
      ),
      new THREE.Euler(0.12, -0.25, 0.12),
      true
    );
    hands.setRightPose(
      new THREE.Vector3(
        equipment.pitcherGroup.position.x + 0.088,
        equipment.pitcherGroup.position.y + 0.098,
        equipment.pitcherGroup.position.z + 0.01
      ),
      new THREE.Euler(-0.08, 0.28, 0.14),
      true
    );
  }

  public resetCup(equipment: CoffeeEquipment, latteSim: LatteArtSim): void {
    this.active = false;
    this.milkRemaining = 1.0;
    this.cupFill = 0.66;
    this.hasDrawnAny = false;
    latteSim.reset(1.0, this.baseFlavor);
    equipment.setCoffeeLevel(this.cupFill, latteSim.texture, latteSim.bumpTexture);
    equipment.updatePourStream(false, new THREE.Vector3(), 0);
  }

  public setPouring(active: boolean): void {
    const needsMilk = this.tool === 'foam' || this.tool === 'blend';
    this.active = active && (!needsMilk || this.milkRemaining > 0.01);
  }

  public setTool(tool: PourToolId): void {
    this.tool = tool;
  }

  public cycleTool(): void {
    const order: PourToolId[] = ['foam', 'blend', 'etch', 'cocoa'];
    const next = order[(order.indexOf(this.tool) + 1) % order.length];
    this.tool = next;
  }

  public setDirectCupAim(cx: number, cy: number): void {
    const len = Math.hypot(cx, cy);
    if (len > 0.86) {
      this.aimCupX = (cx / len) * 0.86;
      this.aimCupY = (cy / len) * 0.86;
    } else {
      this.aimCupX = cx;
      this.aimCupY = cy;
    }
  }

  public updatePointer(nx: number, ny: number, camera: THREE.Camera, equipment: CoffeeEquipment): void {
    const surfaceWorldY = equipment.mugGroup.position.y + THREE.MathUtils.lerp(0.022, 0.095, this.cupFill);
    this.surfacePlane.constant = -surfaceWorldY;
    this.raycaster.setFromCamera(new THREE.Vector2(nx, -ny), camera);

    if (this.raycaster.ray.intersectPlane(this.surfacePlane, this.hitPoint)) {
      const mugCenter = equipment.mugGroup.position;
      const rad = equipment.mugBaseRadius * 1.15;
      const cx = (this.hitPoint.x - mugCenter.x) / rad;
      const cy = (this.hitPoint.z - mugCenter.z) / rad;
      this.setDirectCupAim(cx, cy);
    }
  }

  public update(
    dt: number,
    equipment: CoffeeEquipment,
    hands: BaristaHands,
    particles: AtmosphereParticles,
    latteSim: LatteArtSim,
    audio: AudioEngine
  ): PourStatus {
    const smooth = 1 - Math.exp(-18 * dt);
    this.smoothAimX = THREE.MathUtils.lerp(this.smoothAimX, this.aimCupX, smooth);
    this.smoothAimY = THREE.MathUtils.lerp(this.smoothAimY, this.aimCupY, smooth);

    const isPourTool = this.tool === 'foam' || this.tool === 'blend';
    const isWorking = this.active && (!isPourTool || this.milkRemaining > 0.005);

    if (isWorking) {
      this.hasDrawnAny = true;
      if (isPourTool) {
        const drainRate = this.tool === 'foam' ? 0.068 : 0.05;
        this.milkRemaining = Math.max(0, this.milkRemaining - dt * drainRate);
        this.cupFill = Math.min(0.96, 0.66 + (1 - this.milkRemaining) * 0.3);
      }
    }

    const fillProgress = (this.cupFill - 0.66) / 0.3;
    const targetMugTilt = isPourTool ? THREE.MathUtils.lerp(-0.09, 0.0, fillProgress) : 0;
    equipment.mugGroup.rotation.z = THREE.MathUtils.lerp(
      equipment.mugGroup.rotation.z,
      targetMugTilt,
      1 - Math.exp(-6 * dt)
    );
    equipment.mugGroup.position.y = THREE.MathUtils.lerp(0.935, 0.915, fillProgress);

    const surfaceLocalY = THREE.MathUtils.lerp(0.022, 0.095, this.cupFill);
    const rad = equipment.mugBaseRadius * 0.94;
    const impactWorld = new THREE.Vector3(
      equipment.mugGroup.position.x + this.smoothAimX * rad,
      equipment.mugGroup.position.y + surfaceLocalY,
      equipment.mugGroup.position.z + this.smoothAimY * rad
    );

    if (isPourTool) {
      const hoverHeight = this.tool === 'foam' ? 0.048 : 0.135;
      const tiltZ = isWorking ? THREE.MathUtils.lerp(0.76, 0.95, 1 - this.milkRemaining) : 0.22;
      const desiredPitcherPos = new THREE.Vector3(
        impactWorld.x + 0.125,
        impactWorld.y + hoverHeight,
        impactWorld.z + 0.015
      );
      equipment.pitcherGroup.position.lerp(desiredPitcherPos, smooth);
      equipment.pitcherGroup.rotation.z = THREE.MathUtils.lerp(equipment.pitcherGroup.rotation.z, tiltZ, smooth);
      equipment.pitcherGroup.rotation.y = THREE.MathUtils.lerp(equipment.pitcherGroup.rotation.y, -0.15, smooth);
      equipment.updatePourStream(isWorking, impactWorld, this.tool === 'foam' ? 0.82 : 0.45);

      hands.setRightPose(
        new THREE.Vector3(
          equipment.pitcherGroup.position.x + 0.092,
          equipment.pitcherGroup.position.y + 0.095,
          equipment.pitcherGroup.position.z + 0.015
        ),
        new THREE.Euler(-0.08, 0.28, tiltZ * 0.32),
        true
      );
    } else {
      // Park pitcher neatly aside while using Etching pen or Cocoa shaker!
      equipment.pitcherGroup.position.lerp(new THREE.Vector3(0.32, 0.90, 0.02), 1 - Math.exp(-8 * dt));
      equipment.pitcherGroup.rotation.z = THREE.MathUtils.lerp(equipment.pitcherGroup.rotation.z, 0, 1 - Math.exp(-8 * dt));
      equipment.updatePourStream(false, impactWorld, 0);

      hands.setRightPose(
        new THREE.Vector3(impactWorld.x + 0.05, impactWorld.y + 0.09, impactWorld.z + 0.04),
        new THREE.Euler(-0.3, 0.22, 0),
        true
      );
    }

    equipment.milkSurfaceMesh.position.y = THREE.MathUtils.lerp(0.028, 0.098, this.milkRemaining);

    latteSim.step(
      this.smoothAimX,
      this.smoothAimY,
      isWorking,
      this.tool,
      this.microfoamQuality,
      dt
    );
    equipment.setCoffeeLevel(this.cupFill, latteSim.texture, latteSim.bumpTexture);

    hands.setLeftPose(
      new THREE.Vector3(
        equipment.mugGroup.position.x - 0.105,
        equipment.mugGroup.position.y + 0.056,
        equipment.mugGroup.position.z + 0.02
      ),
      new THREE.Euler(0.12, -0.25, 0.12 + equipment.mugGroup.rotation.z * 0.4),
      true
    );

    this.steamAccum += dt;
    if (this.steamAccum > 0.28) {
      this.steamAccum = 0;
      particles.emitSteam(
        new THREE.Vector3(equipment.mugGroup.position.x, impactWorld.y + 0.02, equipment.mugGroup.position.z),
        0.55,
        0.028,
        0.11,
        0.78
      );
    }

    audio.setPour(isWorking && isPourTool, this.tool === 'foam' ? 0.15 : 0.85);

    return {
      pouring: isWorking,
      tool: this.tool,
      milkRemaining: this.milkRemaining,
      cupFill: this.cupFill,
      aimX: this.smoothAimX,
      aimY: this.smoothAimY,
      canFinish: this.hasDrawnAny,
    };
  }

  public exit(equipment: CoffeeEquipment, audio: AudioEngine): void {
    this.active = false;
    equipment.updatePourStream(false, new THREE.Vector3(), 0);
    audio.setPour(false, 0.5);
  }
}
