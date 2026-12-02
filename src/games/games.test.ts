import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateGuess,
  formatShareGrid,
  getDailyWordleTarget,
  isValidWordleGuess,
  mergeKeyboardStates,
  validateHardMode,
} from './wordle/wordleEngine';
import {
  evaluateKrillionAnswer,
  getDailyKrillionDive,
  getOceanZone,
  getUnlimitedKrillionDive,
  normalizeKrillionText,
} from './krillion/krillionEngine';
import { KRILLION_PROMPTS } from './krillion/krillionData';
import {
  combineElements,
  getDailyAlchemyTarget,
  getNextCraftHint,
  STARTING_ELEMENT_IDS,
} from './alchemy/alchemyEngine';
import { DAILY_TARGETS } from './alchemy/alchemyData';
import { canBuyItem, computeCartSummary } from './spend/spendEngine';
import { SPEND_ITEMS } from './spend/spendData';

test('Wordle evaluateGuess handles duplicate letters strictly', () => {
  // Target: ROBOT, Guess: FLOOR
  // Pos 0: F -> absent
  // Pos 1: L -> absent
  // Pos 2: O -> present (one O used, target has O at 1 and 3)
  // Pos 3: O -> correct (matches target[3])
  // Pos 4: R -> present (matches target[0])
  assert.deepEqual(evaluateGuess('FLOOR', 'ROBOT'), [
    'absent',
    'absent',
    'present',
    'correct',
    'present',
  ]);

  // Target: CRANE, Guess: EERIE (3 E's vs 1 E at index 4)
  // Pos 4 E is exact -> consumes the only E -> pos 0 and 1 E must be absent!
  assert.deepEqual(evaluateGuess('EERIE', 'CRANE'), [
    'absent',
    'absent',
    'present',
    'absent',
    'correct',
  ]);
});

test('Wordle Hard Mode enforces revealed greens and yellows', () => {
  const history = [
    {
      guess: 'CRANE',
      statuses: evaluateGuess('CRANE', 'TRAIN'),
    },
  ];
  // CRANE vs TRAIN -> C(absent), R(correct @1), A(correct @2), N(present), E(absent)
  const badPos = validateHardMode('PLANT', history);
  assert.equal(badPos.valid, false);

  const missingYellow = validateHardMode('BRAVE', history);
  assert.equal(missingYellow.valid, false);

  const validNext = validateHardMode('GRAIN', history);
  assert.equal(validNext.valid, true);
});

test('Wordle keyboard state never downgrades higher-priority states', () => {
  const merged = mergeKeyboardStates([
    { guess: 'CRANE', statuses: ['absent', 'present', 'correct', 'absent', 'absent'] },
    { guess: 'SLATE', statuses: ['absent', 'absent', 'correct', 'absent', 'absent'] },
  ]);
  assert.equal(merged['A'], 'correct');
  assert.equal(merged['R'], 'present');
  assert.equal(merged['C'], 'absent');
});

test('Wordle dictionary accepts common openers and daily seed is deterministic', () => {
  assert.equal(isValidWordleGuess('CRANE'), true);
  assert.equal(isValidWordleGuess('SLATE'), true);
  assert.equal(isValidWordleGuess('ZZZZZ'), false);
  assert.equal(getDailyWordleTarget('2026-12-01'), getDailyWordleTarget('2026-12-01'));
  const grid = formatShareGrid(
    [{ guess: 'CRANE', statuses: ['correct', 'present', 'absent', 'absent', 'correct'] }],
    true,
    'Daily',
  );
  assert.ok(grid.includes('🟩🟨⬜⬜🟩'));
});

test('Krillion evaluates rarity tiers, aliases, articles, and typo tolerance', () => {
  const medPrompt = KRILLION_PROMPTS.find((p) => p.id === 'med-country')!;
  const italy = evaluateKrillionAnswer('Italy', medPrompt);
  assert.equal(italy.valid, true);
  assert.equal(italy.tier, 'plankton');
  assert.equal(italy.meters, 100);

  const turkiye = evaluateKrillionAnswer('Türkiye', medPrompt);
  assert.equal(turkiye.valid, true);
  assert.equal(turkiye.canonicalAnswer, 'Turkey');
  assert.equal(turkiye.tier, 'too-clever');

  const palestine = evaluateKrillionAnswer('palestine', medPrompt);
  assert.equal(palestine.valid, true);
  assert.equal(palestine.tier, 'krillion');
  assert.equal(palestine.meters, 1000);

  // Leading article stripped
  assert.equal(normalizeKrillionText('The Bahamas!'), 'bahamas');

  // 1-char typo tolerance for >=6 char words
  const typo = evaluateKrillionAnswer('Montengro', medPrompt);
  assert.equal(typo.valid, true);
  assert.equal(typo.canonicalAnswer, 'Montenegro');

  // Invalid guess rejected
  const invalid = evaluateKrillionAnswer('Canada', medPrompt);
  assert.equal(invalid.valid, false);
  assert.equal(invalid.meters, 0);
});

test('Krillion daily dive has 7 unique prompts and ocean zones map correctly', () => {
  const dive = getDailyKrillionDive('2026-12-01');
  assert.equal(dive.length, 7);
  assert.equal(new Set(dive.map((p) => p.id)).size, 7);
  assert.deepEqual(
    dive.map((p) => p.id),
    getDailyKrillionDive('2026-12-01').map((p) => p.id),
  );

  const unlimited = getUnlimitedKrillionDive(dive.map((p) => p.id));
  assert.equal(unlimited.length, 7);

  assert.equal(getOceanZone(0).name, 'Sunlight Zone');
  assert.equal(getOceanZone(3200).name, 'Midnight Zone');
  assert.equal(getOceanZone(6500).name, 'Hadal Trench');
});

test('Infinite Alchemy combines symmetrically and all Daily Targets are reachable', () => {
  assert.equal(combineElements('water', 'fire')?.id, 'steam');
  assert.equal(combineElements('fire', 'water')?.id, 'steam');
  assert.equal(combineElements('water', 'water')?.id, 'lake');

  // Verify every daily target is reachable from STARTING_ELEMENT_IDS
  for (const targetId of DAILY_TARGETS) {
    let discovered = new Set<string>(STARTING_ELEMENT_IDS);
    let steps = 0;
    while (!discovered.has(targetId) && steps < 40) {
      const hint = getNextCraftHint(Array.from(discovered), targetId);
      assert.ok(hint, `Expected hint toward ${targetId}`);
      discovered.add(hint.result.id);
      steps++;
    }
    assert.equal(discovered.has(targetId), true, `Target ${targetId} must be craftable`);
  }

  assert.ok(getDailyAlchemyTarget('2026-12-01').name.length > 0);
});

test('Spend a Billion respects budget, stock caps, and unlimited mode multipliers', () => {
  const mona = SPEND_ITEMS.find((i) => i.id === 'mona-lisa')!;
  const coffee = SPEND_ITEMS.find((i) => i.id === 'coffee')!;

  assert.equal(canBuyItem(mona, 0, 5, 100_000_000_000, false), 1);
  assert.equal(canBuyItem(mona, 0, 5, 100_000_000_000, true), 5);
  assert.equal(canBuyItem(coffee, 0, 10, 20, false), 5);

  const summary = computeCartSummary({ coffee: 3, mona: 0 }, 1000, false);
  assert.equal(summary.totalSpent, 12);
  assert.equal(summary.remaining, 988);
  assert.equal(summary.totalItems, 3);
});
