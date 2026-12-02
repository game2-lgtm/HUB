import { seededIndex } from '../../utils/dailySeed';
import { DAILY_FORTUNES, DailyFortune, SPEND_ITEMS, SpendItem } from './spendData';

export function getDailyFortune(dateKey: string): DailyFortune {
  const idx = seededIndex(`spend-daily-${dateKey}`, DAILY_FORTUNES.length);
  return DAILY_FORTUNES[idx];
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactCurrency(amount: number): string {
  if (amount >= 1_000_000_000_000) {
    return `$${(amount / 1_000_000_000_000).toFixed(2)}T`;
  }
  if (amount >= 1_000_000_000) {
    return `$${(amount / 1_000_000_000).toFixed(2)}B`;
  }
  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(1)}M`;
  }
  return formatCurrency(amount);
}

export interface CartSummary {
  totalSpent: number;
  remaining: number;
  totalItems: number;
  lines: Array<{
    item: SpendItem;
    quantity: number;
    subtotal: number;
  }>;
}

export function computeCartSummary(
  quantities: Record<string, number>,
  budget: number,
  unlimitedMintMode: boolean = false,
): CartSummary {
  let totalSpent = 0;
  let totalItems = 0;
  const lines: CartSummary['lines'] = [];

  for (const item of SPEND_ITEMS) {
    const qty = quantities[item.id] || 0;
    if (qty > 0) {
      const subtotal = qty * item.price;
      totalSpent += subtotal;
      totalItems += qty;
      lines.push({ item, quantity: qty, subtotal });
    }
  }

  lines.sort((a, b) => b.subtotal - a.subtotal);

  return {
    totalSpent,
    remaining: unlimitedMintMode ? Infinity : Math.max(0, budget - totalSpent),
    totalItems,
    lines,
  };
}

export function canBuyItem(
  item: SpendItem,
  currentQty: number,
  addQty: number,
  remainingBalance: number,
  unlimitedMode: boolean,
): number {
  const maxAllowedByStock =
    !unlimitedMode && item.maxQty !== undefined
      ? Math.max(0, item.maxQty - currentQty)
      : addQty;
  const maxAllowedByBudget = Number.isFinite(remainingBalance)
    ? Math.floor(remainingBalance / item.price)
    : addQty;
  return Math.max(0, Math.min(addQty, maxAllowedByStock, maxAllowedByBudget));
}
