import * as THREE from 'three';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function makeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function paintBrushStrokes(
  ctx: CanvasRenderingContext2D,
  size: number,
  rand: () => number,
  palette: string[],
  count: number,
  horizontal: boolean,
  alphaRange: [number, number],
  widthRange: [number, number],
  lenRange: [number, number]
): void {
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const color = palette[Math.floor(rand() * palette.length)];
    ctx.strokeStyle = color;
    ctx.globalAlpha = alphaRange[0] + rand() * (alphaRange[1] - alphaRange[0]);
    ctx.lineWidth = widthRange[0] + rand() * (widthRange[1] - widthRange[0]);
    const x = rand() * size;
    const y = rand() * size;
    const len = lenRange[0] + rand() * (lenRange[1] - lenRange[0]);
    const wobble = (rand() - 0.5) * 14;
    ctx.beginPath();
    ctx.moveTo(x, y);
    if (horizontal) {
      ctx.quadraticCurveTo(x + len * 0.5, y + wobble, x + len, y + (rand() - 0.5) * 8);
    } else {
      ctx.quadraticCurveTo(x + wobble, y + len * 0.5, x + (rand() - 0.5) * 8, y + len);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export interface TextureLibrary {
  woodCounter: THREE.CanvasTexture;
  woodDark: THREE.CanvasTexture;
  plasterWall: THREE.CanvasTexture;
  ceramicCream: THREE.CanvasTexture;
  ceramicWarm: THREE.CanvasTexture;
  brushedSteel: THREE.CanvasTexture;
  darkMetal: THREE.CanvasTexture;
  coffeeGrounds: THREE.CanvasTexture;
  kraftPaper: THREE.CanvasTexture;
  skinTone: THREE.CanvasTexture;
  terracotta: THREE.CanvasTexture;
  foliage: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  chalkboardMenu: THREE.CanvasTexture;
  sleeveFabric: THREE.CanvasTexture;
  linenTowel: THREE.CanvasTexture;
}

export function createHandPaintedTextures(): TextureLibrary {
  // 1. Warm honey-oak wooden counter planks
  const [wc, wctx] = createCanvas(512);
  {
    const rand = mulberry32(101);
    wctx.fillStyle = '#b67943';
    wctx.fillRect(0, 0, 512, 512);
    // Plank seams
    const planks = 5;
    const ph = 512 / planks;
    for (let p = 0; p < planks; p++) {
      const shade = ['#bd8049', '#ad713c', '#c38850', '#b37540', '#ba7e48'][p % 5];
      wctx.fillStyle = shade;
      wctx.fillRect(0, p * ph, 512, ph);
      // Warm hand-painted grain strokes inside each plank
      paintBrushStrokes(
        wctx,
        512,
        rand,
        ['#8e572b', '#d49a61', '#9c6233', '#cb8f56', '#7b4922'],
        85,
        true,
        [0.14, 0.34],
        [3, 11],
        [70, 220]
      );
      wctx.fillStyle = 'rgba(72, 39, 17, 0.42)';
      wctx.fillRect(0, p * ph, 512, 3);
      wctx.fillStyle = 'rgba(244, 200, 145, 0.16)';
      wctx.fillRect(0, p * ph + 3, 512, 2);
    }
  }

  // 2. Dark walnut timber wood
  const [dw, dctx] = createCanvas(512);
  {
    const rand = mulberry32(202);
    dctx.fillStyle = '#6c4529';
    dctx.fillRect(0, 0, 512, 512);
    paintBrushStrokes(
      dctx,
      512,
      rand,
      ['#52311a', '#855736', '#462815', '#956542'],
      220,
      true,
      [0.16, 0.38],
      [4, 14],
      [60, 200]
    );
  }

  // 3. Warm sunlit plaster café wall
  const [pw, pctx] = createCanvas(512);
  {
    const rand = mulberry32(303);
    const grad = pctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#ebd8bc');
    grad.addColorStop(0.5, '#e2c9a6');
    grad.addColorStop(1, '#d7ba93');
    pctx.fillStyle = grad;
    pctx.fillRect(0, 0, 512, 512);
    paintBrushStrokes(
      pctx,
      512,
      rand,
      ['#f4e5cc', '#cfb089', '#e8d2b2', '#c8a880'],
      320,
      false,
      [0.12, 0.25],
      [14, 42],
      [40, 120]
    );
  }

  // 4. Faceted stoneware ceramic cream (hero mug!)
  const [cc, cctx] = createCanvas(512);
  {
    const rand = mulberry32(404);
    const grad = cctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#efe6d5');
    grad.addColorStop(0.65, '#e2d4be');
    grad.addColorStop(1, '#cab79d');
    cctx.fillStyle = grad;
    cctx.fillRect(0, 0, 512, 512);
    paintBrushStrokes(
      cctx,
      512,
      rand,
      ['#f7f0e3', '#cdbca3', '#dfd1ba', '#bfa98d'],
      240,
      true,
      [0.14, 0.3],
      [8, 24],
      [35, 110]
    );
    // Subtle stoneware clay speckles
    for (let i = 0; i < 420; i++) {
      cctx.fillStyle = rand() > 0.4 ? 'rgba(130, 102, 74, 0.22)' : 'rgba(255, 250, 240, 0.3)';
      const r = 1 + rand() * 2.2;
      cctx.beginPath();
      cctx.arc(rand() * 512, rand() * 512, r, 0, Math.PI * 2);
      cctx.fill();
    }
  }

  // 5. Warm beige-terracotta ceramic accent cups
  const [cw, cwctx] = createCanvas(256);
  {
    const rand = mulberry32(455);
    cwctx.fillStyle = '#c89b72';
    cwctx.fillRect(0, 0, 256, 256);
    paintBrushStrokes(
      cwctx,
      256,
      rand,
      ['#ddb38c', '#a97a53', '#d3a57d'],
      140,
      true,
      [0.18, 0.35],
      [6, 16],
      [25, 70]
    );
  }

  // 6. Hand-painted brushed pewter/steel (espresso machine & milk pitcher)
  const [bs, bctx] = createCanvas(512);
  {
    const rand = mulberry32(505);
    const grad = bctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#b9b4ab');
    grad.addColorStop(0.5, '#9d988f');
    grad.addColorStop(1, '#847f77');
    bctx.fillStyle = grad;
    bctx.fillRect(0, 0, 512, 512);
    paintBrushStrokes(
      bctx,
      512,
      rand,
      ['#d6d1c8', '#78736c', '#c7c2b9', '#6b655e'],
      280,
      true,
      [0.14, 0.32],
      [4, 16],
      [50, 180]
    );
  }

  // 7. Matte charcoal painted metal (coffee grinder & portafilter parts)
  const [dm, dmctx] = createCanvas(512);
  {
    const rand = mulberry32(606);
    dmctx.fillStyle = '#3d3936';
    dmctx.fillRect(0, 0, 512, 512);
    paintBrushStrokes(
      dmctx,
      512,
      rand,
      ['#524d49', '#2b2826', '#615952', '#35312e'],
      260,
      false,
      [0.18, 0.36],
      [5, 18],
      [35, 130]
    );
  }

  // 8. Freshly ground espresso coffee powder
  const [cg, cgctx] = createCanvas(256);
  {
    const rand = mulberry32(707);
    cgctx.fillStyle = '#4a2b18';
    cgctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3200; i++) {
      cgctx.fillStyle = ['#3a1f10', '#5b3720', '#6d4429', '#2b160b'][Math.floor(rand() * 4)];
      cgctx.globalAlpha = 0.45 + rand() * 0.45;
      const r = 1 + rand() * 2.5;
      cgctx.fillRect(rand() * 256, rand() * 256, r, r);
    }
    cgctx.globalAlpha = 1;
  }

  // 9. Kraft paper bags
  const [kp, kpctx] = createCanvas(256);
  {
    const rand = mulberry32(808);
    kpctx.fillStyle = '#c49b6c';
    kpctx.fillRect(0, 0, 256, 256);
    paintBrushStrokes(
      kpctx,
      256,
      rand,
      ['#d6b082', '#a87f52', '#ba9060'],
      150,
      false,
      [0.15, 0.3],
      [6, 18],
      [20, 75]
    );
  }

  // 10. Warm stylized hand-painted skin tone (for low-poly POV hands)
  const [sk, skctx] = createCanvas(256);
  {
    const rand = mulberry32(909);
    skctx.fillStyle = '#e2a985';
    skctx.fillRect(0, 0, 256, 256);
    paintBrushStrokes(
      skctx,
      256,
      rand,
      ['#f0be9d', '#cc906c', '#eab38f', '#d59a77'],
      180,
      true,
      [0.18, 0.32],
      [8, 22],
      [25, 80]
    );
  }

  // 11. Terracotta pots
  const [tc, tcctx] = createCanvas(256);
  {
    const rand = mulberry32(1010);
    tcctx.fillStyle = '#bd6543';
    tcctx.fillRect(0, 0, 256, 256);
    paintBrushStrokes(
      tcctx,
      256,
      rand,
      ['#d47a56', '#9d4f32', '#c86f4c'],
      150,
      true,
      [0.18, 0.34],
      [6, 18],
      [24, 72]
    );
  }

  // 12. Hand-painted olive-green café plants
  const [fl, flctx] = createCanvas(256);
  {
    const rand = mulberry32(1111);
    flctx.fillStyle = '#5c7c41';
    flctx.fillRect(0, 0, 256, 256);
    paintBrushStrokes(
      flctx,
      256,
      rand,
      ['#729651', '#45612f', '#84a65e', '#506e37'],
      180,
      false,
      [0.2, 0.38],
      [5, 16],
      [25, 90]
    );
  }

  // 13. Soft warm contact shadow decal (grounds objects on counter!)
  const [cs, csctx] = createCanvas(128);
  {
    const g = csctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    g.addColorStop(0, 'rgba(38, 19, 7, 0.56)');
    g.addColorStop(0.55, 'rgba(48, 25, 10, 0.28)');
    g.addColorStop(1, 'rgba(48, 25, 10, 0)');
    csctx.fillStyle = g;
    csctx.fillRect(0, 0, 128, 128);
  }

  // 14. Cozy wall chalkboard café menu
  const [cb, cbctx] = createCanvas(512);
  {
    const rand = mulberry32(1212);
    cbctx.fillStyle = '#262b28';
    cbctx.fillRect(0, 0, 512, 512);
    paintBrushStrokes(cbctx, 512, rand, ['#303632', '#1f2320', '#39403b'], 180, true, [0.1, 0.22], [12, 34], [50, 160]);
    cbctx.strokeStyle = 'rgba(245, 234, 212, 0.65)';
    cbctx.lineWidth = 4;
    cbctx.strokeRect(22, 22, 468, 468);

    cbctx.fillStyle = '#f6ebd4';
    cbctx.font = 'bold 42px Georgia, serif';
    cbctx.textAlign = 'center';
    cbctx.fillText('CAFE MENU', 256, 86);

    cbctx.strokeStyle = 'rgba(230, 178, 92, 0.7)';
    cbctx.lineWidth = 3;
    cbctx.beginPath();
    cbctx.moveTo(95, 108);
    cbctx.lineTo(417, 108);
    cbctx.stroke();

    const items = [
      ['ESPRESSO', '$3'],
      ['LATTE', '$4'],
      ['CAPPUCCINO', '$4'],
      ['MATCHA LATTE', '$5'],
      ['MOCHA CACAO', '$5'],
      ['ICED LATTE', '$4'],
    ];
    cbctx.font = 'bold 28px sans-serif';
    items.forEach(([name, price], i) => {
      const y = 164 + i * 54;
      cbctx.textAlign = 'left';
      cbctx.fillStyle = '#f3e7cf';
      cbctx.fillText(name, 56, y);
      cbctx.textAlign = 'right';
      cbctx.fillStyle = '#e7b564';
      cbctx.fillText(price, 456, y);
    });
  }

  // 15. Cozy hand-painted knitted sleeve texture (tintable!)
  const [sf, sfctx] = createCanvas(256);
  {
    const rand = mulberry32(1313);
    sfctx.fillStyle = '#efefef';
    sfctx.fillRect(0, 0, 256, 256);
    paintBrushStrokes(sfctx, 256, rand, ['#ffffff', '#d8d2c7', '#e6e0d6', '#c8c0b4'], 240, true, [0.22, 0.42], [4, 12], [20, 75]);
    // Subtle ribbed stitch lines
    sfctx.strokeStyle = 'rgba(0,0,0,0.08)';
    sfctx.lineWidth = 3;
    for (let y = 0; y < 256; y += 16) {
      sfctx.beginPath();
      sfctx.moveTo(0, y);
      sfctx.lineTo(256, y);
      sfctx.stroke();
    }
  }

  // 16. Striped barista linen towel
  const [lt, ltctx] = createCanvas(256);
  {
    const rand = mulberry32(1414);
    ltctx.fillStyle = '#efe5d2';
    ltctx.fillRect(0, 0, 256, 256);
    ltctx.fillStyle = 'rgba(176, 108, 66, 0.38)';
    for (let x = 24; x < 256; x += 56) {
      ltctx.fillRect(x, 0, 12, 256);
    }
    paintBrushStrokes(ltctx, 256, rand, ['#f8f0e2', '#d7c8ae'], 140, false, [0.15, 0.3], [6, 16], [30, 90]);
  }

  return {
    woodCounter: makeTexture(wc, 2, 1),
    woodDark: makeTexture(dw, 1, 1),
    plasterWall: makeTexture(pw, 2, 1),
    ceramicCream: makeTexture(cc, 1, 1),
    ceramicWarm: makeTexture(cw, 1, 1),
    brushedSteel: makeTexture(bs, 1, 1),
    darkMetal: makeTexture(dm, 1, 1),
    coffeeGrounds: makeTexture(cg, 1, 1),
    kraftPaper: makeTexture(kp, 1, 1),
    skinTone: makeTexture(sk, 1, 1),
    terracotta: makeTexture(tc, 1, 1),
    foliage: makeTexture(fl, 1, 1),
    contactShadow: makeTexture(cs, 1, 1),
    chalkboardMenu: makeTexture(cb, 1, 1),
    sleeveFabric: makeTexture(sf, 1, 1),
    linenTowel: makeTexture(lt, 1, 1),
  };
}
