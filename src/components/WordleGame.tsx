import { useCallback, useEffect, useMemo, useState } from 'react';
import { Copy, RotateCcw, ShieldAlert, Check } from 'lucide-react';
import {
  evaluateGuess,
  formatShareGrid,
  getDailyWordleTarget,
  getRandomWordleTarget,
  GuessEvaluation,
  isValidWordleGuess,
  MAX_GUESSES,
  mergeKeyboardStates,
  TileStatus,
  validateHardMode,
  WORD_LENGTH,
} from '../games/wordle/wordleEngine';
import { getLocalDateKey, PlayMode } from '../utils/dailySeed';
import { soundFx } from '../utils/sound';

interface WordleGameProps {
  mode: PlayMode;
  onChangeMode: (mode: PlayMode) => void;
  onRecordResult: (payload: {
    mode: PlayMode;
    won: boolean;
    guesses: number;
    dateKey: string;
  }) => void;
  unlimitedSolvedCount: number;
}

interface PersistedDailyWordle {
  dateKey: string;
  target: string;
  evaluations: GuessEvaluation[];
  status: 'playing' | 'won' | 'lost';
  hardMode: boolean;
}

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
];

function getDailyStorageKey(dateKey: string): string {
  return `oddlot_wordle_daily_v1_${dateKey}`;
}

export function WordleGame({
  mode,
  onChangeMode,
  onRecordResult,
  unlimitedSolvedCount,
}: WordleGameProps) {
  const dateKey = getLocalDateKey();

  const [target, setTarget] = useState<string>(() => getDailyWordleTarget(dateKey));
  const [evaluations, setEvaluations] = useState<GuessEvaluation[]>([]);
  const [currentGuess, setCurrentGuess] = useState<string>('');
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [hardMode, setHardMode] = useState<boolean>(false);
  const [shakeRow, setShakeRow] = useState<boolean>(false);
  const [revealingRow, setRevealingRow] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [seenUnlimited, setSeenUnlimited] = useState<string[]>([]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  // Load state when mode or dateKey changes
  useEffect(() => {
    setCurrentGuess('');
    setRevealingRow(null);
    setCopied(false);

    if (mode === 'daily') {
      const dailyTarget = getDailyWordleTarget(dateKey);
      try {
        const raw = localStorage.getItem(getDailyStorageKey(dateKey));
        if (raw) {
          const parsed = JSON.parse(raw) as PersistedDailyWordle;
          if (parsed.dateKey === dateKey && parsed.target === dailyTarget) {
            setTarget(parsed.target);
            setEvaluations(parsed.evaluations);
            setStatus(parsed.status);
            setHardMode(Boolean(parsed.hardMode));
            return;
          }
        }
      } catch {
        // Ignore storage errors
      }
      setTarget(dailyTarget);
      setEvaluations([]);
      setStatus('playing');
    } else {
      const fresh = getRandomWordleTarget(seenUnlimited);
      setTarget(fresh);
      setSeenUnlimited((prev) => [...prev.slice(-25), fresh]);
      setEvaluations([]);
      setStatus('playing');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, dateKey]);

  // Persist daily state
  useEffect(() => {
    if (mode !== 'daily') return;
    const payload: PersistedDailyWordle = {
      dateKey,
      target,
      evaluations,
      status,
      hardMode,
    };
    try {
      localStorage.setItem(getDailyStorageKey(dateKey), JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }, [mode, dateKey, target, evaluations, status, hardMode]);

  const startNextUnlimitedWord = useCallback(() => {
    const fresh = getRandomWordleTarget([...seenUnlimited, target]);
    setSeenUnlimited((prev) => [...prev.slice(-25), fresh]);
    setTarget(fresh);
    setEvaluations([]);
    setCurrentGuess('');
    setStatus('playing');
    setRevealingRow(null);
    setCopied(false);
    soundFx.tap();
  }, [seenUnlimited, target]);

  const triggerShake = useCallback(
    (reason: string) => {
      setShakeRow(true);
      soundFx.error();
      showToast(reason);
      setTimeout(() => setShakeRow(false), 380);
    },
    [showToast],
  );

  const submitGuess = useCallback(() => {
    if (status !== 'playing') return;
    if (currentGuess.length < WORD_LENGTH) {
      triggerShake('Not enough letters');
      return;
    }
    if (!isValidWordleGuess(currentGuess)) {
      triggerShake('Not in word list');
      return;
    }
    if (hardMode) {
      const check = validateHardMode(currentGuess, evaluations);
      if (!check.valid) {
        triggerShake(check.reason || 'Must use revealed hints');
        return;
      }
    }

    const rowIdx = evaluations.length;
    const statuses = evaluateGuess(currentGuess, target);
    const nextEvals = [...evaluations, { guess: currentGuess, statuses }];

    setEvaluations(nextEvals);
    setCurrentGuess('');
    setRevealingRow(rowIdx);
    soundFx.flip();

    const isWin = statuses.every((s) => s === 'correct');
    const isLoss = !isWin && nextEvals.length >= MAX_GUESSES;

    setTimeout(() => {
      setRevealingRow(null);
      if (isWin) {
        setStatus('won');
        soundFx.success();
        onRecordResult({
          mode,
          won: true,
          guesses: nextEvals.length,
          dateKey,
        });
      } else if (isLoss) {
        setStatus('lost');
        soundFx.error();
        onRecordResult({
          mode,
          won: false,
          guesses: MAX_GUESSES,
          dateKey,
        });
      }
    }, 440);
  }, [
    status,
    currentGuess,
    hardMode,
    evaluations,
    target,
    triggerShake,
    onRecordResult,
    mode,
    dateKey,
  ]);

  const handleKeyInput = useCallback(
    (key: string) => {
      if (status !== 'playing' || revealingRow !== null) return;
      if (key === 'ENTER') {
        submitGuess();
      } else if (key === 'BACK' || key === 'BACKSPACE') {
        if (currentGuess.length > 0) {
          setCurrentGuess((prev) => prev.slice(0, -1));
          soundFx.tap();
        }
      } else if (/^[A-Z]$/.test(key) && currentGuess.length < WORD_LENGTH) {
        setCurrentGuess((prev) => prev + key);
        soundFx.tap();
      }
    },
    [status, revealingRow, currentGuess.length, submitGuess],
  );

  // Physical keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

      if (e.key === 'Enter') {
        e.preventDefault();
        handleKeyInput('ENTER');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleKeyInput('BACK');
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        handleKeyInput(e.key.toUpperCase());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKeyInput]);

  const keyboardStates = useMemo(() => mergeKeyboardStates(evaluations), [evaluations]);

  const handleCopyShare = () => {
    const label = mode === 'daily' ? `Daily ${dateKey}` : 'Unlimited';
    const text = formatShareGrid(evaluations, status === 'won', label);
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const tileClasses = (tileStatus: TileStatus): string => {
    switch (tileStatus) {
      case 'correct':
        return 'border-emerald-700 bg-emerald-700 text-white';
      case 'present':
        return 'border-amber-600 bg-amber-600 text-white';
      case 'absent':
        return 'border-zinc-600 bg-zinc-600 text-white';
      case 'tbd':
        return 'border-zinc-800 bg-white text-zinc-900 animate-wordle-pop';
      default:
        return 'border-[#D4D4CC] bg-white text-zinc-900';
    }
  };

  const keyClasses = (key: string): string => {
    const st = keyboardStates[key];
    if (st === 'correct') return 'bg-emerald-700 text-white border-emerald-800';
    if (st === 'present') return 'bg-amber-600 text-white border-amber-700';
    if (st === 'absent') return 'bg-zinc-500 text-white border-zinc-600';
    return 'bg-[#E7E7E0] text-zinc-900 border-[#D5D5CC] hover:bg-[#DCDCD3]';
  };

  const canToggleHardMode = evaluations.length === 0 || status !== 'playing';

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center px-3 py-4 sm:px-4 sm:py-6">
      {/* Sub-header mode strip */}
      <div className="mb-3 flex w-full items-center justify-between gap-2 text-xs text-zinc-600">
        <div className="flex items-center gap-2 tabular-nums">
          <span className="font-semibold text-zinc-900">
            {mode === 'daily' ? `Daily · ${dateKey}` : 'Unlimited Mode'}
          </span>
          {mode === 'unlimited' && (
            <>
              <span aria-hidden="true">·</span>
              <span>Solved: {unlimitedSolvedCount}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!canToggleHardMode}
            onClick={(e) => {
              e.currentTarget.blur();
              setHardMode((v) => !v);
            }}
            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              hardMode
                ? 'border-amber-700 bg-amber-50 text-amber-900'
                : 'border-[#D8D8D0] bg-white text-zinc-700 hover:bg-zinc-100'
            }`}
            title={
              canToggleHardMode
                ? 'Hard Mode requires using all revealed clues'
                : 'Hard Mode can only be changed before your first guess'
            }
          >
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hard: {hardMode ? 'On' : 'Off'}</span>
          </button>

          {mode === 'unlimited' && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                startNextUnlimitedWord();
              }}
              className="inline-flex items-center gap-1 rounded-md border border-[#D8D8D0] bg-white px-2.5 py-1 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Word</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Toast */}
      <div className="h-7 flex items-center justify-center mb-1" aria-live="polite">
        {toast && (
          <div className="rounded-md bg-zinc-900 px-3 py-1 text-xs font-semibold text-white shadow-sm animate-float-up">
            {toast}
          </div>
        )}
      </div>

      {/* 5x6 Tile Grid */}
      <div
        className="grid grid-rows-6 gap-1.5 sm:gap-2"
        role="grid"
        aria-label="Wordle letter grid"
        data-testid="wordle-grid"
      >
        {Array.from({ length: MAX_GUESSES }).map((_, rowIdx) => {
          const submitted = evaluations[rowIdx];
          const isCurrentRow = rowIdx === evaluations.length && status === 'playing';
          const isShaking = isCurrentRow && shakeRow;
          const isRevealing = rowIdx === revealingRow;

          return (
            <div
              key={rowIdx}
              role="row"
              className={`grid grid-cols-5 gap-1.5 sm:gap-2 ${isShaking ? 'animate-row-shake' : ''}`}
            >
              {Array.from({ length: WORD_LENGTH }).map((__, colIdx) => {
                let letter = '';
                let tileStatus: TileStatus = 'empty';
                if (submitted) {
                  letter = submitted.guess[colIdx];
                  tileStatus = submitted.statuses[colIdx];
                } else if (isCurrentRow) {
                  letter = currentGuess[colIdx] || '';
                  tileStatus = letter ? 'tbd' : 'empty';
                }

                return (
                  <div
                    key={colIdx}
                    role="gridcell"
                    aria-label={letter ? `${letter} ${tileStatus}` : 'empty'}
                    style={
                      isRevealing
                        ? { animationDelay: `${colIdx * 70}ms` }
                        : status === 'won' && rowIdx === evaluations.length - 1
                          ? { animationDelay: `${colIdx * 55}ms` }
                          : undefined
                    }
                    className={`flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-lg border-2 font-display text-2xl font-extrabold uppercase select-none transition-colors ${tileClasses(
                      tileStatus,
                    )} ${isRevealing ? 'animate-wordle-flip' : ''} ${
                      status === 'won' && rowIdx === evaluations.length - 1
                        ? 'animate-tile-bounce'
                        : ''
                    }`}
                  >
                    {letter}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* End-of-Round Result Banner */}
      {status !== 'playing' && (
        <div
          className="mt-4 w-full rounded-xl border border-[#DFDFD8] bg-white p-4 text-center shadow-xs animate-float-up"
          data-testid="wordle-result"
        >
          <p className="font-display text-lg font-bold text-zinc-900">
            {status === 'won'
              ? `Solved in ${evaluations.length} / ${MAX_GUESSES}!`
              : `The word was ${target}`}
          </p>
          <p className="mt-0.5 text-xs text-zinc-500">
            {mode === 'daily'
              ? 'Today’s daily puzzle is complete.'
              : 'Ready for another round?'}
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleCopyShare}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4D4CC] bg-[#FAFAF8] px-3.5 py-2 text-xs font-semibold text-zinc-900 hover:bg-[#EFEFE8] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Copied Grid</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Share Grid</span>
                </>
              )}
            </button>

            {mode === 'unlimited' ? (
              <button
                type="button"
                onClick={startNextUnlimitedWord}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Next Word</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onChangeMode('unlimited')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 cursor-pointer"
              >
                <span>Play Unlimited Mode</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Responsive On-Screen Keyboard */}
      <div
        className="mt-4 w-full max-w-[500px] space-y-1.5 select-none"
        aria-label="On-screen keyboard"
      >
        {KEYBOARD_ROWS.map((row, idx) => (
          <div
            key={idx}
            className={`flex justify-center gap-1 sm:gap-1.5 ${idx === 1 ? 'px-3 sm:px-5' : ''}`}
          >
            {row.map((key) => {
              const isAction = key === 'ENTER' || key === 'BACK';
              return (
                <button
                  key={key}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleKeyInput(key);
                  }}
                  aria-label={key === 'BACK' ? 'Backspace' : key}
                  className={`flex min-h-[46px] items-center justify-center rounded-md border font-sans text-xs sm:text-sm font-bold transition-transform active:scale-95 cursor-pointer ${
                    isAction ? 'px-2.5 sm:px-3.5 flex-[1.4]' : 'flex-1'
                  } ${keyClasses(key)}`}
                >
                  {key === 'BACK' ? '⌫' : key}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
