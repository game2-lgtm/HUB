import { Check, Infinity as InfinityIcon, Calendar } from 'lucide-react';
import { GameId, HubStats, PlayMode, getLocalDateKey } from '../utils/dailySeed';
import { HubCategoryFilter } from './HubHeader';

interface HubGameMeta {
  id: GameId;
  title: string;
  category: 'words' | 'sandbox';
  metaLine: string;
  description: string;
  image: string;
  imageAlt: string;
  fallbackBg: string;
  accentHover: string;
}

const HUB_GAMES: HubGameMeta[] = [
  {
    id: 'wordle',
    title: 'Wordle',
    category: 'words',
    metaLine: 'Word Deduction · 5 Letters · 6 Guesses',
    description:
      'Crack the secret five-letter word using color-coded letter feedback. Play today’s global puzzle or switch to endless rounds.',
    image: '/src/assets/images/hub_wordle_tiles_1796191210113.jpg',
    imageAlt: 'Tactile green, ochre, and cream letter tiles arranged in a 3x3 grid',
    fallbackBg: 'bg-emerald-50',
    accentHover: 'hover:border-emerald-700/40',
  },
  {
    id: 'krillion',
    title: 'Krillion',
    category: 'words',
    metaLine: 'Reverse Trivia · 7 Prompts · 25s Timer',
    description:
      'Think deep, not obvious. Score up to 1,000 meters per prompt by naming the rarest correct answer before the clock runs out.',
    image: '/src/assets/images/hub_krillion_dive_1796191210073.jpg',
    imageAlt: 'Yellow bathysphere submarine descending past glowing krill into deep ocean layers',
    fallbackBg: 'bg-sky-50',
    accentHover: 'hover:border-sky-700/40',
  },
  {
    id: 'alchemy',
    title: 'Infinite Alchemy',
    category: 'sandbox',
    metaLine: 'Combinatorial Craft · 100+ Discoveries',
    description:
      'Mix Water, Fire, Earth, and Wind to uncover civilization, space, and oddities. Race to today’s Daily Target or explore freely.',
    image: '/src/assets/images/hub_alchemy_craft_1796191211475.jpg',
    imageAlt: 'Brass synthesis alembic surrounded by floating element tokens',
    fallbackBg: 'bg-indigo-50',
    accentHover: 'hover:border-indigo-700/40',
  },
  {
    id: 'spend',
    title: 'Spend a Billion',
    category: 'sandbox',
    metaLine: 'Wealth Simulator · Live Itemized Receipt',
    description:
      'Burn through $100 billion on espressos, superyachts, and moon bases—or unlock the Unlimited printing press and bulk multipliers.',
    image: '/src/assets/images/hub_spend_vault_1796191211683.jpg',
    imageAlt: 'Long paper receipt tape curling next to stacked gold coins, a rocket, and a yacht',
    fallbackBg: 'bg-amber-50',
    accentHover: 'hover:border-amber-700/40',
  },
];

interface HubHomeProps {
  stats: HubStats;
  hubFilter: HubCategoryFilter;
  onChangeHubFilter: (filter: HubCategoryFilter) => void;
  onLaunchGame: (game: GameId, mode: PlayMode) => void;
}

export function HubHome({
  stats,
  hubFilter,
  onChangeHubFilter,
  onLaunchGame,
}: HubHomeProps) {
  const todayKey = getLocalDateKey();

  const dailyDoneMap: Record<GameId, boolean> = {
    wordle: stats.wordle.dailyCompletedDates.includes(todayKey),
    krillion: stats.krillion.dailyCompletedDates.includes(todayKey),
    alchemy: stats.alchemy.dailyCompletedDates.includes(todayKey),
    spend: stats.spend.dailyCompletedDates.includes(todayKey),
  };

  const completedTodayCount = Object.values(dailyDoneMap).filter(Boolean).length;

  const visibleGames =
    hubFilter === 'all'
      ? HUB_GAMES
      : HUB_GAMES.filter((g) => g.category === hubFilter);

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Editorial Hero Strip */}
      <section className="mb-6 sm:mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-[#E2E2DC] pb-6">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-zinc-500">
            Daily &amp; Unlimited Browser Arcade · {todayKey}
          </p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-zinc-900 text-balance leading-[1.08]">
            Play curious little games, every day or endlessly.
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-zinc-600 max-w-xl leading-relaxed">
            Every game pairs a fresh daily challenge with a full Unlimited Mode—so you never hit a waitwall when you want one more round.
          </p>
        </div>

        <div className="flex flex-col items-start md:items-end gap-3 shrink-0">
          <div className="text-sm text-zinc-600 tabular-nums">
            <span className="font-semibold text-zinc-900">{completedTodayCount} / 4</span> Daily Challenges Completed
          </div>

          {/* Mobile/Quick Category Segmented Control */}
          <div
            className="flex items-center gap-1 rounded-lg bg-[#EAEAE3] p-1"
            role="group"
            aria-label="Filter games by category"
          >
            <button
              type="button"
              onClick={() => onChangeHubFilter('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                hubFilter === 'all' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              All ({HUB_GAMES.length})
            </button>
            <button
              type="button"
              onClick={() => onChangeHubFilter('words')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                hubFilter === 'words' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Word &amp; Trivia
            </button>
            <button
              type="button"
              onClick={() => onChangeHubFilter('sandbox')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                hubFilter === 'sandbox' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Sandbox Toys
            </button>
          </div>
        </div>
      </section>

      {/* Game Showcase Grid */}
      <section aria-label="Games catalog" className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {visibleGames.map((game) => {
          const isDailyDone = dailyDoneMap[game.id];
          return (
            <article
              key={game.id}
              className={`group flex flex-col overflow-hidden rounded-2xl border border-[#DFDFD8] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${game.accentHover}`}
            >
              <div className={`relative aspect-[16/10] w-full overflow-hidden border-b border-[#EAEAE3] ${game.fallbackBg}`}>
                <img
                  src={game.image}
                  alt={game.imageAlt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>

              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-zinc-500">
                    <span>{game.metaLine}</span>
                    {isDailyDone && (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 shrink-0">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Daily Done
                      </span>
                    )}
                  </div>

                  <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-zinc-900">
                    {game.title}
                  </h2>

                  <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                    {game.description}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onLaunchGame(game.id, 'daily')}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
                  >
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                    <span>{isDailyDone ? 'Review Daily' : 'Play Daily'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onLaunchGame(game.id, 'unlimited')}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg border border-[#D4D4CC] bg-[#FAFAF8] px-4 py-2 text-sm font-semibold text-zinc-900 transition-colors hover:bg-[#EFEFE8] whitespace-nowrap cursor-pointer"
                  >
                    <InfinityIcon className="h-4 w-4" aria-hidden="true" />
                    <span>Unlimited Mode</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <footer className="mt-12 border-t border-[#E2E2DC] pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-zinc-500">
        <span>Oddlot Arcade · Inspired by tactile browser play</span>
        <span>Progress and daily streaks are saved locally in your browser</span>
      </footer>
    </main>
  );
}
