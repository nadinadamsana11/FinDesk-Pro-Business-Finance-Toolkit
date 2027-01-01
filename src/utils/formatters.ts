export type CurrencyCode = 'USD' | 'LKR' | 'EUR' | 'GBP';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  shortLabel: string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  USD: { code: 'USD', symbol: '$', label: 'USD ($)', shortLabel: 'USD $' },
  LKR: { code: 'LKR', symbol: 'Rs.', label: 'LKR (Rs.)', shortLabel: 'LKR Rs.' },
  EUR: { code: 'EUR', symbol: '€', label: 'EUR (€)', shortLabel: 'EUR €' },
  GBP: { code: 'GBP', symbol: '£', label: 'GBP (£)', shortLabel: 'GBP £' },
};

export function safeNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return fallback;
    const parsed = Number(trimmed.replace(/,/g, ''));
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

export function formatCurrency(
  value: number | null | undefined,
  currency: CurrencyCode,
  options?: { decimals?: number; compact?: boolean; signed?: boolean }
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  const decimals = options?.decimals ?? 2;
  const symbol = CURRENCIES[currency].symbol;
  const absVal = Math.abs(value);
  const sign = value < 0 ? '-' : options?.signed && value > 0 ? '+' : '';

  if (options?.compact && absVal >= 1_000_000_000) {
    return `${sign}${symbol}${(absVal / 1_000_000_000).toFixed(2)}B`;
  }
  if (options?.compact && absVal >= 1_000_000) {
    return `${sign}${symbol}${(absVal / 1_000_000).toFixed(2)}M`;
  }
  if (options?.compact && absVal >= 100_000) {
    return `${sign}${symbol}${(absVal / 1_000).toFixed(1)}K`;
  }

  const formatted = absVal.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  const spacer = currency === 'LKR' ? ' ' : '';
  return `${sign}${symbol}${spacer}${formatted}`;
}

export function formatAxisCurrency(value: number, currency: CurrencyCode): string {
  if (!Number.isFinite(value)) return '0';
  const symbol = CURRENCIES[currency].symbol;
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}${symbol}${(abs / 1_000_000_000).toFixed(1)}B`;
  if (abs >= 1_000_000) return `${sign}${symbol}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}${symbol}${(abs / 1_000).toFixed(0)}k`;
  return `${sign}${symbol}${abs.toFixed(0)}`;
}

export function formatNumber(
  value: number | null | undefined,
  decimals = 2
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatPercent(
  value: number | null | undefined,
  decimals = 2,
  signed = false
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  const sign = signed && value > 0 ? '+' : '';
  return `${sign}${value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;
}

export function fuzzyMatch(query: string, target: string): number {
  const q = query.trim().toLowerCase();
  const t = target.toLowerCase();
  if (!q) return 1;
  if (t.includes(q)) return 100 - t.indexOf(q);

  let qi = 0;
  let score = 0;
  let streak = 0;
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      qi++;
      streak++;
      score += 10 + streak * 3;
    } else {
      streak = 0;
    }
  }
  return qi === q.length ? score : 0;
}
