import { useState } from 'react'
import type { AvatarRecord } from '../types'
import { getRefreshKey, requestAvatarRefresh } from '../lib/refresh'
import { RefreshIcon } from './icons'

interface RefreshAvatarsProps {
  avatars: AvatarRecord[]
  onRefreshed: (avatars: AvatarRecord[]) => void
}

type State =
  | { kind: 'idle' }
  | { kind: 'busy' }
  | { kind: 'message'; tone: 'ok' | 'muted' | 'warn'; text: string }

/** Кнопка «Обновить аватарки»: просит GitHub-робота проверить Telegram и ждёт новые кадры. */
export function RefreshAvatars({ avatars, onRefreshed }: RefreshAvatarsProps) {
  const [state, setState] = useState<State>({ kind: 'idle' })
  // Кнопку видит только владелец: ключ попадает в браузер по ссылке …/#refresh=КЛЮЧ.
  const [hasKey] = useState(() => Boolean(getRefreshKey()))

  const handleClick = async () => {
    if (state.kind === 'busy') return
    setState({ kind: 'busy' })

    const result = await requestAvatarRefresh(avatars)

    switch (result.status) {
      case 'updated':
        onRefreshed(result.avatars)
        setState({
          kind: 'message',
          tone: 'ok',
          text: `Готово — в архиве ${result.avatars.length} кадров`,
        })
        break
      case 'unchanged':
        setState({ kind: 'message', tone: 'muted', text: 'Новых кадров нет' })
        break
      case 'cooldown':
        setState({
          kind: 'message',
          tone: 'muted',
          text: `Уже проверяю… повтори через ${result.retryAfter} с`,
        })
        break
      case 'disabled':
        setState({ kind: 'message', tone: 'muted', text: 'Обновление пока не подключено' })
        break
      case 'unauthorized':
        setState({
          kind: 'message',
          tone: 'warn',
          text: 'Ключ не подошёл — открой ссылку владельца ещё раз',
        })
        break
      default:
        setState({ kind: 'message', tone: 'warn', text: 'Не получилось обновить — попробуй позже' })
    }
  }

  const busy = state.kind === 'busy'
  const label =
    state.kind === 'busy'
      ? 'Проявляю новые кадры…'
      : state.kind === 'message'
        ? state.text
        : 'Обновить аватарки из Telegram'

  const toneClass =
    state.kind === 'message' && state.tone === 'ok'
      ? 'text-lime'
      : state.kind === 'message' && state.tone === 'warn'
        ? 'text-flash'
        : 'text-tg-hint hover:text-tg-text'

  if (!hasKey) return null

  return (
    <div className="-mt-0.5 flex justify-center">
      <button
        type="button"
        onClick={() => void handleClick()}
        disabled={busy}
        title="Проверить Telegram и скачать новые аватарки"
        className={`inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition disabled:opacity-70 ${toneClass}`}
      >
        <RefreshIcon className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
        {label}
      </button>
    </div>
  )
}
