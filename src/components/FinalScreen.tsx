import { useEffect, useMemo, useRef, useState } from 'react'
import type { RoundResult } from '../types'
import type { TelegramWebApp } from '../types/telegram'
import { avatarUrl } from '../lib/avatars'
import { formatMonthYear, formatNumber, monthIndexFromISO } from '../lib/date'
import { MAX_ROUND_SCORE, accuracyEmoji, percentOf, rankFor, totalScore } from '../lib/score'
import { buildShareText, copyToClipboard } from '../lib/share'
import { getPlayerName, savePlayerName, submitScore } from '../lib/leaderboard'
import { hapticNotification } from '../lib/telegram'
import { GITHUB_REPO_URL } from '../lib/links'
import { SupportLink } from './SupportLink'
import { CheckIcon, CopyIcon, ReplayIcon, SparkIcon } from './icons'

interface FinalScreenProps {
  rounds: RoundResult[]
  webApp: TelegramWebApp | null
  defaultName?: string
  onRestart: () => void
  onOpenLeaderboard: () => void
}

type CopyState = 'idle' | 'copied' | 'failed'
type SubmitState = 'idle' | 'sending' | 'sent' | 'disabled' | 'error'

export function FinalScreen({
  rounds,
  webApp,
  defaultName = '',
  onRestart,
  onOpenLeaderboard,
}: FinalScreenProps) {
  const [copyState, setCopyState] = useState<CopyState>('idle')
  const [boardOpen, setBoardOpen] = useState(false)
  const [name, setName] = useState(() => getPlayerName() || defaultName)
  const [submitState, setSubmitState] = useState<SubmitState>('idle')
  const [position, setPosition] = useState<number | null>(null)
  const timerRef = useRef<number | null>(null)

  const total = totalScore(rounds)
  const max = rounds.length * MAX_ROUND_SCORE
  const percent = percentOf(total, max)
  const rank = rankFor(max > 0 ? total / max : 0)
  const shareText = useMemo(() => buildShareText(rounds), [rounds])

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const handleCopy = async () => {
    const copied = await copyToClipboard(shareText)
    setCopyState(copied ? 'copied' : 'failed')
    hapticNotification(webApp, copied ? 'success' : 'error')

    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    if (copied) {
      timerRef.current = window.setTimeout(() => setCopyState('idle'), 2600)
    }
  }

  const handleSubmit = async () => {
    const clean = name.trim()
    if (!clean || submitState === 'sending') return

    setSubmitState('sending')
    const result = await submitScore({ name: clean, score: total, rounds: rounds.length })

    if (result.status === 'ready') {
      savePlayerName(clean)
      setPosition(result.position ?? null)
      setSubmitState('sent')
      hapticNotification(webApp, 'success')
      return
    }

    setSubmitState(result.status === 'disabled' ? 'disabled' : 'error')
    hapticNotification(webApp, 'error')
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-5 pb-8 pt-4">
      <header className="animate-fade-up">
        <p className="label">Итог игры</p>
        <h2 className="tabular mt-1.5 font-display text-[36px] leading-none tracking-tight">
          {formatNumber(total)}
          <span className="text-tg-hint"> / {formatNumber(max)}</span>
        </h2>
      </header>

      <section className="surface-strong animate-fade-up flex items-center gap-4 p-5 [animation-delay:70ms]">
        <div className="relative h-24 w-24 shrink-0">
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: `conic-gradient(var(--accent) ${percent * 3.6}deg, color-mix(in srgb, var(--tg-text) 12%, transparent) 0deg)`,
            }}
          />
          <div className="absolute inset-[5px] grid place-items-center rounded-full bg-[color:var(--card-strong)]">
            <div className="text-center">
              <p className="tabular font-display text-2xl leading-none">{percent}%</p>
              <p className="mt-1 text-[9px] uppercase tracking-[0.12em] text-tg-hint">точность</p>
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <p className="text-2xl leading-none">{rank.emoji}</p>
          <h3 className="text-balance mt-1.5 font-display text-[21px] leading-tight">{rank.title}</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-tg-hint">{rank.description}</p>
        </div>
      </section>

      <section className="animate-fade-up [animation-delay:140ms]">
        <div className="flex items-baseline justify-between">
          <p className="label">Все раунды</p>
          <span className="text-[11px] text-tg-hint">{formatNumber(total)} очков</span>
        </div>

        <ol
          className={`surface mt-2 divide-y divide-[color:var(--line)] overflow-hidden ${
            rounds.length > 12 ? 'scrollbar-none max-h-[55vh] overflow-y-auto' : ''
          }`}
        >
          {rounds.map((round) => (
            <li key={`${round.avatar.id}-${round.guessMonthIndex}`} className="flex items-center gap-3 px-3 py-2.5">
              <img
                src={avatarUrl(round.avatar.filename)}
                alt=""
                className="h-11 w-11 shrink-0 rounded-xl border border-[color:var(--line)] object-cover"
                loading="lazy"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold">
                  {formatMonthYear(monthIndexFromISO(round.avatar.date))}
                </p>
                <p className="truncate text-[11px] text-tg-hint">ты: {formatMonthYear(round.guessMonthIndex)}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="tabular text-[13px] font-semibold">{formatNumber(round.points)}</p>
                <p className="text-[11px] leading-none">{accuracyEmoji(round.points)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="animate-fade-up mt-auto flex flex-col gap-2.5 pt-1 [animation-delay:200ms]">
        <button
          type="button"
          className={`btn w-full ${copyState === 'copied' ? 'btn-secondary' : 'btn-primary'}`}
          onClick={handleCopy}
        >
          {copyState === 'copied' ? (
            <>
              <CheckIcon className="h-4 w-4" />
              Скопировано
            </>
          ) : (
            <>
              <CopyIcon className="h-4 w-4" />
              Скопировать результат
            </>
          )}
        </button>

        <button type="button" className="btn btn-secondary w-full" onClick={onRestart}>
          <ReplayIcon className="h-4 w-4" />
          Сыграть ещё
        </button>

        <button
          type="button"
          className="btn btn-secondary w-full"
          onClick={() => {
            setSubmitState('idle')
            setBoardOpen(true)
          }}
        >
          <SparkIcon className="h-4 w-4" />
          Отправить в топ
        </button>

        <button type="button" className="btn btn-quiet w-full text-sm" onClick={onOpenLeaderboard}>
          Посмотреть топ игроков
        </button>

        <p className="text-center text-[11px] leading-relaxed text-tg-hint">
          В карточке — счёт, эмодзи-точность по раундам и ссылка на игру.
        </p>
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noreferrer"
          className="text-center text-[11px] text-tg-hint underline decoration-dotted underline-offset-4 transition hover:text-tg-text"
        >
          ⭐ Понравилось? Поставь звезду на GitHub
        </a>
        <SupportLink />
      </div>

      {boardOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Отправить результат в топ"
          onClick={() => setBoardOpen(false)}
        >
          <div
            className="surface-strong animate-fade-up w-full max-w-sm p-5"
            onClick={(event) => event.stopPropagation()}
          >
            {submitState === 'sent' ? (
              <>
                <p className="text-2xl">🏆</p>
                <h3 className="mt-2 font-display text-xl">Результат отправлен</h3>
                <p className="mt-1 text-sm text-tg-hint">
                  {position ? `Ты на ${position} месте.` : 'Ты в таблице лидеров.'}{' '}
                  Счёт {formatNumber(total)}.
                </p>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary flex-1"
                    onClick={() => setBoardOpen(false)}
                  >
                    Закрыть
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary flex-1"
                    onClick={() => {
                      setBoardOpen(false)
                      onOpenLeaderboard()
                    }}
                  >
                    К топу
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3 className="font-display text-xl">Отправить результат</h3>
                <p className="mt-1 text-sm text-tg-hint">
                  Счёт {formatNumber(total)} из {formatNumber(max)}. Имя увидят другие игроки.
                </p>
                <label className="mt-3 block">
                  <span className="label mb-1.5 block">Имя</span>
                  <input
                    value={name}
                    maxLength={24}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Например, Даня"
                    className="w-full rounded-xl border border-[color:var(--line)] bg-black/25 px-3 py-2.5 text-[15px] text-tg-text outline-none focus:border-[color:var(--accent)]"
                  />
                </label>

                {submitState === 'disabled' ? (
                  <p className="mt-2 text-xs text-tg-hint">
                    Таблица лидеров ещё не подключена на сервере — попробуй позже.
                  </p>
                ) : null}
                {submitState === 'error' ? (
                  <p className="mt-2 text-xs text-amber">
                    Не получилось отправить. Проверь интернет и попробуй ещё раз.
                  </p>
                ) : null}

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary flex-1"
                    onClick={() => setBoardOpen(false)}
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary flex-1"
                    disabled={!name.trim() || submitState === 'sending'}
                    onClick={() => void handleSubmit()}
                  >
                    {submitState === 'sending' ? 'Отправляю…' : 'Отправить'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}

      {copyState === 'failed' ? (
        <div className="surface animate-fade-in p-3">
          <p className="text-xs text-tg-hint">
            Буфер обмена недоступен. Скопируйте текст вручную:
          </p>
          <textarea
            readOnly
            value={shareText}
            onFocus={(event) => event.currentTarget.select()}
            className="mt-2 h-28 w-full resize-none rounded-xl border border-[color:var(--line)] bg-black/30 p-2 font-mono text-[11px] leading-relaxed text-tg-text"
          />
        </div>
      ) : null}
    </main>
  )
}
