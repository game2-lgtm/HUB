import { seededIndex } from '../../utils/dailySeed';
import { ANSWER_WORDS, VALID_GUESS_SET } from './wordList';

export type TileStatus = 'empty' | 'tbd' | 'absent' | 'present' | 'correct';

export interface GuessEvaluation {
  guess: string;
  statuses: TileStatus[];
}

export const WORD_LENGTH = 5;
export const MAX_GUESSES = 6;

export function getDailyWordleTarget(dateKey: string): string {
  const idx = seededIndex(`wordle-daily-${dateKey}`, ANSWER_WORDS.length);
  return ANSWER_WORDS[idx];
}

export function getRandomWordleTarget(exclude?: string[]): string {
  const excludeSet = new Set((exclude || []).map((w) => w.toUpperCase()));
  const pool = ANSWER_WORDS.filter((w) => !excludeSet.has(w));
  const candidates = pool.length > 0 ? pool : ANSWER_WORDS;
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx];
}

export function isValidWordleGuess(word: string): boolean {
  return VALID_GUESS_SET.has(word.trim().toUpperCase());
}

/**
 * Exact 2-pass Wordle evaluation algorithm:
 * Pass 1: exact matches ('correct') consume target frequency budget first.
 * Pass 2: remaining letters become 'present' only if target still has unused budget.
 */
export function evaluateGuess(guessRaw: string, targetRaw: string): TileStatus[] {
  const guess = guessRaw.toUpperCase();
  const target = targetRaw.toUpperCase();
  const statuses: TileStatus[] = new Array(WORD_LENGTH).fill('absent');
  const remainingCounts: Record<string, number> = {};

  for (let i = 0; i < WORD_LENGTH; i++) {
    if (guess[i] === target[i]) {
      statuses[i] = 'correct';
    } else {
      const ch = target[i];
      remainingCounts[ch] = (remainingCounts[ch] || 0) + 1;
    }
  }

  for (let i = 0; i < WORD_LENGTH; i++) {
    if (statuses[i] === 'correct') continue;
    const ch = guess[i];
    if ((remainingCounts[ch] || 0) > 0) {
      statuses[i] = 'present';
      remainingCounts[ch] -= 1;
    }
  }

  return statuses;
}

export function validateHardMode(
  guessRaw: string,
  history: GuessEvaluation[],
): { valid: boolean; reason?: string } {
  const guess = guessRaw.toUpperCase();
  if (history.length === 0) return { valid: true };

  // Enforce all revealed greens in exact positions and all yellows present
  const requiredPositions: Record<number, string> = {};
  const requiredMinCounts: Record<string, number> = {};

  for (const row of history) {
    const rowRequired: Record<string, number> = {};
    for (let i = 0; i < WORD_LENGTH; i++) {
      const letter = row.guess[i];
      const status = row.statuses[i];
      if (status === 'correct') {
        requiredPositions[i] = letter;
        rowRequired[letter] = (rowRequired[letter] || 0) + 1;
      } else if (status === 'present') {
        rowRequired[letter] = (rowRequired[letter] || 0) + 1;
      }
    }
    for (const [ch, count] of Object.entries(rowRequired)) {
      requiredMinCounts[ch] = Math.max(requiredMinCounts[ch] || 0, count);
    }
  }

  for (const [posStr, expectedChar] of Object.entries(requiredPositions)) {
    const pos = Number(posStr);
    if (guess[pos] !== expectedChar) {
      return {
        valid: false,
        reason: `Hard Mode: Letter ${pos + 1} must be ${expectedChar}`,
      };
    }
  }

  const guessCounts: Record<string, number> = {};
  for (const ch of guess) {
    guessCounts[ch] = (guessCounts[ch] || 0) + 1;
  }

  for (const [ch, minCount] of Object.entries(requiredMinCounts)) {
    if ((guessCounts[ch] || 0) < minCount) {
      return {
        valid: false,
        reason: `Hard Mode: Guess must contain ${ch}`,
      };
    }
  }

  return { valid: true };
}

const STATUS_PRIORITY: Record<TileStatus, number> = {
  empty: 0,
  tbd: 0,
  absent: 1,
  present: 2,
  correct: 3,
};

export function mergeKeyboardStates(history: GuessEvaluation[]): Record<string, TileStatus> {
  const map: Record<string, TileStatus> = {};
  for (const row of history) {
    for (let i = 0; i < WORD_LENGTH; i++) {
      const ch = row.guess[i];
      const nextStatus = row.statuses[i];
      const prevStatus = map[ch] || 'empty';
      if (STATUS_PRIORITY[nextStatus] > STATUS_PRIORITY[prevStatus]) {
        map[ch] = nextStatus;
      }
    }
  }
  return map;
}

export function formatShareGrid(
  evaluations: GuessEvaluation[],
  won: boolean,
  label: string,
): string {
  const score = won ? `${evaluations.length}/${MAX_GUESSES}` : `X/${MAX_GUESSES}`;
  const grid = evaluations
    .map((ev) =>
      ev.statuses
        .map((s) => (s === 'correct' ? '🟩' : s === 'present' ? '🟨' : '⬜'))
        .join(''),
    )
    .join('\n');
  return `Oddlot Wordle (${label}) ${score}\n\n${grid}`;
}
