export type AccountType = "bank" | "pension" | "isa" | "property" | "debt";

export const ACCOUNT_TYPES: { type: AccountType; label: string; plural: string }[] = [
  { type: "bank", label: "Bank account", plural: "Bank accounts" },
  { type: "isa", label: "Stocks & shares ISA", plural: "Stocks & shares ISAs" },
  { type: "pension", label: "Pension", plural: "Pensions" },
  { type: "property", label: "Property", plural: "Property" },
  { type: "debt", label: "Debt", plural: "Debts" },
];

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  archived: boolean;
  createdAt: string; // ISO timestamp
}

/** A snapshot of one account's value on one date. Debts are stored as positive amounts owed. */
export interface ValueEntry {
  id: string;
  accountId: string;
  date: string; // YYYY-MM-DD
  value: number; // pounds
  note?: string;
}

export interface Backup {
  app: "networth";
  version: 1;
  exportedAt: string;
  accounts: Account[];
  entries: ValueEntry[];
}
