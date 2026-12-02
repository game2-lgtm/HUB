import { seededIndex } from '../../utils/dailySeed';
import { ALCHEMY_ELEMENTS, AlchemyElement, DAILY_TARGETS, RAW_RECIPES } from './alchemyData';

const RECIPE_MAP: Map<string, string> = new Map();

function pairKey(a: string, b: string): string {
  return a <= b ? `${a}+${b}` : `${b}+${a}`;
}

for (const [a, b, res] of RAW_RECIPES) {
  if (ALCHEMY_ELEMENTS[a] && ALCHEMY_ELEMENTS[b] && ALCHEMY_ELEMENTS[res]) {
    RECIPE_MAP.set(pairKey(a, b), res);
  }
}

export const STARTING_ELEMENT_IDS = ['water', 'fire', 'earth', 'wind'];
export const TOTAL_ALCHEMY_COUNT = Object.keys(ALCHEMY_ELEMENTS).length;

export function combineElements(idA: string, idB: string): AlchemyElement | null {
  const resultId = RECIPE_MAP.get(pairKey(idA, idB));
  if (!resultId) return null;
  return ALCHEMY_ELEMENTS[resultId] || null;
}

export function getDailyAlchemyTarget(dateKey: string): AlchemyElement {
  const idx = seededIndex(`alchemy-daily-${dateKey}`, DAILY_TARGETS.length);
  return ALCHEMY_ELEMENTS[DAILY_TARGETS[idx]];
}

export function getAllRecipes(): Array<[string, string, string]> {
  return RAW_RECIPES.filter(
    ([a, b, res]) => ALCHEMY_ELEMENTS[a] && ALCHEMY_ELEMENTS[b] && ALCHEMY_ELEMENTS[res],
  );
}

/**
 * Finds a direct next recipe pair that moves the player closer to `targetId`
 * given their currently discovered element IDs.
 */
export function getNextCraftHint(
  discoveredIds: string[],
  targetId: string,
): { a: AlchemyElement; b: AlchemyElement; result: AlchemyElement } | null {
  const discovered = new Set(discoveredIds);
  if (discovered.has(targetId)) return null;

  // 1. Check if target itself is directly craftable right now
  for (const [a, b, res] of getAllRecipes()) {
    if (res === targetId && discovered.has(a) && discovered.has(b)) {
      return {
        a: ALCHEMY_ELEMENTS[a],
        b: ALCHEMY_ELEMENTS[b],
        result: ALCHEMY_ELEMENTS[res],
      };
    }
  }

  // 2. Otherwise BFS backwards from targetId to find nearest undiscovered ancestor
  const ancestorsNeeded = new Set<string>([targetId]);
  const queue = [targetId];
  const visited = new Set<string>([targetId]);
  const recipeList = getAllRecipes();

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const [a, b, res] of recipeList) {
      if (res === cur) {
        if (discovered.has(a) && discovered.has(b) && !discovered.has(res)) {
          return {
            a: ALCHEMY_ELEMENTS[a],
            b: ALCHEMY_ELEMENTS[b],
            result: ALCHEMY_ELEMENTS[res],
          };
        }
        for (const dep of [a, b]) {
          if (!visited.has(dep) && !discovered.has(dep)) {
            visited.add(dep);
            ancestorsNeeded.add(dep);
            queue.push(dep);
          }
        }
      }
    }
  }

  // 3. Fallback: any craftable undiscovered element
  for (const [a, b, res] of recipeList) {
    if (discovered.has(a) && discovered.has(b) && !discovered.has(res)) {
      return {
        a: ALCHEMY_ELEMENTS[a],
        b: ALCHEMY_ELEMENTS[b],
        result: ALCHEMY_ELEMENTS[res],
      };
    }
  }

  return null;
}
