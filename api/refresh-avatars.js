import { leaderboardEnabled, redisCommand, sendJson } from './_store.js'
import { timingSafeEqual } from 'node:crypto'

/**
 * Кнопка «Обновить аватарки» на сайте.
 * Запускает workflow update_avatars.yml в GitHub (тот самый робот, что ходит в Telegram).
 *
 * Нужны переменные окружения Vercel:
 *   GITHUB_ACTIONS_TOKEN — токен с правом Actions: read & write на репозиторий
 *   GITHUB_REPO          — необязательно, по умолчанию dan1el44/tgpfpgame
 *
 * Защита от спама:
 *   • глобальный кулдаун 5 минут (Redis SET NX EX) — кнопку не получится дёргать чаще;
 *   • без Redis кнопка не работает вовсе (fail-closed), чтобы не остаться без ограничителя;
 *   • если workflow уже выполняется, новый запуск не создаётся;
 *   • запуск разрешён только владельцу: заголовок X-Refresh-Key должен совпасть с REFRESH_SECRET.
 */
const GITHUB_TOKEN = process.env.GITHUB_ACTIONS_TOKEN || ''
const REFRESH_SECRET = process.env.REFRESH_SECRET || ''
const GITHUB_REPO = process.env.GITHUB_REPO || 'dan1el44/tgpfpgame'
const WORKFLOW_FILE = 'update_avatars.yml'
const COOLDOWN_SECONDS = 300

const GITHUB_HEADERS = {
  Authorization: `Bearer ${GITHUB_TOKEN}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'avatar-archive-site',
}

async function releaseLock() {
  if (!leaderboardEnabled) return
  try {
    await redisCommand(['DEL', 'refresh:lock'])
  } catch {
    /* не критично */
  }
}

/** true — робот уже бежит; false — не бежит; null — не удалось узнать. */
async function isWorkflowRunning() {
  try {
    const response = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO}/actions/workflows/${WORKFLOW_FILE}/runs?status=in_progress&per_page=1`,
      { headers: GITHUB_HEADERS, cache: 'no-store' },
    )
    if (!response.ok) return null
    const data = await response.json()
    return Number(data?.total_count) > 0
  } catch {
    return null
  }
}

function hasValidKey(request) {
  if (!REFRESH_SECRET) return false
  const provided = String(request.headers['x-refresh-key'] ?? '')
  if (!provided) return false
  const a = Buffer.from(provided)
  const b = Buffer.from(REFRESH_SECRET)
  return a.length === b.length && timingSafeEqual(a, b)
}

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    return sendJson(response, 405, { error: 'method_not_allowed' })
  }

  if (!GITHUB_TOKEN || !REFRESH_SECRET) {
    return sendJson(response, 503, { error: 'refresh_disabled' })
  }

  if (!hasValidKey(request)) {
    return sendJson(response, 401, { error: 'unauthorized' })
  }

  if (!leaderboardEnabled) {
    // Без Redis нечем ограничивать частоту запусков — лучше не запускать вовсе.
    return sendJson(response, 503, { error: 'refresh_disabled' })
  }

  const running = await isWorkflowRunning()
  if (running === true) {
    // Робот уже работает: новый запуск не нужен, клиент просто подождёт новые кадры.
    return sendJson(response, 202, { ok: true, alreadyRunning: true })
  }

  try {
    const lock = await redisCommand([
      'SET',
      'refresh:lock',
      '1',
      'NX',
      'EX',
      String(COOLDOWN_SECONDS),
    ])
    if (lock !== 'OK') {
      const ttl = await redisCommand(['TTL', 'refresh:lock'])
      const seconds = Number(ttl)
      const retryAfter = Number.isFinite(seconds) && seconds > 0 ? seconds : COOLDOWN_SECONDS
      return sendJson(response, 429, { error: 'cooldown', retryAfter })
    }
  } catch (error) {
    console.error('refresh lock failed', error)
    // Fail-closed: если Redis недоступен, отказываем, а не снимаем ограничение.
    return sendJson(response, 503, { error: 'rate_limit_unavailable' })
  }

  try {
    const dispatch = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO}/actions/workflows/${WORKFLOW_FILE}/dispatches`,
      {
        method: 'POST',
        headers: { ...GITHUB_HEADERS, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ref: 'main' }),
      },
    )

    if (!dispatch.ok) {
      const details = await dispatch.text()
      console.error('github dispatch failed', dispatch.status, details.slice(0, 300))
      await releaseLock()
      return sendJson(response, 502, { error: 'dispatch_failed', status: dispatch.status })
    }

    return sendJson(response, 202, { ok: true })
  } catch (error) {
    console.error('refresh failed', error)
    await releaseLock()
    return sendJson(response, 500, { error: 'refresh_failed' })
  }
}
