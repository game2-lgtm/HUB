export type GameId = 'wordle' | 'krillion' | 'alchemy' | 'spend';
export type PlayMode = 'daily' | 'unlimited';

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createSeededRng(seedStr: string): () => number {
  let state = hashString(seedStr) || 1;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededIndex(seedStr: string, length: number): number {
  if (length <= 0) return 0;
  return hashString(seedStr) % length;
}

export interface HubStats {
  wordle: {
    dailyCompletedDates: string[];
    dailyWins: number;
    dailyPlayed: number;
    currentStreak: number;
    maxStreak: number;
    guessDistribution: [number, number, number, number, number, number];
    unlimitedSolved: number;
    unlimitedPlayed: number;
  };
  krillion: {
    dailyCompletedDates: string[];
    bestDailyDepth: number;
    bestUnlimitedDepth: number;
    divesCompleted: number;
    krillionHits: number;
  };
  alchemy: {
    dailyCompletedDates: string[];
    totalDiscovered: number;
    dailyBestMoves: number | null;
  };
  spend: {
    dailyCompletedDates: string[];
    totalItemsBought: number;
    biggestOrderValue: number;
  };
}

const STATS_KEY = 'oddlot_hub_stats_v1';

export function getDefaultStats(): HubStats {
  return {
    wordle: {
      dailyCompletedDates: [],
      dailyWins: 0,
      dailyPlayed: 0,
      currentStreak: 0,
      maxStreak: 0,
      guessDistribution: [0, 0, 0, 0, 0, 0],
      unlimitedSolved: 0,
      unlimitedPlayed: 0,
    },
    krillion: {
      dailyCompletedDates: [],
      bestDailyDepth: 0,
      bestUnlimitedDepth: 0,
      divesCompleted: 0,
      krillionHits: 0,
    },
    alchemy: {
      dailyCompletedDates: [],
      totalDiscovered: 4,
      dailyBestMoves: null,
    },
    spend: {
      dailyCompletedDates: [],
      totalItemsBought: 0,
      biggestOrderValue: 0,
    },
  };
}

export function loadHubStats(): HubStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return getDefaultStats();
    const parsed = JSON.parse(raw) as Partial<HubStats>;
    const defaults = getDefaultStats();
    return {
      wordle: { ...defaults.wordle, ...(parsed.wordle || {}) },
      krillion: { ...defaults.krillion, ...(parsed.krillion || {}) },
      alchemy: { ...defaults.alchemy, ...(parsed.alchemy || {}) },
      spend: { ...defaults.spend, ...(parsed.spend || {}) },
    };
  } catch {
    return getDefaultStats();
  }
}

export function saveHubStats(stats: HubStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}
