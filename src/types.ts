/** Запись об аватарке из `public/avatars.json`. */
export interface AvatarRecord {
  id: string
  /** Путь относительно `public/`, например `avatars/123.jpg`. */
  filename: string
  /** Дата установки в формате `YYYY-MM-DD` (UTC). */
  date: string
  /** UNIX-время установки в секундах. */
  timestamp: number
}

/** Результат одного завершённого раунда. */
export interface RoundResult {
  avatar: AvatarRecord
  /** Выбранный игроком месяц в виде `год * 12 + (месяц - 1)`. */
  guessMonthIndex: number
  points: number
}

export type GamePhase =
  | 'loading'
  | 'error'
  | 'start'
  | 'round'
  | 'result'
  | 'final'
  | 'leaderboard'

export interface TimelineBounds {
  min: number
  max: number
}
