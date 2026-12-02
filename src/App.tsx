import { useCallback, useEffect, useState } from 'react';
import { HubCategoryFilter, HubHeader } from './components/HubHeader';
import { HubHome } from './components/HubHome';
import { WordleGame } from './components/WordleGame';
import { KrillionGame } from './components/KrillionGame';
import { AlchemyGame } from './components/AlchemyGame';
import { SpendGame } from './components/SpendGame';
import { StatsModal } from './components/StatsModal';
import { RulesModal } from './components/RulesModal';
import {
  GameId,
  getDefaultStats,
  HubStats,
  loadHubStats,
  PlayMode,
  saveHubStats,
} from './utils/dailySeed';
import { isSoundEnabled, setSoundEnabled, soundFx } from './utils/sound';

const GAME_IDS: GameId[] = ['wordle', 'krillion', 'alchemy', 'spend'];

function parseInitialParams(): {
  game: GameId | null;
  mode: PlayMode;
  autostart: boolean;
} {
  if (typeof window === 'undefined') {
    return { game: null, mode: 'daily', autostart: false };
  }
  const params = new URLSearchParams(window.location.search);
  const g = params.get('game');
  const m = params.get('mode');
  const autostart = params.get('autostart') === '1';
  const validGame = GAME_IDS.includes(g as GameId) ? (g as GameId) : null;
  const validMode: PlayMode = m === 'unlimited' ? 'unlimited' : 'daily';
  return { game: validGame, mode: validMode, autostart };
}

export default function App() {
  const initial = parseInitialParams();
  const [activeGame, setActiveGame] = useState<GameId | null>(initial.game);
  const [playMode, setPlayMode] = useState<PlayMode>(initial.mode);
  const [autostart] = useState<boolean>(initial.autostart);
  const [hubFilter, setHubFilter] = useState<HubCategoryFilter>('all');
  const [stats, setStats] = useState<HubStats>(() => loadHubStats());
  const [statsOpen, setStatsOpen] = useState<boolean>(false);
  const [rulesOpen, setRulesOpen] = useState<boolean>(false);
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());

  useEffect(() => {
    saveHubStats(stats);
  }, [stats]);

  const handleSelectGame = useCallback((game: GameId | null, mode?: PlayMode) => {
    setActiveGame(game);
    if (mode) setPlayMode(mode);
    soundFx.tap();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleSurpriseMe = useCallback(() => {
    const randomGame = GAME_IDS[Math.floor(Math.random() * GAME_IDS.length)];
    handleSelectGame(randomGame, 'unlimited');
  }, [handleSelectGame]);

  const handleToggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      return next;
    });
  }, []);

  const handleWordleResult = useCallback(
    ({
      mode,
      won,
      guesses,
      dateKey,
    }: {
      mode: PlayMode;
      won: boolean;
      guesses: number;
      dateKey: string;
    }) => {
      setStats((prev) => {
        const w = { ...prev.wordle };
        if (mode === 'daily') {
          if (!w.dailyCompletedDates.includes(dateKey)) {
            w.dailyCompletedDates = [...w.dailyCompletedDates, dateKey];
            w.dailyPlayed += 1;
            if (won) {
              w.dailyWins += 1;
              w.currentStreak += 1;
              w.maxStreak = Math.max(w.maxStreak, w.currentStreak);
              const dist = [...w.guessDistribution] as [
                number,
                number,
                number,
                number,
                number,
                number,
              ];
              dist[Math.min(5, Math.max(0, guesses - 1))] += 1;
              w.guessDistribution = dist;
            } else {
              w.currentStreak = 0;
            }
          }
        } else {
          w.unlimitedPlayed += 1;
          if (won) w.unlimitedSolved += 1;
        }
        return { ...prev, wordle: w };
      });
    },
    [],
  );

  const handleKrillionDive = useCallback(
    ({
      mode,
      totalMeters,
      krillionHits,
      dateKey,
    }: {
      mode: PlayMode;
      totalMeters: number;
      krillionHits: number;
      dateKey: string;
    }) => {
      setStats((prev) => {
        const k = { ...prev.krillion };
        k.divesCompleted += 1;
        k.krillionHits += krillionHits;
        if (mode === 'daily') {
          k.bestDailyDepth = Math.max(k.bestDailyDepth, totalMeters);
          if (!k.dailyCompletedDates.includes(dateKey)) {
            k.dailyCompletedDates = [...k.dailyCompletedDates, dateKey];
          }
        } else {
          k.bestUnlimitedDepth = Math.max(k.bestUnlimitedDepth, totalMeters);
        }
        return { ...prev, krillion: k };
      });
    },
    [],
  );

  const handleAlchemyDiscovery = useCallback(
    ({
      totalDiscovered,
      dailySolvedMoves,
      dateKey,
    }: {
      totalDiscovered: number;
      dailySolvedMoves?: number;
      dateKey: string;
    }) => {
      setStats((prev) => {
        const a = { ...prev.alchemy };
        a.totalDiscovered = Math.max(a.totalDiscovered, totalDiscovered);
        if (dailySolvedMoves !== undefined) {
          if (!a.dailyCompletedDates.includes(dateKey)) {
            a.dailyCompletedDates = [...a.dailyCompletedDates, dateKey];
          }
          a.dailyBestMoves =
            a.dailyBestMoves === null
              ? dailySolvedMoves
              : Math.min(a.dailyBestMoves, dailySolvedMoves);
        }
        return { ...prev, alchemy: a };
      });
    },
    [],
  );

  const handleSpendCheckout = useCallback(
    ({
      mode,
      totalSpent,
      totalItems,
      dateKey,
    }: {
      mode: PlayMode;
      totalSpent: number;
      totalItems: number;
      dateKey: string;
    }) => {
      setStats((prev) => {
        const s = { ...prev.spend };
        s.totalItemsBought += totalItems;
        s.biggestOrderValue = Math.max(s.biggestOrderValue, totalSpent);
        if (mode === 'daily' && !s.dailyCompletedDates.includes(dateKey)) {
          s.dailyCompletedDates = [...s.dailyCompletedDates, dateKey];
        }
        return { ...prev, spend: s };
      });
    },
    [],
  );

  const handleResetStats = useCallback(() => {
    const fresh = getDefaultStats();
    setStats(fresh);
    saveHubStats(fresh);
  }, []);

  return (
    <div className="min-h-screen bg-[#F6F6F3] text-[#18181B]">
      <HubHeader
        activeGame={activeGame}
        playMode={playMode}
        onSelectGame={handleSelectGame}
        onChangeMode={(m) => {
          setPlayMode(m);
          soundFx.tap();
        }}
        hubFilter={hubFilter}
        onChangeHubFilter={setHubFilter}
        onOpenStats={() => setStatsOpen(true)}
        onOpenRules={() => setRulesOpen(true)}
        onSurpriseMe={handleSurpriseMe}
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
      />

      {!activeGame && (
        <HubHome
          stats={stats}
          hubFilter={hubFilter}
          onChangeHubFilter={setHubFilter}
          onLaunchGame={handleSelectGame}
        />
      )}

      {activeGame === 'wordle' && (
        <WordleGame
          mode={playMode}
          onChangeMode={setPlayMode}
          onRecordResult={handleWordleResult}
          unlimitedSolvedCount={stats.wordle.unlimitedSolved}
        />
      )}

      {activeGame === 'krillion' && (
        <KrillionGame
          mode={playMode}
          onChangeMode={setPlayMode}
          autostart={autostart}
          onRecordDive={handleKrillionDive}
        />
      )}

      {activeGame === 'alchemy' && (
        <AlchemyGame
          mode={playMode}
          onChangeMode={setPlayMode}
          onRecordDiscovery={handleAlchemyDiscovery}
        />
      )}

      {activeGame === 'spend' && (
        <SpendGame mode={playMode} onRecordCheckout={handleSpendCheckout} />
      )}

      <StatsModal
        open={statsOpen}
        stats={stats}
        onClose={() => setStatsOpen(false)}
        onResetStats={handleResetStats}
      />

      <RulesModal
        game={activeGame}
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
      />
    </div>
  );
}
