# Net Worth Tracker

A simple personal finance tracker for an Android phone. Record the value of your cash (bank and savings accounts), stocks & shares ISAs, pensions, property and debts about once a month, and see your net worth and a chart of it over 1M / 3M / 6M / 1Y / 5Y / All.

It's an installable web app (PWA): open it in Chrome on Android, then **⋮ → Add to Home screen / Install app**. It works offline.

**Your data never leaves your phone.** It's stored in the browser on the device (IndexedDB). Nothing is sent to a server, and this repository contains only the app's code. Use **Settings → Back up** now and then (e.g. save to Google Drive), and **Restore from backup** on a new phone.

## How net worth is calculated

Net worth = cash + ISAs + pensions + property − debts. Record a property at its estimated market value and its mortgage separately as a debt, so your equity shows correctly. For any date, each account's most recent value on or before that date is used, so you only need to update accounts that have changed. Debts are entered as the positive amount owed.

## Development

```sh
npm install
npm run dev      # local dev server
npm test         # calculation tests
npm run build    # production build in dist/
```

Pushing to `main` builds, tests and deploys to GitHub Pages (`.github/workflows/deploy.yml`).

Stack: React, TypeScript, Vite, Dexie (IndexedDB), Recharts.
