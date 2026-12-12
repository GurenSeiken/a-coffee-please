import * as THREE from 'three';

interface SteamPuff {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
  baseScale: number;
  active: boolean;
}

function createSoftGlowTexture(inner: string, outer: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, inner);
  g.addColorStop(0.55, outer);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class AtmosphereParticles {
  public readonly group = new THREE.Group();
  private dustPoints: THREE.Points;
  private dustBase: Float32Array;
  private dustPhases: Float32Array;
  private puffs: SteamPuff[] = [];
  private time = 0;

  constructor() {
    // 1. Floating golden sunlit dust motes (signature Option 3 atmosphere!)
    const dustCount = 110;
    const positions = new Float32Array(dustCount * 3);
    this.dustBase = new Float32Array(dustCount * 3);
    this.dustPhases = new Float32Array(dustCount);
    for (let i = 0; i < dustCount; i++) {
      const x = -1.2 + Math.random() * 3.1;
      const y = 0.95 + Math.random() * 1.65;
      const z = -1.6 + Math.random() * 2.4;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      this.dustBase[i * 3] = x;
      this.dustBase[i * 3 + 1] = y;
      this.dustBase[i * 3 + 2] = z;
      this.dustPhases[i] = Math.random() * Math.PI * 2;
    }

    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.036,
      map: createSoftGlowTexture('rgba(255, 241, 198, 1)', 'rgba(255, 214, 130, 0.45)'),
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.dustPoints = new THREE.Points(dustGeo, dustMat);
    this.group.add(this.dustPoints);

    // 2. Pooled low-poly stylized steam wisps
    const puffGeo = new THREE.IcosahedronGeometry(0.035, 0);
    for (let i = 0; i < 42; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfff8ed,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(puffGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.puffs.push({
        mesh,
        vel: new THREE.Vector3(),
        age: 0,
        maxAge: 1.5,
        baseScale: 1,
        active: false,
      });
    }
  }

  public emitSteam(
    origin: THREE.Vector3,
    intensity = 1,
    spread = 0.025,
    upSpeed = 0.16,
    scale = 1
  ): void {
    for (const p of this.puffs) {
      if (!p.active) {
        p.active = true;
        p.age = 0;
        p.maxAge = 0.85 + Math.random() * 0.75;
        p.baseScale = scale * (0.7 + Math.random() * 0.6);
        p.mesh.position.set(
          origin.x + (Math.random() - 0.5) * spread,
          origin.y + (Math.random() - 0.5) * 0.015,
          origin.z + (Math.random() - 0.5) * spread
        );
        p.vel.set(
          (Math.random() - 0.5) * 0.045,
          upSpeed * (0.75 + Math.random() * 0.5) * intensity,
          (Math.random() - 0.5) * 0.045
        );
        p.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        p.mesh.visible = true;
        break;
      }
    }
  }

  public update(dt: number): void {
    this.time += dt;

    // Gentle sunlit dust drift
    const pos = this.dustPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < this.dustPhases.length; i++) {
      const ph = this.dustPhases[i];
      const bx = this.dustBase[i * 3];
      const by = this.dustBase[i * 3 + 1];
      const bz = this.dustBase[i * 3 + 2];
      pos.setXYZ(
        i,
        bx + Math.sin(this.time * 0.35 + ph) * 0.09,
        by + Math.cos(this.time * 0.28 + ph * 1.3) * 0.06,
        bz + Math.sin(this.time * 0.22 + ph * 0.7) * 0.07
      );
    }
    pos.needsUpdate = true;

    // Update steam puffs
    for (const p of this.puffs) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const t = p.age / p.maxAge;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.position.x += Math.sin(this.time * 2.8 + p.age * 4) * 0.0007;
      p.mesh.rotation.y += dt * 0.6;
      const s = p.baseScale * (0.55 + t * 1.65);
      p.mesh.scale.setScalar(s);
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      const fadeIn = Math.min(1, t * 4);
      const fadeOut = 1 - t;
      mat.opacity = fadeIn * fadeOut * 0.32;
    }
  }
}
