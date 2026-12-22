import './style.css';
import * as THREE from 'three';
import { DICT, type GameMode, type RecipeId, type StationId } from './core/i18n';
import {
  computeTotalScore,
  createInitialState,
  createNextOrder,
  getRecipeBaseFlavor,
  RECIPE_STEPS,
  type GameState,
} from './core/GameState';
import {
  MUG_CATALOG,
  PITCHER_CATALOG,
  SLEEVE_CATALOG,
  persistSaveData,
  type AmbienceId,
  type MugStyleId,
  type PitcherStyleId,
  type PolaroidEntry,
  type SleeveStyleId,
} from './core/Storage';
import { CameraRig } from './core/CameraRig';
import { AudioEngine } from './core/AudioEngine';
import { createHandPaintedTextures } from './graphics/HandPaintedTextures';
import { CafeEnvironment } from './graphics/CafeEnvironment';
import { CoffeeEquipment } from './graphics/CoffeeEquipment';
import { BaristaHands } from './graphics/BaristaHands';
import { AtmosphereParticles } from './graphics/SteamParticles';
import { LatteArtSim } from './gameplay/LatteArtSim';
import { KnockStation, type KnockStatus } from './gameplay/stations/KnockStation';
import { GrindStation, type GrindStatus } from './gameplay/stations/GrindStation';
import { TampStation, type TampStatus } from './gameplay/stations/TampStation';
import { ExtractStation, type ExtractStatus } from './gameplay/stations/ExtractStation';
import { SteamStation, type SteamStatus } from './gameplay/stations/SteamStation';
import { IceStation, type IceStatus } from './gameplay/stations/IceStation';
import { PourStation, type PourStatus } from './gameplay/stations/PourStation';
import { ServeStation } from './gameplay/stations/ServeStation';
import { HUD } from './ui/HUD';

class CoffeeBaristaGame {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private cameraRig: CameraRig;
  private audio: AudioEngine;
  private environment: CafeEnvironment;
  private equipment: CoffeeEquipment;
  private hands: BaristaHands;
  private particles: AtmosphereParticles;
  private latteSim: LatteArtSim;

  private knockStation = new KnockStation();
  private grindStation = new GrindStation();
  private tampStation = new TampStation();
  private extractStation = new ExtractStation();
  private steamStation = new SteamStation();
  private iceStation = new IceStation();
  private pourStation = new PourStation();
  private serveStation = new ServeStation();

  private state: GameState = createInitialState();
  private hud: HUD;

  private lastKnock: KnockStatus | undefined;
  private lastGrind: GrindStatus | undefined;
  private lastTamp: TampStatus | undefined;
  private lastExtract: ExtractStatus | undefined;
  private lastSteam: SteamStatus | undefined;
  private lastIce: IceStatus | undefined;
  private lastPour: PourStatus | undefined;
  private polaroidUrl = '';
  private autoAdvanceTimer: number | null = null;

  private clock = new THREE.Clock();
  private raycaster = new THREE.Raycaster();

  constructor() {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    const hudRoot = document.getElementById('hud-root') as HTMLElement;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    this.scene = new THREE.Scene();
    this.cameraRig = new CameraRig(window.innerWidth / window.innerHeight);
    this.audio = new AudioEngine();

    const textures = createHandPaintedTextures();
    this.environment = new CafeEnvironment(this.scene, textures);
    this.equipment = new CoffeeEquipment(this.scene, textures);
    this.hands = new BaristaHands(this.scene, textures);
    this.particles = new AtmosphereParticles();
    this.scene.add(this.particles.group);

    this.latteSim = new LatteArtSim();
    this.hands.hideBoth();

    // Apply persisted ambience, music, and cosmetics right away!
    this.applySavedPreferences();

    this.hud = new HUD(hudRoot, {
      onStartMode: (mode, recipe) => this.startMode(mode, recipe),
      onToggleLang: () => {
        this.state.lang = this.state.lang === 'es' ? 'en' : 'es';
      },
      onToggleMute: () => {
        this.state.muted = !this.state.muted;
        this.audio.setMuted(this.state.muted);
      },
      onToggleMusic: () => {
        this.audio.unlock();
        this.state.save.musicEnabled = !this.state.save.musicEnabled;
        this.audio.setMusicEnabled(this.state.save.musicEnabled);
        persistSaveData(this.state.save);
      },
      onCycleAmbience: (target) => this.setAmbience(target),
      onOpenModal: (modal) => {
        this.state.modal = modal;
      },
      onSelectMug: (id) => this.buyOrEquipMug(id),
      onSelectPitcher: (id) => this.buyOrEquipPitcher(id),
      onSelectSleeve: (id) => this.buyOrEquipSleeve(id),
      onBackToMenu: () => this.goToMenu(),
      onKnockTrigger: () => {
        if (this.autoAdvanceTimer !== null) return;
        this.audio.unlock();
        this.knockStation.triggerKnock(this.equipment, this.cameraRig, this.audio);
      },
      onGrindHold: (down) => {
        if (down && this.autoAdvanceTimer !== null) return;
        this.audio.unlock();
        this.grindStation.setGrinding(down);
      },
      onTampHold: (down) => {
        if (down && this.autoAdvanceTimer !== null) return;
        this.audio.unlock();
        this.tampStation.setPressing(down);
      },
      onExtractAction: () => {
        if (this.autoAdvanceTimer !== null) return;
        this.audio.unlock();
        this.extractStation.triggerPrimaryAction(this.audio, this.cameraRig);
      },
      onSteamHold: (down) => {
        if (down && this.autoAdvanceTimer !== null) return;
        this.audio.unlock();
        this.steamStation.setSteaming(down, this.audio);
      },
      onSteamMoveY: (ny) => {
        this.steamStation.setPointerY(ny);
      },
      onIceAddCube: () => {
        if (this.autoAdvanceTimer !== null) return;
        this.audio.unlock();
        this.iceStation.addIceCube(this.equipment, this.audio);
      },
      onIceHoldMilk: (down) => {
        if (down && this.autoAdvanceTimer !== null) return;
        this.audio.unlock();
        this.iceStation.setPouringMilk(down);
      },
      onPourSetTool: (tool) => {
        this.audio.unlock();
        this.pourStation.setTool(tool);
      },
      onPourResetCup: () => {
        this.audio.unlock();
        this.pourStation.resetCup(this.equipment, this.latteSim);
      },
      onPourPadPointer: (cx, cy, active) => {
        if (active) this.audio.unlock();
        this.pourStation.setDirectCupAim(cx, cy);
        this.pourStation.setPouring(active);
      },
      onPourPadRelease: () => {
        this.pourStation.setPouring(false);
      },
      onAdvanceStation: () => this.advanceStation(),
      onRingBell: () => this.triggerServeBell(),
      onDownloadPhoto: (entry) => this.downloadPolaroid(entry),
      onSharePhoto: (entry) => this.sharePolaroid(entry),
      onNextOrder: () => this.startNextOrder(),
    });

    this.setupInputListeners(canvas);
    this.animate();
  }

  private applySavedPreferences(): void {
    const s = this.state.save;
    this.environment.setAmbience(s.ambience);
    this.audio.setRainAmbience(s.ambience === 'rainy');
    this.audio.setMusicEnabled(s.musicEnabled);
    this.equipment.applyCosmetics(s.equippedMug, s.equippedPitcher);
    this.hands.setSleeveStyle(s.equippedSleeve);
  }

  private setAmbience(target?: AmbienceId): void {
    this.audio.unlock();
    const order: AmbienceId[] = ['morning', 'rainy', 'night'];
    const next = target ?? order[(order.indexOf(this.state.save.ambience) + 1) % order.length];
    this.state.save.ambience = next;
    this.environment.setAmbience(next);
    this.audio.setRainAmbience(next === 'rainy');
    persistSaveData(this.state.save);
  }

  private buyOrEquipMug(id: MugStyleId): void {
    const item = MUG_CATALOG.find((c) => c.id === id);
    if (!item) return;
    if (!this.state.save.unlockedMugs.includes(id)) {
      if (this.state.save.tips < item.cost) return;
      this.state.save.tips -= item.cost;
      this.state.save.unlockedMugs.push(id);
      this.audio.playChime();
    }
    this.state.save.equippedMug = id;
    this.equipment.applyCosmetics(this.state.save.equippedMug, this.state.save.equippedPitcher);
    persistSaveData(this.state.save);
  }

  private buyOrEquipPitcher(id: PitcherStyleId): void {
    const item = PITCHER_CATALOG.find((c) => c.id === id);
    if (!item) return;
    if (!this.state.save.unlockedPitchers.includes(id)) {
      if (this.state.save.tips < item.cost) return;
      this.state.save.tips -= item.cost;
      this.state.save.unlockedPitchers.push(id);
      this.audio.playChime();
    }
    this.state.save.equippedPitcher = id;
    this.equipment.applyCosmetics(this.state.save.equippedMug, this.state.save.equippedPitcher);
    persistSaveData(this.state.save);
  }

  private buyOrEquipSleeve(id: SleeveStyleId): void {
    const item = SLEEVE_CATALOG.find((c) => c.id === id);
    if (!item) return;
    if (!this.state.save.unlockedSleeves.includes(id)) {
      if (this.state.save.tips < item.cost) return;
      this.state.save.tips -= item.cost;
      this.state.save.unlockedSleeves.push(id);
      this.audio.playChime();
    }
    this.state.save.equippedSleeve = id;
    this.hands.setSleeveStyle(id);
    persistSaveData(this.state.save);
  }

  private setupInputListeners(canvas: HTMLCanvasElement): void {
    window.addEventListener('resize', () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.cameraRig.resize(window.innerWidth / window.innerHeight);
    });

    const getNormCoords = (e: PointerEvent | MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      return { nx, ny };
    };

    window.addEventListener('pointermove', (e) => {
      const { nx, ny } = getNormCoords(e);
      this.cameraRig.setPointer(nx, ny);

      if (this.state.station === 'tamp') {
        this.tampStation.setPointerX(nx);
      } else if (this.state.station === 'steam') {
        this.steamStation.setPointerY(ny);
      } else if (this.state.station === 'pour' && e.target === canvas) {
        this.pourStation.updatePointer(nx, ny, this.cameraRig.camera, this.equipment);
      }
    });

    canvas.addEventListener('pointerdown', (e) => {
      if (this.state.modal !== 'none' || this.autoAdvanceTimer !== null) return;
      this.audio.unlock();
      if (e.button === 2) {
        if (this.state.station === 'pour') this.pourStation.cycleTool();
        return;
      }

      const { nx, ny } = getNormCoords(e);
      if (this.state.station === 'knock') {
        this.knockStation.triggerKnock(this.equipment, this.cameraRig, this.audio);
      } else if (this.state.station === 'grind') {
        this.grindStation.setGrinding(true);
      } else if (this.state.station === 'tamp') {
        this.tampStation.setPointerX(nx);
        this.tampStation.setPressing(true);
      } else if (this.state.station === 'extract') {
        this.extractStation.triggerPrimaryAction(this.audio, this.cameraRig);
      } else if (this.state.station === 'steam') {
        this.steamStation.setPointerY(ny);
        this.steamStation.setSteaming(true, this.audio);
      } else if (this.state.station === 'ice') {
        if ((this.lastIce?.cubesAdded ?? 0) < 5) {
          this.iceStation.addIceCube(this.equipment, this.audio);
        } else {
          this.iceStation.setPouringMilk(true);
        }
      } else if (this.state.station === 'pour') {
        this.pourStation.updatePointer(nx, ny, this.cameraRig.camera, this.equipment);
        this.pourStation.setPouring(true);
      } else if (this.state.station === 'serve' && !this.state.served) {
        this.raycaster.setFromCamera(new THREE.Vector2(nx, -ny), this.cameraRig.camera);
        const hits = this.raycaster.intersectObject(this.equipment.bellGroup, true);
        if (hits.length > 0 || nx > 0.05) {
          this.triggerServeBell();
        }
      }
    });

    const stopHoldActions = () => {
      if (this.state.station === 'grind') this.grindStation.setGrinding(false);
      if (this.state.station === 'tamp') this.tampStation.setPressing(false);
      if (this.state.station === 'steam') this.steamStation.setSteaming(false, this.audio);
      if (this.state.station === 'ice') this.iceStation.setPouringMilk(false);
      if (this.state.station === 'pour') this.pourStation.setPouring(false);
    };

    window.addEventListener('pointerup', stopHoldActions);
    window.addEventListener('pointercancel', stopHoldActions);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => {
      if (e.repeat || this.state.modal !== 'none' || this.autoAdvanceTimer !== null) return;
      if (e.code === 'Space') {
        if (this.state.station === 'menu') return;
        e.preventDefault();
        this.audio.unlock();
        if (this.state.station === 'knock') this.knockStation.triggerKnock(this.equipment, this.cameraRig, this.audio);
        else if (this.state.station === 'grind') this.grindStation.setGrinding(true);
        else if (this.state.station === 'tamp') this.tampStation.setPressing(true);
        else if (this.state.station === 'extract') this.extractStation.triggerPrimaryAction(this.audio, this.cameraRig);
        else if (this.state.station === 'steam') this.steamStation.setSteaming(true, this.audio);
        else if (this.state.station === 'ice') this.iceStation.setPouringMilk(true);
        else if (this.state.station === 'pour') this.pourStation.cycleTool();
        else if (this.state.station === 'serve' && !this.state.served) this.triggerServeBell();
      } else if (e.code === 'Enter') {
        if (this.state.station === 'pour' && this.lastPour?.canFinish) {
          this.advanceStation();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') {
        if (this.state.station === 'grind') this.grindStation.setGrinding(false);
        else if (this.state.station === 'tamp') this.tampStation.setPressing(false);
        else if (this.state.station === 'steam') this.steamStation.setSteaming(false, this.audio);
        else if (this.state.station === 'ice') this.iceStation.setPouringMilk(false);
      }
    });
  }

  private startMode(mode: GameMode, preferredRecipe?: RecipeId): void {
    this.audio.unlock();
    this.audio.playChime();
    this.state.mode = mode;
    this.state.modal = 'none';
    this.state.order = createNextOrder(0, mode, preferredRecipe);
    this.beginNewCup(false);
  }

  private startNextOrder(): void {
    this.audio.unlock();
    this.audio.playChime();
    const keepRecipe = this.state.mode === 'zen' ? this.state.order.recipe : undefined;
    this.state.order = createNextOrder(this.state.order.orderNumber, this.state.mode, keepRecipe);
    const needsKnock = this.state.hasUsedPortafilter && RECIPE_STEPS[this.state.order.recipe].includes('grind');
    this.beginNewCup(needsKnock);
  }

  private beginNewCup(startWithKnock: boolean): void {
    this.state.served = false;
    this.state.lastTipEarned = 0;
    this.state.scores = { grind: 0, tamp: 0, extract: 0, steam: 0, ice: 0, latteArt: 0 };
    this.state.telemetry = {
      doseGrams: 0,
      tampLevelness: 0,
      extractionSeconds: 0,
      milkTempC: 18,
      microfoamQuality: 0,
      iceCubes: 0,
      coldMilkFill: 0,
    };
    this.polaroidUrl = '';
    this.equipment.resetAllTransforms();

    const firstStep = startWithKnock ? 'knock' : RECIPE_STEPS[this.state.order.recipe][0];
    this.setStation(firstStep);
  }

  private goToMenu(): void {
    this.audio.stopAllLoops();
    this.state.served = false;
    this.state.modal = 'none';
    this.equipment.resetAllTransforms();
    this.hands.hideBoth();
    this.setStation('menu');
  }

  private setStation(next: StationId): void {
    this.autoAdvanceTimer = null;
    const prev = this.state.station;
    if (prev === 'knock') this.knockStation.exit(this.equipment);
    else if (prev === 'grind') this.grindStation.exit(this.equipment, this.audio);
    else if (prev === 'tamp') this.tampStation.exit(this.equipment);
    else if (prev === 'extract') this.extractStation.exit(this.equipment, this.audio);
    else if (prev === 'steam') this.steamStation.exit(this.equipment, this.audio);
    else if (prev === 'ice') this.iceStation.exit(this.equipment, this.audio);
    else if (prev === 'pour') this.pourStation.exit(this.equipment, this.audio);

    this.state.station = next;
    this.cameraRig.setStation(next);

    if (next === 'knock') {
      this.knockStation.enter(this.equipment, this.hands);
    } else if (next === 'grind') {
      this.grindStation.enter(this.equipment, this.hands);
    } else if (next === 'tamp') {
      this.tampStation.enter(this.equipment, this.hands);
    } else if (next === 'extract') {
      this.extractStation.enter(this.equipment, this.hands);
    } else if (next === 'steam') {
      this.steamStation.enter(this.equipment, this.hands);
    } else if (next === 'ice') {
      this.iceStation.enter(this.equipment, this.hands);
    } else if (next === 'pour') {
      this.pourStation.enter(
        this.equipment,
        this.hands,
        this.latteSim,
        this.state.telemetry.microfoamQuality || 85,
        this.state.scores.extract || 90,
        getRecipeBaseFlavor(this.state.order.recipe)
      );
    } else if (next === 'serve') {
      if (this.state.order.recipe === 'espresso') {
        // Prepare espresso crema visual for Polaroid too!
        this.latteSim.reset(0.95, 'espresso');
      }
      this.serveStation.enter(this.equipment, this.hands, this.state.order.recipe === 'iced_latte');
    }
  }

  private advanceStation(): void {
    this.audio.unlock();
    const st = this.state.station;
    const steps = RECIPE_STEPS[this.state.order.recipe];

    if (st === 'knock') {
      this.state.hasUsedPortafilter = false;
      this.setStation(steps[0]);
      return;
    }

    if (st === 'grind' && this.lastGrind) {
      this.state.scores.grind = this.lastGrind.score;
      this.state.telemetry.doseGrams = this.lastGrind.grams;
    } else if (st === 'tamp' && this.lastTamp) {
      this.state.scores.tamp = this.lastTamp.score;
      this.state.telemetry.tampLevelness = 1 - Math.abs(this.lastTamp.tiltOffset);
    } else if (st === 'extract' && this.lastExtract) {
      this.state.scores.extract = this.lastExtract.score;
      this.state.telemetry.extractionSeconds = this.lastExtract.brewSeconds;
      this.state.hasUsedPortafilter = true;
    } else if (st === 'steam' && this.lastSteam) {
      this.state.scores.steam = this.lastSteam.score;
      this.state.telemetry.milkTempC = this.lastSteam.tempC;
      this.state.telemetry.microfoamQuality = this.lastSteam.microfoam;
    } else if (st === 'ice' && this.lastIce) {
      this.state.scores.ice = this.lastIce.score;
      this.state.telemetry.iceCubes = this.lastIce.cubesAdded;
      this.state.telemetry.coldMilkFill = this.lastIce.coldMilkFill;
    } else if (st === 'pour') {
      this.state.scores.latteArt = this.latteSim.evaluatePattern(this.state.order.pattern);
    }

    const idx = steps.indexOf(st as Exclude<StationId, 'menu' | 'knock'>);
    if (idx >= 0 && idx + 1 < steps.length) {
      this.setStation(steps[idx + 1]);
    }
  }

  private triggerServeBell(): void {
    if (!this.serveStation.ringBell(this.audio)) return;
    const t = DICT[this.state.lang];
    const total = computeTotalScore(this.state.order.recipe, this.state.scores);
    const hasArt = RECIPE_STEPS[this.state.order.recipe].includes('pour');
    const title = hasArt
      ? `${t.recipeNames[this.state.order.recipe]} · ${t.patternNames[this.state.order.pattern]}`
      : t.recipeNames[this.state.order.recipe];

    const mugSwatch = MUG_CATALOG.find((m) => m.id === this.state.save.equippedMug)?.swatch ?? '#efe6d5';
    this.polaroidUrl = this.latteSim.exportPolaroidDataURL(
      title,
      total,
      mugSwatch,
      this.state.order.recipe === 'iced_latte'
    );

    // Earn tips & persist Polaroid in localStorage Album!
    const tip = Math.max(4, Math.round(total * 0.16));
    this.state.lastTipEarned = tip;
    this.state.save.tips += tip;
    const bestKey = `${this.state.order.recipe}:${this.state.order.pattern}`;
    this.state.save.bestScores[bestKey] = Math.max(this.state.save.bestScores[bestKey] ?? 0, total);
    this.state.save.album.unshift({
      id: `${Date.now()}`,
      drinkTitle: title,
      pattern: this.state.order.pattern,
      score: total,
      dateIso: new Date().toISOString(),
      dataUrl: this.polaroidUrl,
    });
    if (this.state.save.album.length > 18) {
      this.state.save.album.length = 18;
    }
    persistSaveData(this.state.save);

    setTimeout(() => {
      if (this.state.station === 'serve') {
        this.state.served = true;
      }
    }, 520);
  }

  private downloadPolaroid(entry?: PolaroidEntry): void {
    const url = entry?.dataUrl ?? this.polaroidUrl;
    if (!url) return;
    const link = document.createElement('a');
    link.download = `a-coffee-please-${entry?.pattern ?? this.state.order.pattern}.png`;
    link.href = url;
    link.click();
  }

  private async sharePolaroid(entry?: PolaroidEntry): Promise<void> {
    const url = entry?.dataUrl ?? this.polaroidUrl;
    if (!url) return;
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const file = new File([blob], 'a-coffee-please.png', { type: 'image/png' });
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
        await nav.share({
          title: 'A Coffee, Please!',
          text: entry?.drinkTitle ?? DICT[this.state.lang].recipeNames[this.state.order.recipe],
          files: [file],
        });
        return;
      }
    } catch {
      // User cancelled share or browser doesn't support file share — fallback to PNG download
    }
    this.downloadPolaroid(entry);
  }

  private animate = (): void => {
    requestAnimationFrame(this.animate);
    const dt = Math.min(0.05, this.clock.getDelta());

    this.environment.update(dt);
    this.particles.update(dt);
    this.cameraRig.update(dt);
    this.hands.update(dt, this.cameraRig.camera);

    if (this.state.station === 'knock') {
      this.lastKnock = this.knockStation.update(dt, this.equipment, this.hands);
      if (this.lastKnock.done && this.autoAdvanceTimer === null) {
        this.autoAdvanceTimer = 0.25;
      }
    } else if (this.state.station === 'grind') {
      this.lastGrind = this.grindStation.update(dt, this.equipment, this.hands, this.cameraRig, this.audio);
      if (this.lastGrind.canContinue && this.autoAdvanceTimer === null) {
        if (this.lastGrind.inSweetSpot) this.audio.playChime();
        this.autoAdvanceTimer = 0.42;
      }
    } else if (this.state.station === 'tamp') {
      this.lastTamp = this.tampStation.update(dt, this.equipment, this.hands, this.cameraRig, this.audio);
      if (this.lastTamp.completed && this.autoAdvanceTimer === null) {
        this.autoAdvanceTimer = 0.52;
      }
    } else if (this.state.station === 'extract') {
      this.lastExtract = this.extractStation.update(dt, this.equipment, this.hands, this.particles, this.audio);
      if (this.lastExtract.phase === 'done' && this.autoAdvanceTimer === null) {
        this.autoAdvanceTimer = 0.45;
      }
    } else if (this.state.station === 'steam') {
      this.lastSteam = this.steamStation.update(dt, this.equipment, this.hands, this.particles, this.audio);
      if (this.lastSteam.canContinue && this.autoAdvanceTimer === null) {
        this.autoAdvanceTimer = 0.45;
      }
    } else if (this.state.station === 'ice') {
      this.lastIce = this.iceStation.update(dt, this.equipment, this.hands, this.audio);
      if (this.lastIce.canContinue && this.autoAdvanceTimer === null) {
        this.audio.playChime();
        this.autoAdvanceTimer = 0.55;
      }
    } else if (this.state.station === 'pour') {
      this.lastPour = this.pourStation.update(
        dt,
        this.equipment,
        this.hands,
        this.particles,
        this.latteSim,
        this.audio
      );
    } else if (this.state.station === 'serve') {
      this.serveStation.update(dt, this.equipment, this.hands, this.particles);
    }

    if (this.autoAdvanceTimer !== null) {
      this.autoAdvanceTimer -= dt;
      if (this.autoAdvanceTimer <= 0) {
        this.autoAdvanceTimer = null;
        this.advanceStation();
      }
    }

    this.hud.render(this.state, {
      knock: this.lastKnock,
      grind: this.lastGrind,
      tamp: this.lastTamp,
      extract: this.lastExtract,
      steam: this.lastSteam,
      ice: this.lastIce,
      pour: this.lastPour,
      latteSim: this.latteSim,
      polaroidUrl: this.polaroidUrl,
    });

    this.renderer.render(this.scene, this.cameraRig.camera);
  };
}

new CoffeeBaristaGame();
