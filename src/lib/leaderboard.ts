const BASE = import.meta.env.BASE_URL || '/'
const API_BASE = `${BASE.endsWith('/') ? BASE : `${BASE}/`}api`

const PLAYER_ID_KEY = 'avatar-archive:player-id'
const PLAYER_NAME_KEY = 'avatar-archive:player-name'

export interface LeaderboardEntry {
  rank: number
  id: string
  name: string
  score: number
  rounds: number
  date: string
}

export interface LeaderboardResult {
  status: 'ready' | 'disabled' | 'error'
  entries: LeaderboardEntry[]
  position?: number | null
}

function randomId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 24)
  }
  return `p${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`
}

export function getPlayerId(): string {
  try {
    const saved = localStorage.getItem(PLAYER_ID_KEY)
    if (saved) return saved
    const created = randomId()
    localStorage.setItem(PLAYER_ID_KEY, created)
    return created
  } catch {
    return randomId()
  }
}

export function getPlayerName(): string {
  try {
    return localStorage.getItem(PLAYER_NAME_KEY) ?? ''
  } catch {
    return ''
  }
}

export function savePlayerName(name: string): void {
  try {
    localStorage.setItem(PLAYER_NAME_KEY, name.trim().slice(0, 24))
  } catch {
    /* приватный режим — не критично */
  }
}

async function readResponse(response: Response): Promise<LeaderboardResult> {
  if (response.status === 503 || response.status === 404) {
    return { status: 'disabled', entries: [] }
  }

  if (!response.ok) {
    return { status: 'error', entries: [] }
  }

  const payload: unknown = await response.json()
  const record = (payload ?? {}) as {
    entries?: LeaderboardEntry[]
    position?: number | null
  }

  return {
    status: 'ready',
    entries: Array.isArray(record.entries) ? record.entries : [],
    position: typeof record.position === 'number' ? record.position : null,
  }
}

export async function fetchLeaderboard(): Promise<LeaderboardResult> {
  try {
    const response = await fetch(`${API_BASE}/leaderboard`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })
    return await readResponse(response)
  } catch {
    return { status: 'error', entries: [] }
  }
}

export async function submitScore(input: {
  name: string
  score: number
  rounds: number
}): Promise<LeaderboardResult> {
  try {
    const response = await fetch(`${API_BASE}/score`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        id: getPlayerId(),
        name: input.name,
        score: input.score,
        rounds: input.rounds,
      }),
    })
    return await readResponse(response)
  } catch {
    return { status: 'error', entries: [] }
  }
}
