import {
  leaderboardEnabled,
  normalizeHash,
  normalizeRanking,
  redisPipeline,
  sendJson,
  toEntries,
} from './_store.js'

const TOP_LIMIT = 20

export default async function handler(request, response) {
  if (request.method !== 'GET') {
    return sendJson(response, 405, { error: 'method_not_allowed' })
  }

  if (!leaderboardEnabled) {
    return sendJson(response, 503, {
      error: 'leaderboard_disabled',
      message: 'Лидерборд ещё не подключён к базе.',
    })
  }

  try {
    const [ranking, data] = await redisPipeline([
      ['ZREVRANGE', 'lb', '0', String(TOP_LIMIT - 1), 'WITHSCORES'],
      ['HGETALL', 'lb:data'],
    ])

    const rows = normalizeRanking(ranking, TOP_LIMIT)
    const entries = toEntries(rows, normalizeHash(data))

    return sendJson(response, 200, { enabled: true, entries })
  } catch (error) {
    console.error('leaderboard failed', error)
    return sendJson(response, 500, { error: 'storage_error' })
  }
}
