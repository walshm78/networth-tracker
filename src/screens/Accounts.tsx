import { useMemo, useState } from "react";
import type { Account, AccountType, ValueEntry } from "../types";
import { ACCOUNT_TYPES } from "../types";
import { groupEntries, todayISO } from "../calc";
import { addAccount, db, deleteAccount, setValue } from "../db";
import { daysAgo, longDate, money, moneyExact, parseMoney } from "../format";

interface Props { accounts: Account[]; entries: ValueEntry[] }

export default function Accounts({ accounts, entries }: Props) {
  const [view, setView] = useState<{ kind: "list" } | { kind: "add" } | { kind: "detail"; id: string }>({ kind: "list" });
  const grouped = useMemo(() => groupEntries(entries), [entries]);

  if (view.kind === "add") return <AddAccount onDone={() => setView({ kind: "list" })} />;
  if (view.kind === "detail") {
    const account = accounts.find((a) => a.id === view.id);
    if (account) return <AccountDetail account={account} history={grouped.get(account.id) ?? []} onBack={() => setView({ kind: "list" })} />;
  }

  const renderGroup = (list: Account[]) => (
    <ul className="card list">
      {list.map((a) => {
        const h = grouped.get(a.id);
        const latest = h?.[h.length - 1];
        return (
          <li key={a.id}>
            <button className="row link" onClick={() => setView({ kind: "detail", id: a.id })}>
              <span>
                {a.name}
                <span className="muted small block">{latest ? `Updated ${daysAgo(latest.date)}` : "No value yet"}</span>
              </span>
              <span className="num">{latest ? (a.type === "debt" && latest.value ? "−" : "") + money(latest.value) : "—"} ›</span>
            </button>
          </li>
        );
      })}
    </ul>
  );

  const active = accounts.filter((a) => !a.archived);
  const closed = accounts.filter((a) => a.archived);

  return (
    <section>
      <div className="title-row">
        <h1>Accounts</h1>
        <button className="primary" onClick={() => setView({ kind: "add" })}>+ Add</button>
      </div>
      {accounts.length === 0 && <p className="muted">No accounts yet. Tap “+ Add” to create one.</p>}
      {ACCOUNT_TYPES.map((t) => {
        const list = active.filter((a) => a.type === t.type);
        return list.length ? <div key={t.type}><h2>{t.plural}</h2>{renderGroup(list)}</div> : null;
      })}
      {closed.length > 0 && <><h2>Closed</h2>{renderGroup(closed)}</>}
    </section>
  );
}

function AddAccount({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [type, setType] = useState<AccountType>("bank");
  const [value, setValueStr] = useState("");
  const [date, setDate] = useState(todayISO());
  const parsed = parseMoney(value);
  const valid = name.trim() !== "" && (value === "" || parsed !== null);

  async function save() {
    await addAccount({ name: name.trim(), type }, parsed !== null ? { date, value: parsed } : undefined);
    onDone();
  }

  return (
    <section>
      <button className="back" onClick={onDone}>‹ Accounts</button>
      <h1>Add account</h1>
      <label className="field"><span>Name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={type === "property" ? "e.g. Home" : type === "debt" ? "e.g. Mortgage or credit card" : "e.g. Nationwide current account"} autoFocus />
      </label>
      <fieldset className="field">
        <legend>Type</legend>
        <div className="choices">
          {ACCOUNT_TYPES.map((t) => (
            <label key={t.type} className={`choice ${type === t.type ? "active" : ""}`}>
              <input type="radio" name="type" value={t.type} checked={type === t.type} onChange={() => setType(t.type)} />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>
      {type === "property" && <p className="muted small">Enter its estimated market value. Add any mortgage separately as a debt, so your net worth counts only your equity.</p>}
      <label className="field"><span>{type === "debt" ? "Amount owed" : type === "property" ? "Estimated value" : "Current value"} (optional)</span>
        <div className="money-input"><span>£</span>
          <input inputMode="decimal" value={value} onChange={(e) => setValueStr(e.target.value)} placeholder="0.00" aria-invalid={value !== "" && parsed === null} />
        </div>
      </label>
      {value !== "" && (
        <label className="field"><span>Value as of</span>
          <input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value || todayISO())} />
        </label>
      )}
      <button className="primary wide" disabled={!valid} onClick={save}>Add account</button>
    </section>
  );
}

function AccountDetail({ account, history, onBack }: { account: Account; history: ValueEntry[]; onBack: () => void }) {
  const [name, setName] = useState(account.name);
  const [date, setDate] = useState(todayISO());
  const [value, setValueStr] = useState("");
  const parsed = parseMoney(value);
  const label = ACCOUNT_TYPES.find((t) => t.type === account.type)!.label;
  const newestFirst = [...history].reverse();

  async function addValue() {
    if (parsed === null) return;
    await setValue(account.id, date, parsed);
    setValueStr("");
  }
  async function close() {
    if (!confirm(`Close “${account.name}”? Its value will be set to £0 from today. Its history stays in your chart.`)) return;
    await setValue(account.id, todayISO(), 0);
    await db.accounts.update(account.id, { archived: true });
  }
  async function remove() {
    if (!confirm(`Delete “${account.name}” and all ${history.length} of its values? This removes it from your past net worth too, and can't be undone.`)) return;
    await deleteAccount(account.id);
    onBack();
  }

  return (
    <section>
      <button className="back" onClick={onBack}>‹ Accounts</button>
      <label className="field"><span>{label}{account.archived && " · closed"}</span>
        <input className="title-input" value={name} onChange={(e) => setName(e.target.value)}
          onBlur={() => name.trim() && name !== account.name && db.accounts.update(account.id, { name: name.trim() })} />
      </label>

      <h2>Add a value</h2>
      <div className="card add-value">
        <input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value || todayISO())} aria-label="Date" />
        <div className="money-input"><span>£</span>
          <input inputMode="decimal" value={value} onChange={(e) => setValueStr(e.target.value)} placeholder="0.00" aria-label={account.type === "debt" ? "Amount owed" : "Value"} />
        </div>
        <button className="primary" disabled={parsed === null} onClick={addValue}>Save</button>
      </div>
      <p className="muted small">Saving on a date that already has a value replaces it.</p>

      <h2>History</h2>
      {newestFirst.length === 0 ? <p className="muted">No values yet.</p> : (
        <ul className="card list">
          {newestFirst.map((e) => (
            <li key={e.id} className="row">
              <span>{longDate(e.date)}</span>
              <span className="num">
                {moneyExact(e.value)}
                <button className="icon-btn" aria-label={`Delete value for ${longDate(e.date)}`}
                  onClick={() => confirm(`Delete the value for ${longDate(e.date)}?`) && db.entries.delete(e.id)}>✕</button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="danger-zone">
        {account.archived
          ? <button onClick={() => db.accounts.update(account.id, { archived: false })}>Reopen account</button>
          : <button onClick={close}>Close account</button>}
        <button className="danger" onClick={remove}>Delete account</button>
      </div>
    </section>
  );
}
