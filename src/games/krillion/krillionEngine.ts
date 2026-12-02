import { createSeededRng } from '../../utils/dailySeed';
import { KRILLION_PROMPTS, KrillionPrompt, KrillionTier } from './krillionData';

export const KRILLION_ROUND_COUNT = 7;
export const KRILLION_SECONDS_PER_PROMPT = 25;

export interface TierMeta {
  id: KrillionTier;
  label: string;
  points: number;
  meters: number;
  description: string;
  badgeColor: string;
}

export const TIER_META: Record<KrillionTier, TierMeta> = {
  plankton: {
    id: 'plankton',
    label: 'Plankton',
    points: 10,
    meters: 100,
    description: 'Surface-level pick — almost everyone thought of this first.',
    badgeColor: '#64748B',
  },
  'too-clever': {
    id: 'too-clever',
    label: 'Too Clever',
    points: 15,
    meters: 150,
    description: 'The classic trap — feels obscure, yet trivia players flock here.',
    badgeColor: '#D97706',
  },
  schooler: {
    id: 'schooler',
    label: 'Schooler',
    points: 30,
    meters: 300,
    description: 'Solid recall past the obvious crowd.',
    badgeColor: '#0284C7',
  },
  rare: {
    id: 'rare',
    label: 'Rare',
    points: 60,
    meters: 600,
    description: 'Genuine deep-dive knowledge.',
    badgeColor: '#0D9488',
  },
  'deep-cut': {
    id: 'deep-cut',
    label: 'Deep Cut',
    points: 85,
    meters: 850,
    description: 'Specialist territory down in the midnight zone.',
    badgeColor: '#4F46E5',
  },
  krillion: {
    id: 'krillion',
    label: 'One in a Krillion',
    points: 100,
    meters: 1000,
    description: 'Maximum descent — the rarest valid answer in the ocean.',
    badgeColor: '#BE123C',
  },
};

export interface OceanZone {
  name: string;
  minMeters: number;
  maxMeters: number;
  depthTag: string;
}

export const OCEAN_ZONES: OceanZone[] = [
  { name: 'Sunlight Zone', minMeters: 0, maxMeters: 999, depthTag: '0 – 1,000m' },
  { name: 'Twilight Zone', minMeters: 1000, maxMeters: 2499, depthTag: '1,000 – 2,500m' },
  { name: 'Midnight Zone', minMeters: 2500, maxMeters: 4499, depthTag: '2,500 – 4,500m' },
  { name: 'Abyssal Zone', minMeters: 4500, maxMeters: 5999, depthTag: '4,500 – 6,000m' },
  { name: 'Hadal Trench', minMeters: 6000, maxMeters: 7000, depthTag: '6,000 – 7,000m' },
];

export function getOceanZone(meters: number): OceanZone {
  for (let i = OCEAN_ZONES.length - 1; i >= 0; i--) {
    if (meters >= OCEAN_ZONES[i].minMeters) {
      return OCEAN_ZONES[i];
    }
  }
  return OCEAN_ZONES[0];
}

export function normalizeKrillionText(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9+#\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(the|a|an)\s+/i, '');
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 99;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[n];
}

export interface KrillionEvalResult {
  valid: boolean;
  canonicalAnswer?: string;
  tier?: KrillionTier;
  points: number;
  meters: number;
}

const TIER_ORDER: KrillionTier[] = [
  'krillion',
  'deep-cut',
  'rare',
  'schooler',
  'too-clever',
  'plankton',
];

export function evaluateKrillionAnswer(
  rawInput: string,
  prompt: KrillionPrompt,
): KrillionEvalResult {
  const normalizedInput = normalizeKrillionText(rawInput);
  if (!normalizedInput) {
    return { valid: false, points: 0, meters: 0 };
  }

  // Check alias lookup first
  const aliasMapped = prompt.aliases?.[normalizedInput]
    ? normalizeKrillionText(prompt.aliases[normalizedInput])
    : normalizedInput;

  const candidates: Array<{ norm: string; canonical: string; tier: KrillionTier }> = [];

  for (const tier of TIER_ORDER) {
    for (const entry of prompt.tiers[tier]) {
      const normEntry = normalizeKrillionText(entry);
      if (normEntry === aliasMapped || normEntry === normalizedInput) {
        const meta = TIER_META[tier];
        return {
          valid: true,
          canonicalAnswer: entry,
          tier,
          points: meta.points,
          meters: meta.meters,
        };
      }
      candidates.push({ norm: normEntry, canonical: entry, tier });
    }
  }

  // Forgiving 1-typo fuzzy match for strings of length >= 6
  if (aliasMapped.length >= 6) {
    for (const cand of candidates) {
      if (cand.norm.length >= 6 && levenshtein(aliasMapped, cand.norm) <= 1) {
        const meta = TIER_META[cand.tier];
        return {
          valid: true,
          canonicalAnswer: cand.canonical,
          tier: cand.tier,
          points: meta.points,
          meters: meta.meters,
        };
      }
    }
  }

  return { valid: false, points: 0, meters: 0 };
}

export function getDailyKrillionDive(dateKey: string): KrillionPrompt[] {
  const rng = createSeededRng(`krillion-daily-${dateKey}`);
  const pool = [...KRILLION_PROMPTS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, KRILLION_ROUND_COUNT);
}

export function getUnlimitedKrillionDive(excludeIds: string[] = []): KrillionPrompt[] {
  const excludeSet = new Set(excludeIds);
  let pool = KRILLION_PROMPTS.filter((p) => !excludeSet.has(p.id));
  if (pool.length < KRILLION_ROUND_COUNT) {
    pool = [...KRILLION_PROMPTS];
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, KRILLION_ROUND_COUNT);
}
