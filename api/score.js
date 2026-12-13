import {
  leaderboardEnabled,
  normalizeHash,
  normalizeRanking,
  parseScoreBody,
  redisPipeline,
  sendJson,
  toEntries,
} from './_store.js'

const TOP_LIMIT = 20
const KEEP_ENTRIES = 100

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    return sendJson(response, 405, { error: 'method_not_allowed' })
  }

  if (!leaderboardEnabled) {
    return sendJson(response, 503, {
      error: 'leaderboard_disabled',
      message: 'Лидерборд ещё не подключён к базе.',
    })
  }

  const payload = parseScoreBody(request.body)
  if (!payload) {
    return sendJson(response, 400, { error: 'invalid_payload' })
  }

  const { name, id, rounds, score } = payload
  const record = JSON.stringify({
    name,
    rounds,
    date: new Date().toISOString().slice(0, 10),
  })

  try {
    // ZADD GT — обновляем только личный рекорд игрока.
    await redisPipeline([
      ['HSET', 'lb:data', id, record],
      ['ZADD', 'lb', 'GT', String(score), id],
      ['ZREMRANGEBYRANK', 'lb', '0', String(-(KEEP_ENTRIES + 1))],
    ])

    const [ranking, data] = await redisPipeline([
      ['ZREVRANGE', 'lb', '0', String(TOP_LIMIT - 1), 'WITHSCORES'],
      ['HGETALL', 'lb:data'],
    ])

    const entries = toEntries(normalizeRanking(ranking, TOP_LIMIT), normalizeHash(data))
    const position = entries.find((entry) => entry.id === id)?.rank ?? null

    return sendJson(response, 200, { enabled: true, entries, position })
  } catch (error) {
    console.error('score failed', error)
    return sendJson(response, 500, { error: 'storage_error' })
  }
}
