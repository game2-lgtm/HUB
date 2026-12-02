import { X } from 'lucide-react';
import { GameId } from '../utils/dailySeed';

interface RulesModalProps {
  game: GameId | null;
  open: boolean;
  onClose: () => void;
}

export function RulesModal({ game, open, onClose }: RulesModalProps) {
  if (!open || !game) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#DFDFD8] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#EAEAE3] pb-3">
          <h2 id="rules-modal-title" className="font-display text-xl font-bold text-zinc-900">
            How to Play
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E2DC] text-zinc-600 hover:bg-zinc-100 cursor-pointer"
            aria-label="Close instructions"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm text-zinc-700 leading-relaxed">
          {game === 'wordle' && (
            <>
              <p>Guess the secret 5-letter word in 6 tries. Each guess must be a valid 5-letter English word.</p>
              <ul className="space-y-2 pt-1">
                <li className="flex items-center gap-2.5">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-emerald-700 font-mono text-xs font-bold text-white">W</span>
                  <span><strong>Green</strong>: Letter is in the word and in the exact spot.</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-amber-600 font-mono text-xs font-bold text-white">O</span>
                  <span><strong>Amber</strong>: Letter is in the word, but in a different spot.</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-zinc-600 font-mono text-xs font-bold text-white">R</span>
                  <span><strong>Slate</strong>: Letter is not in the word (or already accounted for).</span>
                </li>
              </ul>
              <p className="text-xs text-zinc-500 pt-1">
                <strong>Daily Mode</strong> gives everyone the same word today. <strong>Unlimited Mode</strong> deals endless random puzzles.
              </p>
            </>
          )}

          {game === 'krillion' && (
            <>
              <p>
                Krillion is reverse trivia: you aren’t rewarded for the most obvious answer—you’re rewarded for finding the <strong>rarest correct answer</strong>.
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Each Dive has <strong>7 open-ended prompts</strong> with a <strong>25-second timer</strong> per prompt.</li>
                <li>If an answer doesn’t fit the prompt, it’s rejected so you can keep guessing before time runs out.</li>
                <li>Obvious answers stay shallow (<strong>Plankton · 100m</strong>). Traps that feel clever land in <strong>Too Clever · 150m</strong>.</li>
                <li>Obscure answers sink down to <strong>One in a Krillion · 1,000m</strong> (max 7,000m per dive).</li>
              </ul>
            </>
          )}

          {game === 'alchemy' && (
            <>
              <p>
                Start with Water, Fire, Earth, and Wind. Combine any two elements (including an element with itself!) to discover new concepts.
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Tap any two element cards—or drag them into the workshop slots—to test a reaction.</li>
                <li><strong>Daily Mode</strong> challenges you to craft today’s featured Target Item in as few steps as possible.</li>
                <li><strong>Unlimited Mode</strong> opens the full recipe book sandbox to collect all discoveries.</li>
              </ul>
            </>
          )}

          {game === 'spend' && (
            <>
              <p>
                Put a billionaire-sized fortune to work across everyday snacks, mega-yachts, skyscrapers, and orbital outposts.
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Daily Mode</strong> gives you today’s fixed vault budget and stock caps—can you spend it down cleanly?</li>
                <li><strong>Unlimited Mode</strong> unlocks <strong>10x / 100x / 1000x</strong> bulk purchasing, unlimited stock, and an Infinite Credit printing press.</li>
              </ul>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-lg bg-zinc-900 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 cursor-pointer"
        >
          Got It
        </button>
      </div>
    </div>
  );
}
