import { useEffect, useMemo, useState } from 'react';
import { Infinity as InfinityIcon, Plus, Receipt, RotateCcw, X } from 'lucide-react';
import { SPEND_ITEMS, SpendItem } from '../games/spend/spendData';
import {
  canBuyItem,
  computeCartSummary,
  formatCompactCurrency,
  formatCurrency,
  getDailyFortune,
} from '../games/spend/spendEngine';
import { getLocalDateKey, PlayMode } from '../utils/dailySeed';
import { soundFx } from '../utils/sound';

interface SpendGameProps {
  mode: PlayMode;
  onRecordCheckout: (payload: {
    mode: PlayMode;
    totalSpent: number;
    totalItems: number;
    dateKey: string;
  }) => void;
}

type CategoryFilter = 'All' | SpendItem['category'];

const CATEGORIES: CategoryFilter[] = ['All', 'Everyday', 'Luxury', 'Real Estate', 'Mega', 'Absurd'];

export function SpendGame({ mode, onRecordCheckout }: SpendGameProps) {
  const dateKey = getLocalDateKey();
  const dailyFortune = useMemo(() => getDailyFortune(dateKey), [dateKey]);

  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [multiplier, setMultiplier] = useState<1 | 10 | 100 | 1000>(1);
  const [extraMinted, setExtraMinted] = useState<number>(0);
  const [infiniteCredit, setInfiniteCredit] = useState<boolean>(false);
  const [receiptOpen, setReceiptOpen] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  const activeBudget =
    mode === 'daily' ? dailyFortune.budget : 100_000_000_000 + extraMinted;

  useEffect(() => {
    setMultiplier(1);
    setExtraMinted(0);
    setInfiniteCredit(false);
    setSavedNotice(false);
    if (mode === 'daily') {
      try {
        const raw = localStorage.getItem(`oddlot_spend_daily_v1_${dateKey}`);
        if (raw) {
          setQuantities(JSON.parse(raw) as Record<string, number>);
          return;
        }
      } catch {
        // Ignore
      }
      setQuantities({});
    } else {
      setQuantities({});
    }
  }, [mode, dateKey]);

  useEffect(() => {
    if (mode === 'daily') {
      try {
        localStorage.setItem(`oddlot_spend_daily_v1_${dateKey}`, JSON.stringify(quantities));
      } catch {
        // Ignore
      }
    }
  }, [mode, dateKey, quantities]);

  const summary = useMemo(
    () =>
      computeCartSummary(
        quantities,
        activeBudget,
        mode === 'unlimited' && infiniteCredit,
      ),
    [quantities, activeBudget, mode, infiniteCredit],
  );

  const handleBuy = (item: SpendItem) => {
    const current = quantities[item.id] || 0;
    const step = mode === 'unlimited' ? multiplier : 1;
    const actualAdd = canBuyItem(
      item,
      current,
      step,
      summary.remaining,
      mode === 'unlimited',
    );
    if (actualAdd <= 0) {
      soundFx.error();
      return;
    }
    soundFx.coin();
    setQuantities((prev) => ({
      ...prev,
      [item.id]: current + actualAdd,
    }));
  };

  const handleSell = (item: SpendItem) => {
    const current = quantities[item.id] || 0;
    if (current <= 0) return;
    const step = mode === 'unlimited' ? multiplier : 1;
    soundFx.tap();
    setQuantities((prev) => ({
      ...prev,
      [item.id]: Math.max(0, current - step),
    }));
  };

  const handleCheckout = () => {
    onRecordCheckout({
      mode,
      totalSpent: summary.totalSpent,
      totalItems: summary.totalItems,
      dateKey,
    });
    soundFx.success();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  const visibleItems =
    category === 'All'
      ? SPEND_ITEMS
      : SPEND_ITEMS.filter((item) => item.category === category);

  const spentPct =
    infiniteCredit && mode === 'unlimited'
      ? 100
      : Math.min(100, (summary.totalSpent / activeBudget) * 100);

  return (
    <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
      {/* Compact Balance Strip (sticky on sm+ to respect mobile 15% sticky cap) */}
      <div className="sm:sticky sm:top-[57px] z-20 mb-5 rounded-2xl border border-emerald-900/15 bg-[#064E3B] px-4 py-3 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-medium text-emerald-200">
              {mode === 'daily' ? dailyFortune.title : 'Unlimited Vault'}
            </div>
            <div
              className="font-mono text-xl sm:text-3xl font-bold tracking-tight tabular-nums"
              data-testid="spend-balance"
            >
              {mode === 'unlimited' && infiniteCredit
                ? '∞ Unlimited Credit'
                : formatCurrency(summary.remaining)}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setReceiptOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-zinc-900 hover:bg-emerald-50 cursor-pointer tabular-nums"
            >
              <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Receipt ({summary.totalItems.toLocaleString()})</span>
            </button>
          </div>
        </div>

        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-emerald-950/60">
          <div
            className="h-full bg-amber-400 transition-all duration-200"
            style={{ width: `${spentPct}%` }}
          />
        </div>
      </div>

      {/* Mode Controls & Category Bar */}
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                category === cat
                  ? 'bg-zinc-900 text-white'
                  : 'bg-[#EAEAE3] text-zinc-700 hover:bg-[#DFDFD6]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {mode === 'unlimited' ? (
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-[#EAEAE3] p-1" role="group" aria-label="Bulk quantity multiplier">
              {([1, 10, 100, 1000] as const).map((mult) => (
                <button
                  key={mult}
                  type="button"
                  onClick={() => setMultiplier(mult)}
                  className={`rounded-md px-2.5 py-1 font-mono text-xs font-bold tabular-nums cursor-pointer ${
                    multiplier === mult ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                  }`}
                >
                  {mult}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setExtraMinted((v) => v + 100_000_000_000);
                soundFx.coin();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-700/30 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mint $100B</span>
            </button>

            <button
              type="button"
              onClick={() => setInfiniteCredit((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                infiniteCredit
                  ? 'border-zinc-900 bg-zinc-900 text-white'
                  : 'border-[#D4D4CC] bg-white text-zinc-800 hover:bg-zinc-100'
              }`}
            >
              <InfinityIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Infinite Credit</span>
            </button>
          </div>
        ) : (
          <p className="text-xs text-zinc-600">{dailyFortune.persona}</p>
        )}
      </div>

      {/* Item Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleItems.map((item) => {
          const qty = quantities[item.id] || 0;
          const step = mode === 'unlimited' ? multiplier : 1;
          const canAdd = canBuyItem(item, qty, step, summary.remaining, mode === 'unlimited') > 0;

          return (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-[#DFDFD8] bg-white p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-3xl" aria-hidden="true">
                    {item.glyph}
                  </span>
                  {mode === 'daily' && item.maxQty !== undefined && (
                    <span className="text-[11px] font-medium text-zinc-500 tabular-nums">
                      Limit {qty}/{item.maxQty}
                    </span>
                  )}
                </div>

                <h3 className="mt-2 font-display text-lg font-bold text-zinc-900">
                  {item.name}
                </h3>
                <p className="text-xs text-zinc-500">{item.blurb}</p>
                <div className="mt-2 font-mono text-base font-bold text-emerald-800 tabular-nums">
                  {formatCurrency(item.price)}
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  disabled={qty === 0}
                  onClick={() => handleSell(item)}
                  aria-label={`Sell ${item.name}`}
                  className="min-h-[40px] rounded-lg border border-[#D4D4CC] bg-[#FAFAF8] px-3 py-1.5 text-xs font-bold text-zinc-800 hover:bg-[#EFEFE8] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Sell
                </button>

                <div
                  className="flex-1 rounded-lg border border-[#EAEAE3] bg-[#F6F6F3] py-2 text-center font-mono text-sm font-bold text-zinc-900 tabular-nums"
                  aria-label={`${item.name} quantity`}
                >
                  {qty.toLocaleString()}
                </div>

                <button
                  type="button"
                  disabled={!canAdd}
                  onClick={() => handleBuy(item)}
                  aria-label={`Buy ${step} ${item.name}`}
                  className="min-h-[40px] rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer tabular-nums"
                >
                  Buy {step > 1 ? `${step}x` : ''}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Thermal Receipt Modal */}
      {receiptOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-modal-title"
        >
          <div className="w-full max-w-md max-h-[88vh] flex flex-col rounded-2xl border border-[#DFDFD8] bg-[#FAF9F4] p-6 shadow-xl font-mono">
            <div className="flex items-center justify-between border-b border-dashed border-zinc-300 pb-3">
              <div>
                <h2 id="receipt-modal-title" className="text-lg font-bold text-zinc-900">
                  ODDLOT RECEIPT
                </h2>
                <p className="text-[11px] text-zinc-500">
                  {mode === 'daily' ? `DAILY · ${dateKey}` : 'UNLIMITED SANDBOX'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                aria-label="Close receipt"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="my-4 flex-1 overflow-y-auto space-y-2 text-xs">
              {summary.lines.length === 0 ? (
                <p className="py-8 text-center text-zinc-500">
                  Your cart is empty. Start buying!
                </p>
              ) : (
                summary.lines.map((line) => (
                  <div key={line.item.id} className="flex items-baseline justify-between gap-2">
                    <span className="text-zinc-800 truncate">
                      {line.item.name} × {line.quantity.toLocaleString()}
                    </span>
                    <span className="font-bold text-zinc-900 tabular-nums shrink-0">
                      {formatCompactCurrency(line.subtotal)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-dashed border-zinc-300 pt-3 space-y-2">
              <div className="flex items-baseline justify-between text-sm font-bold text-zinc-900">
                <span>TOTAL SPENT</span>
                <span className="tabular-nums">{formatCompactCurrency(summary.totalSpent)}</span>
              </div>

              {savedNotice && (
                <p className="text-center text-xs font-bold text-emerald-700">
                  Receipt logged to your Oddlot stats!
                </p>
              )}

              <div className="flex gap-2 pt-2 font-sans">
                <button
                  type="button"
                  onClick={() => {
                    setQuantities({});
                    soundFx.tap();
                  }}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
                <button
                  type="button"
                  disabled={summary.totalItems === 0}
                  onClick={handleCheckout}
                  className="flex-1 rounded-lg bg-zinc-900 py-2 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
                >
                  Save Order to Stats
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
