import type { GameMode, Lang, LattePatternId, RecipeId, StationId } from './i18n';
import { loadSaveData, type SaveData } from './Storage';

export type BaseFlavor = 'espresso' | 'matcha' | 'mocha';

export interface BrewScores {
  grind: number;
  tamp: number;
  extract: number;
  steam: number;
  ice: number;
  latteArt: number;
}

export interface BrewTelemetry {
  doseGrams: number;
  tampLevelness: number;
  extractionSeconds: number;
  milkTempC: number;
  microfoamQuality: number;
  iceCubes: number;
  coldMilkFill: number;
}

export interface CustomerProfile {
  id: string;
  name: string;
  hairColor: string;
  shirtColor: string;
  skinColor: string;
  glasses?: boolean;
}

export interface OrderInfo {
  orderNumber: number;
  customer: CustomerProfile;
  recipe: RecipeId;
  pattern: LattePatternId;
}

export interface GameState {
  lang: Lang;
  mode: GameMode;
  station: StationId;
  muted: boolean;
  hasUsedPortafilter: boolean;
  order: OrderInfo;
  scores: BrewScores;
  telemetry: BrewTelemetry;
  served: boolean;
  lastTipEarned: number;
  save: SaveData;
  modal: 'none' | 'shop' | 'album';
}

export const CUSTOMERS: CustomerProfile[] = [
  { id: 'clara', name: 'Clara', hairColor: '#5c3824', shirtColor: '#c46b48', skinColor: '#e8b694' },
  { id: 'mateo', name: 'Mateo', hairColor: '#2f2520', shirtColor: '#5b7c41', skinColor: '#d99e77', glasses: true },
  { id: 'sofia', name: 'Sofía', hairColor: '#8d532c', shirtColor: '#d49a42', skinColor: '#efc4a3' },
  { id: 'lucas', name: 'Lucas', hairColor: '#3a2a1e', shirtColor: '#4d667a', skinColor: '#c98c65' },
  { id: 'valeria', name: 'Valeria', hairColor: '#261e1c', shirtColor: '#9c5a6c', skinColor: '#e4b08d', glasses: true },
  { id: 'tomas', name: 'Tomás', hairColor: '#724c2e', shirtColor: '#7a6348', skinColor: '#e0a985' },
  { id: 'ines', name: 'Inés', hairColor: '#4a2e20', shirtColor: '#6d5b8c', skinColor: '#ecc2a0' },
];

export const RECIPE_STEPS: Record<RecipeId, Exclude<StationId, 'menu' | 'knock'>[]> = {
  latte: ['grind', 'tamp', 'extract', 'steam', 'pour', 'serve'],
  cappuccino: ['grind', 'tamp', 'extract', 'steam', 'pour', 'serve'],
  mocha: ['grind', 'tamp', 'extract', 'steam', 'pour', 'serve'],
  matcha: ['steam', 'pour', 'serve'],
  espresso: ['grind', 'tamp', 'extract', 'serve'],
  iced_latte: ['grind', 'tamp', 'extract', 'ice', 'serve'],
};

export function getRecipeBaseFlavor(recipe: RecipeId): BaseFlavor {
  if (recipe === 'matcha') return 'matcha';
  if (recipe === 'mocha') return 'mocha';
  return 'espresso';
}

const STORY_ROTATION: { recipe: RecipeId; pattern: Exclude<LattePatternId, 'free'> }[] = [
  { recipe: 'latte', pattern: 'ufo' },
  { recipe: 'cappuccino', pattern: 'cat_crown' },
  { recipe: 'matcha', pattern: 'octopus' },
  { recipe: 'mocha', pattern: 'cactus' },
  { recipe: 'latte', pattern: 'ghost' },
  { recipe: 'matcha', pattern: 'saturn' },
  { recipe: 'mocha', pattern: 'wizard_hat' },
];

export function createInitialState(): GameState {
  return {
    lang: 'es',
    mode: 'service',
    station: 'menu',
    muted: false,
    hasUsedPortafilter: false,
    order: {
      orderNumber: 1,
      customer: CUSTOMERS[0],
      recipe: 'latte',
      pattern: 'ufo',
    },
    scores: { grind: 0, tamp: 0, extract: 0, steam: 0, ice: 0, latteArt: 0 },
    telemetry: {
      doseGrams: 0,
      tampLevelness: 0,
      extractionSeconds: 0,
      milkTempC: 18,
      microfoamQuality: 0,
      iceCubes: 0,
      coldMilkFill: 0,
    },
    served: false,
    lastTipEarned: 0,
    save: loadSaveData(),
    modal: 'none',
  };
}

export function createNextOrder(
  currentOrderNumber: number,
  mode: GameMode,
  preferredRecipe?: RecipeId
): OrderInfo {
  const nextNum = currentOrderNumber + 1;
  const customer = CUSTOMERS[(nextNum - 1) % CUSTOMERS.length];
  if (mode === 'zen') {
    const recipe = preferredRecipe ?? 'latte';
    return { orderNumber: nextNum, customer, recipe, pattern: 'free' };
  }
  const pick = STORY_ROTATION[(nextNum - 1) % STORY_ROTATION.length];
  return {
    orderNumber: nextNum,
    customer,
    recipe: pick.recipe,
    pattern: pick.pattern,
  };
}

export function computeTotalScore(recipe: RecipeId, scores: BrewScores): number {
  const steps = RECIPE_STEPS[recipe];
  const entries: { key: keyof BrewScores; weight: number }[] = [];
  if (steps.includes('grind')) entries.push({ key: 'grind', weight: 0.15 });
  if (steps.includes('tamp')) entries.push({ key: 'tamp', weight: 0.12 });
  if (steps.includes('extract')) entries.push({ key: 'extract', weight: 0.25 });
  if (steps.includes('steam')) entries.push({ key: 'steam', weight: 0.2 });
  if (steps.includes('ice')) entries.push({ key: 'ice', weight: 0.42 });
  if (steps.includes('pour')) entries.push({ key: 'latteArt', weight: 0.34 });

  const totalWeight = entries.reduce((acc, e) => acc + e.weight, 0) || 1;
  const sum = entries.reduce((acc, e) => acc + scores[e.key] * e.weight, 0);
  return Math.round(sum / totalWeight);
}
