import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Anchor, ArrowDown, Check, Copy, RotateCcw, SkipForward } from 'lucide-react';
import {
  evaluateKrillionAnswer,
  getDailyKrillionDive,
  getOceanZone,
  getUnlimitedKrillionDive,
  KRILLION_ROUND_COUNT,
  KRILLION_SECONDS_PER_PROMPT,
  TIER_META,
} from '../games/krillion/krillionEngine';
import { KrillionPrompt, KrillionTier } from '../games/krillion/krillionData';
import { getLocalDateKey, PlayMode } from '../utils/dailySeed';
import { soundFx } from '../utils/sound';

interface KrillionGameProps {
  mode: PlayMode;
  onChangeMode: (mode: PlayMode) => void;
  autostart: boolean;
  onRecordDive: (payload: {
    mode: PlayMode;
    totalMeters: number;
    krillionHits: number;
    dateKey: string;
  }) => void;
}

interface RoundRecord {
  prompt: KrillionPrompt;
  answer: string | null;
  tier: KrillionTier | null;
  meters: number;
  points: number;
  timedOut: boolean;
}

type DivePhase = 'title' | 'playing' | 'reveal' | 'summary';

const TIER_PILL_STYLES: Record<KrillionTier, string> = {
  plankton: 'bg-slate-100 text-slate-800 border-slate-300',
  'too-clever': 'bg-amber-100 text-amber-900 border-amber-300',
  schooler: 'bg-sky-100 text-sky-900 border-sky-300',
  rare: 'bg-teal-100 text-teal-900 border-teal-300',
  'deep-cut': 'bg-indigo-100 text-indigo-900 border-indigo-300',
  krillion: 'bg-rose-100 text-rose-900 border-rose-300',
};

function getDailyKrillionKey(dateKey: string): string {
  return `oddlot_krillion_daily_v1_${dateKey}`;
}

export function KrillionGame({
  mode,
  onChangeMode,
  autostart,
  onRecordDive,
}: KrillionGameProps) {
  const dateKey = getLocalDateKey();
  const [phase, setPhase] = useState<DivePhase>(autostart ? 'playing' : 'title');
  const [prompts, setPrompts] = useState<KrillionPrompt[]>(() =>
    mode === 'daily' ? getDailyKrillionDive(dateKey) : getUnlimitedKrillionDive(),
  );
  const [roundIdx, setRoundIdx] = useState<number>(0);
  const [records, setRecords] = useState<RoundRecord[]>([]);
  const [timeLeft, setTimeLeft] = useState<number>(KRILLION_SECONDS_PER_PROMPT);
  const [guessInput, setGuessInput] = useState<string>('');
  const [rejectMsg, setRejectMsg] = useState<string | null>(null);
  const [shakeInput, setShakeInput] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const seenPromptIdsRef = useRef<string[]>([]);

  // Mirror state to document.body.dataset.state
  useEffect(() => {
    const bodyState =
      phase === 'title' ? 'title' : phase === 'summary' ? 'gameover' : 'playing';
    document.body.dataset.state = bodyState;
    return () => {
      delete document.body.dataset.state;
    };
  }, [phase]);

  // Load daily saved dive or reset for mode change
  useEffect(() => {
    setRejectMsg(null);
    setGuessInput('');
    setCopied(false);

    if (mode === 'daily') {
      const dailyPrompts = getDailyKrillionDive(dateKey);
      setPrompts(dailyPrompts);
      try {
        const raw = localStorage.getItem(getDailyKrillionKey(dateKey));
        if (raw) {
          const saved = JSON.parse(raw) as { dateKey: string; records: RoundRecord[] };
          if (saved.dateKey === dateKey && saved.records?.length === KRILLION_ROUND_COUNT) {
            setRecords(saved.records);
            setPhase('summary');
            return;
          }
        }
      } catch {
        // Ignore storage errors
      }
      setRecords([]);
      setRoundIdx(0);
      setTimeLeft(KRILLION_SECONDS_PER_PROMPT);
      setPhase(autostart ? 'playing' : 'title');
    } else {
      const fresh = getUnlimitedKrillionDive(seenPromptIdsRef.current);
      seenPromptIdsRef.current = [...seenPromptIdsRef.current.slice(-14), ...fresh.map((p) => p.id)];
      setPrompts(fresh);
      setRecords([]);
      setRoundIdx(0);
      setTimeLeft(KRILLION_SECONDS_PER_PROMPT);
      setPhase(autostart ? 'playing' : 'title');
    }
  }, [mode, dateKey, autostart]);

  const startDive = useCallback(() => {
    if (mode === 'unlimited' && phase === 'summary') {
      const fresh = getUnlimitedKrillionDive(seenPromptIdsRef.current);
      seenPromptIdsRef.current = [...seenPromptIdsRef.current.slice(-14), ...fresh.map((p) => p.id)];
      setPrompts(fresh);
    }
    setRecords([]);
    setRoundIdx(0);
    setGuessInput('');
    setRejectMsg(null);
    setTimeLeft(KRILLION_SECONDS_PER_PROMPT);
    setPhase('playing');
    soundFx.tap();
  }, [mode, phase]);

  // Enter / Space shortcut on title screen
  useEffect(() => {
    if (phase !== 'title') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        startDive();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, startDive]);

  // Focus input when entering active playing round
  useEffect(() => {
    if (phase === 'playing') {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [phase, roundIdx]);

  const finishRound = useCallback(
    (record: RoundRecord) => {
      const nextRecords = [...records, record];
      setRecords(nextRecords);
      setPhase('reveal');

      if (nextRecords.length === KRILLION_ROUND_COUNT) {
        const totalMeters = nextRecords.reduce((sum, r) => sum + r.meters, 0);
        const krillionHits = nextRecords.filter((r) => r.tier === 'krillion').length;
        onRecordDive({
          mode,
          totalMeters,
          krillionHits,
          dateKey,
        });
        if (mode === 'daily') {
          try {
            localStorage.setItem(
              getDailyKrillionKey(dateKey),
              JSON.stringify({ dateKey, records: nextRecords }),
            );
          } catch {
            // Ignore
          }
        }
      }
    },
    [records, mode, dateKey, onRecordDive],
  );

  // 25s Countdown Timer
  useEffect(() => {
    if (phase !== 'playing') return;
    const startMs = performance.now();
    const initial = KRILLION_SECONDS_PER_PROMPT;
    const timerId = window.setInterval(() => {
      const elapsed = (performance.now() - startMs) / 1000;
      const remaining = Math.max(0, initial - elapsed);
      setTimeLeft(remaining);
      if (remaining <= 0) {
        window.clearInterval(timerId);
        soundFx.error();
        finishRound({
          prompt: prompts[roundIdx],
          answer: null,
          tier: null,
          meters: 0,
          points: 0,
          timedOut: true,
        });
      }
    }, 100);
    return () => window.clearInterval(timerId);
  }, [phase, roundIdx, prompts, finishRound]);

  const handleSubmitGuess = (e: FormEvent) => {
    e.preventDefault();
    if (phase !== 'playing') return;
    const currentPrompt = prompts[roundIdx];
    const result = evaluateKrillionAnswer(guessInput, currentPrompt);

    if (!result.valid || !result.tier) {
      setShakeInput(true);
      setRejectMsg('Not recognized in this category — keep trying before time runs out!');
      soundFx.error();
      setTimeout(() => setShakeInput(false), 360);
      return;
    }

    const tierIndexMap: Record<KrillionTier, number> = {
      plankton: 0,
      'too-clever': 1,
      schooler: 2,
      rare: 3,
      'deep-cut': 4,
      krillion: 5,
    };
    soundFx.diveDeep(tierIndexMap[result.tier]);

    finishRound({
      prompt: currentPrompt,
      answer: result.canonicalAnswer || guessInput.trim(),
      tier: result.tier,
      meters: result.meters,
      points: result.points,
      timedOut: false,
    });
  };

  const handlePass = () => {
    if (phase !== 'playing') return;
    soundFx.tap();
    finishRound({
      prompt: prompts[roundIdx],
      answer: null,
      tier: null,
      meters: 0,
      points: 0,
      timedOut: false,
    });
  };

  const handleNextRound = () => {
    if (roundIdx + 1 >= prompts.length) {
      setPhase('summary');
      soundFx.success();
    } else {
      setRoundIdx((i) => i + 1);
      setGuessInput('');
      setRejectMsg(null);
      setTimeLeft(KRILLION_SECONDS_PER_PROMPT);
      setPhase('playing');
      soundFx.tap();
    }
  };

  const totalMeters = records.reduce((sum, r) => sum + r.meters, 0);
  const currentZone = getOceanZone(totalMeters);
  const depthPct = Math.min(100, (totalMeters / 7000) * 100);
  const currentPrompt = prompts[roundIdx];
  const latestRecord = records[records.length - 1];

  const handleCopySummary = () => {
    const tierIcons: Record<KrillionTier, string> = {
      plankton: '⚪',
      'too-clever': '🟡',
      schooler: '🔵',
      rare: '🟢',
      'deep-cut': '🟣',
      krillion: '🔴',
    };
    const rowLine = records
      .map((r) => (r.tier ? tierIcons[r.tier] : '✖️'))
      .join('');
    const text = `Oddlot Krillion (${mode === 'daily' ? dateKey : 'Unlimited'})\nDepth: ${totalMeters.toLocaleString()}m / 7,000m (${currentZone.name})\n${rowLine}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // TITLE / BRIEFING SCREEN
  if (phase === 'title') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="overflow-hidden rounded-2xl border border-[#CED9E0] bg-gradient-to-b from-[#E6F4FA] via-[#F2F8FB] to-white p-6 sm:p-10 shadow-sm">
          <div className="flex flex-col items-center text-center">
            {/* Custom Inline SVG Bathysphere Emblem */}
            <svg
              viewBox="0 0 96 96"
              className="h-20 w-20 text-sky-900"
              aria-hidden="true"
            >
              <line x1="48" y1="2" x2="48" y2="20" stroke="#0C4A6E" strokeWidth="3" strokeLinecap="round" />
              <circle cx="48" cy="48" r="24" fill="#FACC15" stroke="#0C4A6E" strokeWidth="3" />
              <circle cx="48" cy="48" r="10" fill="#0EA5E9" stroke="#0C4A6E" strokeWidth="3" />
              <circle cx="45" cy="45" r="3" fill="#E0F2FE" />
              <rect x="69" y="42" width="7" height="12" rx="2" fill="#0C4A6E" />
              <path d="M48 72 L48 84 M41 80 Q48 90 55 80" fill="none" stroke="#0C4A6E" strokeWidth="3" strokeLinecap="round" />
            </svg>

            <h2 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 text-balance">
              Think deep, not obvious.
            </h2>
            <p className="mt-2 max-w-lg text-sm sm:text-base text-zinc-600 leading-relaxed">
              Answer 7 open-ended prompts in 25 seconds each. Mainstream answers keep you near the surface—obscure valid answers dive up to 1,000 meters per round.
            </p>

            {/* Rarity Tier Scale */}
            <div className="mt-6 grid w-full grid-cols-2 gap-2 text-left sm:grid-cols-3">
              {(Object.keys(TIER_META) as KrillionTier[]).map((t) => {
                const m = TIER_META[t];
                return (
                  <div
                    key={t}
                    className="rounded-lg border border-[#DCE6EC] bg-white px-3 py-2"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-zinc-900">
                      <span>{m.label}</span>
                      <span className="font-mono tabular-nums text-sky-800">{m.meters}m</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              data-start="true"
              onClick={startDive}
              className="mt-7 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-sky-700 px-7 py-3 text-base font-bold text-white shadow-sm transition-colors hover:bg-sky-800 cursor-pointer"
            >
              <Anchor className="h-4 w-4" aria-hidden="true" />
              <span>{mode === 'daily' ? `Start Daily Dive (${dateKey})` : 'Start Unlimited Dive'}</span>
            </button>

            <p className="mt-3 text-xs text-zinc-500">
              Press Enter or Space to launch
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-5 sm:px-6 sm:py-8">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[220px_1fr]">
        {/* Ocean Depth Gauge Column */}
        <aside
          aria-label="Ocean depth gauge"
          className="flex flex-row md:flex-col items-center md:items-stretch justify-between gap-4 rounded-2xl border border-[#CBD8E2] bg-gradient-to-b from-[#0EA5E9]/15 via-[#0369A1]/20 to-[#0F172A]/90 p-4 text-zinc-900"
        >
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-900">
              Current Depth
            </span>
            <span
              className="font-mono text-2xl sm:text-3xl font-bold text-zinc-950 tabular-nums"
              data-testid="krillion-depth"
            >
              {totalMeters.toLocaleString()}m
            </span>
            <span className="text-xs font-medium text-sky-950">
              {currentZone.name}
            </span>
          </div>

          {/* Vertical Bathysphere Track (desktop) / Compact Bar (mobile) */}
          <div className="relative flex-1 md:min-h-[210px] w-full max-w-[140px] md:max-w-none rounded-xl bg-gradient-to-b from-sky-200/70 via-sky-700/75 to-slate-950/90 p-2 overflow-hidden border border-sky-900/20">
            <div className="hidden md:flex h-full flex-col justify-between text-[10px] font-mono font-bold pointer-events-none">
              <span className="text-sky-950">0m</span>
              <span className="text-white/95">3,500m</span>
              <span className="text-white/95">7,000m</span>
            </div>
            <div
              className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center justify-center transition-all duration-500"
              style={{ top: `calc(${Math.min(86, depthPct)}% + 6px)` }}
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-sky-950 bg-yellow-400 text-xs shadow">
                <ArrowDown className="h-3.5 w-3.5 text-sky-950" aria-hidden="true" />
              </span>
            </div>
            {/* Mobile bar fill */}
            <div className="md:hidden h-3 w-full rounded-full bg-white/30 overflow-hidden">
              <div
                className="h-full bg-yellow-400 transition-all duration-500"
                style={{ width: `${depthPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 justify-center">
            {Array.from({ length: KRILLION_ROUND_COUNT }).map((_, i) => {
              const rec = records[i];
              const isCurrent = phase !== 'summary' && i === roundIdx;
              return (
                <span
                  key={i}
                  className={`h-2.5 w-2.5 rounded-full transition-colors ${
                    rec
                      ? rec.meters > 0
                        ? 'bg-emerald-400'
                        : 'bg-zinc-400'
                      : isCurrent
                        ? 'bg-yellow-400 ring-2 ring-sky-900'
                        : 'bg-white/40'
                  }`}
                  title={`Prompt ${i + 1}`}
                />
              );
            })}
          </div>
        </aside>

        {/* Main Prompt / Reveal / Summary Card */}
        <section className="rounded-2xl border border-[#DFDFD8] bg-white p-5 sm:p-7 shadow-xs">
          {phase === 'playing' && currentPrompt && (
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                <span>
                  Prompt <strong className="text-zinc-900 tabular-nums">{roundIdx + 1} / {KRILLION_ROUND_COUNT}</strong> · {currentPrompt.category}
                </span>
                <span
                  className={`font-mono text-sm font-bold tabular-nums ${
                    timeLeft <= 6 ? 'text-rose-700' : 'text-sky-800'
                  }`}
                  data-testid="krillion-timer"
                >
                  {Math.ceil(timeLeft)}s
                </span>
              </div>

              {/* Countdown Bar */}
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EAEAE3]">
                <div
                  className={`h-full origin-left transition-transform duration-100 ${
                    timeLeft <= 6 ? 'bg-rose-600' : 'bg-sky-600'
                  }`}
                  style={{
                    transform: `scaleX(${Math.max(0, timeLeft / KRILLION_SECONDS_PER_PROMPT)})`,
                  }}
                />
              </div>

              <h2 className="mt-5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 text-balance leading-snug">
                {currentPrompt.prompt}
              </h2>
              <p className="mt-1.5 text-xs text-zinc-500">
                {currentPrompt.constraintHint}
              </p>

              <form onSubmit={handleSubmitGuess} className="mt-6 space-y-3">
                <div className={shakeInput ? 'animate-row-shake' : ''}>
                  <label htmlFor="krillion-answer-input" className="sr-only">
                    Type an obscure valid answer
                  </label>
                  <input
                    id="krillion-answer-input"
                    ref={inputRef}
                    type="text"
                    value={guessInput}
                    onChange={(e) => {
                      setGuessInput(e.target.value);
                      if (rejectMsg) setRejectMsg(null);
                    }}
                    placeholder="Type an obscure valid answer..."
                    autoComplete="off"
                    className="w-full rounded-xl border-2 border-[#D4D4CC] bg-[#FAFAF8] px-4 py-3 text-base font-medium text-zinc-900 placeholder:text-zinc-400 focus:border-sky-700 focus:bg-white focus:outline-none"
                  />
                </div>

                {rejectMsg && (
                  <p className="text-xs font-semibold text-rose-700" role="alert">
                    {rejectMsg}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="submit"
                    className="min-h-[44px] flex-1 rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-sky-800 cursor-pointer"
                  >
                    Lock In Answer
                  </button>
                  <button
                    type="button"
                    onClick={handlePass}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#D4D4CC] bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                  >
                    <SkipForward className="h-4 w-4" aria-hidden="true" />
                    <span>Pass</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {phase === 'reveal' && latestRecord && (
            <div className="animate-float-up" data-testid="krillion-reveal">
              <div className="flex items-center justify-between text-xs text-zinc-500">
                <span>Prompt {roundIdx + 1} Result · {latestRecord.prompt.category}</span>
                <span className="font-mono font-bold text-sky-800 tabular-nums">
                  +{latestRecord.meters}m
                </span>
              </div>

              <div className="mt-4 rounded-xl border border-[#E2E2DC] bg-[#F9F9F6] p-4">
                {latestRecord.tier ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-2xl font-extrabold text-zinc-900">
                        {latestRecord.answer}
                      </span>
                      <span
                        className={`rounded-md border px-2.5 py-1 text-xs font-bold ${
                          TIER_PILL_STYLES[latestRecord.tier]
                        }`}
                      >
                        {TIER_META[latestRecord.tier].label} · {latestRecord.meters}m
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-600">
                      {TIER_META[latestRecord.tier].description}
                    </p>
                  </>
                ) : (
                  <div>
                    <div className="font-display text-xl font-bold text-zinc-900">
                      {latestRecord.timedOut ? 'Time Expired — Surface Stall (0m)' : 'Passed (0m)'}
                    </div>
                    <p className="mt-1 text-xs text-zinc-600">
                      No depth gained on this prompt. Check out what would have scored deep below!
                    </p>
                  </div>
                )}
              </div>

              {/* Tier Breakdown Explorer */}
              <div className="mt-4 space-y-2">
                <p className="text-xs font-semibold text-zinc-700">
                  Sample answers from the ocean layers:
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(['plankton', 'too-clever', 'rare', 'krillion'] as KrillionTier[]).map((t) => {
                    const samples = latestRecord.prompt.tiers[t].slice(0, 3);
                    if (samples.length === 0) return null;
                    return (
                      <div key={t} className="rounded-lg border border-[#EAEAE3] bg-white px-3 py-2">
                        <div className="flex items-center justify-between text-[11px] font-bold text-zinc-800">
                          <span>{TIER_META[t].label}</span>
                          <span className="font-mono text-zinc-500 tabular-nums">
                            {TIER_META[t].meters}m
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-600 truncate">
                          {samples.join(', ')}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={handleNextRound}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-zinc-900 py-3 text-sm font-bold text-white hover:bg-zinc-800 cursor-pointer"
              >
                {roundIdx + 1 >= prompts.length ? 'View Dive Summary' : 'Next Depth →'}
              </button>
            </div>
          )}

          {phase === 'summary' && (
            <div className="animate-float-up" data-testid="krillion-summary">
              <div className="border-b border-[#EAEAE3] pb-4">
                <p className="text-xs font-semibold text-sky-800">
                  {mode === 'daily' ? `Daily Dive Complete · ${dateKey}` : 'Unlimited Dive Complete'}
                </p>
                <h2 className="mt-1 font-display text-3xl font-extrabold text-zinc-900 tabular-nums">
                  {totalMeters.toLocaleString()}m / 7,000m
                </h2>
                <p className="mt-1 text-sm text-zinc-600">
                  Reached the <strong className="text-zinc-900">{currentZone.name}</strong> ({currentZone.depthTag})
                </p>
              </div>

              <div className="mt-4 divide-y divide-[#EFEFE8]">
                {records.map((rec, i) => (
                  <div key={rec.prompt.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <div className="text-xs text-zinc-500 truncate">
                        {i + 1}. {rec.prompt.prompt}
                      </div>
                      <div className="font-semibold text-zinc-900 truncate">
                        {rec.answer || (rec.timedOut ? 'Timed Out' : 'Passed')}
                        {rec.tier && (
                          <span className="ml-2 text-xs font-medium text-zinc-500">
                            ({TIER_META[rec.tier].label})
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="font-mono text-sm font-bold text-sky-800 tabular-nums shrink-0">
                      {rec.meters}m
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#D4D4CC] bg-[#FAFAF8] px-4 py-2 text-xs font-semibold text-zinc-900 hover:bg-[#EFEFE8] cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Share Dive</span>
                    </>
                  )}
                </button>

                {mode === 'unlimited' ? (
                  <button
                    type="button"
                    data-start="true"
                    onClick={startDive}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-5 py-2 text-sm font-bold text-white hover:bg-sky-800 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Dive Again</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onChangeMode('unlimited')}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-5 py-2 text-sm font-bold text-white hover:bg-zinc-800 cursor-pointer"
                  >
                    <span>Play Unlimited Dives</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
