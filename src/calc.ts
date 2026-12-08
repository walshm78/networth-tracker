import type { Account, AccountType, ValueEntry } from "./types";

export type Timeframe = "1M" | "3M" | "6M" | "1Y" | "5Y" | "All";
export const TIMEFRAMES: Timeframe[] = ["1M", "3M", "6M", "1Y", "5Y", "All"];

export interface Totals {
  netWorth: number;
  byType: Record<AccountType, number>;
}

export interface SeriesPoint {
  date: string;
  netWorth: number;
}

export const todayISO = (d = new Date()): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

/** Entries grouped per account, sorted oldest first. */
export function groupEntries(entries: ValueEntry[]): Map<string, ValueEntry[]> {
  const map = new Map<string, ValueEntry[]>();
  for (const e of entries) {
    const list = map.get(e.accountId) ?? [];
    list.push(e);
    map.set(e.accountId, list);
  }
  for (const list of map.values()) list.sort((a, b) => a.date.localeCompare(b.date));
  return map;
}

/** The latest entry for an account on or before `date`, or undefined if it had no value yet. */
export function entryAsOf(sorted: ValueEntry[] | undefined, date: string): ValueEntry | undefined {
  if (!sorted) return undefined;
  let found: ValueEntry | undefined;
  for (const e of sorted) {
    if (e.date <= date) found = e;
    else break;
  }
  return found;
}

/**
 * Net worth on a date: each account's most recent value on or before that date
 * (carried forward), assets added and debts subtracted.
 */
export function totalsAsOf(accounts: Account[], grouped: Map<string, ValueEntry[]>, date: string): Totals {
  const byType: Record<AccountType, number> = { bank: 0, pension: 0, isa: 0, property: 0, debt: 0 };
  for (const a of accounts) {
    const e = entryAsOf(grouped.get(a.id), date);
    if (e) byType[a.type] += e.value;
  }
  const netWorth = byType.bank + byType.pension + byType.isa + byType.property - byType.debt;
  return { netWorth: round2(netWorth), byType };
}

export function rangeStart(tf: Timeframe, today: string): string | null {
  if (tf === "All") return null;
  const [y, m, d] = today.split("-").map(Number);
  const months = { "1M": 1, "3M": 3, "6M": 6, "1Y": 12, "5Y": 60 }[tf];
  const target = new Date(y, m - 1 - months, 1);
  // Clamp the day so 31 March minus one month is 28/29 February, not 3 March.
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(d, lastDay));
  return todayISO(target);
}

/**
 * Net worth series for a timeframe. Values only change when an entry is recorded,
 * so one point per distinct entry date is exact; we add a point at the start of the
 * range (carried-forward value) and at today.
 */
export function netWorthSeries(
  accounts: Account[],
  entries: ValueEntry[],
  tf: Timeframe,
  today = todayISO(),
): SeriesPoint[] {
  if (entries.length === 0) return [];
  const grouped = groupEntries(entries);
  const first = entries.reduce((min, e) => (e.date < min ? e.date : min), entries[0].date);
  const requested = rangeStart(tf, today);
  const start = requested && requested > first ? requested : first;

  const dates = new Set<string>([start, today]);
  for (const e of entries) if (e.date > start && e.date <= today) dates.add(e.date);

  return [...dates]
    .filter((d) => d <= today)
    .sort()
    .map((date) => ({ date, netWorth: totalsAsOf(accounts, grouped, date).netWorth }));
}

const round2 = (n: number) => Math.round(n * 100) / 100;
