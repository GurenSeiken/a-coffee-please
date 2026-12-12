import * as THREE from 'three';
import type { CoffeeEquipment } from '../../graphics/CoffeeEquipment';
import type { BaristaHands } from '../../graphics/BaristaHands';
import type { AtmosphereParticles } from '../../graphics/SteamParticles';
import type { CameraRig } from '../../core/CameraRig';
import type { AudioEngine } from '../../core/AudioEngine';
import { triggerHaptic } from '../../core/Storage';

export interface ExtractStatus {
  phase: 'unlock' | 'ready' | 'extracting' | 'done';
  brewSeconds: number;
  pressureBar: number;
  inSweetSpot: boolean;
  score: number;
}

export class ExtractStation {
  private phase: 'unlock' | 'ready' | 'extracting' | 'done' = 'unlock';
  private lockAnim = 0;
  private brewSeconds = 0;
  private pressureBar = 0;
  private steamAccum = 0;
  private readonly maxBrewSeconds = 38;

  private cremaCanvas: HTMLCanvasElement;
  private cremaCtx: CanvasRenderingContext2D;
  private cremaTex: THREE.CanvasTexture;

  constructor() {
    this.cremaCanvas = document.createElement('canvas');
    this.cremaCanvas.width = 256;
    this.cremaCanvas.height = 256;
    this.cremaCtx = this.cremaCanvas.getContext('2d')!;
    this.cremaTex = new THREE.CanvasTexture(this.cremaCanvas);
    this.cremaTex.colorSpace = THREE.SRGBColorSpace;
  }

  public enter(equipment: CoffeeEquipment, hands: BaristaHands): void {
    this.phase = 'unlock';
    this.lockAnim = 0;
    this.brewSeconds = 0;
    this.pressureBar = 0;
    this.steamAccum = 0;

    // Position portafilter ready in front of group head
    const gh = equipment.groupHeadWorld;
    equipment.portafilterGroup.position.set(gh.x - 0.04, gh.y - 0.08, gh.z + 0.08);
    equipment.portafilterGroup.rotation.set(0, -0.55, 0);

    // Put hero mug on drip tray
    equipment.mugGroup.position.copy(equipment.dripTrayCupWorld);
    equipment.mugGroup.rotation.set(0, 0.15, 0);
    equipment.setCoffeeLevel(0);
    equipment.espressoStreams.visible = false;
    equipment.setPressureBar(0);

    hands.setLeftPose(
      new THREE.Vector3(gh.x - 0.05, gh.y - 0.07, gh.z + 0.22),
      new THREE.Euler(0.05, 0.22, 0.04),
      true
    );
    hands.setRightPose(new THREE.Vector3(), new THREE.Euler(), false);
  }

  public triggerPrimaryAction(audio: AudioEngine, cameraRig: CameraRig): void {
    if (this.phase === 'unlock') {
      this.phase = 'ready';
      audio.playClunk();
      cameraRig.addShake(0.008);
      triggerHaptic(16);
    } else if (this.phase === 'ready') {
      this.phase = 'extracting';
      audio.playThud(260);
      triggerHaptic(12);
    } else if (this.phase === 'extracting' && this.brewSeconds >= 10) {
      this.phase = 'done';
      audio.setEspresso(false);
      audio.playChime();
      triggerHaptic([12, 24, 18]);
    }
  }

  private paintCrema(brewSeconds: number): void {
    const ctx = this.cremaCtx;
    const t = THREE.MathUtils.clamp(brewSeconds / 27, 0, 1.35);
    // Under-extracted = pale watery, sweet spot = rich hazelnut-caramel tiger stripe crema, over = very dark
    const r = Math.round(t <= 1 ? THREE.MathUtils.lerp(132, 168, t) : THREE.MathUtils.lerp(168, 88, (t - 1) * 2.4));
    const g = Math.round(t <= 1 ? THREE.MathUtils.lerp(72, 102, t) : THREE.MathUtils.lerp(102, 46, (t - 1) * 2.4));
    const b = Math.round(t <= 1 ? THREE.MathUtils.lerp(36, 48, t) : THREE.MathUtils.lerp(48, 22, (t - 1) * 2.4));

    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
    grad.addColorStop(0, `rgb(${Math.min(255, r + 26)}, ${Math.min(255, g + 22)}, ${Math.min(255, b + 14)})`);
    grad.addColorStop(0.7, `rgb(${r}, ${g}, ${b})`);
    grad.addColorStop(1, `rgb(${Math.max(20, r - 34)}, ${Math.max(12, g - 26)}, ${Math.max(8, b - 14)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle swirling crema rings
    ctx.strokeStyle = 'rgba(230, 178, 114, 0.22)';
    ctx.lineWidth = 6;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(128, 128, 24 + i * 24, i * 0.8 + brewSeconds * 0.25, i * 0.8 + brewSeconds * 0.25 + Math.PI * 1.15);
      ctx.stroke();
    }
    this.cremaTex.needsUpdate = true;
  }

  public update(
    dt: number,
    equipment: CoffeeEquipment,
    hands: BaristaHands,
    particles: AtmosphereParticles,
    audio: AudioEngine
  ): ExtractStatus {
    const gh = equipment.groupHeadWorld;

    if (this.phase === 'ready' || this.phase === 'extracting' || this.phase === 'done') {
      this.lockAnim = Math.min(1, this.lockAnim + dt * 5.2);
      const targetPos = new THREE.Vector3(gh.x, gh.y - 0.015, gh.z);
      equipment.portafilterGroup.position.lerp(targetPos, 1 - Math.exp(-12 * dt));
      equipment.portafilterGroup.rotation.y = THREE.MathUtils.lerp(
        equipment.portafilterGroup.rotation.y,
        0.22,
        1 - Math.exp(-12 * dt)
      );
      hands.hideBoth();
    }

    if (this.phase === 'extracting') {
      // Scale brew time so 27s takes ~5.6 enjoyable real seconds
      this.brewSeconds = Math.min(this.maxBrewSeconds, this.brewSeconds + dt * 4.8);
      const targetBar = this.brewSeconds < 4 ? (this.brewSeconds / 4) * 9 : 9 + Math.sin(this.brewSeconds * 2.5) * 0.22;
      this.pressureBar = THREE.MathUtils.lerp(this.pressureBar, targetBar, 1 - Math.exp(-6 * dt));

      equipment.setPressureBar(this.pressureBar);
      equipment.setExtractLed(true);
      equipment.espressoStreams.visible = this.brewSeconds > 2.2;
      equipment.espressoStreams.scale.x = 0.88 + Math.sin(this.brewSeconds * 9) * 0.14;

      // Fill hero mug up to espresso base level (~0.34)
      const fill = THREE.MathUtils.clamp((this.brewSeconds - 2) / 28, 0, 1) * 0.34;
      this.paintCrema(this.brewSeconds);
      equipment.setCoffeeLevel(fill, this.cremaTex);

      this.steamAccum += dt;
      if (this.steamAccum > 0.14) {
        this.steamAccum = 0;
        particles.emitSteam(
          new THREE.Vector3(
            equipment.dripTrayCupWorld.x,
            equipment.dripTrayCupWorld.y + 0.085,
            equipment.dripTrayCupWorld.z
          ),
          0.7,
          0.025,
          0.12,
          0.75
        );
      }

      hands.hideBoth();
      audio.setEspresso(true, this.pressureBar / 9);

      if (this.brewSeconds >= this.maxBrewSeconds) {
        this.phase = 'done';
        audio.setEspresso(false);
      }
    } else {
      equipment.espressoStreams.visible = false;
      equipment.setExtractLed(false);
      this.pressureBar = THREE.MathUtils.lerp(this.pressureBar, 0, 1 - Math.exp(-6 * dt));
      equipment.setPressureBar(this.pressureBar);
      audio.setEspresso(false);
    }

    const inSweetSpot = this.brewSeconds >= 24 && this.brewSeconds <= 30;
    const diff = Math.abs(this.brewSeconds - 27);
    const score =
      this.phase === 'done'
        ? inSweetSpot
          ? 100
          : Math.round(THREE.MathUtils.clamp(100 - Math.max(0, diff - 3) * 8.5, 25, 98))
        : 0;

    return {
      phase: this.phase,
      brewSeconds: this.brewSeconds,
      pressureBar: this.pressureBar,
      inSweetSpot,
      score,
    };
  }

  public exit(equipment: CoffeeEquipment, audio: AudioEngine): void {
    equipment.espressoStreams.visible = false;
    equipment.setExtractLed(false);
    equipment.setPressureBar(0);
    audio.setEspresso(false);
  }
}
