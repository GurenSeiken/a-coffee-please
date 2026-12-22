import * as THREE from 'three';
import type { TextureLibrary } from './HandPaintedTextures';
import type { MugStyleId, PitcherStyleId } from '../core/Storage';

const MUG_TINTS: Record<MugStyleId, { color: number; roughness: number }> = {
  cream: { color: 0xffffff, roughness: 0.56 },
  terracotta: { color: 0xd97d58, roughness: 0.68 },
  sage: { color: 0x8db07d, roughness: 0.52 },
  midnight: { color: 0x4b5c73, roughness: 0.44 },
};

const PITCHER_TINTS: Record<PitcherStyleId, { color: number; roughness: number; metalness: number }> = {
  steel: { color: 0xffffff, roughness: 0.34, metalness: 0.55 },
  copper: { color: 0xe69766, roughness: 0.28, metalness: 0.72 },
  obsidian: { color: 0x45413e, roughness: 0.58, metalness: 0.35 },
};

function flatMat(params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    flatShading: true,
    roughness: 0.72,
    metalness: 0.08,
    ...params,
  });
}

export class CoffeeEquipment {
  public readonly group = new THREE.Group();

  // Espresso machine parts
  public readonly espressoMachine = new THREE.Group();
  public readonly gaugeNeedle = new THREE.Group();
  public readonly espressoStreams = new THREE.Group();
  public readonly steamKnob = new THREE.Mesh();
  private extractLedMat!: THREE.MeshBasicMaterial;
  public readonly steamWandTipWorld = new THREE.Vector3(-0.74, 1.07, 0.06);
  public readonly groupHeadWorld = new THREE.Vector3(-0.92, 1.15, 0.06);
  public readonly dripTrayCupWorld = new THREE.Vector3(-0.92, 0.955, 0.06);

  // Grinder parts
  public readonly grinder = new THREE.Group();
  public readonly beanCluster = new THREE.Group();
  public readonly beanItems: { mesh: THREE.Mesh; baseY: number; angle: number; radialFrac: number }[] = [];
  public readonly grindStream = new THREE.Mesh();
  public readonly grinderCradleWorld = new THREE.Vector3(-0.45, 1.03, 0.03);
  private grinderLcdCanvas: HTMLCanvasElement;
  private grinderLcdCtx: CanvasRenderingContext2D;
  private grinderLcdTex: THREE.CanvasTexture;

  // Tamp & Knock-Box station parts
  public readonly tampMatWorld = new THREE.Vector3(-0.14, 0.915, 0.08);
  public readonly knockBoxWorld = new THREE.Vector3(-0.17, 1.01, -0.11);
  public readonly tamperGroup = new THREE.Group();
  public readonly tamperRestPos = new THREE.Vector3(-0.24, 0.90, 0.14);
  public readonly spentPuckMesh: THREE.Mesh;

  // Portafilter
  public readonly portafilterGroup = new THREE.Group();
  public readonly coffeeMound: THREE.Mesh;

  // Hero Ceramic Mug
  public readonly mugGroup = new THREE.Group();
  public readonly coffeeSurfaceMesh: THREE.Mesh;
  public readonly mugBaseRadius = 0.066;
  private heroMugMat!: THREE.MeshStandardMaterial;

  // Iced Latte Tall Glass + 3D Ice Cubes
  public readonly icedGlassGroup = new THREE.Group();
  public readonly icedEspressoLayer: THREE.Mesh;
  public readonly icedMilkLayer: THREE.Mesh;
  public readonly icedCubes: THREE.Mesh[] = [];
  public readonly icedStraw: THREE.Mesh;

  // Milk Pitcher & Pour Stream
  public readonly pitcherGroup = new THREE.Group();
  public readonly milkSurfaceMesh: THREE.Mesh;
  public readonly pitcherSpoutLocal = new THREE.Vector3(-0.072, 0.125, 0);
  public readonly pourStreamMesh: THREE.Mesh;
  private pitcherMat!: THREE.MeshStandardMaterial;

  // Serving Tray & Bell
  public readonly serveGroup = new THREE.Group();
  public readonly bellGroup = new THREE.Group();
  public readonly bellButton: THREE.Mesh;
  public readonly serveMugWorld = new THREE.Vector3(0.52, 0.925, 0.08);
  public readonly pourMugRestWorld = new THREE.Vector3(0.08, 0.90, 0.16);

  // Reusable stream curve geometry
  private streamTubeGeo: THREE.TubeGeometry | null = null;

  constructor(scene: THREE.Scene, textures: TextureLibrary) {
    // Prepare Grinder LCD Canvas
    this.grinderLcdCanvas = document.createElement('canvas');
    this.grinderLcdCanvas.width = 128;
    this.grinderLcdCanvas.height = 64;
    this.grinderLcdCtx = this.grinderLcdCanvas.getContext('2d')!;
    this.grinderLcdTex = new THREE.CanvasTexture(this.grinderLcdCanvas);
    this.grinderLcdTex.colorSpace = THREE.SRGBColorSpace;
    this.updateGrinderLcd(0, false);

    this.buildEspressoMachine(textures);
    this.buildGrinder(textures);
    this.buildTampStation(textures);
    this.coffeeMound = this.buildPortafilter(textures);
    this.coffeeSurfaceMesh = this.buildHeroMug(textures);
    const icedParts = this.buildIcedGlass();
    this.icedEspressoLayer = icedParts.espressoLayer;
    this.icedMilkLayer = icedParts.milkLayer;
    this.icedStraw = icedParts.straw;
    this.milkSurfaceMesh = this.buildMilkPitcher(textures);
    this.pourStreamMesh = this.buildPourStream();
    this.bellButton = this.buildServeArea(textures);
    this.spentPuckMesh = this.buildSpentPuck(textures);
    this.buildContactShadows(textures);

    this.group.add(
      this.espressoMachine,
      this.grinder,
      this.tamperGroup,
      this.portafilterGroup,
      this.mugGroup,
      this.icedGlassGroup,
      this.pitcherGroup,
      this.pourStreamMesh,
      this.serveGroup,
      this.spentPuckMesh
    );

    scene.add(this.group);
    this.resetAllTransforms();
  }

  private buildContactShadows(textures: TextureLibrary): void {
    const addShadow = (x: number, z: number, sx: number, sz: number, opacity = 0.65) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(sx, sz),
        new THREE.MeshBasicMaterial({
          map: textures.contactShadow,
          transparent: true,
          opacity,
          depthWrite: false,
        })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.9015, z);
      this.group.add(m);
    };

    // Soft grounded shadows under static counter appliances & tray
    addShadow(-1.02, -0.02, 0.72, 0.68, 0.72); // Espresso machine
    addShadow(-0.46, -0.09, 0.28, 0.34, 0.68); // Grinder
    addShadow(-0.17, -0.11, 0.21, 0.20, 0.62); // Knock-box
    addShadow(-0.14, 0.08, 0.28, 0.24, 0.48);  // Tamp mat
    addShadow(0.54, 0.08, 0.40, 0.32, 0.58);   // Serving tray
    addShadow(0.79, 0.14, 0.17, 0.17, 0.6);    // Brass bell
  }

  private buildSpentPuck(textures: TextureLibrary): THREE.Mesh {
    const puck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.039, 0.037, 0.018, 9),
      flatMat({ map: textures.coffeeGrounds, roughness: 0.96 })
    );
    puck.castShadow = true;
    puck.visible = false;
    return puck;
  }

  private buildIcedGlass(): {
    espressoLayer: THREE.Mesh;
    milkLayer: THREE.Mesh;
    straw: THREE.Mesh;
  } {
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xf4f8fc,
      roughness: 0.14,
      metalness: 0.06,
      transparent: true,
      opacity: 0.36,
      flatShading: true,
      depthWrite: false,
    });

    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.044, 0.145, 9, 1, true), glassMat);
    outer.position.y = 0.074;
    this.icedGlassGroup.add(outer);

    const glassBase = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.044, 0.014, 9), glassMat);
    glassBase.position.y = 0.007;
    this.icedGlassGroup.add(glassBase);

    const espressoLayer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.046, 0.042, 0.048, 9),
      new THREE.MeshStandardMaterial({ color: 0x4b2410, roughness: 0.24 })
    );
    espressoLayer.position.y = 0.036;
    this.icedGlassGroup.add(espressoLayer);

    const milkLayer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.045, 0.085, 9),
      new THREE.MeshStandardMaterial({ color: 0xe6caa4, roughness: 0.22 })
    );
    milkLayer.position.y = 0.058;
    milkLayer.scale.y = 0.01;
    milkLayer.visible = false;
    this.icedGlassGroup.add(milkLayer);

    const iceMat = new THREE.MeshStandardMaterial({
      color: 0xdff2ff,
      emissive: 0x162633,
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.78,
      flatShading: true,
    });
    for (let i = 0; i < 6; i++) {
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.023, 0.021, 0.023), iceMat);
      cube.visible = false;
      this.icedGlassGroup.add(cube);
      this.icedCubes.push(cube);
    }

    const straw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0045, 0.0045, 0.19, 6),
      flatMat({ color: 0xd4a45a, roughness: 0.35, metalness: 0.4 })
    );
    straw.position.set(0.014, 0.105, 0);
    straw.rotation.z = -0.18;
    straw.visible = false;
    this.icedGlassGroup.add(straw);

    this.icedGlassGroup.visible = false;
    return { espressoLayer, milkLayer, straw };
  }

  private buildEspressoMachine(textures: TextureLibrary): void {
    const steelMat = flatMat({ map: textures.brushedSteel, roughness: 0.45, metalness: 0.35 });
    const darkMat = flatMat({ map: textures.darkMetal, roughness: 0.65, metalness: 0.25 });
    const chromeMat = flatMat({ color: 0xd6d1c9, roughness: 0.3, metalness: 0.55 });
    const warmCupMat = flatMat({ map: textures.ceramicWarm, roughness: 0.55 });
    const creamCupMat = flatMat({ map: textures.ceramicCream, roughness: 0.55 });

    this.espressoMachine.position.set(-1.02, 0.90, -0.10);
    this.espressoMachine.rotation.y = 0.22;

    // Lower chassis & drip tray
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.54), darkMat);
    base.position.set(0, 0.03, 0.08);
    base.castShadow = true;
    base.receiveShadow = true;
    this.espressoMachine.add(base);

    const grate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.015, 0.22), chromeMat);
    grate.position.set(0, 0.065, 0.21);
    grate.receiveShadow = true;
    this.espressoMachine.add(grate);

    // Main upright body
    const backBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.28), steelMat);
    backBody.position.set(0, 0.27, -0.06);
    backBody.castShadow = true;
    backBody.receiveShadow = true;
    this.espressoMachine.add(backBody);

    // Top overhanging head fascia
    const upperHead = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 0.48), steelMat);
    upperHead.position.set(0, 0.42, 0.05);
    upperHead.castShadow = true;
    upperHead.receiveShadow = true;
    this.espressoMachine.add(upperHead);

    // Dark side trim accents
    for (const side of [-1, 1]) {
      const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.44, 0.32), darkMat);
      sidePanel.position.set(side * 0.285, 0.27, -0.05);
      this.espressoMachine.add(sidePanel);
    }

    // Cup warming rail + stacked low-poly cups on top
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.02, 0.34), darkMat);
    rail.position.set(0, 0.51, -0.02);
    this.espressoMachine.add(rail);

    const topCups = [
      { x: -0.14, z: -0.02, mat: creamCupMat },
      { x: -0.02, z: -0.04, mat: warmCupMat },
      { x: 0.11, z: -0.01, mat: creamCupMat },
    ];
    for (const tc of topCups) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.075, 7), tc.mat);
      c.position.set(tc.x, 0.555, tc.z);
      c.castShadow = true;
      this.espressoMachine.add(c);
    }

    // Pressure gauge on front left of upper head
    const gaugeRim = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.02, 10), darkMat);
    gaugeRim.rotation.x = Math.PI / 2;
    gaugeRim.position.set(-0.16, 0.42, 0.29);
    this.espressoMachine.add(gaugeRim);

    const gaugeFace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.039, 0.039, 0.024, 10),
      new THREE.MeshBasicMaterial({ color: 0xf6eedf })
    );
    gaugeFace.rotation.x = Math.PI / 2;
    gaugeFace.position.set(-0.16, 0.42, 0.292);
    this.espressoMachine.add(gaugeFace);

    // Green/gold 9-bar sweet spot arc on gauge
    const sweetZone = new THREE.Mesh(
      new THREE.RingGeometry(0.022, 0.035, 8, 1, 0.15, 0.85),
      new THREE.MeshBasicMaterial({ color: 0xc98a2e, side: THREE.DoubleSide })
    );
    sweetZone.position.set(-0.16, 0.42, 0.306);
    this.espressoMachine.add(sweetZone);

    // Animated pressure gauge needle
    this.gaugeNeedle.position.set(-0.16, 0.42, 0.308);
    const needleBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.005, 0.032, 0.004),
      new THREE.MeshBasicMaterial({ color: 0xb83824 })
    );
    needleBar.position.y = 0.012;
    this.gaugeNeedle.add(needleBar);
    this.gaugeNeedle.rotation.z = 2.1; // Resting at 0 bar
    this.espressoMachine.add(this.gaugeNeedle);

    // 3 tactile square espresso buttons + status LED
    for (let i = 0; i < 3; i++) {
      const btn = new THREE.Mesh(
        new THREE.BoxGeometry(0.034, 0.034, 0.018),
        i === 1 ? flatMat({ color: 0xd48e48 }) : chromeMat
      );
      btn.position.set(-0.04 + i * 0.048, 0.425, 0.292);
      this.espressoMachine.add(btn);
    }

    this.extractLedMat = new THREE.MeshBasicMaterial({ color: 0xe69f3a });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), this.extractLedMat);
    led.position.set(0.008, 0.458, 0.295);
    this.espressoMachine.add(led);

    // Group head cylinder under upper fascia (with generous mug clearance in front of backBody)
    const groupHead = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.09, 8), chromeMat);
    groupHead.position.set(0.04, 0.30, 0.205);
    groupHead.castShadow = true;
    this.espressoMachine.add(groupHead);

    // Twin espresso extraction streams (hidden until extracting)
    const streamMat = new THREE.MeshStandardMaterial({
      color: 0x4b240c,
      emissive: 0x260f04,
      roughness: 0.25,
    });
    for (const s of [-0.018, 0.018]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.003, 0.16, 6), streamMat);
      st.position.set(0.04 + s, 0.16, 0.205);
      this.espressoStreams.add(st);
    }
    this.espressoStreams.visible = false;
    this.espressoMachine.add(this.espressoStreams);

    // Rotary Steam Knob (front right) — bake 90° X alignment into geometry so rotation.z spins cleanly around its shaft
    const knobGeo = new THREE.CylinderGeometry(0.036, 0.04, 0.036, 7);
    knobGeo.rotateX(Math.PI / 2);
    this.steamKnob.geometry = knobGeo;
    this.steamKnob.material = darkMat;
    this.steamKnob.position.set(0.19, 0.42, 0.295);
    this.steamKnob.rotation.set(0, 0, 0);
    this.espressoMachine.add(this.steamKnob);

    // Articulated Steam Wand (single continuous ball-joint + curved tube + rubber grip + nozzle tip)
    const wandSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.022, 8), chromeMat);
    wandSocket.position.set(0.20, 0.335, 0.21);
    this.espressoMachine.add(wandSocket);

    const wandBall = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), chromeMat);
    wandBall.position.set(0.20, 0.324, 0.21);
    this.espressoMachine.add(wandBall);

    const p0 = new THREE.Vector3(0.20, 0.324, 0.21);
    const p1 = new THREE.Vector3(0.215, 0.275, 0.218);
    const p2 = new THREE.Vector3(0.248, 0.212, 0.232);
    const p3 = new THREE.Vector3(0.262, 0.172, 0.238);

    const wandCurve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
    const wandPipe = new THREE.Mesh(new THREE.TubeGeometry(wandCurve, 12, 0.007, 7, false), chromeMat);
    wandPipe.castShadow = true;
    this.espressoMachine.add(wandPipe);

    // Anti-burn rubber grip sleeve wrapped smoothly around upper-mid bend
    const gripCurve = new THREE.CatmullRomCurve3([
      wandCurve.getPoint(0.22),
      wandCurve.getPoint(0.36),
      wandCurve.getPoint(0.5),
    ]);
    const wandGrip = new THREE.Mesh(new THREE.TubeGeometry(gripCurve, 6, 0.0115, 7, false), darkMat);
    this.espressoMachine.add(wandGrip);

    // Tapered stainless steam nozzle aligned seamlessly with the end tangent of the wand
    const tipDir = new THREE.Vector3().subVectors(p3, p2).normalize();
    const wandNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.006, 0.022, 7), chromeMat);
    wandNozzle.position.copy(p3);
    wandNozzle.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), tipDir);
    this.espressoMachine.add(wandNozzle);

    // Compute exact world positions for interactions
    this.espressoMachine.updateMatrixWorld(true);
    this.groupHeadWorld.copy(new THREE.Vector3(0.04, 0.245, 0.205).applyMatrix4(this.espressoMachine.matrixWorld));
    this.dripTrayCupWorld.copy(new THREE.Vector3(0.04, 0.074, 0.205).applyMatrix4(this.espressoMachine.matrixWorld));
    this.steamWandTipWorld.copy(p3.clone().addScaledVector(tipDir, 0.01).applyMatrix4(this.espressoMachine.matrixWorld));
  }

  private buildGrinder(textures: TextureLibrary): void {
    const darkMat = flatMat({ map: textures.darkMetal, roughness: 0.65, metalness: 0.22 });
    const steelMat = flatMat({ map: textures.brushedSteel, roughness: 0.48, metalness: 0.35 });
    const beanMat = flatMat({ color: 0x4c2814, roughness: 0.72 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xf2e9dc,
      roughness: 0.16,
      metalness: 0.05,
      transparent: true,
      opacity: 0.38,
      flatShading: true,
    });

    this.grinder.position.set(-0.46, 0.90, -0.10);
    this.grinder.rotation.y = 0.1;

    // Base & main tower
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.24), darkMat);
    base.position.set(0, 0.02, 0.01);
    base.castShadow = true;
    base.receiveShadow = true;
    this.grinder.add(base);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.31, 0.17), darkMat);
    body.position.set(0, 0.195, -0.02);
    body.castShadow = true;
    body.receiveShadow = true;
    this.grinder.add(body);

    // Digital gram LCD screen
    const lcd = new THREE.Mesh(
      new THREE.PlaneGeometry(0.088, 0.044),
      new THREE.MeshBasicMaterial({ map: this.grinderLcdTex })
    );
    lcd.position.set(0, 0.275, 0.068);
    this.grinder.add(lcd);

    // Chute & fork cradle
    const chute = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.07, 0.06), steelMat);
    chute.position.set(0, 0.21, 0.085);
    chute.rotation.x = 0.32;
    this.grinder.add(chute);

    const fork = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.014, 0.075), steelMat);
    fork.position.set(0, 0.125, 0.09);
    this.grinder.add(fork);

    // Transparent faceted hopper
    const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.052, 0.21, 8), glassMat);
    hopper.position.set(0, 0.455, -0.02);
    this.grinder.add(hopper);

    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.022, 8), darkMat);
    lid.position.set(0, 0.565, -0.02);
    lid.castShadow = true;
    this.grinder.add(lid);

    // Roasted low-poly coffee beans packed strictly INSIDE the tapering glass hopper
    // Hopper spans y = 0.35 (inner radius ~0.044) to y = 0.56 (inner radius ~0.095)
    this.beanCluster.position.set(0, 0.35, -0.02);
    const beanGeo = new THREE.DodecahedronGeometry(0.0125, 0);
    const totalBeans = 64;
    for (let i = 0; i < totalBeans; i++) {
      const layer = Math.floor(i / 8); // 8 layers from bottom (0) to top (7)
      const hFrac = (layer + 0.45) / 8.5; // 0.05..0.88 inside hopper height (0.21)
      const baseY = 0.018 + hFrac * 0.145;
      // Exact hopper radius at this height minus generous margin for bean size!
      const hopperRadAtY = THREE.MathUtils.lerp(0.045, 0.092, baseY / 0.21);
      const maxBeanRad = Math.max(0.008, hopperRadAtY - 0.017);
      const radialFrac = i % 8 === 0 ? 0.15 : 0.42 + ((i * 29) % 10) * 0.052;
      const rad = radialFrac * maxBeanRad;
      const ang = (i % 8) * ((Math.PI * 2) / 8) + layer * 0.63;

      const b = new THREE.Mesh(beanGeo, beanMat);
      b.scale.set(1.18, 0.72, 0.85);
      b.position.set(Math.cos(ang) * rad, baseY, Math.sin(ang) * rad);
      b.rotation.set(i * 0.7, i * 1.3, i * 0.5);
      this.beanCluster.add(b);
      this.beanItems.push({ mesh: b, baseY, angle: ang, radialFrac });
    }
    this.grinder.add(this.beanCluster);

    // Falling ground coffee stream (hidden until grinding)
    this.grindStream.geometry = new THREE.CylinderGeometry(0.012, 0.019, 0.085, 6);
    this.grindStream.material = flatMat({ map: textures.coffeeGrounds, roughness: 0.95 });
    this.grindStream.position.set(0, 0.155, 0.105);
    this.grindStream.visible = false;
    this.grinder.add(this.grindStream);

    this.grinder.updateMatrixWorld(true);
    this.grinderCradleWorld.copy(new THREE.Vector3(0, 0.125, 0.11).applyMatrix4(this.grinder.matrixWorld));
  }

  private buildTampStation(textures: TextureLibrary): void {
    const darkMat = flatMat({ map: textures.darkMetal, roughness: 0.8 });
    const woodMat = flatMat({ map: textures.woodDark, roughness: 0.75 });
    const steelMat = flatMat({ map: textures.brushedSteel, roughness: 0.35, metalness: 0.45 });

    // Rubber tamping mat
    const mat = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.012, 0.18), darkMat);
    mat.position.set(-0.14, 0.906, 0.08);
    mat.receiveShadow = true;
    this.group.add(mat);

    // Cozy knock-box behind the mat
    const knockBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.13), darkMat);
    knockBox.position.set(-0.17, 0.955, -0.11);
    knockBox.castShadow = true;
    knockBox.receiveShadow = true;
    this.group.add(knockBox);

    const knockBar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.135, 6), woodMat);
    knockBar.rotation.z = Math.PI / 2;
    knockBar.position.set(-0.17, 0.995, -0.11);
    this.group.add(knockBar);

    // Wooden-handled steel Tamper
    const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.018, 9), steelMat);
    baseDisc.position.y = 0.009;
    baseDisc.castShadow = true;
    this.tamperGroup.add(baseDisc);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.028, 0.028, 8), steelMat);
    neck.position.y = 0.032;
    this.tamperGroup.add(neck);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.015, 0.068, 8), woodMat);
    handle.position.y = 0.078;
    handle.castShadow = true;
    this.tamperGroup.add(handle);

    const knobTop = new THREE.Mesh(new THREE.DodecahedronGeometry(0.026, 0), woodMat);
    knobTop.scale.set(1, 0.72, 1);
    knobTop.position.y = 0.115;
    knobTop.castShadow = true;
    this.tamperGroup.add(knobTop);
  }

  private buildPortafilter(textures: TextureLibrary): THREE.Mesh {
    const steelMat = flatMat({ map: textures.brushedSteel, roughness: 0.38, metalness: 0.48 });
    const darkWoodMat = flatMat({ map: textures.woodDark, roughness: 0.72 });
    const groundsMat = flatMat({ map: textures.coffeeGrounds, roughness: 0.95 });

    // Basket outer wall
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.043, 0.046, 9), steelMat);
    basket.position.y = 0.023;
    basket.castShadow = true;
    this.portafilterGroup.add(basket);

    // Dark inner cavity
    const inner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.043, 0.041, 0.008, 9),
      flatMat({ color: 0x2a2421 })
    );
    inner.position.y = 0.043;
    this.portafilterGroup.add(inner);

    // Spouts underneath
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.01, 0.025, 6), steelMat);
    spout.position.y = -0.012;
    this.portafilterGroup.add(spout);

    // Handle extending toward barista (+Z)
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.035, 7), steelMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.026, 0.062);
    this.portafilterGroup.add(collar);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.013, 0.135, 7), darkWoodMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 0.024, 0.145);
    handle.castShadow = true;
    this.portafilterGroup.add(handle);

    // Coffee grounds mound inside basket (scales with grind & flattens with tamp!)
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.041, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), groundsMat);
    mound.position.y = 0.044;
    mound.scale.set(1, 0.01, 1);
    mound.visible = false;
    this.portafilterGroup.add(mound);

    return mound;
  }

  private buildHeroMug(textures: TextureLibrary): THREE.Mesh {
    this.heroMugMat = flatMat({ map: textures.ceramicCream, roughness: 0.56, metalness: 0.02 });
    const mugMat = this.heroMugMat;
    const innerMat = flatMat({ color: 0xdfd3bf, roughness: 0.6 });

    // Iconic 10-sided faceted ceramic mug (from Option 3!)
    const outerPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.049, 0.0),
      new THREE.Vector2(0.056, 0.022),
      new THREE.Vector2(0.067, 0.065),
      new THREE.Vector2(0.076, 0.104),
      new THREE.Vector2(0.072, 0.107),
      new THREE.Vector2(0.066, 0.102),
      new THREE.Vector2(0.058, 0.062),
      new THREE.Vector2(0.048, 0.014),
      new THREE.Vector2(0.0, 0.014),
    ];
    const cupGeo = new THREE.LatheGeometry(outerPts, 10);
    const cupMesh = new THREE.Mesh(cupGeo, mugMat);
    cupMesh.castShadow = true;
    cupMesh.receiveShadow = true;
    this.mugGroup.add(cupMesh);

    // Subtle rim highlight ring
    const innerFloor = new THREE.Mesh(new THREE.CircleGeometry(0.046, 10), innerMat);
    innerFloor.rotation.x = -Math.PI / 2;
    innerFloor.position.y = 0.016;
    this.mugGroup.add(innerFloor);

    // Left-side faceted mug handle (matches POV left hand!)
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.071, 0.088, 0),
      new THREE.Vector3(-0.108, 0.082, 0),
      new THREE.Vector3(-0.105, 0.044, 0),
      new THREE.Vector3(-0.062, 0.032, 0),
    ]);
    const handleGeo = new THREE.TubeGeometry(handleCurve, 8, 0.0095, 5, false);
    const handleMesh = new THREE.Mesh(handleGeo, mugMat);
    handleMesh.castShadow = true;
    this.mugGroup.add(handleMesh);

    // Dynamic coffee + latte art surface disc inside mug (supports live bump relief!)
    const liquidGeo = new THREE.CircleGeometry(this.mugBaseRadius, 32);
    const liquidMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.26,
      metalness: 0.04,
      bumpScale: 0.0085,
    });
    const surfaceMesh = new THREE.Mesh(liquidGeo, liquidMat);
    surfaceMesh.rotation.x = -Math.PI / 2;
    surfaceMesh.position.y = 0.022;
    surfaceMesh.visible = false;
    this.mugGroup.add(surfaceMesh);

    // Subtle soft contact shadow attached beneath mug
    const mugShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 0.16),
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    mugShadow.rotation.x = -Math.PI / 2;
    mugShadow.position.y = 0.002;
    this.mugGroup.add(mugShadow);

    return surfaceMesh;
  }

  private buildMilkPitcher(textures: TextureLibrary): THREE.Mesh {
    this.pitcherMat = flatMat({ map: textures.brushedSteel, roughness: 0.34, metalness: 0.55 });
    const steelMat = this.pitcherMat;

    // Faceted tapered milk pitcher
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.056, 0.0),
      new THREE.Vector2(0.054, 0.045),
      new THREE.Vector2(0.048, 0.118),
      new THREE.Vector2(0.052, 0.132),
      new THREE.Vector2(0.046, 0.132),
      new THREE.Vector2(0.043, 0.114),
      new THREE.Vector2(0.048, 0.01),
      new THREE.Vector2(0.0, 0.01),
    ];
    const bodyGeo = new THREE.LatheGeometry(pts, 9);
    const body = new THREE.Mesh(bodyGeo, steelMat);
    body.castShadow = true;
    body.receiveShadow = true;
    this.pitcherGroup.add(body);

    // Tapered pouring spout on -X side (pouring left into the mug!)
    const spout = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.046, 5), steelMat);
    spout.rotation.z = Math.PI / 2 + 0.35;
    spout.position.set(-0.056, 0.123, 0);
    this.pitcherGroup.add(spout);

    // Right-side handle (+X) for right POV hand
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.048, 0.112, 0),
      new THREE.Vector3(0.088, 0.106, 0),
      new THREE.Vector3(0.09, 0.046, 0),
      new THREE.Vector3(0.055, 0.03, 0),
    ]);
    const handleMesh = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 8, 0.0075, 5, false), steelMat);
    handleMesh.castShadow = true;
    this.pitcherGroup.add(handleMesh);

    // Internal milk surface
    const milkMesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.044, 16),
      new THREE.MeshStandardMaterial({
        color: 0xfff8ec,
        roughness: 0.25,
        metalness: 0.02,
      })
    );
    milkMesh.rotation.x = -Math.PI / 2;
    milkMesh.position.y = 0.085;
    this.pitcherGroup.add(milkMesh);

    return milkMesh;
  }

  private buildPourStream(): THREE.Mesh {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xfffaf0,
      emissive: 0x2a2319,
      roughness: 0.22,
      metalness: 0.0,
    });
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
    mesh.visible = false;
    return mesh;
  }

  private buildServeArea(textures: TextureLibrary): THREE.Mesh {
    const woodMat = flatMat({ map: textures.woodDark, roughness: 0.8 });
    const kraftMat = flatMat({ map: textures.kraftPaper, roughness: 0.92 });
    const brassMat = flatMat({ color: 0xd9a74c, roughness: 0.32, metalness: 0.65 });
    const darkMat = flatMat({ map: textures.darkMetal, roughness: 0.7 });

    // Wooden serving tray
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.018, 0.24), woodMat);
    tray.position.set(0.54, 0.909, 0.08);
    tray.castShadow = true;
    tray.receiveShadow = true;
    this.serveGroup.add(tray);

    // Coaster / kraft napkin on tray
    const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.005, 8), kraftMat);
    coaster.position.set(0.52, 0.921, 0.08);
    coaster.receiveShadow = true;
    this.serveGroup.add(coaster);

    // Small decorative cinnamon cookie next to cup
    const cookie = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.03, 0.01, 7),
      flatMat({ color: 0xb97a41, roughness: 0.9 })
    );
    cookie.position.set(0.635, 0.923, 0.13);
    cookie.castShadow = true;
    this.serveGroup.add(cookie);

    // Classic brass service bell prominently placed right beside the serving tray with clean spacing
    this.bellGroup.position.set(0.79, 0.90, 0.14);
    this.bellGroup.scale.setScalar(1.22);
    const bellBase = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.016, 10), darkMat);
    bellBase.position.y = 0.008;
    this.bellGroup.add(bellBase);

    const bellDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.52),
      brassMat
    );
    bellDome.position.y = 0.014;
    bellDome.castShadow = true;
    this.bellGroup.add(bellDome);

    const bellBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.014, 8), brassMat);
    bellBtn.position.y = 0.066;
    this.bellGroup.add(bellBtn);

    this.serveGroup.add(this.bellGroup);
    return bellBtn;
  }

  public updateGrinderLcd(grams: number, grinding: boolean): void {
    const ctx = this.grinderLcdCtx;
    ctx.fillStyle = grinding ? '#1f2e22' : '#1b221e';
    ctx.fillRect(0, 0, 128, 64);
    ctx.strokeStyle = '#536e59';
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, 122, 58);

    const inSweet = grams >= 17.5 && grams <= 18.8;
    ctx.fillStyle = inSweet ? '#ffd466' : '#a7e8a2';
    ctx.font = 'bold 30px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${grams.toFixed(1)}g`, 64, 34);
    this.grinderLcdTex.needsUpdate = true;
  }

  public setPressureBar(bar: number): void {
    // 0 bar -> +2.1 rad, 9 bar -> -0.35 rad, 12 bar -> -1.4 rad
    const t = THREE.MathUtils.clamp(bar / 12, 0, 1);
    this.gaugeNeedle.rotation.z = THREE.MathUtils.lerp(2.1, -1.4, t);
  }

  public setExtractLed(extracting: boolean): void {
    this.extractLedMat.color.setHex(extracting ? 0x6de384 : 0xe69f3a);
  }

  public applyCosmetics(mugStyle: MugStyleId, pitcherStyle: PitcherStyleId): void {
    const mt = MUG_TINTS[mugStyle];
    this.heroMugMat.color.setHex(mt.color);
    this.heroMugMat.roughness = mt.roughness;

    const pt = PITCHER_TINTS[pitcherStyle];
    this.pitcherMat.color.setHex(pt.color);
    this.pitcherMat.roughness = pt.roughness;
    this.pitcherMat.metalness = pt.metalness;
  }

  public setCoffeeLevel(
    normalizedFill: number,
    texture?: THREE.Texture,
    bumpTexture?: THREE.Texture | null
  ): void {
    const f = THREE.MathUtils.clamp(normalizedFill, 0, 1);
    if (f <= 0.005) {
      this.coffeeSurfaceMesh.visible = false;
      return;
    }
    this.coffeeSurfaceMesh.visible = true;
    this.coffeeSurfaceMesh.position.y = THREE.MathUtils.lerp(0.022, 0.095, f);
    const scale = THREE.MathUtils.lerp(0.76, 1.03, f);
    this.coffeeSurfaceMesh.scale.set(scale, scale, 1);

    const mat = this.coffeeSurfaceMesh.material as THREE.MeshStandardMaterial;
    let changed = false;
    if (texture && mat.map !== texture) {
      mat.map = texture;
      changed = true;
    }
    if (bumpTexture !== undefined && mat.bumpMap !== bumpTexture) {
      mat.bumpMap = bumpTexture;
      changed = true;
    }
    if (changed) mat.needsUpdate = true;
  }

  public updatePourStream(
    active: boolean,
    targetWorld: THREE.Vector3,
    flowRate: number
  ): void {
    if (!active || flowRate <= 0.02) {
      this.pourStreamMesh.visible = false;
      return;
    }

    this.pitcherGroup.updateMatrixWorld(true);
    const spoutWorld = this.pitcherSpoutLocal.clone().applyMatrix4(this.pitcherGroup.matrixWorld);
    const mid = spoutWorld.clone().lerp(targetWorld, 0.48);
    mid.y = Math.max(targetWorld.y + 0.02, (spoutWorld.y + targetWorld.y) * 0.52 + 0.018);

    const curve = new THREE.QuadraticBezierCurve3(spoutWorld, mid, targetWorld);
    const radius = THREE.MathUtils.lerp(0.0032, 0.0085, THREE.MathUtils.clamp(flowRate, 0, 1));

    if (this.streamTubeGeo) {
      this.streamTubeGeo.dispose();
    }
    this.streamTubeGeo = new THREE.TubeGeometry(curve, 12, radius, 6, false);
    this.pourStreamMesh.geometry = this.streamTubeGeo;
    this.pourStreamMesh.visible = true;
  }

  public setGrinderBeanFill(normalizedRemaining: number, rattleTime = 0, rattling = false): void {
    const remain = THREE.MathUtils.clamp(normalizedRemaining, 0.15, 1);
    const visibleCount = Math.max(8, Math.round(this.beanItems.length * remain));
    const drop = (1 - remain) * 0.075;

    for (let i = 0; i < this.beanItems.length; i++) {
      const item = this.beanItems[i];
      if (i >= visibleCount) {
        item.mesh.visible = false;
        continue;
      }
      item.mesh.visible = true;
      const jitter = rattling ? Math.sin(rattleTime * 48 + i * 1.9) * 0.0022 : 0;
      const y = Math.max(0.016, item.baseY - drop + jitter);
      // Re-clamp radius to the exact hopper cone width at its new lower height!
      const hopperRadAtY = THREE.MathUtils.lerp(0.045, 0.092, y / 0.21);
      const maxBeanRad = Math.max(0.006, hopperRadAtY - 0.017);
      const rad = item.radialFrac * maxBeanRad;
      const ang = item.angle + (rattling ? Math.sin(rattleTime * 18 + i) * 0.05 : 0);
      item.mesh.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
    }
  }

  public resetAllTransforms(): void {
    this.portafilterGroup.position.copy(this.grinderCradleWorld);
    this.portafilterGroup.rotation.set(0, 0, 0);
    this.coffeeMound.visible = false;
    this.coffeeMound.scale.set(1, 0.01, 1);

    this.tamperGroup.position.copy(this.tamperRestPos);
    this.tamperGroup.rotation.set(0, 0, 0);

    this.mugGroup.visible = true;
    this.mugGroup.position.copy(this.pourMugRestWorld);
    this.mugGroup.rotation.set(0, 0, 0);
    this.coffeeSurfaceMesh.visible = false;

    this.icedGlassGroup.visible = false;
    this.icedMilkLayer.visible = false;
    this.icedMilkLayer.scale.y = 0.01;
    this.icedStraw.visible = false;
    this.icedCubes.forEach((c) => (c.visible = false));
    this.spentPuckMesh.visible = false;

    this.pitcherGroup.position.set(0.32, 0.90, 0.04);
    this.pitcherGroup.rotation.set(0, 0, 0);
    this.milkSurfaceMesh.position.y = 0.078;
    this.pourStreamMesh.visible = false;

    this.espressoStreams.visible = false;
    this.grindStream.visible = false;
    this.setExtractLed(false);
    this.setPressureBar(0);
    this.steamKnob.rotation.set(0, 0, 0);
    this.updateGrinderLcd(0, false);
    this.setGrinderBeanFill(1, 0, false);
    this.bellButton.position.y = 0.066;
  }
}
