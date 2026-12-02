import { useEffect, useMemo, useState } from 'react';
import { Lightbulb, RotateCcw, Search, Sparkles, Check } from 'lucide-react';
import { ALCHEMY_ELEMENTS, AlchemyElement } from '../games/alchemy/alchemyData';
import {
  combineElements,
  getDailyAlchemyTarget,
  getNextCraftHint,
  STARTING_ELEMENT_IDS,
  TOTAL_ALCHEMY_COUNT,
} from '../games/alchemy/alchemyEngine';
import { getLocalDateKey, PlayMode } from '../utils/dailySeed';
import { soundFx } from '../utils/sound';

interface AlchemyGameProps {
  mode: PlayMode;
  onChangeMode: (mode: PlayMode) => void;
  onRecordDiscovery: (payload: {
    totalDiscovered: number;
    dailySolvedMoves?: number;
    dateKey: string;
  }) => void;
}

const STORAGE_UNLIMITED_KEY = 'oddlot_alchemy_unlimited_v1';

export function AlchemyGame({
  mode,
  onChangeMode,
  onRecordDiscovery,
}: AlchemyGameProps) {
  const dateKey = getLocalDateKey();
  const dailyTarget = useMemo(() => getDailyAlchemyTarget(dateKey), [dateKey]);

  const [discoveredIds, setDiscoveredIds] = useState<string[]>(STARTING_ELEMENT_IDS);
  const [slotA, setSlotA] = useState<string | null>(null);
  const [slotB, setSlotB] = useState<string | null>(null);
  const [moves, setMoves] = useState<number>(0);
  const [reactionMsg, setReactionMsg] = useState<{
    text: string;
    tone: 'new' | 'known' | 'none';
  } | null>(null);
  const [hintText, setHintText] = useState<string | null>(null);
  const [search, setSearch] = useState<string>('');
  const [dailySolved, setDailySolved] = useState<boolean>(false);

  // Load saved progress per mode
  useEffect(() => {
    setSlotA(null);
    setSlotB(null);
    setReactionMsg(null);
    setHintText(null);
    setSearch('');

    if (mode === 'daily') {
      try {
        const raw = localStorage.getItem(`oddlot_alchemy_daily_v1_${dateKey}`);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            discoveredIds: string[];
            moves: number;
            solved: boolean;
          };
          setDiscoveredIds(parsed.discoveredIds || STARTING_ELEMENT_IDS);
          setMoves(parsed.moves || 0);
          setDailySolved(Boolean(parsed.solved));
          return;
        }
      } catch {
        // Ignore
      }
      setDiscoveredIds(STARTING_ELEMENT_IDS);
      setMoves(0);
      setDailySolved(false);
    } else {
      try {
        const raw = localStorage.getItem(STORAGE_UNLIMITED_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as string[];
          if (Array.isArray(parsed) && parsed.length >= 4) {
            setDiscoveredIds(parsed);
            setMoves(0);
            setDailySolved(false);
            return;
          }
        }
      } catch {
        // Ignore
      }
      setDiscoveredIds(STARTING_ELEMENT_IDS);
      setMoves(0);
      setDailySolved(false);
    }
  }, [mode, dateKey]);

  // Persist
  useEffect(() => {
    if (mode === 'daily') {
      try {
        localStorage.setItem(
          `oddlot_alchemy_daily_v1_${dateKey}`,
          JSON.stringify({ discoveredIds, moves, solved: dailySolved }),
        );
      } catch {
        // Ignore
      }
    } else {
      try {
        localStorage.setItem(STORAGE_UNLIMITED_KEY, JSON.stringify(discoveredIds));
      } catch {
        // Ignore
      }
    }
  }, [mode, dateKey, discoveredIds, moves, dailySolved]);

  const executeCombine = (idA: string, idB: string) => {
    const nextMoves = moves + 1;
    setMoves(nextMoves);
    const result = combineElements(idA, idB);

    if (!result) {
      soundFx.error();
      setReactionMsg({
        text: `No reaction between ${ALCHEMY_ELEMENTS[idA].name} and ${ALCHEMY_ELEMENTS[idB].name}`,
        tone: 'none',
      });
      setSlotA(null);
      setSlotB(null);
      return;
    }

    const isBrandNew = !discoveredIds.includes(result.id);
    const nextDiscovered = isBrandNew ? [...discoveredIds, result.id] : discoveredIds;
    if (isBrandNew) {
      setDiscoveredIds(nextDiscovered);
      setHintText(null);
    }

    if (mode === 'daily' && result.id === dailyTarget.id && !dailySolved) {
      setDailySolved(true);
      soundFx.success();
      onRecordDiscovery({
        totalDiscovered: nextDiscovered.length,
        dailySolvedMoves: nextMoves,
        dateKey,
      });
    } else {
      soundFx.craft();
      if (isBrandNew) {
        onRecordDiscovery({
          totalDiscovered: nextDiscovered.length,
          dateKey,
        });
      }
    }

    setReactionMsg({
      text: isBrandNew
        ? `New Discovery: ${result.glyph} ${result.name}!`
        : `Synthesized ${result.glyph} ${result.name} (already discovered)`,
      tone: isBrandNew ? 'new' : 'known',
    });

    setSlotA(null);
    setSlotB(null);
  };

  const handleElementTap = (id: string) => {
    if (!slotA) {
      setSlotA(id);
      soundFx.tap();
      return;
    }
    setSlotB(id);
    executeCombine(slotA, id);
  };

  const handleShowHint = () => {
    const target = mode === 'daily' ? dailyTarget.id : undefined;
    if (target) {
      const hint = getNextCraftHint(discoveredIds, target);
      if (hint) {
        setHintText(`Try combining ${hint.a.name} + ${hint.b.name}`);
        soundFx.tap();
        return;
      }
    }
    // Unlimited hint: find any undiscovered craftable pair
    const allIds = Object.keys(ALCHEMY_ELEMENTS);
    for (const candidateId of allIds) {
      if (!discoveredIds.includes(candidateId)) {
        const hint = getNextCraftHint(discoveredIds, candidateId);
        if (hint) {
          setHintText(`Try combining ${hint.a.name} + ${hint.b.name}`);
          soundFx.tap();
          return;
        }
      }
    }
    setHintText('You discovered everything in the catalog!');
  };

  const handleReset = () => {
    setDiscoveredIds(STARTING_ELEMENT_IDS);
    setSlotA(null);
    setSlotB(null);
    setMoves(0);
    setReactionMsg(null);
    setHintText(null);
    setDailySolved(false);
    soundFx.tap();
  };

  const discoveredElements: AlchemyElement[] = useMemo(() => {
    const q = search.trim().toLowerCase();
    return discoveredIds
      .map((id) => ALCHEMY_ELEMENTS[id])
      .filter((el): el is AlchemyElement => Boolean(el))
      .filter((el) => (!q ? true : el.name.toLowerCase().includes(q)));
  }, [discoveredIds, search]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Mode Goal Bar */}
      <div className="mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-[#DFDFD8] bg-white p-4 sm:p-5">
        <div>
          {mode === 'daily' ? (
            <>
              <div className="text-xs font-medium text-zinc-500">
                Daily Alchemy Target · {dateKey}
              </div>
              <div className="mt-0.5 flex items-center gap-2 font-display text-xl sm:text-2xl font-bold text-zinc-900">
                <span>Craft:</span>
                <span className="inline-flex items-center gap-1.5 text-indigo-700">
                  <span>{dailyTarget.glyph}</span>
                  <span>{dailyTarget.name}</span>
                </span>
                {dailySolved && (
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700">
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Crafted in {moves}
                  </span>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="text-xs font-medium text-zinc-500">
                Unlimited Sandbox Mode
              </div>
              <div className="mt-0.5 font-display text-xl sm:text-2xl font-bold text-zinc-900 tabular-nums">
                {discoveredIds.length} / {TOTAL_ALCHEMY_COUNT} Elements Discovered
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleShowHint}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4D4CC] bg-[#FAFAF8] px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-[#EFEFE8] cursor-pointer"
          >
            <Lightbulb className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
            <span>Hint</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4D4CC] bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
          {mode === 'daily' && dailySolved && (
            <button
              type="button"
              onClick={() => onChangeMode('unlimited')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800 cursor-pointer"
            >
              <span>Keep Exploring (Unlimited)</span>
            </button>
          )}
        </div>
      </div>

      {hintText && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900">
          Hint: {hintText}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[340px_1fr]">
        {/* Synthesis Workbench */}
        <section
          aria-label="Synthesis workbench"
          className="flex flex-col justify-between rounded-2xl border border-[#DFDFD8] bg-white p-5"
        >
          <div>
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span className="font-semibold text-zinc-800">Workbench</span>
              <span className="tabular-nums">Combinations: {moves}</span>
            </div>
            <p className="mt-1 text-xs text-zinc-500">
              Tap two elements (or tap the same one twice) to test a reaction.
            </p>

            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setSlotA(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData('text/plain');
                  if (ALCHEMY_ELEMENTS[id]) setSlotA(id);
                }}
                className={`flex h-24 flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed p-2 text-center transition-colors cursor-pointer ${
                  slotA
                    ? 'border-indigo-600 bg-indigo-50/70 text-zinc-900'
                    : 'border-[#D4D4CC] bg-[#FAFAF8] text-zinc-400'
                }`}
                aria-label={slotA ? `Clear ${ALCHEMY_ELEMENTS[slotA].name} from first slot` : 'First element slot'}
              >
                {slotA ? (
                  <>
                    <span className="text-2xl">{ALCHEMY_ELEMENTS[slotA].glyph}</span>
                    <span className="mt-1 text-xs font-bold">{ALCHEMY_ELEMENTS[slotA].name}</span>
                  </>
                ) : (
                  <span className="text-xs font-medium">Slot 1</span>
                )}
              </button>

              <span className="font-display text-xl font-bold text-zinc-400" aria-hidden="true">
                +
              </span>

              <button
                type="button"
                onClick={() => setSlotB(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData('text/plain');
                  if (ALCHEMY_ELEMENTS[id]) {
                    if (slotA) {
                      executeCombine(slotA, id);
                    } else {
                      setSlotB(id);
                    }
                  }
                }}
                className={`flex h-24 flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed p-2 text-center transition-colors cursor-pointer ${
                  slotB
                    ? 'border-indigo-600 bg-indigo-50/70 text-zinc-900'
                    : 'border-[#D4D4CC] bg-[#FAFAF8] text-zinc-400'
                }`}
                aria-label={slotB ? `Clear ${ALCHEMY_ELEMENTS[slotB].name} from second slot` : 'Second element slot'}
              >
                {slotB ? (
                  <>
                    <span className="text-2xl">{ALCHEMY_ELEMENTS[slotB].glyph}</span>
                    <span className="mt-1 text-xs font-bold">{ALCHEMY_ELEMENTS[slotB].name}</span>
                  </>
                ) : (
                  <span className="text-xs font-medium">Slot 2</span>
                )}
              </button>
            </div>
          </div>

          <div className="mt-5 min-h-[60px] flex items-center justify-center" aria-live="polite">
            {reactionMsg ? (
              <div
                data-testid="alchemy-reaction"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-center text-xs font-semibold animate-float-up ${
                  reactionMsg.tone === 'new'
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-950'
                    : reactionMsg.tone === 'known'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-zinc-200 bg-zinc-50 text-zinc-600'
                }`}
              >
                {reactionMsg.tone === 'new' && (
                  <Sparkles className="mr-1 inline h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                )}
                {reactionMsg.text}
              </div>
            ) : (
              <p className="text-xs text-zinc-400 text-center">
                Select any element from your shelf to begin crafting.
              </p>
            )}
          </div>
        </section>

        {/* Discovered Elements Shelf */}
        <section
          aria-label="Discovered elements"
          className="rounded-2xl border border-[#DFDFD8] bg-white p-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAEAE3] pb-3.5">
            <h2 className="font-display text-lg font-bold text-zinc-900 tabular-nums">
              Discovered ({discoveredIds.length})
            </h2>

            <div className="relative w-full sm:w-56">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter elements..."
                aria-label="Filter discovered elements"
                className="w-full rounded-lg border border-[#D4D4CC] bg-[#FAFAF8] py-1.5 pl-8 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div
            className="mt-4 flex flex-wrap gap-2 max-h-[380px] overflow-y-auto pr-1"
            data-testid="alchemy-shelf"
          >
            {discoveredElements.map((el) => {
              const isSelected = slotA === el.id;
              return (
                <button
                  key={el.id}
                  type="button"
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', el.id)}
                  onClick={() => handleElementTap(el.id)}
                  className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-all active:scale-95 cursor-pointer ${
                    isSelected
                      ? 'border-indigo-700 bg-indigo-700 text-white shadow-xs'
                      : 'border-[#DCDCD4] bg-[#FAFAF8] text-zinc-900 hover:border-indigo-400 hover:bg-white'
                  }`}
                >
                  <span aria-hidden="true">{el.glyph}</span>
                  <span>{el.name}</span>
                </button>
              );
            })}
            {discoveredElements.length === 0 && (
              <p className="py-6 text-sm text-zinc-500">No matching elements discovered yet.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
