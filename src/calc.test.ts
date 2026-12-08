import { describe, expect, it } from "vitest";
import { netWorthSeries, rangeStart, totalsAsOf, groupEntries } from "./calc";
import type { Account, ValueEntry } from "./types";

const acc = (id: string, type: Account["type"]): Account => ({ id, name: id, type, archived: false, createdAt: "" });
const e = (accountId: string, date: string, value: number): ValueEntry => ({ id: accountId + date, accountId, date, value });

const accounts = [acc("bank", "bank"), acc("isa", "isa"), acc("pension", "pension"), acc("card", "debt")];
const entries = [
  e("bank", "2026-01-01", 1000), e("isa", "2026-01-01", 5000), e("pension", "2026-01-01", 20000), e("card", "2026-01-01", 500),
  e("bank", "2026-02-01", 1500),
  e("pension", "2026-03-15", 21000), e("card", "2026-03-15", 0),
];

describe("totalsAsOf", () => {
  it("adds assets, subtracts debts", () => {
    expect(totalsAsOf(accounts, groupEntries(entries), "2026-01-01").netWorth).toBe(25500);
  });
  it("carries the latest value forward for accounts not updated", () => {
    const t = totalsAsOf(accounts, groupEntries(entries), "2026-02-20");
    expect(t.byType.isa).toBe(5000);
    expect(t.netWorth).toBe(26000);
  });
  it("counts property as an asset, with its mortgage as a debt", () => {
    const acc2 = [acc("home", "property"), acc("mortgage", "debt")];
    const t = totalsAsOf(acc2, groupEntries([e("home", "2026-01-01", 300000), e("mortgage", "2026-01-01", 180000)]), "2026-01-01");
    expect(t.byType.property).toBe(300000);
    expect(t.netWorth).toBe(120000);
  });
  it("ignores accounts with no value yet", () => {
    expect(totalsAsOf(accounts, groupEntries(entries), "2025-12-31").netWorth).toBe(0);
  });
});

describe("netWorthSeries", () => {
  it("has a point per entry date plus today", () => {
    const s = netWorthSeries(accounts, entries, "All", "2026-04-10");
    expect(s.map((p) => p.date)).toEqual(["2026-01-01", "2026-02-01", "2026-03-15", "2026-04-10"]);
    expect(s.map((p) => p.netWorth)).toEqual([25500, 26000, 27500, 27500]);
  });
  it("starts a timeframe at the carried-forward value", () => {
    const s = netWorthSeries(accounts, entries, "1M", "2026-04-10");
    expect(s[0]).toEqual({ date: "2026-03-10", netWorth: 26000 });
  });
  it("starts at the first entry if the timeframe goes back further", () => {
    expect(netWorthSeries(accounts, entries, "5Y", "2026-04-10")[0].date).toBe("2026-01-01");
  });
});

describe("rangeStart", () => {
  it("clamps month ends", () => {
    expect(rangeStart("1M", "2026-03-31")).toBe("2026-02-28");
    expect(rangeStart("1Y", "2026-12-08")).toBe("2025-12-08");
  });
});
