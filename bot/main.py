#!/usr/bin/env python3
"""Minimal Telegram bot launcher for the game (aiogram 3).

    export BOT_TOKEN=... WEBAPP_URL=https://your-game.example
    python bot/main.py

On /start the bot answers with an inline button that opens the game as a
Telegram Mini App. Telegram requires a public HTTPS URL, so a plain http://
or localhost URL falls back to a normal link button with a warning.
"""

from __future__ import annotations

import asyncio
import os
import sys
from html import escape
from pathlib import Path

try:
    from dotenv import load_dotenv
except ImportError:  # pragma: no cover - python-dotenv is in requirements.txt
    def load_dotenv(*_args, **_kwargs):  # type: ignore[no-redef]
        return False

from aiogram import Bot, Dispatcher
from aiogram.enums import ParseMode
from aiogram.filters import CommandStart
from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup, Message, WebAppInfo

PROJECT_ROOT = Path(__file__).resolve().parents[1]
load_dotenv(PROJECT_ROOT / ".env")

WELCOME_TEXT = (
    "Привет! 👋\n\n"
    "Это архив моих аватарок. Угадай месяц и год, когда каждая из них "
    "появилась в профиле.\n\n"
    "<b>5 раундов · 1000 очков за точное попадание</b>\n"
    "Посмотрим, насколько хорошо ты помнишь мой профиль."
)


def make_bot() -> Bot:
    token = os.getenv("BOT_TOKEN", "").strip()
    if not token:
        raise SystemExit(
            "Не задан BOT_TOKEN. Добавьте его в .env или в переменные окружения."
        )

    try:
        # aiogram >= 3.7
        from aiogram.client.default import DefaultBotProperties

        return Bot(token=token, default=DefaultBotProperties(parse_mode=ParseMode.HTML))
    except ImportError:  # pragma: no cover - aiogram 3.0-3.6
        return Bot(token=token, parse_mode=ParseMode.HTML)


def make_keyboard(url: str) -> InlineKeyboardMarkup:
    if url.startswith("https://"):
        button = InlineKeyboardButton(text="🎮 Играть", web_app=WebAppInfo(url=url))
    else:
        button = InlineKeyboardButton(text="🎮 Открыть игру", url=url)
    return InlineKeyboardMarkup(inline_keyboard=[[button]])


async def main() -> None:
    webapp_url = os.getenv("WEBAPP_URL", "").strip()
    if not webapp_url:
        raise SystemExit(
            "Не задан WEBAPP_URL. Укажите публичный HTTPS-адрес игры в .env."
        )

    bot = make_bot()
    dispatcher = Dispatcher()

    @dispatcher.message(CommandStart())
    async def handle_start(message: Message) -> None:
        await message.answer(
            WELCOME_TEXT,
            reply_markup=make_keyboard(webapp_url),
            disable_web_page_preview=True,
        )

    @dispatcher.message()
    async def handle_other(message: Message) -> None:
        await message.answer(
            f"Нажмите /start, чтобы открыть игру.\n"
            f"Или сразу: {escape(webapp_url)}",
            disable_web_page_preview=True,
        )

    me = await bot.get_me()
    print(f"Бот @{me.username} запущен. Игра: {webapp_url}", flush=True)
    try:
        await dispatcher.start_polling(
            bot,
            allowed_updates=dispatcher.resolve_used_update_types(),
        )
    finally:
        await bot.session.close()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("Остановлено.", file=sys.stderr)
