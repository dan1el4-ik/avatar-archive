import { leaderboardEnabled, redisCommand, sendJson } from './_store.js'

/**
 * Кнопка «Обновить аватарки» на сайте.
 * Запускает workflow update_avatars.yml в GitHub (тот самый робот, что ходит в Telegram).
 *
 * Нужны переменные окружения Vercel:
 *   GITHUB_ACTIONS_TOKEN — токен с правом Actions: read & write на репозиторий
 *   GITHUB_REPO          — необязательно, по умолчанию dan1el44/tgpfpgame
 */
const GITHUB_TOKEN = process.env.GITHUB_ACTIONS_TOKEN || ''
const GITHUB_REPO = process.env.GITHUB_REPO || 'dan1el44/tgpfpgame'
const WORKFLOW_FILE = 'update_avatars.yml'
const COOLDOWN_SECONDS = 60

async function releaseLock() {
  if (!leaderboardEnabled) return
  try {
    await redisCommand(['DEL', 'refresh:lock'])
  } catch {
    /* не критично */
  }
}

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    return sendJson(response, 405, { error: 'method_not_allowed' })
  }

  if (!GITHUB_TOKEN) {
    return sendJson(response, 503, { error: 'refresh_disabled' })
  }

  // Один запуск раз в минуту на весь сайт — чтобы кнопку нельзя было спамить.
  if (leaderboardEnabled) {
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
      // Redis недоступен — не блокируем обновление, просто идём дальше.
    }
  }

  try {
    const dispatch = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO}/actions/workflows/${WORKFLOW_FILE}/dispatches`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${GITHUB_TOKEN}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          'User-Agent': 'avatar-archive-site',
          'Content-Type': 'application/json',
        },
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
