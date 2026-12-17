# 🖼 Avatar Archive — угадай дату аватарки

**Русский** · [English](README.en.md)

[![Deploy with Vercel](https://img.shields.io/badge/deploy-Vercel-black?style=flat-square&logo=vercel)](https://vercel.com/new/clone?repository-url=https://github.com/dan1el44/avatar-archive)
[![Support](https://img.shields.io/badge/%E2%98%95-Support-f5b544?style=flat-square)](https://www.donationalerts.com/c/dan1el4)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

**English:** A TimeGuessr-style game for Telegram profile photos — look at an avatar and guess
the month it was set. React + Vite + TypeScript + Tailwind, Telegram Mini App support, daily
avatar sync via GitHub Actions, optional Redis leaderboard, one-click deploy on Vercel.

Мини-игра в духе [TimeGuessr](https://timeguessr.com): сайт показывает твои старые и новые
аватарки из Telegram, а гость угадывает **месяц и год**, когда каждая появилась в профиле.
1000 очков за точное попадание, плавное затухание за промах, общий лидерборд и юмористические ранги.

Оформление — **«Проявка»**: тёмная фотолаборатория, плёночные кадры, оранжевые LED-даты
и конь-проявщик 🐎. Шрифты (Unbounded, Onest, JetBrains Mono) лежат прямо в проекте.

<p align="center">
  <img src="docs/screenshots/start.png" width="260" alt="Стартовый экран" />
  <img src="docs/screenshots/round.png" width="260" alt="Экран раунда" />
  <img src="docs/screenshots/final.png" width="260" alt="Финальный экран" />
</p>

> Скриншоты сделаны на демо-аватарках из этого репозитория. В демо — 5 сгенерированных
> заглушек, чтобы проект запускался сразу, без Telegram.

## Возможности

- 🎯 **5, 10 или все фото (марафон)** — длина сессии ограничена реальным числом фото в архиве.
- 📅 **Таймлайн с шагом в месяц** + синхронизированные селекторы «месяц / год».
- 🖼 **Фото без обрезки лица**: картинка вписывается целиком, а фон размывается.
- 🏆 **Лидерборд** на serverless-функциях Vercel + Upstash Redis (бесплатный тариф).
- 📋 **Шаринг результата** — счёт, эмодзи-шкала точности по раундам и ссылка на игру.
- 🌗 **Тема Telegram** — цвета берутся из `themeParams`, для браузера есть тёмная тема.
- 📱 **Mobile-first** и поддержка Telegram Mini App (`ready`, `expand`, haptics).
- 🤖 **Автообновление аватарок**: GitHub Actions раз в сутки синхронизирует профиль.
- 🔄 **Кнопка «Обновить аватарки»** прямо в игре запускает синхронизацию вручную.
- 🚀 **Деплой в один клик** на Vercel.

## Как это работает

```
Telegram profile photos
        │  scripts/sync_avatars.py (Telethon, StringSession)
        ▼
public/avatars/*.jpg + public/avatars.json
        │  git commit (GitHub Actions, раз в сутки)
        ▼
Vercel build → https://your-project.vercel.app
        │
        └── /api/score, /api/leaderboard → Upstash Redis
```

## Быстрый старт

Нужны Node.js 20.19+ и Python 3.11+.

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck
npm run build      # dist/
```

В репозитории уже лежат демо-аватарки, поэтому сайт запускается сразу.

## Свои аватарки

1. Получи `api_id` и `api_hash` на [my.telegram.org](https://my.telegram.org) → API development tools.
2. Заполни `.env` (файл в `.gitignore`):

```bash
cp .env.example .env
```

Необязательно: `VITE_DONATE_URL` — ссылка на DonationAlerts, Boosty или ЮMoney.
Если она задана, в футере появляется кнопка «☕ Поддержать проект»; если пуста — её нет.

3. Один раз сгенерируй строку сессии:

```bash
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt   # Windows
# ./.venv/bin/python -m pip install -r requirements.txt          # macOS / Linux
python scripts/generate_session.py --save-env
```

4. Скачай фото:

```bash
python scripts/sync_avatars.py            # скачает недостающие и обновит avatars.json
python scripts/sync_avatars.py --dry-run  # показать план без изменений
python scripts/sync_avatars.py --force    # перекачать всё заново
```

`avatars.json` сортируется по дате установки:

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

## Автообновление в облаке

Workflow `.github/workflows/update_avatars.yml` запускается каждый день и вручную
(`workflow_dispatch`), скачивает новые фото и коммитит изменения — Vercel сам пересобирает сайт.

Добавь в **Settings → Secrets and variables → Actions**:

| Secret | Значение |
| --- | --- |
| `TG_API_ID` | число из my.telegram.org |
| `TG_API_HASH` | строка из my.telegram.org |
| `TG_STRING_SESSION` | результат `scripts/generate_session.py` |

`.env` и `*.session` в репозиторий не попадают, секреты живут только в GitHub.

## Обновление по кнопке (только для владельца)

Владелец один раз открывает сайт по ссылке вида `https://…/#refresh=КЛЮЧ`: ключ
запоминается в браузере, хвост с ключом исчезает из адресной строки, и на стартовом экране
появляется «⟳ Обновить аватарки из Telegram». Обычные посетители кнопку не видят.

Кнопка отправляет `POST /api/refresh-avatars` с заголовком `X-Refresh-Key`. Функция запускает
workflow `update_avatars.yml`, а страница ждёт, пока в `avatars.json` появятся новые кадры,
и сама обновляет счётчики.

Переменные Vercel (Production):

| Переменная | Зачем |
| --- | --- |
| `GITHUB_ACTIONS_TOKEN` | токен GitHub с правом Actions: read & write (fine-grained PAT или `gh auth token`) |
| `REFRESH_SECRET` | случайный ключ владельца; он же — часть ссылки `#refresh=…` |
| `GITHUB_REPO` | необязательно, по умолчанию `dan1el44/tgpfpgame` |

Защита от спама: без верного ключа — `401`; глобальный кулдаун 5 минут через Redis;
без Redis кнопка отключена; если робот уже выполняется, второй запуск не создаётся.

## Лидерборд

Функции лежат в `api/` и работают на Vercel. Хранилище — Upstash Redis:

1. Vercel → проект → **Storage** → **Create Database** → **Upstash Redis** → Free → Connect.
2. Переменные `KV_REST_API_URL` и `KV_REST_API_TOKEN` добавятся автоматически
   (поддерживаются и `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`).
3. Redeploy — готово. Без базы лидерборд просто показывает «ещё не подключён».

| Метод | Путь | Назначение |
| --- | --- | --- |
| GET | `/api/leaderboard` | топ-20 игроков |
| POST | `/api/score` | `{ id, name, score, rounds }`, хранит личный рекорд |

Игрок запоминается случайным `id` в `localStorage`. Проверки Telegram `initData` нет,
поэтому счёт присылает клиент — для друзей этого достаточно, от накрутки не защищает.

## Деплой

**Vercel (рекомендуется):** импортируй репозиторий, framework preset определится как Vite,
build command `npm run build`, output `dist`. Для GitHub Pages есть ручной workflow
`deploy_pages.yml` (нужно включить Pages → GitHub Actions).

## Структура

```
api/                 # serverless-функции лидерборда (Vercel)
bot/                 # опциональный aiogram 3 лаунчер Mini App
public/avatars/      # фото + avatars.json
scripts/             # generate_session.py, sync_avatars.py, auto_update.ps1
src/                 # React-приложение (экраны, таймлайн, очки, шаринг)
.github/workflows/   # ежедневная синхронизация и деплой
```

## Лицензия

[MIT](LICENSE) — делай форк, меняй под себя, используй в своём профиле.

---

Если идея зашла — поставь ⭐ репозиторию. Это лучший способ сказать «спасибо».
