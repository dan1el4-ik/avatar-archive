import type { RoundResult } from '../types'
import { formatNumber } from './date'
import { MAX_ROUND_SCORE, accuracyEmoji, percentOf, rankFor, totalScore } from './score'

/** Ссылка, которая попадает в скопированную карточку результата. */
export function resolveGameUrl(): string {
  const configured = import.meta.env.VITE_GAME_URL?.trim()
  if (configured) return configured

  if (typeof window === 'undefined') return ''

  const rawBase = import.meta.env.BASE_URL || '/'
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`
  return `${window.location.origin}${base}`
}

export function buildShareText(rounds: RoundResult[], url = resolveGameUrl()): string {
  const total = totalScore(rounds)
  const max = rounds.length * MAX_ROUND_SCORE
  const percent = percentOf(total, max)
  const rank = rankFor(max > 0 ? total / max : 0)
  const bar = rounds.map((round) => accuracyEmoji(round.points)).join('')

  const lines = [
    '🖼 Архив аватарок',
    `${formatNumber(total)} / ${formatNumber(max)} · ${percent}%`,
    `Ранг: «${rank.title}»`,
    bar,
    `Сыграй и ты: ${url}`,
  ]

  return lines.join('\n')
}

function legacyCopy(text: string): boolean {
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.top = '0'
    area.style.left = '0'
    area.style.opacity = '0'
    area.style.pointerEvents = 'none'
    document.body.appendChild(area)
    area.focus()
    area.select()
    area.setSelectionRange(0, text.length)
    const copied = document.execCommand('copy')
    document.body.removeChild(area)
    return copied
  } catch {
    return false
  }
}

/** Копирование с фолбэком для старых webview и Telegram Desktop. */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      /* пробуем старый способ ниже */
    }
  }

  return legacyCopy(text)
}
