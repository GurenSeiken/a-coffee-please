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

const ICONS = {
  soundOn: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 7.5h3l4-3.5v12l-4-3.5h-3z"/><path d="M13.5 7a4 4 0 0 1 0 6"/><path d="M15.8 4.8a7 7 0 0 1 0 10.4"/></svg>`,
  soundOff: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 7.5h3l4-3.5v12l-4-3.5h-3z"/><path d="M13.5 7.5l4 5m0-5l-4 5"/></svg>`,
  sliders: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="3" y1="6" x2="17" y2="6"/><circle cx="7" cy="6" r="1.8" fill="currentColor"/><line x1="3" y1="14" x2="17" y2="14"/><circle cx="13" cy="14" r="1.8" fill="currentColor"/></svg>`,
  home: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5L10 3.5l7 6"/><path d="M5.5 8.5V16h9V8.5"/></svg>`,
  close: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 5l10 10M15 5L5 15"/></svg>`,
  arrowRight: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 10h11m-4-4l4 4-4 4"/></svg>`,
  sun: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="10" cy="10" r="3.5"/><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4"/></svg>`,
  rain: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12.5h9a3 3 0 0 0 .3-6 4.5 4.5 0 0 0-8.6-1 2.8 2.8 0 0 0-.7 7z"/><path d="M7.5 15l-.8 2M11 15l-.8 2M14.5 15l-.8 2"/></svg>`,
  moon: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 12.2A6 6 0 0 1 7.8 4.5a6 6 0 1 0 7.7 7.7z"/></svg>`,
  reset: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 8a6 6 0 1 1 1.1 5.5"/><path d="M4.5 4.5V8h3.5"/></svg>`,
};

function ambienceIcon(ambience: AmbienceId): string {
  if (ambience === 'rainy') return ICONS.rain;
  if (ambience === 'night') return ICONS.moon;
  return ICONS.sun;
}

function customerAvatarSvg(customer: CustomerProfile, mood: 'high' | 'mid' | 'low'): string {
  const mouth =
    mood === 'high'
      ? `<path d="M16 28 Q22 33 28 28" fill="none" stroke="#3c2415" stroke-width="2" stroke-linecap="round"/>`
      : mood === 'mid'
        ? `<path d="M17 29 Q22 31.5 27 29" fill="none" stroke="#3c2415" stroke-width="1.8" stroke-linecap="round"/>`
        : `<path d="M18 30 Q22 29 26 30" fill="none" stroke="#3c2415" stroke-width="1.8" stroke-linecap="round"/>`;
  const glasses = customer.glasses
    ? `<circle cx="17.5" cy="22" r="3.2" fill="none" stroke="#3c2415" stroke-width="1.3"/><circle cx="26.5" cy="22" r="3.2" fill="none" stroke="#3c2415" stroke-width="1.3"/><line x1="20.7" y1="22" x2="23.3" y2="22" stroke="#3c2415" stroke-width="1.3"/>`
    : '';
  return `<svg viewBox="0 0 44 44" width="44" height="44">
    <rect width="44" height="44" fill="#f3eadc"/>
    <path d="M7 44 C8 34 14 31 22 31 C30 31 36 34 37 44 Z" fill="${customer.shirtColor}"/>
    <circle cx="22" cy="21" r="10.2" fill="${customer.skinColor}"/>
    <path d="M11.5 20 C11.5 11 16 8.5 22 8.5 C28 8.5 32.5 11 32.5 20 C29.5 15 26 14 22 14 C18 14 14.5 15 11.5 20 Z" fill="${customer.hairColor}"/>
    <circle cx="17.5" cy="22" r="1.3" fill="#3c2415"/>
    <circle cx="26.5" cy="22" r="1.3" fill="#3c2415"/>
    ${glasses}
    ${mouth}
  </svg>`;
}

function patternSvg(recipe: RecipeId, pattern: LattePatternId): string {
  if (recipe === 'iced_latte') {
    return `<svg viewBox="0 0 40 40" fill="#ffffff">
      <rect x="12" y="13" width="8" height="8" rx="1.5" opacity="0.9" transform="rotate(-10 16 17)"/>
      <rect x="20" y="18" width="8" height="8" rx="1.5" opacity="0.9" transform="rotate(14 24 22)"/>
      <rect x="14" y="22" width="7" height="7" rx="1.5" opacity="0.8" transform="rotate(6 17 25)"/>
    </svg>`;
  }
  if (recipe === 'espresso') {
    return `<svg viewBox="0 0 40 40" fill="none" stroke="#f7e2be" stroke-width="2.2">
      <circle cx="20" cy="20" r="10" opacity="0.8"/>
      <circle cx="20" cy="20" r="5" opacity="0.5"/>
    </svg>`;
  }
  if (pattern === 'ufo') {
    return `<svg viewBox="0 0 40 40" fill="#fffaf0">
      <path d="M14 15 C14 10 26 10 26 15 Z" opacity="0.92"/>
      <ellipse cx="20" cy="17" rx="12" ry="3.8"/>
      <polygon points="16,21 24,21 29,33 11,33" opacity="0.45"/>
      <circle cx="14" cy="17" r="1.1" fill="#5e3218"/>
      <circle cx="20" cy="17.6" r="1.1" fill="#5e3218"/>
      <circle cx="26" cy="17" r="1.1" fill="#5e3218"/>
    </svg>`;
  }
  if (pattern === 'cat_crown') {
    return `<svg viewBox="0 0 40 40" fill="#fffaf0">
      <polygon points="15,13 16.5,7.5 20,11 23.5,7.5 25,13"/>
      <polygon points="11,21 12.5,12 18,17"/>
      <polygon points="29,21 27.5,12 22,17"/>
      <ellipse cx="20" cy="24" rx="9" ry="7.8"/>
      <circle cx="16.8" cy="23" r="1.2" fill="#4a2b18"/>
      <circle cx="23.2" cy="23" r="1.2" fill="#4a2b18"/>
      <polygon points="19,25.5 21,25.5 20,26.8" fill="#4a2b18"/>
    </svg>`;
  }
  if (pattern === 'octopus') {
    return `<svg viewBox="0 0 40 40" fill="#fffaf0">
      <ellipse cx="20" cy="15.5" rx="7.8" ry="6.8"/>
      <path d="M13 20 C11 25 9 28 11 32" fill="none" stroke="#fffaf0" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M17.5 21 C16.5 26 18 29 16.5 33" fill="none" stroke="#fffaf0" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M22.5 21 C23.5 26 22 29 23.5 33" fill="none" stroke="#fffaf0" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M27 20 C29 25 31 28 29 32" fill="none" stroke="#fffaf0" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="17.5" cy="16" r="1.2" fill="#4a2b18"/>
      <circle cx="22.5" cy="16" r="1.2" fill="#4a2b18"/>
    </svg>`;
  }
  if (pattern === 'cactus') {
    return `<svg viewBox="0 0 40 40" fill="none" stroke="#fffaf0" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round">
      <line x1="20" y1="10" x2="20" y2="32"/>
      <path d="M20 22 H12.5 V15"/>
      <path d="M20 19 H27.5 V12.5"/>
    </svg>`;
  }
  if (pattern === 'ghost') {
    return `<svg viewBox="0 0 40 40" fill="#fffaf0">
      <path d="M11 30 V18 C11 11.5 15 8 20 8 C25 8 29 11.5 29 18 V30 C27.2 28 25.5 28 24 30 C22.5 32 21.5 28 20 28 C18.5 28 17.5 32 16 30 C14.5 28 12.8 28 11 30 Z"/>
      <circle cx="16.8" cy="18.5" r="1.6" fill="#4a2b18"/>
      <circle cx="23.2" cy="18.5" r="1.6" fill="#4a2b18"/>
    </svg>`;
  }
  if (pattern === 'saturn') {
    return `<svg viewBox="0 0 40 40" fill="#fffaf0">
      <circle cx="20" cy="20" r="6.8"/>
      <ellipse cx="20" cy="20" rx="14" ry="4.2" fill="none" stroke="#fffaf0" stroke-width="2.4" transform="rotate(-24 20 20)"/>
      <circle cx="30.5" cy="10.5" r="1.4"/>
    </svg>`;
  }
  if (pattern === 'wizard_hat') {
    return `<svg viewBox="0 0 40 40" fill="#fffaf0">
      <ellipse cx="20" cy="28" rx="13" ry="3.2"/>
      <path d="M12 27 L18.5 10 C20 8 25 9 27 12.5 L22.5 13 L28 27 Z"/>
      <circle cx="11" cy="14" r="1.3"/>
      <circle cx="29.5" cy="19" r="1.1"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 40 40" fill="none" stroke="#fffaf0" stroke-width="2.4" stroke-linecap="round">
    <path d="M12 24 C14 14 24 12 27 18 C29 23 22 28 17 25 C14 23 16 18 20 19"/>
  </svg>`;
}

function drawGhostGuide(ctx: CanvasRenderingContext2D, pattern: LattePatternId, size: number): void {
  if (pattern === 'free') return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 250, 240, 0.62)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const c = size * 0.5;
  const r = size * 0.5; // maps normalized [-1, 1] -> [0, size]
  const px = (nx: number) => c + nx * r;
  const py = (ny: number) => c + ny * r;

  ctx.beginPath();
  if (pattern === 'ufo') {
    // Glass dome
    ctx.ellipse(px(0), py(-0.24), r * 0.27, r * 0.19, 0, Math.PI, 0);
    // Saucer hull
    ctx.moveTo(px(0.64), py(-0.14));
    ctx.ellipse(px(0), py(-0.14), r * 0.64, r * 0.16, 0, 0, Math.PI * 2);
    // Abduction beam rays
    ctx.moveTo(px(-0.2), py(0.03));
    ctx.lineTo(px(-0.46), py(0.66));
    ctx.moveTo(px(0.2), py(0.03));
    ctx.lineTo(px(0.46), py(0.66));
    ctx.moveTo(px(-0.26), py(0.42));
    ctx.lineTo(px(0.26), py(0.42));
  } else if (pattern === 'cat_crown') {
    // Cat head
    ctx.ellipse(px(0), py(0.16), r * 0.43, r * 0.36, 0, 0, Math.PI * 2);
    // Pointy ears
    ctx.moveTo(px(-0.37), py(0.02));
    ctx.lineTo(px(-0.34), py(-0.38));
    ctx.lineTo(px(-0.12), py(-0.17));
    ctx.moveTo(px(0.37), py(0.02));
    ctx.lineTo(px(0.34), py(-0.38));
    ctx.lineTo(px(0.12), py(-0.17));
    // Crown
    ctx.moveTo(px(-0.2), py(-0.3));
    ctx.lineTo(px(-0.22), py(-0.56));
    ctx.lineTo(px(-0.08), py(-0.42));
    ctx.lineTo(px(0), py(-0.6));
    ctx.lineTo(px(0.08), py(-0.42));
    ctx.lineTo(px(0.22), py(-0.56));
    ctx.lineTo(px(0.2), py(-0.3));
    ctx.closePath();
  } else if (pattern === 'octopus') {
    // Dome head
    ctx.ellipse(px(0), py(-0.26), r * 0.37, r * 0.3, 0, 0, Math.PI * 2);
    // Four curly tentacles
    const roots = [-0.28, -0.1, 0.1, 0.28];
    roots.forEach((rx, idx) => {
      const dir = idx < 2 ? -1 : 1;
      ctx.moveTo(px(rx), py(0.02));
      ctx.bezierCurveTo(
        px(rx + dir * 0.14),
        py(0.24),
        px(rx - dir * 0.08),
        py(0.46),
        px(rx + dir * 0.2),
        py(0.64)
      );
    });
  } else if (pattern === 'cactus') {
    // Trunk
    ctx.roundRect(px(-0.14), py(-0.62), r * 0.28, r * 1.24, r * 0.14);
    // Left raised arm
    ctx.moveTo(px(-0.14), py(0.08));
    ctx.lineTo(px(-0.42), py(0.08));
    ctx.lineTo(px(-0.42), py(-0.28));
    // Right raised arm
    ctx.moveTo(px(0.14), py(-0.04));
    ctx.lineTo(px(0.42), py(-0.04));
    ctx.lineTo(px(0.42), py(-0.4));
  } else if (pattern === 'ghost') {
    // Wavy ghost outline
    ctx.moveTo(px(-0.42), py(0.46));
    ctx.lineTo(px(-0.42), py(-0.12));
    ctx.arc(px(0), py(-0.12), r * 0.42, Math.PI, 0, false);
    ctx.lineTo(px(0.42), py(0.46));
    ctx.quadraticCurveTo(px(0.28), py(0.32), px(0.14), py(0.48));
    ctx.quadraticCurveTo(px(0), py(0.32), px(-0.14), py(0.48));
    ctx.quadraticCurveTo(px(-0.28), py(0.32), px(-0.42), py(0.46));
    // Eyes
    ctx.moveTo(px(-0.1), py(-0.1));
    ctx.arc(px(-0.15), py(-0.1), r * 0.05, 0, Math.PI * 2);
    ctx.moveTo(px(0.2), py(-0.1));
    ctx.arc(px(0.15), py(-0.1), r * 0.05, 0, Math.PI * 2);
  } else if (pattern === 'saturn') {
    // Central planet
    ctx.arc(px(0), py(0), r * 0.34, 0, Math.PI * 2);
    // Tilted ring
    ctx.moveTo(px(0.71), py(-0.3));
    ctx.ellipse(px(0), py(0), r * 0.78, r * 0.21, -0.42, 0, Math.PI * 2);
  } else if (pattern === 'wizard_hat') {
    // Brim
    ctx.ellipse(px(0), py(0.36), r * 0.68, r * 0.14, 0, 0, Math.PI * 2);
    // Crooked cone
    ctx.moveTo(px(-0.38), py(0.34));
    ctx.quadraticCurveTo(px(-0.12), py(-0.34), px(0.28), py(-0.62));
    ctx.quadraticCurveTo(px(0.14), py(-0.18), px(0.38), py(0.34));
  }
  ctx.stroke();
  ctx.restore();
}

export class HUD {
  private root: HTMLElement;
  private cb: HUDCallbacks;
  private lastStructureKey = '';
  private showPourGuide = true;
  private settingsOpen = false;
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
      state.order.pattern,
      this.showPourGuide,
      this.settingsOpen,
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
      this.root.innerHTML = `
        <div class="menu-overlay">
          <div class="menu-sheet">
            <header class="menu-head">
              <h1 class="menu-title">${t.title}</h1>
              <p class="menu-subtitle">${t.subtitle}</p>
            </header>

            <div class="mode-stack">
              <button class="mode-option primary" data-action="mode-service">
                <div class="mode-copy">
                  <span class="mode-name">${t.modeService}</span>
                  <span class="mode-desc">${t.modeServiceDesc}</span>
                </div>
                <span class="mode-arrow" aria-hidden="true">${ICONS.arrowRight}</span>
              </button>

              <button class="mode-option" data-action="mode-zen">
                <div class="mode-copy">
                  <span class="mode-name">${t.modeZen}</span>
                  <span class="mode-desc">${t.modeZenDesc}</span>
                </div>
                <span class="mode-arrow" aria-hidden="true">${ICONS.arrowRight}</span>
              </button>
            </div>

            <div class="zen-recipes">
              <span class="zen-recipes-label">${t.zenPickRecipe}</span>
              <div class="chip-row">
                ${recipes
                  .map((r) => `<button class="quiet-chip" data-zen-recipe="${r}">${t.recipeNames[r]}</button>`)
                  .join('')}
              </div>
            </div>

            <footer class="menu-footer">
              <button class="ghost-btn" data-action="cycle-ambience">
                <span class="btn-ico" aria-hidden="true">${ambienceIcon(state.save.ambience)}</span>
                <span>${t.ambienceLabels[state.save.ambience]}</span>
              </button>
              <button class="ghost-btn" data-action="open-shop">${t.shopBtn} · $${state.save.tips}</button>
              <button class="ghost-btn" data-action="open-album">${t.albumBtn}${state.save.album.length > 0 ? ` · ${state.save.album.length}` : ''}</button>
              <button class="ghost-btn" data-action="lang">${state.lang.toUpperCase()}</button>
            </footer>
          </div>
        </div>
        ${state.modal === 'shop' ? this.buildShopModal(state) : ''}
        ${state.modal === 'album' ? this.buildAlbumModal(state) : ''}
      `;
      this.bindEvents(state);
      return;
    }

    const flavorClass =
      state.order.recipe === 'iced_latte' ? 'iced' : getRecipeBaseFlavor(state.order.recipe);
    const hasLatteArt = RECIPE_STEPS[state.order.recipe].includes('pour');
    const patternTitle = hasLatteArt ? t.patternNames[state.order.pattern] : t.recipeNames[state.order.recipe];
    const orderMeta =
      state.mode === 'service'
        ? `${t.orderTicket} ${state.order.orderNumber} · ${state.order.customer.name} · $${state.save.tips}`
        : `${t.zenTicket} · $${state.save.tips}`;

    const firstStep = RECIPE_STEPS[state.order.recipe][0];
    const showStoryQuote =
      state.mode === 'service' &&
      state.order.pattern !== 'free' &&
      !state.served &&
      (state.station === firstStep || state.station === 'pour');

    const storyQuoteHtml =
      showStoryQuote && state.order.pattern !== 'free'
        ? `<div class="story-quote">${t.storyRequests[state.order.pattern]}</div>`
        : '';

    const ambiences: AmbienceId[] = ['morning', 'rainy', 'night'];
    const settingsPopoverHtml = this.settingsOpen
      ? `
        <div class="settings-popover" role="dialog" aria-label="${t.settingsBtn}">
          <div class="popover-section">
            <span class="popover-label">${t.ambienceLabel}</span>
            <div class="segmented compact">
              ${ambiences
                .map(
                  (a) =>
                    `<button class="seg-btn ${state.save.ambience === a ? 'active' : ''}" data-ambience="${a}">${t.ambienceLabels[a]}</button>`
                )
                .join('')}
            </div>
          </div>
          <div class="popover-links">
            <button class="popover-row" data-action="music">
              <span>${t.musicOn}</span>
              <span class="status-dot ${state.save.musicEnabled ? 'on' : ''}"></span>
            </button>
            <button class="popover-row" data-action="open-shop">
              <span>${t.shopBtn}</span>
              <span class="popover-meta">$${state.save.tips}</span>
            </button>
            <button class="popover-row" data-action="open-album">
              <span>${t.albumBtn}</span>
              <span class="popover-meta">${state.save.album.length}</span>
            </button>
            <button class="popover-row" data-action="lang">
              <span>${state.lang === 'es' ? 'Idioma' : 'Language'}</span>
              <span class="popover-meta">${state.lang.toUpperCase()}</span>
            </button>
          </div>
        </div>
      `
      : '';

    const topDownHtml =
      state.station === 'pour' && !state.served
        ? `
          <div class="topdown-pad">
            <div class="topdown-bar">
              <span class="topdown-title">${state.order.pattern !== 'free' ? patternTitle : t.pourTopViewTitle}</span>
              ${
                state.order.pattern !== 'free'
                  ? `<button class="guide-toggle ${this.showPourGuide ? 'active' : ''}" data-action="toggle-guide">${this.showPourGuide ? t.pourGuideOn : t.pourGuideOff}</button>`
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
        <div class="order-stack">
          <div class="order-pill">
            <div class="pattern-badge ${flavorClass}">${patternSvg(state.order.recipe, state.order.pattern)}</div>
            <div class="order-info">
              <div class="order-title">
                <span>${t.recipeNames[state.order.recipe]}</span>
                ${hasLatteArt ? `<span class="order-dot">·</span><span class="order-pattern">${patternTitle}</span>` : ''}
              </div>
              <div class="order-meta">${orderMeta}</div>
            </div>
          </div>
          ${storyQuoteHtml}
        </div>

        <div class="top-actions">
          <button class="icon-btn" data-action="mute" aria-label="${state.muted ? t.unmute : t.mute}" title="${state.muted ? t.unmute : t.mute}">
            ${state.muted ? ICONS.soundOff : ICONS.soundOn}
          </button>
          <button class="icon-btn ${this.settingsOpen ? 'active' : ''}" data-action="toggle-settings" aria-label="${t.settingsBtn}" title="${t.settingsBtn}">
            ${ICONS.sliders}
          </button>
          <button class="icon-btn" data-action="menu" aria-label="${t.backToMenu}" title="${t.backToMenu}">
            ${ICONS.home}
          </button>
          ${settingsPopoverHtml}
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
        <div class="station-dock">
          <div class="station-prompt">${done ? t.knockDone : t.knockPrompt}</div>
          ${!done ? `<div class="action-row"><button class="btn-primary" data-action="knock">${t.knockActionBtn}</button></div>` : ''}
        </div>
      `;
    }

    if (state.station === 'grind') {
      const done = live.grind?.canContinue ?? false;
      return `
        <div class="station-dock">
          <div class="station-prompt">${t.grindPrompt}</div>
          <div class="meter-row">
            <span class="meter-label">${t.grindSweetSpot}</span>
            <div class="meter-track">
              <div class="meter-sweet" style="left: 76%; width: 6%;"></div>
              <div class="meter-fill" id="grind-bar" style="width: 0%"></div>
            </div>
            <span class="meter-value" id="grind-val">0.0 ${t.grindUnit}</span>
          </div>
          ${!done ? `<div class="action-row"><button class="btn-primary" data-hold="grind">${t.grindHoldBtn}</button></div>` : ''}
        </div>
      `;
    }

    if (state.station === 'tamp') {
      const done = live.tamp?.completed ?? false;
      return `
        <div class="station-dock">
          <div class="station-prompt">${done ? t.tampPerfect : t.tampPrompt}</div>
          <div class="meter-row">
            <span class="meter-label">${t.tampLevel}</span>
            <div class="meter-track">
              <div class="meter-sweet" style="left: 39%; width: 22%;"></div>
              <div class="meter-marker" id="tamp-marker" style="left: 50%"></div>
            </div>
            <span class="meter-value" id="tamp-pct">0%</span>
          </div>
          ${!done ? `<div class="action-row"><button class="btn-primary" data-hold="tamp">${t.tampHoldBtn}</button></div>` : ''}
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
            : t.extractStopBtn;
      return `
        <div class="station-dock">
          <div class="station-prompt">${t.extractPrompt}</div>
          <div class="meter-row">
            <span class="meter-label" id="extract-bar-lbl">0.0 ${t.extractBar}</span>
            <div class="meter-track">
              <div class="meter-sweet" style="left: 63%; width: 16%;"></div>
              <div class="meter-fill" id="extract-bar" style="width: 0%"></div>
            </div>
            <span class="meter-value" id="extract-val">0.0 s</span>
          </div>
          ${phase !== 'done' ? `<div class="action-row"><button class="btn-primary" data-action="extract">${btnLabel}</button></div>` : ''}
        </div>
      `;
    }

    if (state.station === 'steam') {
      const done = live.steam?.canContinue ?? false;
      return `
        <div class="station-dock">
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
          ${!done ? `<div class="action-row"><button class="btn-primary" data-hold="steam">${t.steamHoldBtn}</button></div>` : ''}
        </div>
      `;
    }

    if (state.station === 'ice') {
      const cubes = live.ice?.cubesAdded ?? 0;
      const target = live.ice?.targetCubes ?? 5;
      const done = live.ice?.canContinue ?? false;
      return `
        <div class="station-dock">
          <div class="station-prompt">${t.icePrompt}</div>
          <div class="meter-row">
            <span class="meter-label">${t.iceCubesLabel}</span>
            <div class="meter-track">
              <div class="meter-fill good" style="width: ${Math.min(100, (cubes / 6) * 100)}%"></div>
            </div>
            <span class="meter-value">${cubes}/${target}</span>
          </div>
          <div class="meter-row">
            <span class="meter-label">${t.iceMilkLabel}</span>
            <div class="meter-track">
              <div class="meter-sweet" style="left: 78%; width: 20%;"></div>
              <div class="meter-fill" id="ice-milk-bar" style="width: 0%"></div>
            </div>
            <span class="meter-value" id="ice-milk-val">0%</span>
          </div>
          ${
            !done
              ? `<div class="action-row">
                  <button class="btn-secondary" data-action="ice-cube">${t.iceAddCubeBtn}</button>
                  <button class="btn-primary" data-hold="ice-milk">${t.icePourMilkBtn}</button>
                </div>`
              : ''
          }
        </div>
      `;
    }

    if (state.station === 'pour') {
      const tool = live.pour?.tool ?? 'foam';
      const canFinish = live.pour?.canFinish ?? false;
      const tools: PourToolId[] = ['foam', 'blend', 'etch', 'cocoa'];
      return `
        <div class="station-dock pour-dock">
          <div class="station-prompt subtle">${t.tips[state.order.pattern]}</div>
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
            <button class="icon-btn subtle" data-action="pour-reset" aria-label="${t.pourUndoReset}" title="${t.pourUndoReset}">
              ${ICONS.reset}
            </button>
            ${canFinish ? `<button class="btn-primary sage" data-action="next">${t.pourFinishBtn}</button>` : ''}
          </div>
        </div>
      `;
    }

    return `
      <div class="station-dock">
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
      <div class="modal-backdrop">
        <div class="summary-sheet">
          <img class="polaroid-preview" src="${live.polaroidUrl ?? ''}" alt="Polaroid" />
          <div class="summary-body">
            <div class="customer-line">
              <div class="customer-avatar">${customerAvatarSvg(state.order.customer, mood)}</div>
              <div>
                <div class="customer-name">${state.order.customer.name}</div>
                <div class="customer-quote">«${quote}»</div>
              </div>
            </div>

            <div class="summary-score-head">
              <div>
                <h2>${rating}</h2>
                <span class="summary-sub">${t.serveSummaryTitle}</span>
              </div>
              <div class="score-total-badge">
                <strong>${total}</strong><span>/100</span>
              </div>
            </div>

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

            <div class="summary-footer">
              <span class="tip-badge">${t.tipsEarned} +$${state.lastTipEarned}</span>
              <div class="action-row compact">
                <button class="btn-secondary" data-action="download">${t.serveDownloadPhoto}</button>
                <button class="btn-secondary" data-action="share">${t.serveSharePhoto}</button>
                <button class="btn-primary sage" data-action="next-order">
                  ${state.mode === 'service' ? t.serveNextOrder : t.serveNewZen}
                </button>
              </div>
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
              : `$${item.cost}`;
          return `
            <button class="shop-item ${isEquipped ? 'equipped' : ''}" ${attr}="${item.id}" ${!isUnlocked && !canAfford ? 'disabled' : ''}>
              <span class="swatch-dot" style="background:${item.swatch};"></span>
              <span class="shop-item-name">${names[item.id]}</span>
              <span class="shop-item-state">${label}</span>
            </button>
          `;
        })
        .join('');

    return `
      <div class="modal-backdrop" data-backdrop="close">
        <div class="drawer-sheet">
          <div class="drawer-header">
            <div>
              <h2>${t.shopTitle}</h2>
              <span class="drawer-sub">${t.shopBalance}: $${state.save.tips}</span>
            </div>
            <button class="icon-btn subtle" data-action="close-modal" aria-label="${t.shopClose}">${ICONS.close}</button>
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
      <div class="modal-backdrop" data-backdrop="close">
        <div class="drawer-sheet">
          <div class="drawer-header">
            <div>
              <h2>${t.albumTitle}</h2>
              <span class="drawer-sub">${items.length}</span>
            </div>
            <button class="icon-btn subtle" data-action="close-modal" aria-label="${t.albumClose}">${ICONS.close}</button>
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
                      <div class="action-row compact">
                        <button class="btn-secondary small" data-album-dl="${idx}">${t.serveDownloadPhoto}</button>
                        <button class="btn-secondary small" data-album-share="${idx}">${t.serveSharePhoto}</button>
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
              ? 'rgba(45, 28, 17, 0.9)'
              : live.pour.tool === 'cocoa'
                ? 'rgba(110, 56, 28, 0.35)'
                : 'rgba(184, 99, 40, 0.85)';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#2d1c11';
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
        else if (act === 'toggle-settings') this.settingsOpen = !this.settingsOpen;
        else if (act === 'open-shop') {
          this.settingsOpen = false;
          this.cb.onOpenModal('shop');
        } else if (act === 'open-album') {
          this.settingsOpen = false;
          this.cb.onOpenModal('album');
        } else if (act === 'close-modal') this.cb.onOpenModal('none');
        else if (act === 'menu') {
          this.settingsOpen = false;
          this.cb.onBackToMenu();
        } else if (act === 'mode-service') {
          this.settingsOpen = false;
          this.cb.onStartMode('service');
        } else if (act === 'mode-zen') {
          this.settingsOpen = false;
          this.cb.onStartMode('zen', 'latte');
        } else if (act === 'knock') this.cb.onKnockTrigger();
        else if (act === 'extract') this.cb.onExtractAction();
        else if (act === 'ice-cube') this.cb.onIceAddCube();
        else if (act === 'toggle-guide') this.showPourGuide = !this.showPourGuide;
        else if (act === 'pour-reset') this.cb.onPourResetCup();
        else if (act === 'next') {
          this.settingsOpen = false;
          this.cb.onAdvanceStation();
        } else if (act === 'bell') {
          this.settingsOpen = false;
          this.cb.onRingBell();
        } else if (act === 'download') this.cb.onDownloadPhoto();
        else if (act === 'share') this.cb.onSharePhoto();
        else if (act === 'next-order') this.cb.onNextOrder();
      };
    });

    this.root.querySelectorAll<HTMLElement>('[data-backdrop="close"]').forEach((el) => {
      el.onclick = (e) => {
        if (e.target === el) this.cb.onOpenModal('none');
      };
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-ambience]').forEach((btn) => {
      btn.onclick = () => this.cb.onCycleAmbience(btn.dataset.ambience as AmbienceId);
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-zen-recipe]').forEach((btn) => {
      btn.onclick = () => {
        this.settingsOpen = false;
        this.cb.onStartMode('zen', btn.dataset.zenRecipe as RecipeId);
      };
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
