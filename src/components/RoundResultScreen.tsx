import type { RoundResult } from '../types'
import { avatarUrl } from '../lib/avatars'
import { daysLabel, formatFullDate, formatMonthYear, formatNumber, monthsLabel } from '../lib/date'
import {
  accuracyEmoji,
  accuracyLabel,
  describeDistance,
  percentOf,
  MAX_ROUND_SCORE,
} from '../lib/score'
import { useCountUp } from '../hooks/useCountUp'
import { ArrowRightIcon } from './icons'

interface RoundResultScreenProps {
  result: RoundResult
  roundNumber: number
  totalRounds: number
  isLast: boolean
  onNext: () => void
}

const pad = (value: number) => String(value).padStart(3, '0')

export function RoundResultScreen({
  result,
  roundNumber,
  totalRounds,
  isLast,
  onNext,
}: RoundResultScreenProps) {
  const distance = describeDistance(result.avatar.date, result.guessMonthIndex)
  const animatedPoints = useCountUp(result.points)
  const accuracy = percentOf(result.points, MAX_ROUND_SCORE)

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-5 pb-5 pt-4">
      <header className="animate-fade-up">
        <p className="label">
          Кадр {pad(roundNumber)} из {pad(totalRounds)} · проявлено
        </p>
        <h2 className="mt-2.5 font-display text-[24px] font-semibold leading-tight tracking-tight">
          {accuracyLabel(result.points)}
        </h2>
      </header>

      <section className="surface animate-fade-up p-4 [animation-delay:70ms]">
        <div className="flex items-center gap-3">
          <img
            src={avatarUrl(result.avatar.filename)}
            alt="Аватарка раунда"
            className="h-16 w-16 shrink-0 rounded-2xl border border-[color:var(--line)] object-cover"
          />
          <div className="min-w-0">
            <p className="label">Снято</p>
            <p className="mt-1 truncate font-display text-[15px] font-semibold leading-tight">
              {formatFullDate(result.avatar.date)}
            </p>
          </div>
        </div>

        <div className="my-3.5 h-px bg-[color:var(--line)]" />

        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="label">Ты назвал</p>
            <p className="mt-1 truncate font-mono text-[15px] font-semibold">
              {formatMonthYear(result.guessMonthIndex)}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="label">{distance.exactMonth ? 'Попадание' : 'Промах'}</p>
            <p
              className={`mt-1 font-mono text-[15px] font-semibold ${
                distance.exactMonth ? 'text-lime' : ''
              }`}
            >
              {distance.exactMonth ? 'в тот же месяц' : monthsLabel(distance.months)}
            </p>
          </div>
        </div>

        {!distance.exactMonth && distance.days > 0 ? (
          <p className="mt-2 text-right font-mono text-[10px] uppercase tracking-[0.06em] text-tg-hint">
            ≈ {daysLabel(distance.days)} до выбранного месяца
          </p>
        ) : null}
      </section>

      <section className="surface-strong animate-fade-up relative overflow-hidden p-5 [animation-delay:140ms]">
        <div className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/10 to-transparent [animation:sheen_2.6s_ease-in-out_1]" />
        <div className="relative flex items-end justify-between gap-3">
          <div>
            <p className="label">Очки за кадр</p>
            <p className="led tabular mt-1.5 inline-block origin-left animate-stamp-in font-mono text-[46px] font-bold leading-none">
              +{formatNumber(animatedPoints)}
            </p>
            <p className="mt-2 text-xs text-tg-hint">из 1000 максимум</p>
          </div>
          <div className="text-right">
            <p className="text-3xl leading-none">{accuracyEmoji(result.points)}</p>
            <p className="label mt-2 text-[9px]">оценка</p>
          </div>
        </div>
        {result.points >= MAX_ROUND_SCORE ? (
          <p className="relative mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
            🐎 Идеальный кадр — конь одобряет
          </p>
        ) : null}
      </section>

      <p className="animate-fade-in px-3 text-center text-[12px] leading-relaxed text-tg-hint [animation-delay:220ms]">
        {accuracy}% от максимума за раунд.{' '}
        {isLast ? 'Это был последний кадр — смотрим итоги.' : 'В следующем кадре можно отыграться.'}
      </p>

      <div className="mt-auto">
        <button type="button" className="btn btn-primary w-full" onClick={onNext}>
          {isLast ? 'Показать итоги' : 'Следующий кадр'}
          <ArrowRightIcon className="h-4 w-4" />
        </button>
      </div>
    </main>
  )
}
