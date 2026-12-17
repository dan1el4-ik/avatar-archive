import { useCallback, useEffect, useState } from 'react'
import type { LeaderboardEntry } from '../lib/leaderboard'
import { fetchLeaderboard, getPlayerId } from '../lib/leaderboard'
import { formatNumber, roundsLabel } from '../lib/date'
import { ArrowRightIcon, ReplayIcon } from './icons'

interface LeaderboardScreenProps {
  onBack: () => void
}

type State =
  | { kind: 'loading' }
  | { kind: 'disabled' }
  | { kind: 'error' }
  | { kind: 'ready'; entries: LeaderboardEntry[] }

export function LeaderboardScreen({ onBack }: LeaderboardScreenProps) {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const playerId = getPlayerId()

  const load = useCallback(async () => {
    setState({ kind: 'loading' })
    const result = await fetchLeaderboard()
    if (result.status === 'disabled') {
      setState({ kind: 'disabled' })
    } else if (result.status === 'error') {
      setState({ kind: 'error' })
    } else {
      setState({ kind: 'ready', entries: result.entries })
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-5 pb-6 pt-4">
      <header className="animate-fade-up flex items-start justify-between gap-3">
        <div>
          <p className="label">Журнал проявки</p>
          <h2 className="mt-1.5 font-display text-[24px] font-semibold leading-none tracking-tight">
            Топ игроков
          </h2>
        </div>
        <button type="button" className="btn btn-secondary min-h-0 px-4 py-2 text-sm" onClick={onBack}>
          Назад
        </button>
      </header>

      {state.kind === 'loading' ? (
        <div className="surface flex items-center justify-center gap-3 p-8 text-sm text-tg-hint">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-[color:var(--line)] border-t-[color:var(--accent)]" />
          Проявляю таблицу…
        </div>
      ) : null}

      {state.kind === 'disabled' ? (
        <div className="surface p-5">
          <p className="text-2xl">🏆</p>
          <h3 className="mt-2 font-display text-lg font-semibold">Рейтинг ещё не подключён</h3>
          <p className="mt-2 text-sm leading-relaxed text-tg-hint">
            Игра работает и считает очки, но общая таблица появится после подключения хранилища
            на сервере. Это делается один раз и не влияет на саму игру.
          </p>
        </div>
      ) : null}

      {state.kind === 'error' ? (
        <div className="surface p-5">
          <p className="text-2xl">📡</p>
          <h3 className="mt-2 font-display text-lg font-semibold">Не удалось загрузить</h3>
          <p className="mt-2 text-sm leading-relaxed text-tg-hint">
            Проверьте интернет и попробуйте ещё раз.
          </p>
          <button type="button" className="btn btn-secondary mt-4 w-full" onClick={() => void load()}>
            <ReplayIcon className="h-4 w-4" />
            Повторить
          </button>
        </div>
      ) : null}

      {state.kind === 'ready' ? (
        state.entries.length === 0 ? (
          <div className="surface p-5 text-center">
            <p className="text-2xl">🥇</p>
            <h3 className="mt-2 font-display text-lg font-semibold">Пока пусто</h3>
            <p className="mt-2 text-sm text-tg-hint">
              Сыграй партию и отправь результат — будешь первым.
            </p>
          </div>
        ) : (
          <ol className="surface animate-fade-up divide-y divide-[color:var(--line)] overflow-hidden">
            {state.entries.map((entry) => {
              const isMe = entry.id === playerId
              return (
                <li
                  key={entry.id}
                  className={`flex items-center gap-3 px-3 py-3 ${isMe ? 'bg-[rgba(255,106,61,0.12)]' : ''}`}
                >
                  <span
                    className={`tabular w-7 shrink-0 text-center font-mono text-sm font-bold ${
                      entry.rank <= 3 ? 'text-accent' : 'text-tg-hint'
                    }`}
                  >
                    {String(entry.rank).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{entry.name}</p>
                    <p className="truncate font-mono text-[10px] uppercase tracking-[0.06em] text-tg-hint">
                      {entry.rounds > 0 ? roundsLabel(entry.rounds) : 'игра'}
                      {entry.date ? ` · ${entry.date}` : ''}
                    </p>
                  </div>
                  <span className="tabular shrink-0 font-mono text-sm font-bold">
                    {formatNumber(entry.score)}
                  </span>
                </li>
              )
            })}
          </ol>
        )
      ) : null}

      {state.kind === 'ready' && state.entries.length > 0 ? (
        <button type="button" className="btn btn-secondary mt-auto w-full" onClick={onBack}>
          К игре
          <ArrowRightIcon className="h-4 w-4" />
        </button>
      ) : null}
    </main>
  )
}
