import * as THREE from 'three';
import type { StationId } from './i18n';

interface CameraPreset {
  pos: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
  parallax: number;
}

const PRESETS: Record<StationId, CameraPreset> = {
  menu: {
    pos: new THREE.Vector3(0.28, 1.56, 1.38),
    target: new THREE.Vector3(-0.08, 1.06, -0.1),
    fov: 46,
    parallax: 0.04,
  },
  knock: {
    pos: new THREE.Vector3(-0.10, 1.52, 0.88),
    target: new THREE.Vector3(-0.17, 1.02, -0.10),
    fov: 44,
    parallax: 0.02,
  },
  grind: {
    pos: new THREE.Vector3(-0.34, 1.48, 1.02),
    target: new THREE.Vector3(-0.46, 1.15, -0.06),
    fov: 45,
    parallax: 0.02,
  },
  tamp: {
    pos: new THREE.Vector3(-0.06, 1.56, 1.04),
    target: new THREE.Vector3(-0.14, 0.98, 0.06),
    fov: 44,
    parallax: 0.018,
  },
  extract: {
    pos: new THREE.Vector3(-0.78, 1.42, 1.06),
    target: new THREE.Vector3(-0.96, 1.12, 0.02),
    fov: 45,
    parallax: 0.02,
  },
  steam: {
    pos: new THREE.Vector3(-0.56, 1.38, 0.98),
    target: new THREE.Vector3(-0.74, 1.08, 0.04),
    fov: 45,
    parallax: 0.016,
  },
  ice: {
    pos: new THREE.Vector3(0.18, 1.48, 0.92),
    target: new THREE.Vector3(0.08, 1.01, 0.14),
    fov: 45,
    parallax: 0.015,
  },
  pour: {
    // Higher POV angle so the coffee surface inside the 3D mug is super clear!
    pos: new THREE.Vector3(0.18, 1.54, 0.80),
    target: new THREE.Vector3(0.08, 0.98, 0.14),
    fov: 46,
    parallax: 0.01,
  },
  serve: {
    pos: new THREE.Vector3(0.58, 1.44, 1.08),
    target: new THREE.Vector3(0.58, 0.99, 0.10),
    fov: 45,
    parallax: 0.022,
  },
};

export class CameraRig {
  public readonly camera: THREE.PerspectiveCamera;
  private currentPos = new THREE.Vector3();
  private currentTarget = new THREE.Vector3();
  private desiredPos = new THREE.Vector3();
  private desiredTarget = new THREE.Vector3();
  private baseFov = 46;
  private aspect = 1.6;
  private desiredParallax = 0.03;
  private pointerX = 0;
  private pointerY = 0;
  private shakeIntensity = 0;
  private time = 0;

  constructor(aspect: number) {
    this.aspect = Math.max(0.4, aspect);
    const start = PRESETS.menu;
    this.baseFov = start.fov;
    this.camera = new THREE.PerspectiveCamera(this.computeResponsiveFov(), this.aspect, 0.05, 40);
    this.currentPos.copy(start.pos);
    this.currentTarget.copy(start.target);
    this.desiredPos.copy(start.pos);
    this.desiredTarget.copy(start.target);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentTarget);
  }

  private computeResponsiveFov(): number {
    // Automatically widen vertical FOV on portrait/mobile screens so equipment never crops off the sides!
    if (this.aspect >= 1.1) return this.baseFov;
    const widen = Math.pow(1.1 / Math.max(0.45, this.aspect), 0.48);
    return THREE.MathUtils.clamp(this.baseFov * widen, this.baseFov, 72);
  }

  public setStation(station: StationId): void {
    const preset = PRESETS[station];
    this.desiredPos.copy(preset.pos);
    this.desiredTarget.copy(preset.target);
    this.baseFov = preset.fov;
    this.desiredParallax = preset.parallax;
  }

  public setPointer(nx: number, ny: number): void {
    this.pointerX = THREE.MathUtils.clamp(nx, -1, 1);
    this.pointerY = THREE.MathUtils.clamp(ny, -1, 1);
  }

  public addShake(amount: number): void {
    this.shakeIntensity = Math.min(0.035, Math.max(this.shakeIntensity, amount));
  }

  public resize(aspect: number): void {
    this.aspect = Math.max(0.4, aspect);
    this.camera.aspect = this.aspect;
    this.camera.fov = this.computeResponsiveFov();
    this.camera.updateProjectionMatrix();
  }

  public update(dt: number): void {
    this.time += dt;
    const smooth = 1 - Math.exp(-5.4 * dt);

    const breatheY = Math.sin(this.time * 1.4) * 0.0035;
    const breatheX = Math.cos(this.time * 0.9) * 0.0025;

    // Pull back slightly and lift subject into upper half on portrait phones so HUD never hides the mug!
    const portraitPull = this.aspect < 0.9 ? (0.9 - this.aspect) * 0.42 : 0;
    const portraitTargetShiftY = this.aspect < 0.85 ? -(0.85 - this.aspect) * 0.42 : 0;

    const targetPosWithOffset = this.desiredPos.clone();
    targetPosWithOffset.x += this.pointerX * this.desiredParallax + breatheX;
    targetPosWithOffset.y += -this.pointerY * this.desiredParallax * 0.55 + breatheY + portraitPull * 0.25;
    targetPosWithOffset.z += portraitPull;

    const targetLook = this.desiredTarget.clone();
    targetLook.y += portraitTargetShiftY;

    this.currentPos.lerp(targetPosWithOffset, smooth);
    this.currentTarget.lerp(targetLook, smooth);

    const desiredFov = this.computeResponsiveFov();
    if (Math.abs(this.camera.fov - desiredFov) > 0.02) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, desiredFov, smooth);
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.copy(this.currentPos);
    if (this.shakeIntensity > 0.0005) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= Math.exp(-14 * dt);
    } else {
      this.shakeIntensity = 0;
    }

    this.camera.lookAt(this.currentTarget);
  }
}
