import { X } from 'lucide-react';
import { HubStats } from '../utils/dailySeed';
import { TOTAL_ALCHEMY_COUNT } from '../games/alchemy/alchemyEngine';
import { formatCompactCurrency } from '../games/spend/spendEngine';

interface StatsModalProps {
  open: boolean;
  stats: HubStats;
  onClose: () => void;
  onResetStats: () => void;
}

export function StatsModal({ open, stats, onClose, onResetStats }: StatsModalProps) {
  if (!open) return null;

  const wordleWinPct =
    stats.wordle.dailyPlayed > 0
      ? Math.round((stats.wordle.dailyWins / stats.wordle.dailyPlayed) * 100)
      : 0;
  const maxDist = Math.max(1, ...stats.wordle.guessDistribution);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stats-modal-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-[#DFDFD8] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#EAEAE3] pb-4">
          <h2 id="stats-modal-title" className="font-display text-2xl font-bold text-zinc-900">
            Your Oddlot Stats
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E2DC] text-zinc-600 hover:bg-zinc-100 cursor-pointer"
            aria-label="Close statistics"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          {/* Wordle Section */}
          <div>
            <div className="flex items-baseline justify-between">
              <h3 className="font-display text-base font-bold text-zinc-900">Wordle</h3>
              <span className="text-xs text-zinc-500 tabular-nums">
                Unlimited Solved: {stats.wordle.unlimitedSolved}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-2 text-center">
              <div className="rounded-lg bg-[#F6F6F3] p-2.5">
                <div className="font-mono text-xl font-bold text-zinc-900 tabular-nums">
                  {stats.wordle.dailyPlayed}
                </div>
                <div className="text-[11px] text-zinc-500">Daily Played</div>
              </div>
              <div className="rounded-lg bg-[#F6F6F3] p-2.5">
                <div className="font-mono text-xl font-bold text-zinc-900 tabular-nums">
                  {wordleWinPct}%
                </div>
                <div className="text-[11px] text-zinc-500">Win Rate</div>
              </div>
              <div className="rounded-lg bg-[#F6F6F3] p-2.5">
                <div className="font-mono text-xl font-bold text-zinc-900 tabular-nums">
                  {stats.wordle.currentStreak}
                </div>
                <div className="text-[11px] text-zinc-500">Streak</div>
              </div>
              <div className="rounded-lg bg-[#F6F6F3] p-2.5">
                <div className="font-mono text-xl font-bold text-zinc-900 tabular-nums">
                  {stats.wordle.maxStreak}
                </div>
                <div className="text-[11px] text-zinc-500">Best Streak</div>
              </div>
            </div>

            <div className="mt-3 space-y-1.5">
              {stats.wordle.guessDistribution.map((count, i) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <span className="w-3 font-mono font-semibold text-zinc-600 tabular-nums">
                    {i + 1}
                  </span>
                  <div className="flex-1 bg-[#F0F0EB] rounded overflow-hidden">
                    <div
                      className="bg-emerald-700 text-white font-mono text-[11px] font-semibold px-2 py-0.5 tabular-nums text-right min-w-[24px]"
                      style={{ width: `${Math.max(8, (count / maxDist) * 100)}%` }}
                    >
                      {count}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Krillion Section */}
          <div className="border-t border-[#EAEAE3] pt-4">
            <div className="flex items-baseline justify-between">
              <h3 className="font-display text-base font-bold text-zinc-900">Krillion</h3>
              <span className="text-xs text-zinc-500 tabular-nums">
                Dives Completed: {stats.krillion.divesCompleted}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-[#F6F6F3] p-2.5">
                <div className="font-mono text-lg font-bold text-sky-800 tabular-nums">
                  {stats.krillion.bestDailyDepth.toLocaleString()}m
                </div>
                <div className="text-[11px] text-zinc-500">Best Daily Depth</div>
              </div>
              <div className="rounded-lg bg-[#F6F6F3] p-2.5">
                <div className="font-mono text-lg font-bold text-sky-800 tabular-nums">
                  {stats.krillion.bestUnlimitedDepth.toLocaleString()}m
                </div>
                <div className="text-[11px] text-zinc-500">Best Unlimited</div>
              </div>
              <div className="rounded-lg bg-[#F6F6F3] p-2.5">
                <div className="font-mono text-lg font-bold text-rose-700 tabular-nums">
                  {stats.krillion.krillionHits}
                </div>
                <div className="text-[11px] text-zinc-500">1-in-a-Krillions</div>
              </div>
            </div>
          </div>

          {/* Alchemy & Spend */}
          <div className="border-t border-[#EAEAE3] pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <h3 className="font-display text-base font-bold text-zinc-900">Infinite Alchemy</h3>
              <p className="mt-1 text-sm text-zinc-600 tabular-nums">
                Discovered:{' '}
                <strong className="text-zinc-900">
                  {stats.alchemy.totalDiscovered} / {TOTAL_ALCHEMY_COUNT}
                </strong>
              </p>
              <p className="text-xs text-zinc-500 tabular-nums">
                Best Daily Target:{' '}
                {stats.alchemy.dailyBestMoves !== null
                  ? `${stats.alchemy.dailyBestMoves} crafts`
                  : 'Not yet solved'}
              </p>
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-zinc-900">Spend a Billion</h3>
              <p className="mt-1 text-sm text-zinc-600 tabular-nums">
                Biggest Checkout:{' '}
                <strong className="text-zinc-900">
                  {formatCompactCurrency(stats.spend.biggestOrderValue)}
                </strong>
              </p>
              <p className="text-xs text-zinc-500 tabular-nums">
                Total Items Purchased: {stats.spend.totalItemsBought.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-[#EAEAE3] pt-4">
          <button
            type="button"
            onClick={onResetStats}
            className="text-xs font-medium text-zinc-500 hover:text-rose-700 underline underline-offset-2 cursor-pointer"
          >
            Reset Local Stats
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
