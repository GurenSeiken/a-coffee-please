export type AmbienceId = 'morning' | 'rainy' | 'night';
export type MugStyleId = 'cream' | 'terracotta' | 'sage' | 'midnight';
export type PitcherStyleId = 'steel' | 'copper' | 'obsidian';
export type SleeveStyleId = 'linen' | 'mustard' | 'forest' | 'terracotta';

export interface PolaroidEntry {
  id: string;
  drinkTitle: string;
  pattern: string;
  score: number;
  dateIso: string;
  dataUrl: string;
}

export interface SaveData {
  tips: number;
  unlockedMugs: MugStyleId[];
  unlockedPitchers: PitcherStyleId[];
  unlockedSleeves: SleeveStyleId[];
  equippedMug: MugStyleId;
  equippedPitcher: PitcherStyleId;
  equippedSleeve: SleeveStyleId;
  ambience: AmbienceId;
  musicEnabled: boolean;
  album: PolaroidEntry[];
  bestScores: Record<string, number>;
}

const STORAGE_KEY = 'a_coffee_please_save_v1';

export const DEFAULT_SAVE: SaveData = {
  tips: 0,
  unlockedMugs: ['cream'],
  unlockedPitchers: ['steel'],
  unlockedSleeves: ['linen'],
  equippedMug: 'cream',
  equippedPitcher: 'steel',
  equippedSleeve: 'linen',
  ambience: 'morning',
  musicEnabled: true,
  album: [],
  bestScores: {},
};

export interface CosmeticItem<T extends string> {
  id: T;
  cost: number;
  swatch: string;
}

export const MUG_CATALOG: CosmeticItem<MugStyleId>[] = [
  { id: 'cream', cost: 0, swatch: '#ebe1ce' },
  { id: 'terracotta', cost: 25, swatch: '#c46a47' },
  { id: 'sage', cost: 40, swatch: '#6d8a5e' },
  { id: 'midnight', cost: 60, swatch: '#354152' },
];

export const PITCHER_CATALOG: CosmeticItem<PitcherStyleId>[] = [
  { id: 'steel', cost: 0, swatch: '#aba59b' },
  { id: 'copper', cost: 35, swatch: '#c97b4b' },
  { id: 'obsidian', cost: 55, swatch: '#383432' },
];

export const SLEEVE_CATALOG: CosmeticItem<SleeveStyleId>[] = [
  { id: 'linen', cost: 0, swatch: '#e6d7be' },
  { id: 'mustard', cost: 20, swatch: '#d69e3d' },
  { id: 'forest', cost: 35, swatch: '#4f6e44' },
  { id: 'terracotta', cost: 50, swatch: '#b55d42' },
];

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, album: [], bestScores: {} };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      unlockedMugs: parsed.unlockedMugs?.length ? parsed.unlockedMugs : ['cream'],
      unlockedPitchers: parsed.unlockedPitchers?.length ? parsed.unlockedPitchers : ['steel'],
      unlockedSleeves: parsed.unlockedSleeves?.length ? parsed.unlockedSleeves : ['linen'],
      album: Array.isArray(parsed.album) ? parsed.album.slice(0, 18) : [],
      bestScores: parsed.bestScores ?? {},
    };
  } catch {
    return { ...DEFAULT_SAVE, album: [], bestScores: {} };
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // If quota exceeded due to dataUrls, trim oldest album items and retry
    try {
      const trimmed: SaveData = { ...data, album: data.album.slice(0, 8) };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore storage failures in private browsing
    }
  }
}

export function triggerHaptic(pattern: number | number[]): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore unsupported devices
    }
  }
}
