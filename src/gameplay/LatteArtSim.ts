import * as THREE from 'three';
import type { LattePatternId, PourToolId } from '../core/i18n';
import type { BaseFlavor } from '../core/GameState';

interface FlavorPalette {
  low: [number, number, number];
  mid: [number, number, number];
  high: [number, number, number];
}

const FLAVOR_PALETTES: Record<BaseFlavor, FlavorPalette> = {
  espresso: {
    low: [98, 50, 22],
    mid: [176, 106, 50],
    high: [232, 194, 148],
  },
  matcha: {
    low: [62, 98, 38],
    mid: [112, 152, 66],
    high: [188, 214, 148],
  },
  mocha: {
    low: [56, 26, 15],
    mid: [112, 58, 34],
    high: [194, 142, 108],
  },
};

/**
 * Advanced 2D fluid-advection Latte Art simulator with:
 * - Dynamic 3D foam relief bumpTexture (microfoam rises slightly above crema under light!)
 * - 3 flavor bases (espresso, ceremonial matcha, dark mocha)
 * - 4 tools: Foam pour, Blend crema, Etch fine stylus, and Cocoa/Cinnamon dusting
 */
export class LatteArtSim {
  private readonly size = 144;
  private foamA: Float32Array;
  private foamB: Float32Array;
  private cocoaDust: Float32Array;

  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private imgData: ImageData;
  public readonly texture: THREE.CanvasTexture;

  private bumpCanvas: HTMLCanvasElement;
  private bumpCtx: CanvasRenderingContext2D;
  private bumpImgData: ImageData;
  public readonly bumpTexture: THREE.CanvasTexture;

  private prevPx = 0;
  private prevPy = 0;
  private wasActive = false;
  private cremaRichness = 1.0;
  private flavor: BaseFlavor = 'espresso';

  constructor() {
    const n = this.size * this.size;
    this.foamA = new Float32Array(n);
    this.foamB = new Float32Array(n);
    this.cocoaDust = new Float32Array(n);

    this.canvas = document.createElement('canvas');
    this.canvas.width = this.size;
    this.canvas.height = this.size;
    this.ctx = this.canvas.getContext('2d')!;
    this.imgData = this.ctx.createImageData(this.size, this.size);

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.minFilter = THREE.LinearFilter;

    this.bumpCanvas = document.createElement('canvas');
    this.bumpCanvas.width = this.size;
    this.bumpCanvas.height = this.size;
    this.bumpCtx = this.bumpCanvas.getContext('2d')!;
    this.bumpImgData = this.bumpCtx.createImageData(this.size, this.size);

    this.bumpTexture = new THREE.CanvasTexture(this.bumpCanvas);
    this.bumpTexture.magFilter = THREE.LinearFilter;
    this.bumpTexture.minFilter = THREE.LinearFilter;

    this.reset(1.0, 'espresso');
  }

  public getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  public reset(cremaRichness = 1.0, flavor: BaseFlavor = 'espresso'): void {
    this.cremaRichness = THREE.MathUtils.clamp(cremaRichness, 0.75, 1.12);
    this.flavor = flavor;
    this.wasActive = false;
    this.cocoaDust.fill(0);

    const S = this.size;
    const half = S * 0.5;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const nx = (x - half) / half;
        const ny = (y - half) / half;
        const r = Math.hypot(nx, ny);
        const angle = Math.atan2(ny, nx);
        const ripple = Math.sin(r * 10 + angle * 2) * 0.02 + Math.cos(nx * 6 - ny * 5) * 0.015;
        this.foamA[y * S + x] = THREE.MathUtils.clamp(0.14 + (1 - r) * 0.06 + ripple, 0.04, 0.22);
      }
    }
    this.renderTextures();
  }

  private sampleBilinear(src: Float32Array, fx: number, fy: number): number {
    const S = this.size;
    const cx = THREE.MathUtils.clamp(fx, 0, S - 1.001);
    const cy = THREE.MathUtils.clamp(fy, 0, S - 1.001);
    const x0 = Math.floor(cx);
    const y0 = Math.floor(cy);
    const x1 = Math.min(S - 1, x0 + 1);
    const y1 = Math.min(S - 1, y0 + 1);
    const tx = cx - x0;
    const ty = cy - y0;

    const v00 = src[y0 * S + x0];
    const v10 = src[y0 * S + x1];
    const v01 = src[y1 * S + x0];
    const v11 = src[y1 * S + x1];

    const top = v00 + (v10 - v00) * tx;
    const bot = v01 + (v11 - v01) * tx;
    return top + (bot - top) * ty;
  }

  public step(
    px: number,
    py: number,
    active: boolean,
    tool: PourToolId,
    microfoamQuality: number,
    dt: number
  ): void {
    if (!active) {
      this.wasActive = false;
      return;
    }

    const S = this.size;
    const half = S * 0.5;
    const cpx = THREE.MathUtils.clamp(px, -0.84, 0.84);
    const cpy = THREE.MathUtils.clamp(py, -0.84, 0.84);
    const stepDt = Math.min(dt, 0.033);

    const vx = this.wasActive ? THREE.MathUtils.clamp((cpx - this.prevPx) / Math.max(stepDt, 0.01), -5.0, 5.0) : 0;
    const vy = this.wasActive ? THREE.MathUtils.clamp((cpy - this.prevPy) / Math.max(stepDt, 0.01), -5.0, 5.0) : 0;
    const speed = Math.hypot(vx, vy);

    const startX = this.wasActive ? this.prevPx : cpx;
    const startY = this.wasActive ? this.prevPy : cpy;
    const subSteps = this.wasActive ? Math.min(5, Math.max(1, Math.ceil((speed * stepDt) / 0.055))) : 1;
    const subDt = stepDt / subSteps;

    this.prevPx = cpx;
    this.prevPy = cpy;
    this.wasActive = true;

    if (tool === 'cocoa') {
      // Dust warm cinnamon/cocoa speckles around pointer!
      for (let s = 1; s <= subSteps; s++) {
        const frac = s / subSteps;
        const cx = ((startX + (cpx - startX) * frac) * 0.5 + 0.5) * S;
        const cy = ((startY + (cpy - startY) * frac) * 0.5 + 0.5) * S;
        const grains = 26;
        for (let g = 0; g < grains; g++) {
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.sqrt(Math.random()) * S * 0.14;
          const gx = Math.round(cx + Math.cos(ang) * rad);
          const gy = Math.round(cy + Math.sin(ang) * rad);
          if (gx < 1 || gx >= S - 1 || gy < 1 || gy >= S - 1) continue;
          const nx = (gx - half) / half;
          const ny = (gy - half) / half;
          if (nx * nx + ny * ny > 0.92) continue;
          const idx = gy * S + gx;
          this.cocoaDust[idx] = Math.min(1, this.cocoaDust[idx] + 0.28 + Math.random() * 0.35);
        }
      }
      this.renderTextures();
      return;
    }

    const foamStrength = 0.8 + 0.2 * THREE.MathUtils.clamp(microfoamQuality, 0.35, 1);

    for (let s = 1; s <= subSteps; s++) {
      const frac = s / subSteps;
      const curX = startX + (cpx - startX) * frac;
      const curY = startY + (cpy - startY) * frac;

      const src = this.foamA;
      const dst = this.foamB;
      const streamX = (curX * 0.5 + 0.5) * S;
      const streamY = (curY * 0.5 + 0.5) * S;

      if (tool === 'etch') {
        // Precision latte-art etching pen: crisp fine drag + high-contrast espresso ink dot!
        const etchRad = S * 0.044;
        const invEtchSq = 1 / (etchRad * etchRad);
        const dragScale = 0.72 * subDt * S * 0.45;
        const minY = Math.max(0, Math.floor(streamY - etchRad * 3.5));
        const maxY = Math.min(S - 1, Math.ceil(streamY + etchRad * 3.5));
        const minX = Math.max(0, Math.floor(streamX - etchRad * 3.5));
        const maxX = Math.min(S - 1, Math.ceil(streamX + etchRad * 3.5));

        dst.set(src);
        for (let y = minY; y <= maxY; y++) {
          const ny = (y - half) / half;
          for (let x = minX; x <= maxX; x++) {
            const nx = (x - half) / half;
            const rCup = Math.hypot(nx, ny);
            if (rCup > 0.96) continue;
            const dx = x - streamX;
            const dy = y - streamY;
            const distSq = dx * dx + dy * dy;
            const kernel = Math.exp(-distSq * invEtchSq * 1.4);
            const backX = x - vx * dragScale * kernel;
            const backY = y - vy * dragScale * kernel;
            let val = this.sampleBilinear(src, backX, backY);
            // Etch draws fine dark espresso-line details on white foam (for bear eyes, swan beak, leaf veins!)
            const inkDot = Math.exp(-distSq * invEtchSq * 3.4) * subDt * 6.5;
            val = val + (0.08 - val) * Math.min(0.75, inkDot);
            dst[y * S + x] = THREE.MathUtils.clamp(val, 0, 1);
          }
        }
        this.foamA = dst;
        this.foamB = src;
        continue;
      }

      const isDrawFoam = tool === 'foam';
      const moveFactor = THREE.MathUtils.clamp(speed / 2.2, 0, 1);
      const radialPush = isDrawFoam ? THREE.MathUtils.lerp(24.0, 7.5, moveFactor) * subDt : 9.0 * subDt;
      const dragPush = (isDrawFoam ? 0.62 : 0.35) * subDt * S * 0.42;
      const brushRadPx = isDrawFoam ? S * THREE.MathUtils.lerp(0.115, 0.078, moveFactor) : S * 0.14;
      const invRadSq = 1 / (brushRadPx * brushRadPx);

      for (let y = 0; y < S; y++) {
        const ny = (y - half) / half;
        for (let x = 0; x < S; x++) {
          const nx = (x - half) / half;
          const rCup = Math.hypot(nx, ny);
          const idx = y * S + x;

          if (rCup > 0.985) {
            dst[idx] = src[idx];
            continue;
          }

          const dx = x - streamX;
          const dy = y - streamY;
          const distSq = dx * dx + dy * dy;

          if (distSq > brushRadPx * brushRadPx * 11) {
            dst[idx] = src[idx];
            continue;
          }

          const dist = Math.sqrt(distSq) + 0.0001;
          const wallDamp = THREE.MathUtils.clamp((0.96 - rCup) * 5.0, 0, 1);
          const radialFalloff = Math.exp(-distSq * invRadSq * 0.48) * wallDamp;
          const dragFalloff = Math.exp(-distSq * invRadSq * 0.85) * wallDamp;

          const backX = x - (dx / dist) * radialPush * radialFalloff - vx * dragPush * dragFalloff;
          const backY = y - (dy / dist) * radialPush * radialFalloff - vy * dragPush * dragFalloff;

          let val = this.sampleBilinear(src, backX, backY);

          const depositKernel = Math.exp(-distSq * invRadSq * (isDrawFoam ? 2.4 : 1.5));
          if (isDrawFoam) {
            const depositRate = THREE.MathUtils.lerp(4.4, 1.9, moveFactor) * foamStrength;
            const add = depositKernel * subDt * depositRate;
            val = val + (1.0 - val) * Math.min(0.88, add);
          } else {
            const blend = depositKernel * subDt * 3.0;
            val = val + (0.18 - val) * Math.min(0.6, blend);
          }

          dst[idx] = THREE.MathUtils.clamp(val, 0, 1);
        }
      }

      this.foamA = dst;
      this.foamB = src;
    }

    this.renderTextures();
  }

  private renderTextures(): void {
    const S = this.size;
    const half = S * 0.5;
    const data = this.imgData.data;
    const bData = this.bumpImgData.data;
    const rich = this.cremaRichness;
    const pal = FLAVOR_PALETTES[this.flavor];

    for (let y = 0; y < S; y++) {
      const ny = (y - half) / half;
      for (let x = 0; x < S; x++) {
        const nx = (x - half) / half;
        const r = Math.hypot(nx, ny);
        const idx = y * S + x;
        const f = this.foamA[idx];
        const dust = this.cocoaDust[idx];

        let cr: number;
        let cg: number;
        let cb: number;

        if (f < 0.28) {
          const t = f / 0.28;
          cr = THREE.MathUtils.lerp(pal.low[0] * rich, pal.mid[0] * rich, t);
          cg = THREE.MathUtils.lerp(pal.low[1] * rich, pal.mid[1] * rich, t);
          cb = THREE.MathUtils.lerp(pal.low[2], pal.mid[2], t);
        } else if (f < 0.6) {
          const t = (f - 0.28) / 0.32;
          cr = THREE.MathUtils.lerp(pal.mid[0] * rich, pal.high[0], t);
          cg = THREE.MathUtils.lerp(pal.mid[1] * rich, pal.high[1], t);
          cb = THREE.MathUtils.lerp(pal.mid[2], pal.high[2], t);
        } else {
          const t = (f - 0.6) / 0.4;
          cr = THREE.MathUtils.lerp(pal.high[0], 255, t);
          cg = THREE.MathUtils.lerp(pal.high[1], 251, t);
          cb = THREE.MathUtils.lerp(pal.high[2], 242, t);
        }

        // Apply cocoa / cinnamon dusting speckles on top
        if (dust > 0.01) {
          cr = THREE.MathUtils.lerp(cr, 92, dust * 0.82);
          cg = THREE.MathUtils.lerp(cg, 48, dust * 0.82);
          cb = THREE.MathUtils.lerp(cb, 26, dust * 0.82);
        }

        const rimShade = r > 0.84 ? 1 - THREE.MathUtils.clamp((r - 0.84) / 0.18, 0, 1) * 0.28 : 1;

        const p = idx * 4;
        data[p] = THREE.MathUtils.clamp(Math.round(cr * rimShade), 0, 255);
        data[p + 1] = THREE.MathUtils.clamp(Math.round(cg * rimShade), 0, 255);
        data[p + 2] = THREE.MathUtils.clamp(Math.round(cb * rimShade), 0, 255);
        data[p + 3] = 255;

        // Dynamic 3D bump relief: silky white microfoam rises smoothly above crema + subtle grain from cocoa!
        const bumpVal = Math.round(
          THREE.MathUtils.clamp(f * 220 + dust * 35, 0, 255)
        );
        bData[p] = bumpVal;
        bData[p + 1] = bumpVal;
        bData[p + 2] = bumpVal;
        bData[p + 3] = 255;
      }
    }

    this.ctx.putImageData(this.imgData, 0, 0);
    this.texture.needsUpdate = true;
    this.bumpCtx.putImageData(this.bumpImgData, 0, 0);
    this.bumpTexture.needsUpdate = true;
  }

  public evaluatePattern(target: LattePatternId): number {
    const S = this.size;
    const half = S * 0.5;
    let foamPixels = 0;
    let totalInside = 0;
    let matchScore = 0;
    let targetTotal = 0;
    let symDiff = 0;
    let symCount = 0;

    for (let y = 0; y < S; y += 2) {
      const ny = (y - half) / half;
      for (let x = 0; x < S; x += 2) {
        const nx = (x - half) / half;
        if (nx * nx + ny * ny > 0.86) continue;

        totalInside++;
        const f = this.foamA[y * S + x];
        if (f > 0.56) foamPixels++;

        const mirrorX = S - 1 - x;
        symDiff += Math.abs(f - this.foamA[y * S + mirrorX]);
        symCount++;

        if (target !== 'free') {
          const want = this.idealPatternMask(target, nx, ny);
          targetTotal += want;
          if (want > 0.5 && f > 0.5) matchScore += 1.0;
          else if (want < 0.2 && f < 0.5) matchScore += 0.35;
        }
      }
    }

    const coverage = foamPixels / Math.max(1, totalInside);
    if (coverage < 0.03) return 26;

    const symmetry = THREE.MathUtils.clamp(1 - (symDiff / Math.max(1, symCount)) * 2.1, 0, 1);
    const balance = 1 - Math.min(1, Math.abs(coverage - 0.35) * 1.95);

    if (target === 'free') {
      return Math.round(THREE.MathUtils.clamp(58 + balance * 22 + symmetry * 20, 48, 100));
    }

    const normalizedMatch = THREE.MathUtils.clamp(matchScore / Math.max(1, targetTotal * 1.08), 0, 1);
    const asymmetric = target === 'saturn' || target === 'wizard_hat' || target === 'cactus';
    const symWeight = asymmetric ? 4 : 8;
    const matchWeight = asymmetric ? 40 : 36;
    const finalScore = 44 + normalizedMatch * matchWeight + balance * 12 + symmetry * symWeight;
    return Math.round(THREE.MathUtils.clamp(finalScore, 36, 100));
  }

  private idealPatternMask(pattern: Exclude<LattePatternId, 'free'>, nx: number, ny: number): number {
    if (pattern === 'ufo') {
      const dome = Math.hypot(nx / 0.28, (ny + 0.28) / 0.2) < 1 && ny < -0.14;
      const saucer = Math.hypot(nx / 0.64, (ny + 0.14) / 0.17) < 1;
      const beamT = (ny - 0.02) / 0.64;
      const beam = beamT >= 0 && beamT <= 1 && Math.abs(nx) < 0.16 + beamT * 0.34;
      return dome || saucer || beam ? 1 : 0;
    }

    if (pattern === 'cat_crown') {
      const head = Math.hypot(nx / 0.44, (ny - 0.14) / 0.38) < 1;
      const earL = ny > -0.44 && ny < -0.06 && nx < -0.1 && nx > -0.42 && Math.abs(nx + 0.28) < (ny + 0.46) * 0.55;
      const earR = ny > -0.44 && ny < -0.06 && nx > 0.1 && nx < 0.42 && Math.abs(nx - 0.28) < (ny + 0.46) * 0.55;
      const crown = Math.abs(nx) < 0.22 && ny > -0.62 && ny < -0.26;
      return head || earL || earR || crown ? 1 : 0;
    }

    if (pattern === 'octopus') {
      const head = Math.hypot(nx / 0.38, (ny + 0.26) / 0.32) < 1;
      let tentacle = false;
      if (ny > -0.02 && ny < 0.68) {
        const offsets = [-0.38, -0.13, 0.13, 0.38];
        for (let i = 0; i < offsets.length; i++) {
          const wave = Math.sin(ny * 8.5 + i * 1.4) * 0.08 + offsets[i] * (0.85 + ny * 0.55);
          if (Math.abs(nx - wave) < 0.085) {
            tentacle = true;
            break;
          }
        }
      }
      return head || tentacle ? 1 : 0;
    }

    if (pattern === 'cactus') {
      const trunk = Math.abs(nx) < 0.15 && ny > -0.54 && ny < 0.62;
      const topCap = Math.hypot(nx, ny + 0.54) < 0.15;
      const armLVert = Math.abs(nx + 0.42) < 0.11 && ny > -0.3 && ny < 0.14;
      const armLConn = nx > -0.42 && nx < -0.1 && Math.abs(ny - 0.08) < 0.1;
      const armRVert = Math.abs(nx - 0.42) < 0.11 && ny > -0.42 && ny < 0.02;
      const armRConn = nx > 0.1 && nx < 0.42 && Math.abs(ny + 0.04) < 0.1;
      return trunk || topCap || armLVert || armLConn || armRVert || armRConn ? 1 : 0;
    }

    if (pattern === 'ghost') {
      const topDome = Math.hypot(nx / 0.42, (ny + 0.12) / 0.44) < 1 && ny <= -0.08;
      const wavyBottom = 0.44 + Math.cos(nx * 14) * 0.09;
      const body = Math.abs(nx) < 0.42 && ny > -0.12 && ny < wavyBottom;
      return topDome || body ? 1 : 0;
    }

    if (pattern === 'saturn') {
      const planet = Math.hypot(nx, ny) < 0.34;
      const ang = -0.42;
      const rx = nx * Math.cos(ang) - ny * Math.sin(ang);
      const ry = nx * Math.sin(ang) + ny * Math.cos(ang);
      const ringDist = Math.hypot(rx / 0.78, ry / 0.21);
      const ring = ringDist > 0.78 && ringDist < 1.18;
      return planet || ring ? 1 : 0;
    }

    // wizard_hat
    const brim = Math.hypot(nx / 0.68, (ny - 0.36) / 0.15) < 1;
    let cone = false;
    if (ny > -0.64 && ny < 0.36) {
      const t = (0.36 - ny) / 1.0; // 0 at base, 1 at tip
      const bendX = t > 0.52 ? (t - 0.52) * 0.65 : 0;
      const halfW = THREE.MathUtils.lerp(0.38, 0.06, t);
      cone = Math.abs(nx - bendX) < halfW;
    }
    return brim || cone ? 1 : 0;
  }

  public exportPolaroidDataURL(
    drinkTitle: string,
    score: number,
    mugColor = '#efe6d5',
    isIced = false
  ): string {
    const out = document.createElement('canvas');
    out.width = 400;
    out.height = 480;
    const ctx = out.getContext('2d')!;

    ctx.fillStyle = '#fbf4e7';
    ctx.fillRect(0, 0, 400, 480);

    ctx.fillStyle = '#b47741';
    ctx.fillRect(26, 26, 348, 348);

    if (isIced) {
      // Cozy stylized Iced Latte top-down glass Polaroid
      ctx.fillStyle = 'rgba(42, 22, 10, 0.25)';
      ctx.beginPath();
      ctx.arc(206, 208, 126, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e7f2fa';
      ctx.beginPath();
      ctx.arc(200, 200, 124, 0, Math.PI * 2);
      ctx.fill();

      const grad = ctx.createRadialGradient(185, 185, 18, 200, 200, 114);
      grad.addColorStop(0, '#f8e6cb');
      grad.addColorStop(0.58, '#c9935d');
      grad.addColorStop(1, '#6c3919');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(200, 200, 112, 0, Math.PI * 2);
      ctx.fill();

      // Cute floating ice cubes
      const cubes = [
        [152, 165, 0.22],
        [224, 152, -0.3],
        [176, 226, 0.45],
        [236, 214, -0.15],
        [194, 190, 0.12],
      ];
      for (const [x, y, rot] of cubes) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.fillStyle = 'rgba(226, 245, 255, 0.72)';
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 3;
        ctx.fillRect(-20, -20, 40, 40);
        ctx.strokeRect(-20, -20, 40, 40);
        ctx.restore();
      }
    } else {
      ctx.fillStyle = 'rgba(54, 28, 12, 0.28)';
      ctx.beginPath();
      ctx.arc(208, 210, 134, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = mugColor;
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(68, 200, 32, Math.PI * 0.55, Math.PI * 1.45);
      ctx.stroke();

      ctx.fillStyle = mugColor;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const rx = 200 + Math.cos(a) * 136;
        const ry = 200 + Math.sin(a) * 136;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(200, 200, 118, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(this.canvas, 200 - 118, 200 - 118, 236, 236);
      ctx.restore();
    }

    ctx.fillStyle = '#2d1c11';
    ctx.font = '600 21px Fraunces, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(drinkTitle, 200, 416);

    ctx.fillStyle = '#7c5d46';
    ctx.font = '600 14px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`A Coffee, Please!  ·  ${score} / 100`, 200, 446);

    return out.toDataURL('image/png');
  }
}
