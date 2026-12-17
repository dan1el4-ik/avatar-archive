# 🖼 Avatar Archive — guess when the avatar was set

[Русский](README.md) · **English**

[![Deploy with Vercel](https://img.shields.io/badge/deploy-Vercel-black?style=flat-square&logo=vercel)](https://vercel.com/new/clone?repository-url=https://github.com/dan1el44/avatar-archive)
[![Support](https://img.shields.io/badge/%E2%98%95-Support-f5b544?style=flat-square)](https://www.donationalerts.com/c/dan1el4)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

A [TimeGuessr](https://timeguessr.com)-style game for Telegram profile photos: the site shows
your old and new avatars, and guests guess **the month and year** each one appeared on the profile.
1000 points for an exact month, smooth decay for misses, a shared leaderboard and humorous ranks.

The theme is **“Проявка” (the darkroom)**: film frames, orange LED date stamps, perforated
timeline and a horse mascot 🐎. Fonts (Unbounded, Onest, JetBrains Mono) are bundled in the project.

<p align="center">
  <img src="docs/screenshots/start.png" width="260" alt="Start screen" />
  <img src="docs/screenshots/round.png" width="260" alt="Round screen" />
  <img src="docs/screenshots/final.png" width="260" alt="Final screen" />
</p>

> Screenshots use the generated demo avatars from this repository.
> The demo ships with 5 placeholder images, so the project runs immediately without Telegram.

## Features

- 🎯 **5, 10 or every photo (marathon mode)** — the session length is capped by the number of photos in the archive.
- 📅 **Month-step timeline** plus synced “month / year” selectors.
- 🖼 **No face cropping**: the photo is contained, the background is a blurred copy.
- 🏆 **Leaderboard** on Vercel serverless functions + Upstash Redis (free tier).
- 📋 **Share card** — score, per-round emoji accuracy bar and a link to the game.
- 🌗 **Telegram theme** — colours come from `themeParams`; browsers get a dark theme.
- 📱 **Mobile-first** and Telegram Mini App support (`ready`, `expand`, haptics).
- 🤖 **Daily avatar sync** via GitHub Actions (Telethon StringSession).
- 🔄 **“Refresh avatars” button** in the UI triggers a sync on demand.
- 🚀 **One-click deploy** to Vercel.

## How it works

```
Telegram profile photos
        │  scripts/sync_avatars.py (Telethon, StringSession)
        ▼
public/avatars/*.jpg + public/avatars.json
        │  git commit (GitHub Actions, once a day)
        ▼
Vercel build → https://your-project.vercel.app
        │
        └── /api/score, /api/leaderboard → Upstash Redis
```

## Quick start

Requires Node.js 20.19+ and Python 3.11+.

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck
npm run build      # dist/
```

Demo avatars are already committed, so the site runs out of the box.

## Use your own avatars

1. Get `api_id` and `api_hash` at [my.telegram.org](https://my.telegram.org) → API development tools.
2. Fill in `.env` (the file is git-ignored):

```bash
cp .env.example .env
```

Optional: `VITE_DONATE_URL` — a DonationAlerts / Boosty / YooMoney link.
When set, a “☕ Support the project” link appears in the footer; when empty, it is hidden.

3. Create the session string once:

```bash
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt   # Windows
# ./.venv/bin/python -m pip install -r requirements.txt          # macOS / Linux
python scripts/generate_session.py --save-env
```

4. Download the photos:

```bash
python scripts/sync_avatars.py            # download missing photos and update avatars.json
python scripts/sync_avatars.py --dry-run  # preview without changes
python scripts/sync_avatars.py --force    # re-download everything
```

`avatars.json` is sorted by the date the avatar was set:

```json
[
  {
    "id": "1000000000000000001",
    "filename": "avatars/1000000000000000001.jpg",
    "date": "2022-03-14",
    "timestamp": 1647249120
  }
]
```

## Cloud auto-update

`.github/workflows/update_avatars.yml` runs daily and on demand (`workflow_dispatch`),
downloads new photos, commits them, and Vercel rebuilds the site automatically.

Add these in **Settings → Secrets and variables → Actions**:

| Secret | Value |
| --- | --- |
| `TG_API_ID` | number from my.telegram.org |
| `TG_API_HASH` | string from my.telegram.org |
| `TG_STRING_SESSION` | output of `scripts/generate_session.py` |

`.env` and `*.session` are never committed; secrets live only in GitHub.

## Refresh button (owner only)

The owner opens the site once with a link like `https://…/#refresh=KEY`: the key is stored in
the browser, the hash is removed from the address bar, and a “⟳ Refresh avatars from Telegram”
link appears on the start screen. Regular visitors do not see the button.

The button sends `POST /api/refresh-avatars` with the `X-Refresh-Key` header. The function
dispatches `update_avatars.yml`; the page waits for new frames in `avatars.json` and updates
the counters in place.

Vercel (Production) environment variables:

| Variable | Purpose |
| --- | --- |
| `GITHUB_ACTIONS_TOKEN` | GitHub token with Actions: read & write (fine-grained PAT or `gh auth token`) |
| `REFRESH_SECRET` | random owner key; also the `#refresh=…` part of the owner link |
| `GITHUB_REPO` | optional, defaults to `dan1el44/tgpfpgame` |

Spam protection: wrong/missing key → `401`; a global 5-minute cooldown via Redis; disabled
without Redis; no second run while the robot is already working.

## Leaderboard

Functions live in `api/` and run on Vercel. Storage is Upstash Redis:

1. Vercel → project → **Storage** → **Create Database** → **Upstash Redis** → Free → Connect.
2. `KV_REST_API_URL` and `KV_REST_API_TOKEN` are added automatically
   (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` are also supported).
3. Redeploy — done. Without the database the leaderboard simply reports “not connected yet”.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/leaderboard` | top 20 players |
| POST | `/api/score` | `{ id, name, score, rounds }`, keeps the personal best |

A player is remembered by a random `id` in `localStorage`. There is no Telegram `initData`
verification, so the score is client-reported — fine for playing with friends, not an anti-cheat.

## Deploy

**Vercel (recommended):** import the repository, the preset is detected as Vite,
build command `npm run build`, output `dist`. For GitHub Pages there is a manual
`deploy_pages.yml` workflow (enable Pages → GitHub Actions first).

## Project structure

```
api/                 # leaderboard serverless functions (Vercel)
bot/                 # optional aiogram 3 Mini App launcher
public/avatars/      # photos + avatars.json
scripts/             # generate_session.py, sync_avatars.py, auto_update.ps1
src/                 # React app (screens, timeline, scoring, sharing)
.github/workflows/   # daily sync and deployment
```

## License

[MIT](LICENSE) — fork it, adapt it, use it on your own profile.

---

If you like the idea, give the repository a ⭐ — it is the best way to say thanks.
