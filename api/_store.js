/**
 * Общие помощники для serverless-функций Vercel.
 * Хранилище — Upstash Redis (подключается в Vercel: Storage → Upstash).
 * Без переменных окружения лидерборд просто отключается, сайт работает дальше.
 */

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || ''
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || ''

export const leaderboardEnabled = Boolean(url && token)

async function runPipeline(commands) {
  const response = await fetch(`${url}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
  })

  if (!response.ok) {
    throw new Error(`redis_http_${response.status}`)
  }

  const payload = await response.json()
  if (!Array.isArray(payload)) throw new Error('redis_bad_response')
  return payload.map((item) => (item && 'result' in item ? item.result : null))
}

export async function redisPipeline(commands) {
  return runPipeline(commands)
}

export async function redisCommand(command) {
  const [result] = await runPipeline([command])
  return result
}

export function sanitizeName(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24)
}

export function sanitizeId(value) {
  return String(value ?? '')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 40)
}

export function sendJson(res, status, payload) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store, max-age=0')
  res.end(JSON.stringify(payload))
}

/** HGETALL в Upstash приходит и объектом, и массивом — приводим к объекту. */
export function normalizeHash(value) {
  if (!value) return {}
  if (Array.isArray(value)) {
    const result = {}
    for (let index = 0; index + 1 < value.length; index += 2) {
      result[value[index]] = value[index + 1]
    }
    return result
  }
  return value
}

/** ZREVRANGE WITHSCORES -> [{ id, score }] */
export function normalizeRanking(value, limit) {
  if (!Array.isArray(value)) return []
  const rows = []
  for (let index = 0; index + 1 < value.length && rows.length < limit; index += 2) {
    rows.push({ id: String(value[index]), score: Number(value[index + 1]) })
  }
  return rows
}

export function parseScoreBody(body) {
  let payload = body
  if (typeof payload === 'string') {
    try {
      payload = JSON.parse(payload)
    } catch {
      return null
    }
  }
  if (!payload || typeof payload !== 'object') return null

  const name = sanitizeName(payload.name)
  const id = sanitizeId(payload.id)
  const rounds = Number(payload.rounds)
  const score = Number(payload.score)

  if (!name || !id) return null
  // Марафон идёт по всем фото архива (сейчас их 185+), поэтому лимит щедрый.
  if (!Number.isInteger(rounds) || rounds < 1 || rounds > 1000) return null
  if (!Number.isInteger(score) || score < 0 || score > rounds * 1000) return null

  return { name, id, rounds, score }
}

export function toEntries(rows, data) {
  return rows.map((row, index) => {
    let record = null
    try {
      record = JSON.parse(data[row.id] ?? '')
    } catch {
      record = null
    }
    return {
      rank: index + 1,
      id: row.id,
      name: record?.name ? String(record.name).slice(0, 24) : 'Игрок',
      score: Math.max(0, Math.round(row.score)),
      rounds: Number(record?.rounds) || 0,
      date: typeof record?.date === 'string' ? record.date : '',
    }
  })
}
