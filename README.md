# RubUP Mini App

Telegram Mini App + Telegram bot. The web interface is served by the same Railway service.

## Railway Variables
- `BOT_TOKEN` — existing Telegram bot token.
- `WEBAPP_URL` — public HTTPS Railway domain (set after generating the domain).

Railway starts the service with `python -u bot.py`. The app serves on Railway's `PORT`.

## Current build
- Mobile-first dark RubUP interface based on the supplied 33 reference screenshots.
- Tabs: Games, Cases, Gifts, Bonuses, Profile.
- Demo navigation, item catalogue, inventory preview, modal dialogs and case-opening animation.
- Telegram `/start` displays a Mini App launch button when `WEBAPP_URL` is configured.
- Health endpoint: `/api/health`.

## Important
This is the first functional UI prototype. Wallet, payments, real case odds, item ownership, promo validation, rewards and user data are demo-only and are not connected to a database or payment provider yet. The reference archive contains screenshots, not the original source code or separate artwork files; current artwork uses stylized CSS/emoji placeholders. Do not treat demo balances or random drops as real value.


## RubUpCs demo backend (December 2026)

The service now initializes a SQLite demo-economy schema from `migrations/001_demo_economy.sql` and registers a Socket.IO server from `game_backend.py`.

### Data model
- `currencies`: RUB, GramCoin, demo-USDT and Telegram Stars display denominations.
- `users`: Telegram identity, selected denomination and one-time NFT-case flag.
- `wallets`: separate **non-redeemable demo balances** per denomination.
- `transactions`: append-only demo debit/credit ledger.
- `inventory`: owned/sold/used demo items.
- `game_sessions`: server-owned game state and outcomes.
- `withdraw_requests`: records disabled demo withdrawal requests only; no payout path exists.

### Implemented server endpoints
All HTTP game endpoints require the Telegram Web App `initData` in the `X-Telegram-Init-Data` header. The Socket.IO handshake accepts `{ init_data: Telegram.WebApp.initData }`.

- `GET /api/currencies`, `GET /api/wallet`
- `POST /api/currency` with `{ currency_id }`
- `POST /api/games/mines/start` with `{ bet_minor, mine_count }`
- `POST /api/games/mines/pick` with `{ session_id, cell }`
- `POST /api/games/mines/cashout` with `{ session_id }`
- `POST /api/games/crash/start` with `{ bet_minor }`
- `POST /api/games/crash/cashout` with `{ session_id }`

Socket.IO events: `socket:ready`, `crash:tick`, `crash:ended`, `crash:cashed_out`.

### Local setup
Install requirements and set `BOT_TOKEN`, then run `python -u bot.py`. The SQLite database is created at `DATABASE_PATH` (defaults to `rubup_demo.sqlite3`). On Railway, attach a persistent volume and set `DATABASE_PATH` to a path on that volume before enabling persistent demo accounts.

### Important limitations
This is a play-money prototype. All four currency labels are display denominations backed by isolated demo ledgers; no exchange-rate oracle, payment processor, deposits, cash withdrawals, or redeemable value is implemented. Crash and Mines have server-side round state. The remaining five games, case opening, real item ownership, profile UI and client-side API wiring are not implemented by this backend commit. Do not use this prototype for real-money gambling or financial transactions.
