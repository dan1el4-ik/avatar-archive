import type { AvatarRecord } from '../types'
import { loadAvatars } from './avatars'

const BASE = import.meta.env.BASE_URL || '/'
const API_BASE = `${BASE.endsWith('/') ? BASE : `${BASE}/`}api`
const REFRESH_KEY_STORAGE = 'avatar-archive:refresh-key'

export type RefreshOutcome =
  | { status: 'updated'; avatars: AvatarRecord[] }
  | { status: 'unchanged' }
  | { status: 'cooldown'; retryAfter: number }
  | { status: 'disabled' }
  | { status: 'unauthorized' }
  | { status: 'error' }

/** Ключ владельца для кнопки обновления (хранится только в этом браузере). */
export function getRefreshKey(): string {
  try {
    return localStorage.getItem(REFRESH_KEY_STORAGE) ?? ''
  } catch {
    return ''
  }
}

/**
 * Владелец открывает сайт один раз со ссылкой вида `…/#refresh=КЛЮЧ` —
 * ключ запоминается в браузере, а хвост с ключом убирается из адресной строки.
 */
export function saveRefreshKeyFromLocation(): void {
  try {
    if (typeof window === 'undefined') return
    const hash = window.location.hash.replace(/^#/, '')
    if (!hash) return
    const key = (new URLSearchParams(hash).get('refresh') ?? '').trim()
    if (!key) return
    localStorage.setItem(REFRESH_KEY_STORAGE, key)
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
  } catch {
    /* приватный режим — не критично */
  }
}

function fingerprint(list: AvatarRecord[]): string {
  return list.map((item) => `${item.id}:${item.date}`).join('|')
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

/**
 * Просит сервер запустить синхронизацию с Telegram и ждёт, пока в avatars.json
 * появится что-то новое (робот скачивает фото → коммит → Vercel пересобирает сайт).
 */
export async function requestAvatarRefresh(current: AvatarRecord[]): Promise<RefreshOutcome> {
  const before = fingerprint(current)

  let response: Response
  try {
    response = await fetch(`${API_BASE}/refresh-avatars`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'X-Refresh-Key': getRefreshKey() },
    })
  } catch {
    return { status: 'error' }
  }

  if (response.status === 401) return { status: 'unauthorized' }

  if (response.status === 503) {
    let code = ''
    try {
      const data: unknown = await response.json()
      code = String((data as { error?: unknown } | null)?.error ?? '')
    } catch {
      /* тело ответа может быть пустым */
    }
    // rate_limit_unavailable — временная беда с Redis, а не «кнопка не настроена».
    return code === 'rate_limit_unavailable' ? { status: 'error' } : { status: 'disabled' }
  }

  if (response.status === 429) {
    let retryAfter = 60
    try {
      const data: unknown = await response.json()
      const value = Number((data as { retryAfter?: unknown } | null)?.retryAfter)
      if (Number.isFinite(value) && value > 0) retryAfter = Math.ceil(value)
    } catch {
      /* оставляем значение по умолчанию */
    }
    return { status: 'cooldown', retryAfter }
  }

  if (!response.ok) return { status: 'error' }

  // Проверяем avatars.json каждые 4 секунды, максимум ~100 секунд.
  const deadline = Date.now() + 100_000
  while (Date.now() < deadline) {
    await sleep(4000)
    try {
      const fresh = await loadAvatars()
      if (fingerprint(fresh) !== before) {
        return { status: 'updated', avatars: fresh }
      }
    } catch {
      /* сайт может пересобираться прямо сейчас — пробуем ещё */
    }
  }

  return { status: 'unchanged' }
}
