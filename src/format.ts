const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });
const gbp2 = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", notation: "compact", maximumFractionDigits: 1 });

export const money = (n: number) => gbp.format(n);
export const moneyExact = (n: number) => gbp2.format(n);
export const moneyCompact = (n: number) => compact.format(n);
export const signedMoney = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "") + gbp.format(Math.abs(n));

export const longDate = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const shortDate = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { month: "short" }) + " ’" + iso.slice(2, 4);

export function daysAgo(iso: string, today = new Date()): string {
  const days = Math.round((new Date(todayStr(today) + "T00:00:00").getTime() - new Date(iso + "T00:00:00").getTime()) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 60) return `${days} days ago`;
  return `${Math.round(days / 30)} months ago`;
}
const todayStr = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Parse user input like "£1,234.50" or "1234.5". Returns null if not a number. */
export function parseMoney(s: string): number | null {
  const cleaned = s.replace(/[£,\s]/g, "");
  if (cleaned === "" || !/^-?\d*\.?\d*$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}
