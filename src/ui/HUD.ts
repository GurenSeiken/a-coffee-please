import { DICT, type GameMode, type LattePatternId, type PourToolId, type RecipeId } from '../core/i18n';
import {
  computeTotalScore,
  getRecipeBaseFlavor,
  RECIPE_STEPS,
  type CustomerProfile,
  type GameState,
} from '../core/GameState';
import {
  MUG_CATALOG,
  PITCHER_CATALOG,
  SLEEVE_CATALOG,
  type AmbienceId,
  type MugStyleId,
  type PitcherStyleId,
  type PolaroidEntry,
  type SleeveStyleId,
} from '../core/Storage';
import type { KnockStatus } from '../gameplay/stations/KnockStation';
import type { GrindStatus } from '../gameplay/stations/GrindStation';
import type { TampStatus } from '../gameplay/stations/TampStation';
import type { ExtractStatus } from '../gameplay/stations/ExtractStation';
import type { SteamStatus } from '../gameplay/stations/SteamStation';
import type { IceStatus } from '../gameplay/stations/IceStation';
import type { PourStatus } from '../gameplay/stations/PourStation';
import type { LatteArtSim } from '../gameplay/LatteArtSim';

export interface HUDCallbacks {
  onStartMode: (mode: GameMode, recipe?: RecipeId) => void;
  onToggleLang: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onCycleAmbience: (target?: AmbienceId) => void;
  onOpenModal: (modal: 'none' | 'shop' | 'album') => void;
  onSelectMug: (id: MugStyleId) => void;
  onSelectPitcher: (id: PitcherStyleId) => void;
  onSelectSleeve: (id: SleeveStyleId) => void;
  onBackToMenu: () => void;
  onKnockTrigger: () => void;
  onGrindHold: (down: boolean) => void;
  onTampHold: (down: boolean) => void;
  onExtractAction: () => void;
  onSteamHold: (down: boolean) => void;
  onSteamMoveY: (ny: number) => void;
  onIceAddCube: () => void;
  onIceHoldMilk: (down: boolean) => void;
  onPourSetTool: (tool: PourToolId) => void;
  onPourResetCup: () => void;
  onPourPadPointer: (cx: number, cy: number, active: boolean) => void;
  onPourPadRelease: () => void;
  onAdvanceStation: () => void;
  onRingBell: () => void;
  onDownloadPhoto: (entry?: PolaroidEntry) => void;
  onSharePhoto: (entry?: PolaroidEntry) => void;
  onNextOrder: () => void;
}

export interface LiveStationData {
  knock?: KnockStatus;
  grind?: GrindStatus;
  tamp?: TampStatus;
  extract?: ExtractStatus;
  steam?: SteamStatus;
  ice?: IceStatus;
  pour?: PourStatus;
  latteSim?: LatteArtSim;
  polaroidUrl?: string;
}

function customerAvatarSvg(customer: CustomerProfile, mood: 'high' | 'mid' | 'low'): string {
  const mouth =
    mood === 'high'
      ? `<path d="M16 28 Q22 34 28 28" fill="none" stroke="#4a2b18" stroke-width="2.2" stroke-linecap="round"/>`
      : mood === 'mid'
        ? `<path d="M17 29 Q22 32 27 29" fill="none" stroke="#4a2b18" stroke-width="2" stroke-linecap="round"/>`
        : `<path d="M18 30 Q22 29 26 30" fill="none" stroke="#4a2b18" stroke-width="2" stroke-linecap="round"/>`;
  const glasses = customer.glasses
    ? `<circle cx="17.5" cy="22" r="3.4" fill="none" stroke="#3d2415" stroke-width="1.4"/><circle cx="26.5" cy="22" r="3.4" fill="none" stroke="#3d2415" stroke-width="1.4"/><line x1="20.9" y1="22" x2="23.1" y2="22" stroke="#3d2415" stroke-width="1.4"/>`
    : '';
  return `<svg viewBox="0 0 44 44" width="44" height="44">
    <rect width="44" height="44" fill="#efe0c6"/>
    <path d="M7 44 C8 34 14 31 22 31 C30 31 36 34 37 44 Z" fill="${customer.shirtColor}"/>
    <circle cx="22" cy="21" r="10.5" fill="${customer.skinColor}"/>
    <path d="M11 20 C11 11 16 8 22 8 C28 8 33 11 33 20 C30 15 26 14 22 14 C18 14 14 15 11 20 Z" fill="${customer.hairColor}"/>
    <circle cx="17.5" cy="22" r="1.4" fill="#3d2415"/>
    <circle cx="26.5" cy="22" r="1.4" fill="#3d2415"/>
    ${glasses}
    ${mouth}
  </svg>`;
}

function patternSvg(recipe: RecipeId, pattern: LattePatternId): string {
  if (recipe === 'iced_latte') {
    return `<svg viewBox="0 0 40 40" fill="#ffffff">
      <rect x="12" y="13" width="8" height="8" rx="1.5" opacity="0.88" transform="rotate(-10 16 17)"/>
      <rect x="20" y="18" width="8" height="8" rx="1.5" opacity="0.88" transform="rotate(14 24 22)"/>
      <rect x="14" y="22" width="7" height="7" rx="1.5" opacity="0.78" transform="rotate(6 17 25)"/>
    </svg>`;
  }
  if (recipe === 'espresso') {
    return `<svg viewBox="0 0 40 40" fill="none" stroke="#f7e2be" stroke-width="2.4">
      <circle cx="20" cy="20" r="10" opacity="0.75"/>
      <circle cx="20" cy="20" r="5" opacity="0.5"/>
    </svg>`;
  }
  if (pattern === 'heart') {
    return `<svg viewBox="0 0 40 40" fill="#fffaf0"><path d="M20 33 C12 26 7 21 7 15 C7 10.5 10.5 8 14.5 8 C17.2 8 19 9.6 20 11.4 C21 9.6 22.8 8 25.5 8 C29.5 8 33 10.5 33 15 C33 21 28 26 20 33 Z"/></svg>`;
  }
  if (pattern === 'tulip') {
    return `<svg viewBox="0 0 40 40" fill="#fffaf0">
      <path d="M11 21 C11 28 29 28 29 21 C26 24 14 24 11 21 Z"/>
      <path d="M13 15 C13 21 27 21 27 15 C24.5 17.5 15.5 17.5 13 15 Z"/>
      <circle cx="20" cy="11.5" r="4.2"/>
      <rect x="19" y="13" width="2" height="19" rx="1"/>
    </svg>`;
  }
  if (pattern === 'swan') {
    return `<svg viewBox="0 0 40 40" fill="#fffaf0">
      <ellipse cx="22" cy="24" rx="9" ry="5.5"/>
      <path d="M16 24 C13 19 14 12 18 11 C20 10.5 21 12 20 13" fill="none" stroke="#fffaf0" stroke-width="3" stroke-linecap="round"/>
    </svg>`;
  }
  if (pattern === 'bear') {
    return `<svg viewBox="0 0 40 40" fill="#fffaf0">
      <circle cx="13" cy="14" r="4"/>
      <circle cx="27" cy="14" r="4"/>
      <circle cx="20" cy="22" r="9"/>
      <circle cx="17" cy="20.5" r="1.2" fill="#4a2b18"/>
      <circle cx="23" cy="20.5" r="1.2" fill="#4a2b18"/>
      <ellipse cx="20" cy="24" rx="2.4" ry="1.8" fill="#4a2b18"/>
    </svg>`;
  }
  if (pattern === 'rosetta') {
    return `<svg viewBox="0 0 40 40" fill="#fffaf0">
      <path d="M20 7 C15 11 11 16 12 20 C15 18 17 17 20 17 C23 17 25 18 28 20 C29 16 25 11 20 7 Z"/>
      <path d="M20 15 C14 19 9 23 10 27 C14 25 17 24 20 24 C23 24 26 25 30 27 C31 23 26 19 20 15 Z"/>
      <path d="M20 23 C15 26 12 29 14 32 C17 30.5 18.5 30 20 30 C21.5 30 23 30.5 26 32 C28 29 25 26 20 23 Z"/>
      <rect x="19" y="10" width="2" height="23" rx="1"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 40 40" fill="none" stroke="#fffaf0" stroke-width="2.6" stroke-linecap="round">
    <path d="M12 24 C14 14 24 12 27 18 C29 23 22 28 17 25 C14 23 16 18 20 19"/>
  </svg>`;
}

function drawGhostGuide(ctx: CanvasRenderingContext2D, pattern: LattePatternId, size: number): void {
  if (pattern === 'free') return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 250, 240, 0.58)';
  ctx.lineWidth = 2.1;
  ctx.setLineDash([5, 5]);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const c = size * 0.5;
  const s = size * 0.36;

  ctx.beginPath();
  if (pattern === 'heart') {
    ctx.moveTo(c, c + s * 0.78);
    ctx.bezierCurveTo(c - s * 1.15, c + s * 0.15, c - s * 0.95, c - s * 0.85, c, c - s * 0.25);
    ctx.bezierCurveTo(c + s * 0.95, c - s * 0.85, c + s * 1.15, c + s * 0.15, c, c + s * 0.78);
  } else if (pattern === 'tulip') {
    ctx.arc(c, c + s * 0.22, s * 0.52, 0.15, Math.PI - 0.15);
    ctx.moveTo(c - s * 0.42, c - s * 0.05);
    ctx.arc(c, c - s * 0.08, s * 0.42, 0.2, Math.PI - 0.2);
    ctx.moveTo(c + s * 0.24, c - s * 0.45);
    ctx.arc(c, c - s * 0.45, s * 0.24, 0, Math.PI * 2);
    ctx.moveTo(c, c - s * 0.45);
    ctx.lineTo(c, c + s * 0.82);
  } else if (pattern === 'swan') {
    ctx.ellipse(c + s * 0.12, c + s * 0.22, s * 0.65, s * 0.36, -0.1, 0, Math.PI * 2);
    ctx.moveTo(c - s * 0.3, c + s * 0.2);
    ctx.bezierCurveTo(c - s * 0.6, c - s * 0.18, c - s * 0.42, c - s * 0.78, c - s * 0.08, c - s * 0.68);
  } else if (pattern === 'bear') {
    ctx.arc(c, c + s * 0.1, s * 0.62, 0, Math.PI * 2);
    ctx.moveTo(c - s * 0.45 + s * 0.24, c - s * 0.46);
    ctx.arc(c - s * 0.45, c - s * 0.46, s * 0.24, 0, Math.PI * 2);
    ctx.moveTo(c + s * 0.45 + s * 0.24, c - s * 0.46);
    ctx.arc(c + s * 0.45, c - s * 0.46, s * 0.24, 0, Math.PI * 2);
  } else if (pattern === 'rosetta') {
    for (let i = -2; i <= 2; i++) {
      const y = c + i * s * 0.28;
      const w = s * (0.72 - Math.abs(i) * 0.12);
      ctx.moveTo(c - w, y + s * 0.1);
      ctx.quadraticCurveTo(c, y - s * 0.18, c + w, y + s * 0.1);
    }
    ctx.moveTo(c, c - s * 0.65);
    ctx.lineTo(c, c + s * 0.78);
  }
  ctx.stroke();
  ctx.restore();
}

export class HUD {
  private root: HTMLElement;
  private cb: HUDCallbacks;
  private lastStructureKey = '';
  private showPourGuide = true;
  private padDrawing = false;

  constructor(root: HTMLElement, callbacks: HUDCallbacks) {
    this.root = root;
    this.cb = callbacks;
  }

  public render(state: GameState, live: LiveStationData): void {
    const t = DICT[state.lang];
    const structureKey = [
      state.lang,
      state.mode,
      state.station,
      state.muted,
      state.save.musicEnabled,
      state.save.ambience,
      state.save.tips,
      state.save.equippedMug,
      state.save.equippedPitcher,
      state.save.equippedSleeve,
      state.save.album.length,
      state.modal,
      state.served,
      state.order.orderNumber,
      state.order.recipe,
      this.showPourGuide,
      live.knock?.done ?? '',
      live.extract?.phase ?? '',
      live.steam?.canContinue ?? '',
      live.ice?.canContinue ?? '',
      live.ice?.cubesAdded ?? '',
      live.tamp?.completed ?? '',
      live.grind?.canContinue ?? '',
      live.pour?.tool ?? '',
      live.pour?.canFinish ?? '',
    ].join('|');

    if (structureKey !== this.lastStructureKey) {
      this.lastStructureKey = structureKey;
      this.buildDOM(state, live);
    }

    this.updateDynamicValues(state, live, t);
  }

  private buildDOM(state: GameState, live: LiveStationData): void {
    const t = DICT[state.lang];

    if (state.station === 'menu') {
      const recipes: RecipeId[] = ['latte', 'cappuccino', 'matcha', 'mocha', 'iced_latte', 'espresso'];
      const ambiences: AmbienceId[] = ['morning', 'rainy', 'night'];
      this.root.innerHTML = `
        <div class="menu-overlay">
          <div class="menu-card">
            <div class="menu-toolbar">
              <div class="segmented">
                ${ambiences
                  .map(
                    (a) =>
                      `<button class="seg-btn ${state.save.ambience === a ? 'active' : ''}" data-ambience="${a}">${t.ambienceLabels[a]}</button>`
                  )
                  .join('')}
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button class="pill-btn" data-action="open-shop">${t.shopBtn} ($${state.save.tips})</button>
                <button class="pill-btn" data-action="open-album">${t.albumBtn} (${state.save.album.length})</button>
                <button class="pill-btn" data-action="lang">${state.lang === 'es' ? 'ES / EN' : 'EN / ES'}</button>
              </div>
            </div>
            <h1 class="menu-title">${t.title}</h1>
            <p class="menu-subtitle">${t.subtitle}</p>
            <div class="mode-grid">
              <button class="mode-btn" data-action="mode-service">
                <h3>${t.modeService}</h3>
                <p>${t.modeServiceDesc}</p>
              </button>
              <button class="mode-btn" data-action="mode-zen">
                <h3>${t.modeZen}</h3>
                <p>${t.modeZenDesc}</p>
              </button>
            </div>
            <div class="zen-recipe-strip">
              <div class="zen-recipe-label">${t.zenPickRecipe}</div>
              <div class="zen-recipe-pills">
                ${recipes
                  .map(
                    (r) =>
                      `<button class="pill-btn" data-zen-recipe="${r}">${t.recipeNames[r]}</button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>
        ${state.modal === 'shop' ? this.buildShopModal(state) : ''}
        ${state.modal === 'album' ? this.buildAlbumModal(state) : ''}
      `;
      this.bindEvents(state);
      return;
    }

    const ticketHeader =
      state.mode === 'service'
        ? `<span>${t.orderTicket} #${state.order.orderNumber}</span><span>${state.order.customer.name}</span>`
        : `<span>${t.zenTicket}</span>`;

    const flavorClass =
      state.order.recipe === 'iced_latte'
        ? 'iced'
        : getRecipeBaseFlavor(state.order.recipe);

    const hasLatteArt = RECIPE_STEPS[state.order.recipe].includes('pour');
    const subText = hasLatteArt ? t.patternNames[state.order.pattern] : t.recipeNames[state.order.recipe];

    const topDownHtml =
      state.station === 'pour' && !state.served
        ? `
          <div class="topdown-widget">
            <div class="topdown-header">
              <span>${t.pourTopViewTitle}</span>
              ${
                state.order.pattern !== 'free'
                  ? `<button class="mini-toggle-btn ${this.showPourGuide ? 'active' : ''}" data-action="toggle-guide">${this.showPourGuide ? t.pourGuideOn : t.pourGuideOff}</button>`
                  : ''
              }
            </div>
            <div class="topdown-cup-shell" id="topdown-cup-shell">
              <canvas id="topdown-cup-canvas" width="200" height="200"></canvas>
            </div>
          </div>
        `
        : '';

    const bottomHtml = this.buildStationBottom(state, live);
    const summaryHtml = state.served ? this.buildSummaryModal(state, live) : '';
    const shopHtml = state.modal === 'shop' ? this.buildShopModal(state) : '';
    const albumHtml = state.modal === 'album' ? this.buildAlbumModal(state) : '';

    this.root.innerHTML = `
      <div class="hud-top">
        <div class="ticket-card">
          <div class="ticket-head">${ticketHeader}</div>
          <div class="ticket-body">
            <div class="pattern-badge ${flavorClass}">${patternSvg(state.order.recipe, state.order.pattern)}</div>
            <div>
              <div class="ticket-drink">${t.recipeNames[state.order.recipe]}</div>
              <div class="ticket-sub">${subText}</div>
              <div class="tips-chip">$${state.save.tips}</div>
            </div>
          </div>
        </div>

        <div class="top-controls">
          <button class="pill-btn" data-action="cycle-ambience">${t.ambienceLabels[state.save.ambience]}</button>
          <button class="pill-btn ${state.save.musicEnabled ? 'active' : ''}" data-action="music">${state.save.musicEnabled ? t.musicOn : t.musicOff}</button>
          <button class="pill-btn" data-action="open-shop">${t.shopBtn}</button>
          <button class="pill-btn" data-action="open-album">${t.albumBtn}</button>
          <button class="pill-btn" data-action="lang">${state.lang.toUpperCase()}</button>
          <button class="pill-btn" data-action="mute">${state.muted ? t.unmute : t.mute}</button>
          <button class="pill-btn" data-action="menu">${t.backToMenu}</button>
        </div>
      </div>

      <div class="hud-bottom">
        ${topDownHtml}
        ${state.served ? '' : bottomHtml}
      </div>
      ${summaryHtml}
      ${shopHtml}
      ${albumHtml}
    `;

    this.bindEvents(state);
  }

  private buildStationBottom(state: GameState, live: LiveStationData): string {
    const t = DICT[state.lang];

    if (state.station === 'knock') {
      const done = live.knock?.done ?? false;
      return `
        <div class="station-panel">
          <div class="station-prompt">${done ? t.knockDone : t.knockPrompt}</div>
          <div class="action-row">
            ${!done ? `<button class="btn-primary" data-action="knock">${t.knockActionBtn}</button>` : `<button class="btn-primary sage" data-action="next">${t.nextStep}</button>`}
          </div>
        </div>
      `;
    }

    if (state.station === 'grind') {
      const canCont = live.grind?.canContinue ?? false;
      return `
        <div class="station-panel">
          <div class="station-prompt">${t.grindPrompt}</div>
          <div class="meter-row">
            <span class="meter-label">${t.grindSweetSpot}</span>
            <div class="meter-track">
              <div class="meter-sweet" style="left: 76%; width: 6%;"></div>
              <div class="meter-fill" id="grind-bar" style="width: 0%"></div>
            </div>
            <span class="meter-value" id="grind-val">0.0 ${t.grindUnit}</span>
          </div>
          <div class="action-row">
            <button class="btn-primary" data-hold="grind">${t.grindHoldBtn}</button>
            ${canCont ? `<button class="btn-primary sage" data-action="next">${t.nextStep}</button>` : ''}
          </div>
        </div>
      `;
    }

    if (state.station === 'tamp') {
      const done = live.tamp?.completed ?? false;
      return `
        <div class="station-panel">
          <div class="station-prompt">${done ? t.tampPerfect : t.tampPrompt}</div>
          <div class="meter-row">
            <span class="meter-label">${t.tampLevel}</span>
            <div class="meter-track">
              <div class="meter-sweet" style="left: 39%; width: 22%;"></div>
              <div class="meter-marker" id="tamp-marker" style="left: 50%"></div>
            </div>
            <span class="meter-value" id="tamp-pct">0%</span>
          </div>
          <div class="action-row">
            ${!done ? `<button class="btn-primary" data-hold="tamp">${t.tampHoldBtn}</button>` : `<button class="btn-primary sage" data-action="next">${t.nextStep}</button>`}
          </div>
        </div>
      `;
    }

    if (state.station === 'extract') {
      const phase = live.extract?.phase ?? 'unlock';
      const btnLabel =
        phase === 'unlock'
          ? t.extractLockBtn
          : phase === 'ready'
            ? t.extractStartBtn
            : phase === 'extracting'
              ? t.extractStopBtn
              : t.nextStep;
      const actionAttr = phase === 'done' ? 'data-action="next"' : 'data-action="extract"';
      const btnClass = phase === 'done' ? 'btn-primary sage' : 'btn-primary';
      return `
        <div class="station-panel">
          <div class="station-prompt">${t.extractPrompt}</div>
          <div class="meter-row">
            <span class="meter-label" id="extract-bar-lbl">0.0 ${t.extractBar}</span>
            <div class="meter-track">
              <div class="meter-sweet" style="left: 63%; width: 16%;"></div>
              <div class="meter-fill" id="extract-bar" style="width: 0%"></div>
            </div>
            <span class="meter-value" id="extract-val">0.0 s</span>
          </div>
          <div class="action-row">
            <button class="${btnClass}" ${actionAttr}>${btnLabel}</button>
          </div>
        </div>
      `;
    }

    if (state.station === 'steam') {
      const canCont = live.steam?.canContinue ?? false;
      return `
        <div class="station-panel">
          <div class="station-prompt">${t.steamPrompt}</div>
          <div class="meter-row">
            <span class="meter-label">${t.steamFoam}</span>
            <div class="meter-track">
              <div class="meter-sweet" style="left: 30%; width: 38%;"></div>
              <div class="meter-marker" id="steam-depth-marker" style="left: 50%"></div>
            </div>
            <span class="zone-chip vortex" id="steam-zone-chip">${t.steamZoneVortex}</span>
          </div>
          <div class="meter-row">
            <span class="meter-label">${t.steamTemp}</span>
            <div class="meter-track">
              <div class="meter-sweet" style="left: 69%; width: 14%;"></div>
              <div class="meter-fill" id="steam-temp-bar" style="width: 0%"></div>
            </div>
            <span class="meter-value" id="steam-temp-val">18 °C</span>
          </div>
          <div class="action-row">
            <button class="btn-primary" data-hold="steam">${t.steamHoldBtn}</button>
            ${canCont ? `<button class="btn-primary sage" data-action="next">${t.nextStep}</button>` : ''}
          </div>
        </div>
      `;
    }

    if (state.station === 'ice') {
      const cubes = live.ice?.cubesAdded ?? 0;
      const target = live.ice?.targetCubes ?? 5;
      const canCont = live.ice?.canContinue ?? false;
      return `
        <div class="station-panel">
          <div class="station-prompt">${t.icePrompt}</div>
          <div class="meter-row">
            <span class="meter-label">${t.iceCubesLabel}</span>
            <div class="meter-track">
              <div class="meter-fill good" style="width: ${Math.min(100, (cubes / 6) * 100)}%"></div>
            </div>
            <span class="meter-value">${cubes} / ${target}</span>
          </div>
          <div class="meter-row">
            <span class="meter-label">${t.iceMilkLabel}</span>
            <div class="meter-track">
              <div class="meter-sweet" style="left: 78%; width: 20%;"></div>
              <div class="meter-fill" id="ice-milk-bar" style="width: 0%"></div>
            </div>
            <span class="meter-value" id="ice-milk-val">0%</span>
          </div>
          <div class="action-row">
            <button class="btn-secondary" data-action="ice-cube">${t.iceAddCubeBtn}</button>
            <button class="btn-primary" data-hold="ice-milk">${t.icePourMilkBtn}</button>
            ${canCont ? `<button class="btn-primary sage" data-action="next">${t.nextStep}</button>` : ''}
          </div>
        </div>
      `;
    }

    if (state.station === 'pour') {
      const tool = live.pour?.tool ?? 'foam';
      const canFinish = live.pour?.canFinish ?? false;
      const tools: PourToolId[] = ['foam', 'blend', 'etch', 'cocoa'];
      return `
        <div class="station-panel">
          <div class="station-prompt">${t.pourPrompt}</div>
          <div class="station-tip">${t.tips[state.order.pattern]}</div>
          <div class="meter-row">
            <span class="meter-label">${t.pourMilkLeft}</span>
            <div class="meter-track">
              <div class="meter-fill" id="pour-milk-bar" style="width: 100%"></div>
            </div>
            <span class="meter-value" id="pour-milk-val">100%</span>
          </div>
          <div class="action-row">
            <div class="segmented">
              ${tools
                .map(
                  (tl) =>
                    `<button class="seg-btn ${tool === tl ? 'active' : ''}" data-tool="${tl}">${t.pourTools[tl]}</button>`
                )
                .join('')}
            </div>
            <button class="btn-secondary" data-action="pour-reset">${t.pourUndoReset}</button>
            ${canFinish ? `<button class="btn-primary sage" data-action="next">${t.pourFinishBtn}</button>` : ''}
          </div>
        </div>
      `;
    }

    return `
      <div class="station-panel">
        <div class="station-prompt">${t.servePrompt}</div>
        <div class="action-row">
          <button class="btn-primary" data-action="bell">${t.serveRingBell}</button>
        </div>
      </div>
    `;
  }

  private buildSummaryModal(state: GameState, live: LiveStationData): string {
    const t = DICT[state.lang];
    const total = computeTotalScore(state.order.recipe, state.scores);
    const mood: 'high' | 'mid' | 'low' = total >= 82 ? 'high' : total >= 60 ? 'mid' : 'low';
    const quotes = t.customerQuotes[mood];
    const quote = quotes[state.order.orderNumber % quotes.length];
    const rating =
      total >= 90
        ? t.ratingMaster
        : total >= 76
          ? t.ratingGreat
          : total >= 60
            ? t.ratingCozy
            : t.ratingPractice;

    const steps = RECIPE_STEPS[state.order.recipe];
    const rows: [string, number][] = [];
    if (steps.includes('grind')) rows.push([t.scoreGrind, state.scores.grind]);
    if (steps.includes('tamp')) rows.push([t.scoreTamp, state.scores.tamp]);
    if (steps.includes('extract')) rows.push([t.scoreExtract, state.scores.extract]);
    if (steps.includes('steam')) rows.push([t.scoreSteam, state.scores.steam]);
    if (steps.includes('ice')) rows.push([t.scoreIce, state.scores.ice]);
    if (steps.includes('pour')) rows.push([t.scoreLatteArt, state.scores.latteArt]);

    return `
      <div class="summary-overlay">
        <div class="summary-card">
          <img class="polaroid-preview" src="${live.polaroidUrl ?? ''}" alt="Polaroid" />
          <div class="summary-right">
            <div class="customer-banner">
              <div class="customer-avatar">${customerAvatarSvg(state.order.customer, mood)}</div>
              <div style="text-align:left;">
                <div class="customer-name">${state.order.customer.name}</div>
                <div class="customer-quote">"${quote}"</div>
              </div>
            </div>
            <h2>${t.serveSummaryTitle}</h2>
            <div class="summary-rating">${rating}</div>
            <div class="score-list">
              ${rows
                .map(
                  ([label, val]) => `
                <div class="score-row">
                  <span>${label}</span>
                  <div class="score-bar"><div style="width: ${val}%"></div></div>
                  <span>${val}</span>
                </div>`
                )
                .join('')}
            </div>
            <div class="total-banner">
              <span>${t.scoreTotal}: ${total} / 100</span>
              <span class="tip-earned-pill">${t.tipsEarned} +$${state.lastTipEarned}</span>
            </div>
            <div class="action-row" style="justify-content: flex-start;">
              <button class="btn-secondary" data-action="download">${t.serveDownloadPhoto}</button>
              <button class="btn-secondary" data-action="share">${t.serveSharePhoto}</button>
              <button class="btn-primary sage" data-action="next-order">
                ${state.mode === 'service' ? t.serveNextOrder : t.serveNewZen}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private buildShopModal(state: GameState): string {
    const t = DICT[state.lang];
    const renderItems = <T extends string>(
      items: { id: T; cost: number; swatch: string }[],
      unlocked: T[],
      equipped: T,
      names: Record<T, string>,
      attr: string
    ) =>
      items
        .map((item) => {
          const isUnlocked = unlocked.includes(item.id);
          const isEquipped = equipped === item.id;
          const canAfford = state.save.tips >= item.cost;
          const label = isEquipped
            ? t.shopEquipped
            : isUnlocked
              ? t.shopEquip
              : `${t.shopBuy} ($${item.cost})`;
          return `
            <div class="shop-item ${isEquipped ? 'equipped' : ''}">
              <div class="swatch-dot" style="background:${item.swatch};"></div>
              <div class="shop-item-name">${names[item.id]}</div>
              <button class="btn-secondary" ${attr}="${item.id}" ${!isUnlocked && !canAfford ? 'disabled' : ''}>${label}</button>
            </div>
          `;
        })
        .join('');

    return `
      <div class="summary-overlay">
        <div class="drawer-card">
          <div class="drawer-header">
            <h2>${t.shopTitle}</h2>
            <div style="display:flex;align-items:center;gap:10px;">
              <span class="tip-earned-pill">${t.shopBalance}: $${state.save.tips}</span>
              <button class="pill-btn" data-action="close-modal">${t.shopClose}</button>
            </div>
          </div>

          <div class="shop-section">
            <h3>${t.shopSectionMugs}</h3>
            <div class="shop-grid">${renderItems(MUG_CATALOG, state.save.unlockedMugs, state.save.equippedMug, t.mugNames, 'data-mug')}</div>
          </div>
          <div class="shop-section">
            <h3>${t.shopSectionPitchers}</h3>
            <div class="shop-grid">${renderItems(PITCHER_CATALOG, state.save.unlockedPitchers, state.save.equippedPitcher, t.pitcherNames, 'data-pitcher')}</div>
          </div>
          <div class="shop-section">
            <h3>${t.shopSectionSleeves}</h3>
            <div class="shop-grid">${renderItems(SLEEVE_CATALOG, state.save.unlockedSleeves, state.save.equippedSleeve, t.sleeveNames, 'data-sleeve')}</div>
          </div>
        </div>
      </div>
    `;
  }

  private buildAlbumModal(state: GameState): string {
    const t = DICT[state.lang];
    const items = state.save.album;
    return `
      <div class="summary-overlay">
        <div class="drawer-card">
          <div class="drawer-header">
            <h2>${t.albumTitle} (${items.length})</h2>
            <button class="pill-btn" data-action="close-modal">${t.albumClose}</button>
          </div>
          ${
            items.length === 0
              ? `<div class="album-empty">${t.albumEmpty}</div>`
              : `<div class="album-grid">
                  ${items
                    .map(
                      (entry, idx) => `
                    <div class="album-item">
                      <img src="${entry.dataUrl}" alt="${entry.drinkTitle}" />
                      <div class="action-row">
                        <button class="btn-secondary" data-album-dl="${idx}">${t.serveDownloadPhoto}</button>
                        <button class="btn-secondary" data-album-share="${idx}">${t.serveSharePhoto}</button>
                      </div>
                    </div>`
                    )
                    .join('')}
                </div>`
          }
        </div>
      </div>
    `;
  }

  private updateDynamicValues(state: GameState, live: LiveStationData, t: (typeof DICT)['es']): void {
    if (state.station === 'grind' && live.grind) {
      const bar = this.root.querySelector<HTMLElement>('#grind-bar');
      const val = this.root.querySelector<HTMLElement>('#grind-val');
      if (bar) {
        bar.style.width = `${Math.min(100, (live.grind.grams / 23) * 100)}%`;
        bar.className = `meter-fill ${live.grind.inSweetSpot ? 'good' : ''}`;
      }
      if (val) val.textContent = `${live.grind.grams.toFixed(1)} ${t.grindUnit}`;
    }

    if (state.station === 'tamp' && live.tamp) {
      const marker = this.root.querySelector<HTMLElement>('#tamp-marker');
      const pct = this.root.querySelector<HTMLElement>('#tamp-pct');
      if (marker) marker.style.left = `${50 + live.tamp.tiltOffset * 42}%`;
      if (pct) pct.textContent = `${Math.round(live.tamp.pressure * 100)}%`;
    }

    if (state.station === 'extract' && live.extract) {
      const bar = this.root.querySelector<HTMLElement>('#extract-bar');
      const val = this.root.querySelector<HTMLElement>('#extract-val');
      const barLbl = this.root.querySelector<HTMLElement>('#extract-bar-lbl');
      if (bar) {
        bar.style.width = `${Math.min(100, (live.extract.brewSeconds / 38) * 100)}%`;
        bar.className = `meter-fill ${live.extract.inSweetSpot ? 'good' : live.extract.brewSeconds > 31 ? 'hot' : ''}`;
      }
      if (val) val.textContent = `${live.extract.brewSeconds.toFixed(1)} s`;
      if (barLbl) barLbl.textContent = `${live.extract.pressureBar.toFixed(1)} ${t.extractBar}`;
    }

    if (state.station === 'steam' && live.steam) {
      const marker = this.root.querySelector<HTMLElement>('#steam-depth-marker');
      const chip = this.root.querySelector<HTMLElement>('#steam-zone-chip');
      const tBar = this.root.querySelector<HTMLElement>('#steam-temp-bar');
      const tVal = this.root.querySelector<HTMLElement>('#steam-temp-val');
      if (marker) marker.style.left = `${live.steam.depthNorm * 100}%`;
      if (chip) {
        chip.textContent =
          live.steam.zone === 'vortex'
            ? t.steamZoneVortex
            : live.steam.zone === 'too_high'
              ? t.steamZoneTooHigh
              : t.steamZoneTooDeep;
        chip.className = `zone-chip ${live.steam.zone === 'vortex' ? 'vortex' : 'warn'}`;
      }
      if (tBar) {
        const pct = Math.min(100, Math.max(0, ((live.steam.tempC - 18) / (76 - 18)) * 100));
        tBar.style.width = `${pct}%`;
        tBar.className = `meter-fill ${live.steam.inTempSweetSpot ? 'good' : live.steam.tempC > 67 ? 'hot' : ''}`;
      }
      if (tVal) tVal.textContent = `${Math.round(live.steam.tempC)} °C`;
    }

    if (state.station === 'ice' && live.ice) {
      const bar = this.root.querySelector<HTMLElement>('#ice-milk-bar');
      const val = this.root.querySelector<HTMLElement>('#ice-milk-val');
      const pct = Math.round(live.ice.coldMilkFill * 100);
      if (bar) {
        bar.style.width = `${pct}%`;
        bar.className = `meter-fill ${pct >= 78 ? 'good' : ''}`;
      }
      if (val) val.textContent = `${pct}%`;
    }

    if (state.station === 'pour' && live.pour) {
      const bar = this.root.querySelector<HTMLElement>('#pour-milk-bar');
      const val = this.root.querySelector<HTMLElement>('#pour-milk-val');
      const pct = Math.round(live.pour.milkRemaining * 100);
      if (bar) bar.style.width = `${pct}%`;
      if (val) val.textContent = `${pct}%`;

      const topCanvas = this.root.querySelector<HTMLCanvasElement>('#topdown-cup-canvas');
      if (topCanvas && live.latteSim) {
        const ctx = topCanvas.getContext('2d')!;
        const w = topCanvas.width;
        const h = topCanvas.height;
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(live.latteSim.getCanvas(), 0, 0, w, h);

        if (this.showPourGuide) {
          drawGhostGuide(ctx, state.order.pattern, w);
        }

        const rx = (live.pour.aimX * 0.5 + 0.5) * w;
        const ry = (live.pour.aimY * 0.5 + 0.5) * h;
        const r =
          live.pour.tool === 'etch'
            ? 3.5
            : live.pour.tool === 'cocoa'
              ? 12
              : live.pour.pouring
                ? 7
                : 5;
        ctx.beginPath();
        ctx.arc(rx, ry, r, 0, Math.PI * 2);
        ctx.fillStyle =
          live.pour.tool === 'foam'
            ? 'rgba(255, 252, 245, 0.88)'
            : live.pour.tool === 'etch'
              ? 'rgba(61, 36, 21, 0.9)'
              : live.pour.tool === 'cocoa'
                ? 'rgba(110, 56, 28, 0.35)'
                : 'rgba(200, 123, 53, 0.85)';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#3d2415';
        ctx.stroke();
      }
    }
  }

  private bindEvents(state: GameState): void {
    this.root.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((btn) => {
      btn.onclick = () => {
        const act = btn.dataset.action;
        if (act === 'lang') this.cb.onToggleLang();
        else if (act === 'mute') this.cb.onToggleMute();
        else if (act === 'music') this.cb.onToggleMusic();
        else if (act === 'cycle-ambience') this.cb.onCycleAmbience();
        else if (act === 'open-shop') this.cb.onOpenModal('shop');
        else if (act === 'open-album') this.cb.onOpenModal('album');
        else if (act === 'close-modal') this.cb.onOpenModal('none');
        else if (act === 'menu') this.cb.onBackToMenu();
        else if (act === 'mode-service') this.cb.onStartMode('service');
        else if (act === 'mode-zen') this.cb.onStartMode('zen', 'latte');
        else if (act === 'knock') this.cb.onKnockTrigger();
        else if (act === 'extract') this.cb.onExtractAction();
        else if (act === 'ice-cube') this.cb.onIceAddCube();
        else if (act === 'toggle-guide') this.showPourGuide = !this.showPourGuide;
        else if (act === 'pour-reset') this.cb.onPourResetCup();
        else if (act === 'next') this.cb.onAdvanceStation();
        else if (act === 'bell') this.cb.onRingBell();
        else if (act === 'download') this.cb.onDownloadPhoto();
        else if (act === 'share') this.cb.onSharePhoto();
        else if (act === 'next-order') this.cb.onNextOrder();
      };
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-ambience]').forEach((btn) => {
      btn.onclick = () => this.cb.onCycleAmbience(btn.dataset.ambience as AmbienceId);
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-zen-recipe]').forEach((btn) => {
      btn.onclick = () => this.cb.onStartMode('zen', btn.dataset.zenRecipe as RecipeId);
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-tool]').forEach((btn) => {
      btn.onclick = () => this.cb.onPourSetTool(btn.dataset.tool as PourToolId);
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-mug]').forEach((btn) => {
      btn.onclick = () => this.cb.onSelectMug(btn.dataset.mug as MugStyleId);
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-pitcher]').forEach((btn) => {
      btn.onclick = () => this.cb.onSelectPitcher(btn.dataset.pitcher as PitcherStyleId);
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-sleeve]').forEach((btn) => {
      btn.onclick = () => this.cb.onSelectSleeve(btn.dataset.sleeve as SleeveStyleId);
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-album-dl]').forEach((btn) => {
      btn.onclick = () => {
        const entry = state.save.album[Number(btn.dataset.albumDl)];
        if (entry) this.cb.onDownloadPhoto(entry);
      };
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-album-share]').forEach((btn) => {
      btn.onclick = () => {
        const entry = state.save.album[Number(btn.dataset.albumShare)];
        if (entry) this.cb.onSharePhoto(entry);
      };
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-hold]').forEach((btn) => {
      const kind = btn.dataset.hold;
      const start = (e: PointerEvent) => {
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        btn.classList.add('holding');
        if (kind === 'grind') this.cb.onGrindHold(true);
        else if (kind === 'tamp') this.cb.onTampHold(true);
        else if (kind === 'steam') this.cb.onSteamHold(true);
        else if (kind === 'ice-milk') this.cb.onIceHoldMilk(true);
      };
      const move = (e: PointerEvent) => {
        if (kind === 'steam' && btn.classList.contains('holding')) {
          const ny = (e.clientY / window.innerHeight) * 2 - 1;
          this.cb.onSteamMoveY(ny);
        }
      };
      const end = () => {
        btn.classList.remove('holding');
        if (kind === 'grind') this.cb.onGrindHold(false);
        else if (kind === 'tamp') this.cb.onTampHold(false);
        else if (kind === 'steam') this.cb.onSteamHold(false);
        else if (kind === 'ice-milk') this.cb.onIceHoldMilk(false);
      };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointermove', move);
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointercancel', end);
    });

    const padCanvas = this.root.querySelector<HTMLCanvasElement>('#topdown-cup-canvas');
    if (padCanvas) {
      const toCupCoords = (e: PointerEvent) => {
        const rect = padCanvas.getBoundingClientRect();
        const cx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const cy = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        return { cx, cy };
      };

      padCanvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        padCanvas.setPointerCapture(e.pointerId);
        this.padDrawing = true;
        const { cx, cy } = toCupCoords(e);
        this.cb.onPourPadPointer(cx, cy, true);
      });

      padCanvas.addEventListener('pointermove', (e) => {
        const { cx, cy } = toCupCoords(e);
        this.cb.onPourPadPointer(cx, cy, this.padDrawing);
      });

      const stopPad = () => {
        if (this.padDrawing) {
          this.padDrawing = false;
          this.cb.onPourPadRelease();
        }
      };
      padCanvas.addEventListener('pointerup', stopPad);
      padCanvas.addEventListener('pointercancel', stopPad);
    }
  }
}
