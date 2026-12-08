import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Account, ValueEntry } from "../types";
import { ACCOUNT_TYPES } from "../types";
import { TIMEFRAMES, type Timeframe, groupEntries, netWorthSeries, todayISO, totalsAsOf } from "../calc";
import { longDate, money, moneyCompact, shortDate, signedMoney } from "../format";
import type { Tab } from "../App";

interface Props { accounts: Account[]; entries: ValueEntry[]; goTo: (t: Tab) => void }

export default function Dashboard({ accounts, entries, goTo }: Props) {
  const [tf, setTf] = useState<Timeframe>("1Y");
  const today = todayISO();
  const totals = useMemo(() => totalsAsOf(accounts, groupEntries(entries), today), [accounts, entries, today]);
  const series = useMemo(() => netWorthSeries(accounts, entries, tf, today), [accounts, entries, tf, today]);
  const chartData = series.map((p) => ({ ...p, t: new Date(p.date + "T00:00:00").getTime() }));

  if (accounts.length === 0) {
    return (
      <section className="empty">
        <h1>Net worth</h1>
        <p>Add your cash, ISAs, pensions, property and debts to start tracking.</p>
        <button className="primary" onClick={() => goTo("accounts")}>Add your first account</button>
      </section>
    );
  }

  const first = series[0];
  const change = first ? totals.netWorth - first.netWorth : 0;
  const pct = first && first.netWorth !== 0 ? (change / Math.abs(first.netWorth)) * 100 : null;
  const latestEntry = entries.reduce<string | null>((max, e) => (max === null || e.date > max ? e.date : max), null);
  const stale = latestEntry && (Date.now() - new Date(latestEntry + "T00:00:00").getTime()) / 86400000 > 35;

  return (
    <section>
      <p className="eyebrow">Net worth today</p>
      <p className="hero">{money(totals.netWorth)}</p>
      {first && series.length > 1 && (
        <p className={`change ${change >= 0 ? "up" : "down"}`}>
          <span aria-hidden="true">{change >= 0 ? "▲" : "▼"}</span> {signedMoney(change)}
          {pct !== null && ` (${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%)`}
          <span className="muted"> since {longDate(first.date)}</span>
        </p>
      )}

      <div className="segmented" role="group" aria-label="Timeframe">
        {TIMEFRAMES.map((t) => (
          <button key={t} className={t === tf ? "active" : ""} onClick={() => setTf(t)} aria-pressed={t === tf}>{t}</button>
        ))}
      </div>

      <div className="chart" aria-label="Net worth over time">
        {chartData.length > 1 ? (
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--grid)" />
              <XAxis
                dataKey="t" type="number" scale="time" domain={["dataMin", "dataMax"]}
                tickFormatter={(t: number) => shortDate(todayISO(new Date(t)))}
                tick={{ fill: "var(--text-2)", fontSize: 12 }} axisLine={false} tickLine={false} minTickGap={24}
              />
              <YAxis
                tickFormatter={moneyCompact} width={56} domain={["auto", "auto"]}
                tick={{ fill: "var(--text-2)", fontSize: 12 }} axisLine={false} tickLine={false}
              />
              <Tooltip
                cursor={{ stroke: "var(--text-2)", strokeWidth: 1 }}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <div className="tooltip">
                      <div className="muted">{longDate(payload[0].payload.date)}</div>
                      <strong>{money(payload[0].payload.netWorth)}</strong>
                    </div>
                  ) : null
                }
              />
              <Area
                type="linear" dataKey="netWorth" stroke="var(--series)" strokeWidth={2}
                fill="var(--series)" fillOpacity={0.1} isAnimationActive={false}
                dot={chartData.length <= 24 ? { r: 3, fill: "var(--series)", stroke: "var(--surface)", strokeWidth: 2 } : false}
                activeDot={{ r: 5, fill: "var(--series)", stroke: "var(--surface)", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <p className="muted chart-empty">Your chart will appear once you've recorded values on more than one date.</p>
        )}
      </div>

      {stale && (
        <button className="nudge" onClick={() => goTo("update")}>
          Last update was {longDate(latestEntry!)}. Time for this month's values →
        </button>
      )}

      <h2>Breakdown</h2>
      <ul className="card list">
        {ACCOUNT_TYPES.filter((t) => accounts.some((a) => a.type === t.type)).map((t) => (
          <li key={t.type} className="row">
            <span>{t.plural}</span>
            <span className="num">{t.type === "debt" ? (totals.byType.debt ? "−" : "") + money(totals.byType.debt) : money(totals.byType[t.type])}</span>
          </li>
        ))}
        <li className="row total">
          <span>Net worth</span>
          <span className="num">{money(totals.netWorth)}</span>
        </li>
      </ul>
    </section>
  );
}
