import type { AvatarRecord, TimelineBounds } from '../types'
import { monthIndexFromISO } from './date'

const RAW_BASE = import.meta.env.BASE_URL || '/'
const BASE_URL = RAW_BASE.endsWith('/') ? RAW_BASE : `${RAW_BASE}/`

export const AVATARS_ENDPOINT = `${BASE_URL}avatars.json`

/** Абсолютный URL картинки по записи из avatars.json. */
export function avatarUrl(filename: string): string {
  const clean = filename.trim().replace(/^\/+/, '')
  const relative = clean.startsWith('avatars/') ? clean : `avatars/${clean}`
  return `${BASE_URL}${relative}`
}

function asString(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return ''
}

function normalizeRecord(value: unknown): AvatarRecord | null {
  if (typeof value !== 'object' || value === null) return null
  const raw = value as Record<string, unknown>

  const id = asString(raw.id)
  const filename = asString(raw.filename)
  const date = asString(raw.date)
  if (!id || !filename || !date) return null

  const monthIndex = monthIndexFromISO(date)
  if (!Number.isFinite(monthIndex)) return null

  const timestampCandidate = Number(raw.timestamp)
  const parsedTimestamp = Date.parse(`${date}T00:00:00Z`) / 1000
  const timestamp =
    Number.isFinite(timestampCandidate) && timestampCandidate > 0
      ? Math.round(timestampCandidate)
      : Math.round(parsedTimestamp)

  if (!Number.isFinite(timestamp)) return null

  return { id, filename, date, timestamp }
}

function extractArray(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload
  if (payload && typeof payload === 'object') {
    const maybe = (payload as { avatars?: unknown }).avatars
    if (Array.isArray(maybe)) return maybe
  }
  return []
}

/**
 * Загружает архив аватарок, отбрасывает битые записи,
 * убирает дубликаты и сортирует от старых к новым.
 */
export async function loadAvatars(signal?: AbortSignal): Promise<AvatarRecord[]> {
  const response = await fetch(AVATARS_ENDPOINT, {
    signal,
    cache: 'no-cache',
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    throw new Error(`Не удалось загрузить avatars.json (HTTP ${response.status})`)
  }

  const payload: unknown = await response.json()
  const byId = new Map<string, AvatarRecord>()

  for (const item of extractArray(payload)) {
    const record = normalizeRecord(item)
    if (record && !byId.has(record.id)) byId.set(record.id, record)
  }

  return [...byId.values()].sort((a, b) => {
    const monthDiff = monthIndexFromISO(a.date) - monthIndexFromISO(b.date)
    return monthDiff !== 0 ? monthDiff : a.timestamp - b.timestamp
  })
}

export function timelineBounds(avatars: AvatarRecord[]): TimelineBounds {
  if (avatars.length === 0) return { min: 0, max: 0 }

  let min = Number.POSITIVE_INFINITY
  let max = Number.NEGATIVE_INFINITY
  for (const avatar of avatars) {
    const index = monthIndexFromISO(avatar.date)
    if (!Number.isFinite(index)) continue
    if (index < min) min = index
    if (index > max) max = index
  }

  if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: 0, max: 0 }
  return { min, max }
}

export function middleMonth(bounds: TimelineBounds): number {
  if (bounds.max <= bounds.min) return bounds.min
  return Math.round((bounds.min + bounds.max) / 2)
}

export function newestAvatar(avatars: AvatarRecord[]): AvatarRecord | null {
  return avatars.length > 0 ? avatars[avatars.length - 1] : null
}

/** Перемешивает архив и берёт нужное количество раундов. */
export function pickSession(avatars: AvatarRecord[], count: number): AvatarRecord[] {
  const pool = [...avatars]
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const current = pool[i]
    pool[i] = pool[j]
    pool[j] = current
  }
  return pool.slice(0, Math.max(0, Math.min(count, pool.length)))
}

export const ROUND_OPTIONS = [5, 10] as const
