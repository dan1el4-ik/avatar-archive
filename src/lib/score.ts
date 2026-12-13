import {
  daysInMonth,
  formatNumber,
  fromMonthIndex,
  monthIndexFromISO,
  monthsLabel,
  daysLabel,
  parseISODate,
} from './date'

/** Максимум очков за один раунд. */
export const MAX_ROUND_SCORE = 1000

/** Крутизна затухания: чем больше, тем мягче штраф за промах. */
const DECAY_SCALE = 3.6
const DECAY_POWER = 1.6

const MS_PER_DAY = 86_400_000

/**
 * Плавное затухание: попадание в тот же месяц — 1000,
 * промах на 1 месяц — ~881, на 3 — ~461, на 6 — ~102,
 * дальше 12 месяцев — почти ноль.
 */
export function scoreForMonthDistance(distance: number): number {
  const months = Math.abs(Math.trunc(distance))
  if (!Number.isFinite(months) || months === 0) return MAX_ROUND_SCORE
  const decayed = MAX_ROUND_SCORE * Math.exp(-Math.pow(months / DECAY_SCALE, DECAY_POWER))
  return Math.max(0, Math.min(MAX_ROUND_SCORE, Math.round(decayed)))
}

export function scoreForGuess(actualISO: string, guessMonthIndex: number): number {
  const actual = monthIndexFromISO(actualISO)
  if (!Number.isFinite(actual) || !Number.isFinite(guessMonthIndex)) return 0
  return scoreForMonthDistance(actual - guessMonthIndex)
}

export interface DistanceInfo {
  /** Разница в целых месяцах. */
  months: number
  /** Минимальное число дней до выбранного месяца. */
  days: number
  /** Попал ли игрок в тот же месяц. */
  exactMonth: boolean
}

export function describeDistance(actualISO: string, guessMonthIndex: number): DistanceInfo {
  const actual = parseISODate(actualISO)
  const actualIndex = monthIndexFromISO(actualISO)

  if (!actual || !Number.isFinite(actualIndex) || !Number.isFinite(guessMonthIndex)) {
    return { months: 0, days: 0, exactMonth: false }
  }

  const months = Math.abs(actualIndex - guessMonthIndex)
  if (months === 0) return { months: 0, days: 0, exactMonth: true }

  const actualDay = Date.UTC(actual.year, actual.month - 1, actual.day)
  const guess = fromMonthIndex(guessMonthIndex)

  const days =
    guessMonthIndex < actualIndex
      ? Math.round((actualDay - Date.UTC(guess.year, guess.month, daysInMonth(guess.year, guess.month))) / MS_PER_DAY)
      : Math.round((Date.UTC(guess.year, guess.month, 1) - actualDay) / MS_PER_DAY)

  return { months, days: Math.max(0, days), exactMonth: false }
}

export function describeDistanceText(info: DistanceInfo): string {
  if (info.exactMonth) return 'Тот же месяц'
  const parts = [monthsLabel(info.months)]
  if (info.days > 0) parts.push(daysLabel(info.days))
  return parts.join(' и ')
}

/** Эмодзи-шкала точности для карточки результата. */
export function accuracyEmoji(points: number): string {
  if (points >= MAX_ROUND_SCORE) return '🟩'
  if (points >= 700) return '🟨'
  if (points >= 300) return '🟧'
  if (points > 0) return '🟥'
  return '⬛'
}

export function accuracyLabel(points: number): string {
  if (points >= MAX_ROUND_SCORE) return 'Точно в месяц'
  if (points >= 700) return 'Почти в точку'
  if (points >= 300) return 'Примерно рядом'
  if (points > 0) return 'Мимо, но близко'
  return 'Совсем не туда'
}

export interface RankInfo {
  threshold: number
  emoji: string
  title: string
  description: string
}

/** Юмористические ранги: от случайного гостя до главного наблюдателя. */
export const RANKS: RankInfo[] = [
  {
    threshold: 0.95,
    emoji: '👁️',
    title: 'Следит за мной с первого дня',
    description: 'Ты помнишь даже смену фона на третьей аватарке. Это уже диагноз.',
  },
  {
    threshold: 0.85,
    emoji: '🗂️',
    title: 'Хранитель архива',
    description: 'Пара месяцев общей погрешности — почти безупречно.',
  },
  {
    threshold: 0.7,
    emoji: '📈',
    title: 'Держит руку на пульсе',
    description: 'Ты явно заходишь в мой профиль чаще, чем признаёшься.',
  },
  {
    threshold: 0.5,
    emoji: '👀',
    title: 'Внимательный подписчик',
    description: 'Половину истории помнишь уверенно, половину — по вайбу.',
  },
  {
    threshold: 0.3,
    emoji: '🌗',
    title: 'Замечает только большие перемены',
    description: 'Смену настроения — да, смену аватарки — не всегда.',
  },
  {
    threshold: 0.15,
    emoji: '🫥',
    title: 'Путает меня с кем-то из чата',
    description: 'Ничего страшного: аватарки и правда похожи.',
  },
  {
    threshold: 0,
    emoji: '🚪',
    title: 'Зашел по случайной ссылке',
    description: 'Главное — ты здесь. Остальное наверстаем.',
  },
]

export function rankFor(ratio: number): RankInfo {
  const safe = Number.isFinite(ratio) ? ratio : 0
  return RANKS.find((rank) => safe >= rank.threshold) ?? RANKS[RANKS.length - 1]
}

export function percentOf(total: number, max: number): number {
  if (!max || max <= 0) return 0
  return Math.max(0, Math.min(100, Math.round((total / max) * 100)))
}

export function totalScore(rounds: { points: number }[]): number {
  return rounds.reduce((sum, round) => sum + round.points, 0)
}

export function formatScore(points: number): string {
  return formatNumber(points)
}
