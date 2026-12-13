#!/usr/bin/env python3
"""Generate a Telegram `StringSession` for the avatar sync job.

Run locally once:

    python scripts/generate_session.py

The script asks for TG_API_ID / TG_API_HASH (or reads them from `.env`),
signs in to your account and prints a single line:

    TG_STRING_SESSION=1BVtsOK...

Copy that value into GitHub -> Settings -> Secrets and variables -> Actions.
The string is equivalent to a password for your account: never commit it,
never paste it into chats, and revoke it via Telegram -> Settings ->
Devices -> Terminate all other sessions if it leaks.
"""

from __future__ import annotations

import argparse
import asyncio
import os
import sys
from getpass import getpass
from pathlib import Path

try:
    from dotenv import load_dotenv
except ImportError:  # pragma: no cover - dotenv is optional for this helper
    def load_dotenv(*_args, **_kwargs):  # type: ignore[no-redef]
        return False

from telethon import TelegramClient
from telethon.errors import (
    ApiIdInvalidError,
    FloodWaitError,
    PasswordHashInvalidError,
    PhoneCodeExpiredError,
    PhoneCodeInvalidError,
    PhoneNumberInvalidError,
    SessionPasswordNeededError,
)
from telethon.sessions import StringSession

PROJECT_ROOT = Path(__file__).resolve().parents[1]
load_dotenv(PROJECT_ROOT / ".env")

PLACEHOLDER_API_ID = 1234567
PLACEHOLDER_API_HASH = "0123456789abcdef0123456789abcdef"


def ask_api_id() -> int:
    raw = os.getenv("TG_API_ID", "").strip()
    while True:
        value = raw or input("TG_API_ID (my.telegram.org): ").strip()
        try:
            api_id = int(value)
        except ValueError:
            print("  ! API ID должен быть числом, например 1234567.\n")
            raw = ""
            continue
        if api_id <= 0:
            print("  ! API ID должен быть положительным числом.\n")
            raw = ""
            continue
        return api_id


def ask_api_hash() -> str:
    raw = os.getenv("TG_API_HASH", "").strip()
    while True:
        value = raw or input("TG_API_HASH: ").strip()
        if len(value) >= 32 and " " not in value:
            return value
        print("  ! API HASH — это 32 символа из my.telegram.org.\n")
        raw = ""


def ask_phone() -> str:
    """Спрашивает номер, пока он не будет похож на настоящий."""
    raw = os.getenv("TG_PHONE", "").strip()
    while True:
        value = raw or input("Номер телефона в формате +79991234567: ")
        raw = ""
        cleaned = (
            value.strip()
            .replace(" ", "")
            .replace("-", "")
            .replace("(", "")
            .replace(")", "")
        )
        digits = cleaned.lstrip("+")
        if digits.isdigit() and 7 <= len(digits) <= 15:
            return cleaned
        print("  ! Нужен номер с кодом страны, например +79991234567. Попробуйте ещё раз.\n")


async def sign_in(client: TelegramClient) -> None:
    if await client.is_user_authorized():
        return

    phone = ask_phone()

    try:
        await client.send_code_request(phone)
    except PhoneNumberInvalidError:
        raise SystemExit("Telegram не принял номер телефона. Проверьте формат (+7...).")
    except TypeError:
        raise SystemExit(
            "Telegram не принял номер телефона. Проверьте формат +79991234567 и запустите снова."
        )
    except FloodWaitError as error:
        raise SystemExit(
            f"Слишком много попыток. Подождите {error.seconds} сек. и запустите снова."
        )

    for attempt in range(1, 4):
        code = input(f"Код из Telegram (попытка {attempt}/3): ").strip().replace(" ", "")
        try:
            await client.sign_in(phone=phone, code=code)
            break
        except SessionPasswordNeededError:
            password = getpass("Пароль двухфакторной аутентификации (ввод скрыт): ")
            try:
                await client.sign_in(password=password)
            except PasswordHashInvalidError:
                raise SystemExit("Неверный пароль двухфакторной аутентификации.")
            break
        except PhoneCodeInvalidError:
            if attempt == 3:
                raise SystemExit("Код неверный три раза. Запустите скрипт ещё раз.")
            print("  ! Неверный код, попробуйте снова.")
        except PhoneCodeExpiredError:
            raise SystemExit("Код истёк. Запустите скрипт ещё раз, чтобы получить новый.")


async def count_profile_photos(client: TelegramClient) -> int:
    """Telethon >= 1.30 возвращает async-итератор, старые версии — awaitable."""
    result = client.get_profile_photos("me")
    if hasattr(result, "__aiter__"):
        count = 0
        async for _ in result:
            count += 1
        return count
    return len(list(await result))


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Генерация TG_STRING_SESSION для синхронизации аватарок.",
    )
    parser.add_argument(
        "--save-env",
        action="store_true",
        help="сохранить полученную строку в .env (файл в .gitignore)",
    )
    return parser.parse_args()


def save_session_to_env(session_string: str, env_path: Path | None = None) -> Path:
    """Записывает TG_STRING_SESSION в .env, сохраняя остальные строки."""
    target = env_path or (PROJECT_ROOT / ".env")
    lines: list[str] = []
    if target.exists():
        lines = target.read_text(encoding="utf-8").splitlines()

    updated: list[str] = []
    replaced = False
    for line in lines:
        if line.startswith("TG_STRING_SESSION="):
            updated.append(f"TG_STRING_SESSION={session_string}")
            replaced = True
        else:
            updated.append(line)

    if not replaced:
        updated.append(f"TG_STRING_SESSION={session_string}")

    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text("\n".join(updated).rstrip("\n") + "\n", encoding="utf-8")
    return target


async def main(save_env: bool = False) -> int:
    print("=== Генерация TG_STRING_SESSION для архива аватарок ===\n")
    print("Данные берутся с https://my.telegram.org -> API development tools.")
    print("Если ключи уже в .env, скрипт спросит только телефон и код.\n")

    api_id = ask_api_id()
    api_hash = ask_api_hash()

    if api_id == PLACEHOLDER_API_ID or api_hash == PLACEHOLDER_API_HASH:
        print("\nПохоже, в .env остались значения-образцы из .env.example.")
        print("Откройте .env и впишите App api_id и App api_hash с my.telegram.org.\n")
        return 2

    client = TelegramClient(
        StringSession(),
        api_id,
        api_hash,
        device_model="Avatar Archive Sync",
        system_version="1.0",
    )

    try:
        await client.connect()
        await sign_in(client)

        me = await client.get_me()
        name = " ".join(part for part in (me.first_name, me.last_name) if part) or "без имени"
        username = f"@{me.username}" if me.username else "без username"

        session_string = client.session.save()
        try:
            photo_count = await count_profile_photos(client)
            photos_line = f"Фотографий профиля найдено: {photo_count}"
        except Exception as error:  # noqa: BLE001 - счётчик не должен ломать генерацию сессии
            photos_line = f"Фотографии профиля посчитать не удалось ({type(error).__name__})"

        print("\nУспешный вход: {} ({}, id={})".format(name, username, me.id))
        print(photos_line)
        print("\n--- скопируйте строку ниже в GitHub Secrets как TG_STRING_SESSION ---\n")
        print(f"TG_STRING_SESSION={session_string}\n")
        print("--------------------------------------------------------------------\n")
        if save_env:
            try:
                saved_path = save_session_to_env(session_string)
                print(f"Строка сессии сохранена в {saved_path}\n")
            except OSError as error:
                print(f"Не удалось записать .env: {error}\n")
        print("Не публикуйте эту строку: она даёт доступ к аккаунту.\n")
        return 0
    except ApiIdInvalidError:
        print("\nОшибка: пара API ID / API HASH не подходит. Проверьте значения на my.telegram.org.")
        return 1
    except FloodWaitError as error:
        print(f"\nОшибка: Telegram просит подождать {error.seconds} сек. Повторите позже.")
        return 1
    except KeyboardInterrupt:
        print("\nОтменено пользователем.")
        return 130
    finally:
        await client.disconnect()


if __name__ == "__main__":
    args = parse_args()
    try:
        raise SystemExit(asyncio.run(main(save_env=args.save_env)))
    except SystemExit:
        raise
    except Exception as error:  # noqa: BLE001 - CLI should never dump a raw traceback
        print(f"\nНеожиданная ошибка: {type(error).__name__}: {error}", file=sys.stderr)
        raise SystemExit(1)
