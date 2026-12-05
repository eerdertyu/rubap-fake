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
