#!/usr/bin/env python3
"""Sync Telegram profile photos into the game's avatar archive.

Non-interactive, CI-friendly:

    TG_API_ID=... TG_API_HASH=... TG_STRING_SESSION=... python scripts/sync_avatars.py

What it does:
  * reads all profile photos (`client.get_profile_photos("me")`, paginated);
  * downloads missing photos into ``public/avatars/<photo_id>.jpg`` (original,
    largest available size);
  * deletes files and JSON records for photos that are no longer in the profile;
  * writes ``public/avatars.json`` sorted by upload date:
    ``[{"id": "…", "filename": "avatars/….jpg",
        "date": "YYYY-MM-DD", "timestamp": 1712345678}]``.

The file is only rewritten when its content changes, so the scheduled
GitHub Action produces no empty commits.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

try:
    from dotenv import load_dotenv
except ImportError:  # pragma: no cover - python-dotenv is listed in requirements.txt
    def load_dotenv(*_args, **_kwargs):  # type: ignore[no-redef]
        return False

from telethon import TelegramClient
from telethon.errors import FloodWaitError, RPCError
from telethon.sessions import StringSession

PROJECT_ROOT = Path(__file__).resolve().parents[1]
PUBLIC_DIR = PROJECT_ROOT / "public"
AVATARS_DIR = PUBLIC_DIR / "avatars"
INDEX_FILE = PUBLIC_DIR / "avatars.json"

DOWNLOAD_ATTEMPTS = 4
SUPPORTED_SUFFIXES = {".jpg", ".jpeg", ".png", ".webp"}

load_dotenv(PROJECT_ROOT / ".env")


class SyncError(RuntimeError):
    """Fatal configuration or API error."""


def log(message: str = "") -> None:
    print(message, flush=True)


def require_env(name: str) -> str:
    value = os.getenv(name, "").strip()
    if not value:
        raise SyncError(
            f"Не задана переменная окружения {name}. "
            "Локально добавьте её в .env, в CI — в GitHub Secrets."
        )
    return value


def parse_api_id() -> int:
    raw = require_env("TG_API_ID")
    try:
        return int(raw)
    except ValueError as error:
        raise SyncError(f"TG_API_ID должен быть числом, получено: {raw!r}") from error


def to_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def photo_datetime(photo: Any) -> datetime:
    return to_utc(photo.date)


def load_existing_index() -> dict[str, dict[str, Any]]:
    if not INDEX_FILE.exists():
        return {}
    try:
        payload = json.loads(INDEX_FILE.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError) as error:
        log(f"  ! Не удалось прочитать {INDEX_FILE.name} ({error}); начинаю с пустого индекса.")
        return {}

    if isinstance(payload, dict):
        payload = payload.get("avatars", [])
    if not isinstance(payload, list):
        log("  ! Неожиданный формат avatars.json; начинаю с пустого индекса.")
        return {}

    index: dict[str, dict[str, Any]] = {}
    for item in payload:
        if not isinstance(item, dict):
            continue
        photo_id = str(item.get("id", "")).strip()
        if photo_id:
            index[photo_id] = item
    return index


async def _collect(value: Any) -> list[Any]:
    """Telethon >= 1.30 отдаёт async-итератор, старые версии — awaitable."""
    if hasattr(value, "__aiter__"):
        return [item async for item in value]
    return list(await value)


async def fetch_profile_photos(client: TelegramClient) -> list[Any]:
    """Return every profile photo sorted by upload date.

    Важно: пустой результат при ошибке API привёл бы к удалению архива,
    поэтому после трёх неудачных попыток скрипт падает, а не возвращает [].
    """
    photos: list[Any] | None = None
    last_error: Exception | None = None

    for attempt in range(1, 4):
        try:
            photos = await _collect(client.get_profile_photos("me"))
            break
        except FloodWaitError as error:
            last_error = error
            wait = min(error.seconds + 5, 900)
            log(f"FloodWait при получении списка фото: жду {wait} с (попытка {attempt}/3).")
            await asyncio.sleep(wait)
        except RPCError as error:
            last_error = error
            log(f"Ошибка Telegram API при получении фото: {type(error).__name__}: {error}")
            await asyncio.sleep(3 * attempt)

    if photos is None:
        raise SyncError(f"Не удалось получить фотографии профиля: {last_error}")

    unique: dict[int, Any] = {photo.id: photo for photo in photos}
    ordered = sorted(unique.values(), key=photo_datetime)
    log(f"Фотографий профиля найдено: {len(ordered)}")
    return ordered


async def download_photo(client: TelegramClient, photo: Any, target: Path) -> bool:
    """Download the largest available version of a photo, retrying on limits."""
    for attempt in range(1, DOWNLOAD_ATTEMPTS + 1):
        try:
            # thumb=-1 — самый большой доступный размер фотографии.
            result = await client.download_media(photo, file=str(target), thumb=-1)
            if not result or not target.exists() or target.stat().st_size == 0:
                raise OSError("download produced no data")
            return True
        except FloodWaitError as error:
            wait = min(error.seconds + 5, 900)
            log(f"    FloodWait: жду {wait} с и повторяю (попытка {attempt}/{DOWNLOAD_ATTEMPTS}).")
            await asyncio.sleep(wait)
        except (RPCError, OSError, TimeoutError) as error:
            log(f"    ошибка загрузки ({type(error).__name__}: {error}), попытка {attempt}/{DOWNLOAD_ATTEMPTS}")
            if target.exists():
                target.unlink(missing_ok=True)
            if attempt < DOWNLOAD_ATTEMPTS:
                await asyncio.sleep(attempt * 3)

    return False


def build_record(photo: Any) -> dict[str, Any]:
    moment = photo_datetime(photo)
    return {
        "id": str(photo.id),
        "filename": f"avatars/{photo.id}.jpg",
        "date": moment.strftime("%Y-%m-%d"),
        "timestamp": int(moment.timestamp()),
    }


def remove_stale_files(keep_ids: set[str], dry_run: bool) -> int:
    if not AVATARS_DIR.exists():
        return 0

    removed = 0
    for path in sorted(AVATARS_DIR.iterdir()):
        if not path.is_file() or path.suffix.lower() not in SUPPORTED_SUFFIXES:
            continue
        if path.stem in keep_ids:
            continue
        removed += 1
        log(f"  - удаляю {path.name} (фото больше нет в профиле)")
        if not dry_run:
            path.unlink(missing_ok=True)
    return removed


def write_index(records: list[dict[str, Any]], dry_run: bool) -> bool:
    payload = json.dumps(records, ensure_ascii=False, indent=2) + "\n"
    previous = INDEX_FILE.read_text(encoding="utf-8") if INDEX_FILE.exists() else ""
    if payload == previous:
        return False

    if not dry_run:
        PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
        INDEX_FILE.write_text(payload, encoding="utf-8")
    return True


def write_github_summary(total: int, downloaded: int, removed: int, previous: int) -> None:
    summary_path = os.getenv("GITHUB_STEP_SUMMARY", "").strip()
    if not summary_path:
        return
    try:
        with open(summary_path, "a", encoding="utf-8") as handle:
            handle.write("## Архив аватарок\n\n")
            handle.write(f"- Фото в профиле: **{total}**\n")
            handle.write(f"- Скачано новых: **{downloaded}**\n")
            handle.write(f"- Удалено устаревших: **{removed}**\n")
            handle.write(f"- Было в индексе: **{previous}**\n")
    except OSError:
        log("  ! Не удалось записать GITHUB_STEP_SUMMARY.")


async def run(dry_run: bool = False, force: bool = False) -> int:
    api_id = parse_api_id()
    api_hash = require_env("TG_API_HASH")
    session_string = require_env("TG_STRING_SESSION")

    existing = load_existing_index()

    AVATARS_DIR.mkdir(parents=True, exist_ok=True)
    log(f"Каталог с аватарками: {AVATARS_DIR}")

    client = TelegramClient(
        StringSession(session_string),
        api_id,
        api_hash,
        connection_retries=5,
        request_retries=5,
        timeout=30,
        device_model="Avatar Archive Sync",
        system_version="1.0",
    )

    downloaded = 0
    failed = 0

    try:
        await client.connect()
        if not await client.is_user_authorized():
            raise SyncError(
                "TG_STRING_SESSION не авторизован. Сгенерируйте новую строку командой "
                "`python scripts/generate_session.py` и обновите секрет."
            )

        me = await client.get_me()
        log(f"Аккаунт: {me.id} ({me.first_name or 'без имени'})")

        photos = await fetch_profile_photos(client)

        current_ids = {str(photo.id) for photo in photos}
        records: list[dict[str, Any]] = []

        for photo in photos:
            record = build_record(photo)
            target = AVATARS_DIR / f"{record['id']}.jpg"
            has_file = target.exists() and target.stat().st_size > 0

            if has_file and not force:
                records.append({**existing.get(record["id"], {}), **record})
                continue

            log(f"  + скачиваю {record['id']} ({record['date']})")
            if dry_run:
                downloaded += 1
                records.append(record)
                continue

            if await download_photo(client, photo, target):
                downloaded += 1
                records.append(record)
            elif has_file:
                # Не теряем уже скачанное фото, если сеть моргнула.
                failed += 1
                records.append({**existing.get(record["id"], {}), **record})
                log(f"  ! не удалось обновить {record['id']}, оставляю прежний файл")
            else:
                failed += 1
                log(f"  ! не удалось скачать {record['id']} — пропускаю")

            await asyncio.sleep(0.7)

        removed = remove_stale_files(current_ids, dry_run)
        changed = write_index(records, dry_run)

        log("")
        log("Итог:")
        log(f"  фото в профиле:   {len(photos)}")
        log(f"  скачано новых:    {downloaded}")
        log(f"  удалено:          {removed}")
        log(f"  в архиве:         {len(records)}")
        log(f"  avatars.json:     {'обновлён' if changed else 'без изменений'}")
        if dry_run:
            log("  режим:            dry-run (файлы не изменялись)")
        if failed:
            log(f"  ошибок загрузки:  {failed}")

        write_github_summary(len(photos), downloaded, removed, len(existing))

        return 1 if failed else 0
    finally:
        await client.disconnect()


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Синхронизация аватарок Telegram с игрой.")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="показать план без записи файлов и avatars.json",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="перекачать все фотографии заново",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    try:
        return asyncio.run(run(dry_run=args.dry_run, force=args.force))
    except SyncError as error:
        print(f"Ошибка: {error}", file=sys.stderr)
        return 2
    except KeyboardInterrupt:
        print("Отменено пользователем.", file=sys.stderr)
        return 130
    except FloodWaitError as error:
        print(f"Telegram просит подождать {error.seconds} с. Повторите запуск позже.", file=sys.stderr)
        return 3
    except RPCError as error:
        print(f"Ошибка Telegram API: {type(error).__name__}: {error}", file=sys.stderr)
        return 4


if __name__ == "__main__":
    raise SystemExit(main())
