import { useEffect, useRef, useState } from "react";
import type { Account, ValueEntry } from "../types";
import { db, exportBackup, parseBackup, restoreBackup } from "../db";
import { longDate } from "../format";
import { todayISO } from "../calc";

interface Props { accounts: Account[]; entries: ValueEntry[] }

const LAST_BACKUP = "networth:lastBackup";

export default function Settings({ accounts, entries }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const lastBackup = localStorage.getItem(LAST_BACKUP);

  useEffect(() => { navigator.storage?.persisted?.().then(setPersisted).catch(() => {}); }, []);

  async function doExport() {
    const backup = await exportBackup();
    const file = new File([JSON.stringify(backup, null, 2)], `networth-backup-${todayISO()}.json`, { type: "application/json" });
    // On Android, the share sheet lets you save straight to Google Drive, email it, etc.
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: "Net worth backup" }); }
      catch (e) { if ((e as Error).name === "AbortError") return; download(file); }
    } else download(file);
    localStorage.setItem(LAST_BACKUP, todayISO());
    setMessage({ ok: true, text: "Backup created." });
  }

  function download(file: File) {
    const url = URL.createObjectURL(file);
    const a = Object.assign(document.createElement("a"), { href: url, download: file.name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function doImport(file: File) {
    try {
      const backup = parseBackup(JSON.parse(await file.text()));
      if (!confirm(`Replace everything in the app with this backup (${backup.accounts.length} accounts, ${backup.entries.length} values)?`)) return;
      await restoreBackup(backup);
      setMessage({ ok: true, text: "Backup restored." });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof SyntaxError ? "That file couldn't be read." : (e as Error).message });
    }
  }

  async function wipe() {
    if (!confirm("Delete all accounts and values from this phone? Make a backup first if you might want them back.")) return;
    await db.transaction("rw", db.accounts, db.entries, async () => { await db.entries.clear(); await db.accounts.clear(); });
    setMessage({ ok: true, text: "All data deleted." });
  }

  return (
    <section>
      <h1>Settings</h1>

      <h2>Backup</h2>
      <div className="card pad">
        <p>Your data is stored only on this phone. Make a backup now and then (Google Drive is a good place to save it), so you don't lose your history if you clear Chrome's data or change phones.</p>
        <p className="muted small">{lastBackup ? `Last backup: ${longDate(lastBackup)}` : "You haven't made a backup yet."} · {accounts.length} accounts, {entries.length} values</p>
        <div className="button-row">
          <button className="primary" onClick={doExport} disabled={accounts.length === 0}>Back up</button>
          <button onClick={() => fileRef.current?.click()}>Restore from backup</button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) doImport(f); }} />
      </div>
      {message && <p className={message.ok ? "success" : "error"} role="status">{message.text}</p>}

      <h2>About</h2>
      <div className="card pad">
        <p className="small">Net worth = bank accounts + ISAs + pensions + property − debts (including mortgages). For each account, the most recent value on or before a date is used, so you only need to update accounts that have changed.</p>
        {persisted !== null && <p className="muted small">Protected storage: {persisted ? "on (Chrome won't clear data automatically)" : "off. Install the app to your home screen to turn it on."}</p>}
      </div>

      <div className="danger-zone">
        <button className="danger" onClick={wipe}>Delete all data</button>
      </div>
    </section>
  );
}
