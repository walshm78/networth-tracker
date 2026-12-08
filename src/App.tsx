import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./db";
import Dashboard from "./screens/Dashboard";
import UpdateValues from "./screens/UpdateValues";
import Accounts from "./screens/Accounts";
import Settings from "./screens/Settings";

type Tab = "home" | "update" | "accounts" | "settings";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "home", label: "Net worth", icon: "M3 17l6-6 4 4 8-8M15 7h6v6" },
  { id: "update", label: "Update", icon: "M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" },
  { id: "accounts", label: "Accounts", icon: "M3 10h18M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18M12 3l9 5H3z" },
  { id: "settings", label: "Settings", icon: "M12 15a3 3 0 100-6 3 3 0 000 6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4" },
];

export default function App() {
  const [tab, setTab] = useState<Tab>("home");
  // Bumped on every tab tap so tapping the current tab returns to its top level.
  const [visit, setVisit] = useState(0);
  const accounts = useLiveQuery(() => db.accounts.toArray(), []);
  const entries = useLiveQuery(() => db.entries.toArray(), []);

  if (!accounts || !entries) return <div className="loading">Loading…</div>;

  return (
    <div className="app">
      <main>
        {tab === "home" && <Dashboard accounts={accounts} entries={entries} goTo={setTab} />}
        {tab === "update" && <UpdateValues accounts={accounts} entries={entries} goTo={setTab} />}
        {tab === "accounts" && <Accounts key={visit} accounts={accounts} entries={entries} />}
        {tab === "settings" && <Settings accounts={accounts} entries={entries} />}
      </main>
      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? "active" : ""} onClick={() => { setTab(t.id); setVisit((v) => v + 1); }} aria-current={tab === t.id}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={t.icon} /></svg>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export type { Tab };
