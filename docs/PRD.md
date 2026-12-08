# Product requirements — Dugar MarketView (v4.02)

## What it is
A family portfolio tracker that runs entirely in the browser as an installable PWA. It holds the Dugar family's stocks, mutual funds, fixed deposits, Sovereign Gold Bonds, bonds and other assets (PPF / EPF / NPS, gold, property…), grouped by **person › folder (account)**, with live NSE / BSE prices and AMFI NAVs.

## Users
- **The Dugar family** (seeded persons: Rajiv Dugar, Rajiv Dugar HUF, Priya, Rhythm; all editable). One person manages the whole family's holdings on a phone or laptop.
- Single-user per device. No server account; an optional Google sign-in keeps an encrypted copy in the user's own Google Drive.

## Goals
1. One place for the family's net worth: value, invested, gain / loss, today's move, by person, folder and asset class.
2. Get data in without typing: import broker / RTA statements (CSV, Excel, PDF, CAS, holding summaries) and FD receipts (PDF or photo, OCR).
3. Never lose data and never leak it: data stays on the device; backups and sync are encrypted.
4. Work offline and on cheap phones: static files, cached by the service worker, screens load on demand.

## Features (summary — details in FEATURES.md)
- Home: market banner, net worth, top holdings, heatmap, quick tiles, reminders.
- Holdings, Stocks, Mutual funds (with star rating vs category), FDs (maturity, renewal chains, reminders), SGBs, Bonds.
- Buy more / Sell with realised P&L; FD close early.
- Signals: candlestick patterns, weekly screener; Fundamentals; News; Reports and PDF / Excel downloads.
- Import: broker statements and holding summaries split into Stocks / MFs / SGBs / FDs (4.02).
- Settings: 60+ colour themes, layouts, menu styles, fonts, app name, PIN / biometric lock, backup / restore, Google Drive sync, API keys and relay.

## Non-goals
- No trading, order placement or advice.
- No multi-user server, no database, no build system, no analytics / tracking.

## Success criteria
- An Angel One Holdings Summary imports as 28 stocks, 6 mutual funds and 1 SGB with the statement totals.
- Every theme passes the contrast tests (text ≥ 7:1, muted ≥ 4.5:1, gain green / loss red).
- The whole test suite passes; the app loads offline after the first visit.
