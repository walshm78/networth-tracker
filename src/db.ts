import Dexie, { type Table } from "dexie";
import type { Account, Backup, ValueEntry } from "./types";

class NetWorthDB extends Dexie {
  accounts!: Table<Account, string>;
  entries!: Table<ValueEntry, string>;
  constructor() {
    super("networth");
    this.version(1).stores({
      accounts: "id, type, archived",
      entries: "id, accountId, date, [accountId+date]",
    });
  }
}

export const db = new NetWorthDB();

export const newId = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** Record a value for an account on a date, replacing any existing entry for that same date. */
export async function setValue(accountId: string, date: string, value: number, note?: string): Promise<void> {
  await db.transaction("rw", db.entries, async () => {
    const existing = await db.entries.where("[accountId+date]").equals([accountId, date]).first();
    if (existing) await db.entries.update(existing.id, { value, note });
    else await db.entries.add({ id: newId(), accountId, date, value, note });
  });
}

export async function addAccount(a: Omit<Account, "id" | "createdAt" | "archived">, start?: { date: string; value: number }) {
  const id = newId();
  await db.transaction("rw", db.accounts, db.entries, async () => {
    await db.accounts.add({ ...a, id, archived: false, createdAt: new Date().toISOString() });
    if (start) await db.entries.add({ id: newId(), accountId: id, date: start.date, value: start.value });
  });
  return id;
}

export async function deleteAccount(id: string) {
  await db.transaction("rw", db.accounts, db.entries, async () => {
    await db.entries.where("accountId").equals(id).delete();
    await db.accounts.delete(id);
  });
}

export async function exportBackup(): Promise<Backup> {
  return {
    app: "networth",
    version: 1,
    exportedAt: new Date().toISOString(),
    accounts: await db.accounts.toArray(),
    entries: await db.entries.toArray(),
  };
}

export function parseBackup(json: unknown): Backup {
  const b = json as Partial<Backup>;
  if (!b || b.app !== "networth" || !Array.isArray(b.accounts) || !Array.isArray(b.entries)) {
    throw new Error("This file isn't a Net Worth backup.");
  }
  return b as Backup;
}

/** Replace everything on the phone with the backup's contents. */
export async function restoreBackup(b: Backup) {
  await db.transaction("rw", db.accounts, db.entries, async () => {
    await db.entries.clear();
    await db.accounts.clear();
    await db.accounts.bulkAdd(b.accounts);
    await db.entries.bulkAdd(b.entries);
  });
}
