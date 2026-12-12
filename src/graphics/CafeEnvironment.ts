import * as THREE from 'three';
import type { TextureLibrary } from './HandPaintedTextures';
import type { AmbienceId } from '../core/Storage';

function flatMat(params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    flatShading: true,
    roughness: 0.82,
    metalness: 0.04,
    ...params,
  });
}

function createPottedPlant(
  textures: TextureLibrary,
  scale = 1,
  trailing = false
): THREE.Group {
  const g = new THREE.Group();
  const potMat = flatMat({ map: textures.terracotta, roughness: 0.85 });
  const leafMat = flatMat({ map: textures.foliage, roughness: 0.78 });
  const soilMat = flatMat({ color: 0x4b3120, roughness: 0.95 });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.11, 7), potMat);
  pot.position.y = 0.055;
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.078, 0.022, 7), potMat);
  rim.position.y = 0.105;
  g.add(rim);

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.01, 7), soilMat);
  soil.position.y = 0.106;
  g.add(soil);

  const leafCount = trailing ? 9 : 7;
  for (let i = 0; i < leafCount; i++) {
    const angle = (i / leafCount) * Math.PI * 2 + (i % 2) * 0.25;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.13, 4), leafMat);
    leaf.scale.set(1.1, 1, 0.35);
    if (trailing && i % 2 === 0) {
      leaf.position.set(Math.cos(angle) * 0.08, 0.06 - (i % 3) * 0.045, Math.sin(angle) * 0.08);
      leaf.rotation.set(2.3, angle, 0.2);
    } else {
      leaf.position.set(Math.cos(angle) * 0.04, 0.155 + (i % 2) * 0.025, Math.sin(angle) * 0.04);
      leaf.rotation.set(0.45 + (i % 2) * 0.2, angle, 0.4);
    }
    leaf.castShadow = true;
    g.add(leaf);
  }

  g.scale.setScalar(scale);
  return g;
}

export class CafeEnvironment {
  public readonly group = new THREE.Group();
  private scene: THREE.Scene;
  private sunBeamMeshes: THREE.Mesh[] = [];
  private windowGlowMats: THREE.MeshBasicMaterial[] = [];
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private pendantLight!: THREE.PointLight;
  private nightFillLight!: THREE.PointLight;
  private rimLight!: THREE.DirectionalLight;
  private bulbMat!: THREE.MeshBasicMaterial;
  private rainGroup = new THREE.Group();
  private rainDrops: { mesh: THREE.Mesh; speed: number; baseY: number }[] = [];
  private currentAmbience: AmbienceId = 'morning';
  private time = 0;

  constructor(scene: THREE.Scene, textures: TextureLibrary) {
    this.scene = scene;
    // Cozy warm morning sky backdrop
    scene.background = new THREE.Color(0xf6dfb8);
    scene.fog = new THREE.FogExp2(0xead2b0, 0.085);

    this.setupLighting(scene);
    this.buildArchitecture(textures);
    this.buildMainCounter(textures);
    this.buildBackBarAndShelves(textures);
    this.buildSunBeams();
    this.buildRainDrops();

    scene.add(this.group);
    this.setAmbience('morning');
  }

  private setupLighting(scene: THREE.Scene): void {
    this.hemiLight = new THREE.HemisphereLight(0xfff1d6, 0x9b6438, 1.05);
    scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffdca3, 2.35);
    this.sunLight.position.set(3.8, 3.6, 1.4);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 12;
    const d = 2.6;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    scene.add(this.sunLight);

    this.pendantLight = new THREE.PointLight(0xffcb82, 1.15, 7.5, 1.6);
    this.pendantLight.position.set(-0.3, 2.25, -0.35);
    scene.add(this.pendantLight);

    this.nightFillLight = new THREE.PointLight(0xffb562, 0.25, 6.5, 1.5);
    this.nightFillLight.position.set(0.35, 1.95, 0.55);
    scene.add(this.nightFillLight);

    this.rimLight = new THREE.DirectionalLight(0xdce6f2, 0.42);
    this.rimLight.position.set(-2.5, 1.8, 2.0);
    scene.add(this.rimLight);
  }

  private buildArchitecture(textures: TextureLibrary): void {
    const wallMat = flatMat({ map: textures.plasterWall, roughness: 0.92 });
    const darkWoodMat = flatMat({ map: textures.woodDark, roughness: 0.85 });

    // Back wall
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.6, 0.16), wallMat);
    backWall.position.set(0.1, 1.8, -2.05);
    backWall.receiveShadow = true;
    this.group.add(backWall);

    // Left wall
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.6, 4.8), wallMat);
    leftWall.position.set(-2.45, 1.8, 0.2);
    leftWall.receiveShadow = true;
    this.group.add(leftWall);

    // Floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(7, 6),
      flatMat({ map: textures.woodDark, roughness: 0.9 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.group.add(floor);

    // Decorative timber beams on back wall (just like Option 3 reference!)
    const beamLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.4, 0.16), darkWoodMat);
    beamLeft.position.set(-0.85, 1.7, -1.94);
    this.group.add(beamLeft);

    const beamRight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.4, 0.16), darkWoodMat);
    beamRight.position.set(1.22, 1.7, -1.94);
    this.group.add(beamRight);

    const beamTop = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.18, 0.18), darkWoodMat);
    beamTop.position.set(0.1, 3.05, -1.92);
    this.group.add(beamTop);

    // Diagonal timber braces
    const braceL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 0.12), darkWoodMat);
    braceL.position.set(-0.62, 2.82, -1.93);
    braceL.rotation.z = -Math.PI / 4;
    this.group.add(braceL);

    const braceR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 0.12), darkWoodMat);
    braceR.position.set(0.98, 2.82, -1.93);
    braceR.rotation.z = Math.PI / 4;
    this.group.add(braceR);

    // Right wall with two big warm sunlit mullioned windows!
    const rightWallBottom = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 4.6), wallMat);
    rightWallBottom.position.set(2.15, 0.575, 0.15);
    this.group.add(rightWallBottom);

    const rightWallTop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.7, 4.6), wallMat);
    rightWallTop.position.set(2.15, 3.15, 0.15);
    this.group.add(rightWallTop);

    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.8, 0.34), wallMat);
    rightPillar.position.set(2.15, 1.98, -0.32);
    this.group.add(rightPillar);

    // Build two mullioned window frames with warm glowing sunlight panes
    const buildWindow = (zCenter: number) => {
      const wg = new THREE.Group();
      wg.position.set(2.12, 2.02, zCenter);

      const glowMat = new THREE.MeshBasicMaterial({ color: 0xfff3cf });
      this.windowGlowMats.push(glowMat);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.5), glowMat);
      pane.rotation.y = -Math.PI / 2;
      pane.position.x = 0.05;
      wg.add(pane);

      // Outer frame
      const fTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 1.28), darkWoodMat);
      fTop.position.y = 0.76;
      const fBot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 1.32), darkWoodMat);
      fBot.position.y = -0.76;
      const fLeft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.6, 0.1), darkWoodMat);
      fLeft.position.z = -0.6;
      const fRight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.6, 0.1), darkWoodMat);
      fRight.position.z = 0.6;
      wg.add(fTop, fBot, fLeft, fRight);

      // Mullion grid bars
      for (const offset of [-0.2, 0.2]) {
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.5, 0.04), darkWoodMat);
        vBar.position.z = offset;
        wg.add(vBar);
      }
      for (const offset of [-0.26, 0.24]) {
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 1.2), darkWoodMat);
        hBar.position.y = offset;
        wg.add(hBar);
      }

      this.group.add(wg);
    };

    buildWindow(-1.12);
    buildWindow(0.45);

    // Warm hanging pendant bulb lamp in background
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.85, 5),
      flatMat({ color: 0x352a24 })
    );
    cord.position.set(-0.42, 2.7, -1.45);
    this.group.add(cord);

    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.13, 7),
      flatMat({ color: 0x4c443e, roughness: 0.5, metalness: 0.3 })
    );
    shade.position.set(-0.42, 2.26, -1.45);
    this.group.add(shade);

    this.bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe6a6 });
    const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), this.bulbMat);
    bulb.position.set(-0.42, 2.18, -1.45);
    this.group.add(bulb);

    // Hand-painted wooden-framed chalkboard café menu on back wall!
    const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.88, 0.05), darkWoodMat);
    boardFrame.position.set(-0.42, 1.62, -1.94);
    boardFrame.castShadow = true;
    this.group.add(boardFrame);

    const boardFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 0.79),
      new THREE.MeshStandardMaterial({ map: textures.chalkboardMenu, roughness: 0.9 })
    );
    boardFace.position.set(-0.42, 1.62, -1.91);
    this.group.add(boardFace);
  }

  private buildMainCounter(textures: TextureLibrary): void {
    const woodMat = flatMat({ map: textures.woodCounter, roughness: 0.78 });
    const darkWoodMat = flatMat({ map: textures.woodDark, roughness: 0.88 });

    // Main barista counter slab (y = 0.90 top surface)
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.09, 1.15), woodMat);
    counterTop.position.set(-0.08, 0.855, 0.05);
    counterTop.receiveShadow = true;
    counterTop.castShadow = true;
    this.group.add(counterTop);

    // Front vertical wood paneling under counter
    const counterBody = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.82, 1.02), darkWoodMat);
    counterBody.position.set(-0.08, 0.41, 0.04);
    counterBody.receiveShadow = true;
    this.group.add(counterBody);

    // Decorative vertical slats along front edge
    for (let i = -12; i <= 12; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.8, 0.03), woodMat);
      slat.position.set(i * 0.13, 0.41, 0.56);
      this.group.add(slat);
    }

    // Hanging barista linen towel on front counter rail
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.36, 6), darkWoodMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0.28, 0.79, 0.62);
    this.group.add(rail);

    const towel = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.30, 0.016),
      flatMat({ map: textures.linenTowel, roughness: 0.92 })
    );
    towel.position.set(0.28, 0.65, 0.635);
    towel.rotation.x = -0.05;
    towel.castShadow = true;
    this.group.add(towel);
  }

  private buildBackBarAndShelves(textures: TextureLibrary): void {
    const woodMat = flatMat({ map: textures.woodCounter, roughness: 0.82 });
    const darkWoodMat = flatMat({ map: textures.woodDark, roughness: 0.86 });
    const kraftMat = flatMat({ map: textures.kraftPaper, roughness: 0.9 });
    const creamCupMat = flatMat({ map: textures.ceramicCream, roughness: 0.55 });
    const warmCupMat = flatMat({ map: textures.ceramicWarm, roughness: 0.6 });
    const glassJarMat = new THREE.MeshStandardMaterial({
      color: 0xf4eee0,
      roughness: 0.2,
      metalness: 0.05,
      transparent: true,
      opacity: 0.45,
      flatShading: true,
    });

    // Back cabinet counter
    const backCabinet = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.92, 0.58), darkWoodMat);
    backCabinet.position.set(-0.15, 0.46, -1.68);
    backCabinet.receiveShadow = true;
    this.group.add(backCabinet);

    const backTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 0.64), woodMat);
    backTop.position.set(-0.15, 0.95, -1.66);
    backTop.receiveShadow = true;
    this.group.add(backTop);

    // Small background drip brewer silhouette on back bar
    const brewer = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.34, 0.2),
      flatMat({ map: textures.brushedSteel, roughness: 0.6 })
    );
    brewer.position.set(-0.28, 1.15, -1.64);
    this.group.add(brewer);

    // Wall shelves
    const addShelf = (x: number, y: number, w: number) => {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(w, 0.045, 0.24), darkWoodMat);
      plank.position.set(x, y, -1.84);
      plank.castShadow = true;
      plank.receiveShadow = true;
      this.group.add(plank);

      for (const side of [-1, 1]) {
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.18), darkWoodMat);
        bracket.position.set(x + side * (w * 0.36), y - 0.09, -1.88);
        this.group.add(bracket);
      }
    };

    addShelf(-1.42, 2.38, 1.05);
    addShelf(-1.42, 1.92, 1.05);
    addShelf(0.25, 2.26, 1.25);
    addShelf(0.25, 1.82, 1.25);

    // Populate shelves with cozy kraft coffee bags, jars, cups & plants
    const addKraftBag = (x: number, y: number, z: number, rotY = 0) => {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.07), kraftMat);
      bag.position.set(x, y + 0.09, z);
      bag.rotation.y = rotY;
      bag.castShadow = true;
      this.group.add(bag);

      const label = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.06, 0.074),
        flatMat({ color: 0xf4ead8 })
      );
      label.position.set(x, y + 0.095, z);
      label.rotation.y = rotY;
      this.group.add(label);
    };

    const addJar = (x: number, y: number, z: number) => {
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.13, 7), glassJarMat);
      jar.position.set(x, y + 0.065, z);
      this.group.add(jar);
      const beans = new THREE.Mesh(
        new THREE.CylinderGeometry(0.046, 0.046, 0.07, 7),
        flatMat({ color: 0x5c361e })
      );
      beans.position.set(x, y + 0.04, z);
      this.group.add(beans);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.022, 7), darkWoodMat);
      lid.position.set(x, y + 0.135, z);
      this.group.add(lid);
    };

    const addShelfCup = (x: number, y: number, z: number, warm = false) => {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.04, 0.09, 7),
        warm ? warmCupMat : creamCupMat
      );
      cup.position.set(x, y + 0.045, z);
      this.group.add(cup);
    };

    // Left shelves
    const p1 = createPottedPlant(textures, 1.05, true);
    p1.position.set(-1.78, 2.4, -1.82);
    this.group.add(p1);
    addJar(-1.46, 2.4, -1.82);
    addJar(-1.26, 2.4, -1.82);
    addKraftBag(-1.62, 1.94, -1.82, 0.12);
    addKraftBag(-1.42, 1.94, -1.82, -0.06);
    addShelfCup(-1.14, 1.94, -1.82, false);
    addShelfCup(-1.0, 1.94, -1.82, true);

    // Center-right shelves
    const p2 = createPottedPlant(textures, 1.0, false);
    p2.position.set(-0.08, 2.28, -1.82);
    this.group.add(p2);
    addKraftBag(0.22, 2.28, -1.82, 0.05);
    addKraftBag(0.42, 2.28, -1.82, -0.1);
    const p3 = createPottedPlant(textures, 0.95, true);
    p3.position.set(0.72, 2.28, -1.82);
    this.group.add(p3);

    addJar(-0.18, 1.84, -1.82);
    addJar(0.02, 1.84, -1.82);
    addShelfCup(0.28, 1.84, -1.82, true);
    addShelfCup(0.44, 1.84, -1.82, false);
    addShelfCup(0.62, 1.84, -1.82, false);

    // Floor potted plant near sunlit window
    const floorPlant = createPottedPlant(textures, 2.1, false);
    floorPlant.position.set(1.38, 0.98, -1.52);
    this.group.add(floorPlant);
  }

  private buildSunBeams(): void {
    // Diagonal golden volumetric sunbeams streaming from right windows (Option 3 signature!)
    const beamCanvas = document.createElement('canvas');
    beamCanvas.width = 128;
    beamCanvas.height = 256;
    const ctx = beamCanvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(255, 236, 175, 0.34)');
    grad.addColorStop(0.55, 'rgba(255, 218, 138, 0.14)');
    grad.addColorStop(1, 'rgba(255, 210, 120, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);

    // Soft horizontal vignette so beam edges never look harsh
    ctx.globalCompositeOperation = 'destination-in';
    const hGrad = ctx.createLinearGradient(0, 0, 128, 0);
    hGrad.addColorStop(0, 'rgba(0,0,0,0)');
    hGrad.addColorStop(0.25, 'rgba(0,0,0,1)');
    hGrad.addColorStop(0.75, 'rgba(0,0,0,1)');
    hGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, 128, 256);

    const beamTex = new THREE.CanvasTexture(beamCanvas);
    beamTex.colorSpace = THREE.SRGBColorSpace;

    const configs = [
      { pos: [1.18, 1.88, -0.88], scale: [1.05, 2.5, 1], rotZ: 0.72, rotY: -0.25 },
      { pos: [1.3, 1.82, 0.12], scale: [1.15, 2.6, 1], rotZ: 0.74, rotY: -0.18 },
      { pos: [0.85, 1.72, -0.35], scale: [0.85, 2.2, 1], rotZ: 0.76, rotY: -0.2 },
    ];

    for (const cfg of configs) {
      const mat = new THREE.MeshBasicMaterial({
        map: beamTex,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      mesh.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      mesh.scale.set(cfg.scale[0], cfg.scale[1], cfg.scale[2]);
      mesh.rotation.set(0, cfg.rotY, cfg.rotZ);
      this.group.add(mesh);
      this.sunBeamMeshes.push(mesh);
    }
  }

  private buildRainDrops(): void {
    const dropGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.11, 4);
    const dropMat = new THREE.MeshBasicMaterial({
      color: 0xd9ecff,
      transparent: true,
      opacity: 0.52,
    });
    for (let i = 0; i < 42; i++) {
      const m = new THREE.Mesh(dropGeo, dropMat);
      const zWindow = i % 2 === 0 ? -1.12 + (Math.random() - 0.5) * 1.05 : 0.45 + (Math.random() - 0.5) * 1.05;
      const y = 1.35 + Math.random() * 1.35;
      m.position.set(2.04, y, zWindow);
      m.rotation.x = 0.12;
      this.rainGroup.add(m);
      this.rainDrops.push({ mesh: m, speed: 1.6 + Math.random() * 1.4, baseY: y });
    }
    this.rainGroup.visible = false;
    this.group.add(this.rainGroup);
  }

  public setAmbience(ambience: AmbienceId): void {
    this.currentAmbience = ambience;

    if (ambience === 'morning') {
      this.scene.background = new THREE.Color(0xf6dfb8);
      this.scene.fog = new THREE.FogExp2(0xead2b0, 0.075);
      this.hemiLight.color.setHex(0xfff1d6);
      this.hemiLight.groundColor.setHex(0x9b6438);
      this.hemiLight.intensity = 1.05;
      this.sunLight.color.setHex(0xffdca3);
      this.sunLight.intensity = 2.35;
      this.pendantLight.intensity = 1.1;
      this.nightFillLight.intensity = 0.25;
      this.rimLight.color.setHex(0xdce6f2);
      this.rimLight.intensity = 0.42;
      this.windowGlowMats.forEach((m) => m.color.setHex(0xfff3cf));
      this.bulbMat.color.setHex(0xffe6a6);
      this.sunBeamMeshes.forEach((m) => (m.visible = true));
      this.rainGroup.visible = false;
    } else if (ambience === 'rainy') {
      this.scene.background = new THREE.Color(0x93a8bc);
      this.scene.fog = new THREE.FogExp2(0xaab5be, 0.085);
      this.hemiLight.color.setHex(0xcfe0f0);
      this.hemiLight.groundColor.setHex(0x6e4a30);
      this.hemiLight.intensity = 0.88;
      this.sunLight.color.setHex(0xc8dcf0);
      this.sunLight.intensity = 0.95;
      this.pendantLight.intensity = 2.25;
      this.nightFillLight.intensity = 1.45;
      this.rimLight.color.setHex(0xb8d0e8);
      this.rimLight.intensity = 0.55;
      this.windowGlowMats.forEach((m) => m.color.setHex(0x8fa7bd));
      this.bulbMat.color.setHex(0xffd782);
      this.sunBeamMeshes.forEach((m) => (m.visible = false));
      this.rainGroup.visible = true;
    } else {
      // Cozy Night Café
      this.scene.background = new THREE.Color(0x1b2338);
      this.scene.fog = new THREE.FogExp2(0x282124, 0.09);
      this.hemiLight.color.setHex(0x6b6078);
      this.hemiLight.groundColor.setHex(0x52311b);
      this.hemiLight.intensity = 0.7;
      this.sunLight.color.setHex(0x9cb4df);
      this.sunLight.intensity = 0.35;
      this.pendantLight.intensity = 3.1;
      this.nightFillLight.intensity = 2.65;
      this.rimLight.color.setHex(0xffbe73);
      this.rimLight.intensity = 0.72;
      this.windowGlowMats.forEach((m) => m.color.setHex(0x1e2840));
      this.bulbMat.color.setHex(0xffca66);
      this.sunBeamMeshes.forEach((m) => (m.visible = false));
      this.rainGroup.visible = false;
    }
  }

  public update(dt: number): void {
    this.time += dt;
    if (this.currentAmbience === 'morning') {
      this.sunBeamMeshes.forEach((mesh, idx) => {
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.44 + Math.sin(this.time * 0.55 + idx * 1.4) * 0.08;
      });
    }
    if (this.rainGroup.visible) {
      for (const d of this.rainDrops) {
        d.mesh.position.y -= d.speed * dt;
        if (d.mesh.position.y < 1.28) {
          d.mesh.position.y = 2.72;
        }
      }
    }
  }
}
