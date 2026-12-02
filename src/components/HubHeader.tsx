import { ArrowLeft, BarChart3, HelpCircle, Volume2, VolumeX } from 'lucide-react';
import { GameId, PlayMode } from '../utils/dailySeed';

export type HubCategoryFilter = 'all' | 'words' | 'sandbox';

interface HubHeaderProps {
  activeGame: GameId | null;
  playMode: PlayMode;
  onSelectGame: (game: GameId | null, mode?: PlayMode) => void;
  onChangeMode: (mode: PlayMode) => void;
  hubFilter: HubCategoryFilter;
  onChangeHubFilter: (filter: HubCategoryFilter) => void;
  onOpenStats: () => void;
  onOpenRules: () => void;
  onSurpriseMe: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
}

const GAME_TITLES: Record<GameId, string> = {
  wordle: 'Wordle',
  krillion: 'Krillion',
  alchemy: 'Infinite Alchemy',
  spend: 'Spend a Billion',
};

export function HubHeader({
  activeGame,
  playMode,
  onSelectGame,
  onChangeMode,
  hubFilter,
  onChangeHubFilter,
  onOpenStats,
  onOpenRules,
  onSurpriseMe,
  soundOn,
  onToggleSound,
}: HubHeaderProps) {
  // Game Shell header (clean, focused, no marketing nav links)
  if (activeGame) {
    return (
      <header className="sticky top-0 z-30 border-b border-[#E2E2DC] bg-[#F6F6F3]/95">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:flex-nowrap sm:gap-3 sm:px-6 sm:py-2.5">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onSelectGame(null)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D8D8D0] bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-800 transition-colors hover:bg-zinc-100 whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Back to Oddlot Hub"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">All Games</span>
              <span className="sm:hidden">Hub</span>
            </button>
            <h1 className="font-display text-base sm:text-xl font-bold tracking-tight text-zinc-900 whitespace-nowrap">
              {GAME_TITLES[activeGame]}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 sm:order-3 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenRules();
              }}
              className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-[#D8D8D0] bg-white text-zinc-700 transition-colors hover:bg-zinc-100 cursor-pointer"
              aria-label={`How to play ${GAME_TITLES[activeGame]}`}
              title="How to Play"
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenStats();
              }}
              className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-[#D8D8D0] bg-white text-zinc-700 transition-colors hover:bg-zinc-100 cursor-pointer"
              aria-label="View statistics"
              title="Statistics"
            >
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleSound();
              }}
              className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-[#D8D8D0] bg-white text-zinc-700 transition-colors hover:bg-zinc-100 cursor-pointer"
              aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
              title={soundOn ? 'Sound On' : 'Sound Off'}
            >
              {soundOn ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div
            className="flex w-full sm:w-auto sm:order-2 items-center justify-center gap-1 rounded-lg bg-[#EAEAE3] p-1 shrink-0"
            role="group"
            aria-label="Game mode selector"
          >
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onChangeMode('daily');
              }}
              className={`flex-1 sm:flex-initial rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                playMode === 'daily'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Daily
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onChangeMode('unlimited');
              }}
              className={`flex-1 sm:flex-initial rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                playMode === 'unlimited'
                  ? 'bg-zinc-900 text-white shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Unlimited
            </button>
          </div>
        </div>
      </header>
    );
  }

  // Hub Top Bar Contract: 3 zones separated by gap-8
  return (
    <header className="border-b border-[#E2E2DC] bg-[#F6F6F3]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-4 sm:px-6">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          type="button"
          onClick={() => onChangeHubFilter('all')}
          className="font-display text-2xl font-extrabold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Oddlot
        </button>

        {/* Zone 2: Clean text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600" aria-label="Hub sections">
          <button
            type="button"
            onClick={() => onChangeHubFilter('all')}
            className={`transition-colors hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer ${
              hubFilter === 'all' ? 'text-zinc-900 underline' : ''
            }`}
          >
            All Games
          </button>
          <button
            type="button"
            onClick={() => onChangeHubFilter('words')}
            className={`transition-colors hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer ${
              hubFilter === 'words' ? 'text-zinc-900 underline' : ''
            }`}
          >
            Word &amp; Trivia
          </button>
          <button
            type="button"
            onClick={() => onChangeHubFilter('sandbox')}
            className={`transition-colors hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer ${
              hubFilter === 'sandbox' ? 'text-zinc-900 underline' : ''
            }`}
          >
            Sandbox Toys
          </button>
          <button
            type="button"
            onClick={onOpenStats}
            className="transition-colors hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Your Stats
          </button>
        </nav>

        {/* Zone 3: 1 Primary CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenStats}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#D8D8D0] bg-white text-zinc-700 hover:bg-zinc-100 cursor-pointer"
            aria-label="Open stats"
          >
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onSurpriseMe}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Surprise Me
          </button>
        </div>
      </div>
    </header>
  );
}
