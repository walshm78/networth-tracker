import { useEffect, useMemo, useState } from "react";
import type { Account, ValueEntry } from "../types";
import { ACCOUNT_TYPES } from "../types";
import { entryAsOf, groupEntries, todayISO } from "../calc";
import { db, setValue } from "../db";
import { longDate, parseMoney } from "../format";
import type { Tab } from "../App";

interface Props { accounts: Account[]; entries: ValueEntry[]; goTo: (t: Tab) => void }

export default function UpdateValues({ accounts, entries, goTo }: Props) {
  const [date, setDate] = useState(todayISO());
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<string | null>(null);
  const grouped = useMemo(() => groupEntries(entries), [entries]);
  const active = accounts.filter((a) => !a.archived);

  // Pre-fill each box with the value the account had on the chosen date.
  const asOf = (id: string) => entryAsOf(grouped.get(id), date);
  useEffect(() => {
    setInputs(Object.fromEntries(active.map((a) => [a.id, asOf(a.id)?.value.toFixed(2) ?? ""])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, accounts.length]);

  // Only values that differ from the carried-forward one need saving.
  const changed = active.filter((a) => {
    const v = parseMoney(inputs[a.id] ?? "");
    const prev = asOf(a.id);
    return v !== null && (!prev || prev.value !== v);
  });
  const invalid = active.filter((a) => (inputs[a.id] ?? "") !== "" && parseMoney(inputs[a.id]) === null);

  async function save() {
    await db.transaction("rw", db.entries, async () => {
      for (const a of changed) await setValue(a.id, date, parseMoney(inputs[a.id])!);
    });
    setSaved(`Saved ${changed.length} value${changed.length === 1 ? "" : "s"} for ${longDate(date)}.`);
  }

  if (active.length === 0) {
    return (
      <section className="empty">
        <h1>Update values</h1>
        <p>You don't have any accounts yet.</p>
        <button className="primary" onClick={() => goTo("accounts")}>Add an account</button>
      </section>
    );
  }

  return (
    <section>
      <h1>Update values</h1>
      <label className="field">
        <span>Values as of</span>
        <input type="date" value={date} max={todayISO()} onChange={(e) => { setDate(e.target.value || todayISO()); setSaved(null); }} />
      </label>
      <p className="muted small">Boxes show each account's value on this date. Change the ones that have moved, then save. Pick an earlier date to enter past values.</p>

      {ACCOUNT_TYPES.map((t) => {
        const list = active.filter((a) => a.type === t.type);
        if (!list.length) return null;
        return (
          <div key={t.type}>
            <h2>{t.plural}{t.type === "debt" && <span className="muted small"> (amount owed)</span>}</h2>
            <ul className="card list">
              {list.map((a) => {
                const prev = asOf(a.id);
                return (
                  <li key={a.id} className="row input-row">
                    <label htmlFor={`v-${a.id}`}>
                      {a.name}
                      <span className="muted small block">{prev ? (prev.date === date ? "Recorded on this date" : `Last: ${longDate(prev.date)}`) : "No value yet"}</span>
                    </label>
                    <div className="money-input">
                      <span>£</span>
                      <input
                        id={`v-${a.id}`} inputMode="decimal" autoComplete="off" placeholder="0.00"
                        value={inputs[a.id] ?? ""}
                        aria-invalid={invalid.includes(a)}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => { setInputs({ ...inputs, [a.id]: e.target.value }); setSaved(null); }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      {invalid.length > 0 && <p className="error">Check the highlighted amounts: they should be numbers like 1250.50.</p>}
      {saved && <p className="success" role="status">✓ {saved}</p>}
      <div className="sticky-action">
        <button className="primary wide" disabled={changed.length === 0 || invalid.length > 0} onClick={save}>
          {changed.length ? `Save ${changed.length} value${changed.length === 1 ? "" : "s"}` : "No changes to save"}
        </button>
      </div>
    </section>
  );
}
