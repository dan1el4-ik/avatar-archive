import type { AvatarRecord, TimelineBounds } from '../types'
import { formatNumber } from '../lib/date'
import { AvatarCard } from './AvatarCard'
import { MonthYearPicker } from './MonthYearPicker'
import { StickyAction } from './StickyAction'

interface RoundScreenProps {
  avatar: AvatarRecord
  roundNumber: number
  totalRounds: number
  score: number
  bounds: TimelineBounds
  guess: number
  onGuess: (value: number) => void
  onAnswer: () => void
}

const pad = (value: number) => String(value).padStart(3, '0')

export function RoundScreen({
  avatar,
  roundNumber,
  totalRounds,
  score,
  bounds,
  guess,
  onGuess,
  onAnswer,
}: RoundScreenProps) {
  const progress = totalRounds > 0 ? ((roundNumber - 1) / totalRounds) * 100 : 0

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-3">
      <div className="flex items-end justify-between">
        <div>
          <p className="label">Кадр</p>
          <p className="mt-1 flex items-baseline gap-1.5 font-mono">
            <span className="tabular text-[24px] font-bold leading-none text-accent">{pad(roundNumber)}</span>
            <span className="tabular text-[12px] text-tg-hint">/ {pad(totalRounds)}</span>
          </p>
        </div>
        <div className="text-right">
          <p className="label">Очки</p>
          <p className="tabular mt-1 font-mono text-[24px] font-bold leading-none">{formatNumber(score)}</p>
        </div>
      </div>

      <div className="film-progress mt-3" aria-hidden="true">
        <span style={{ width: `${Math.max(3, progress)}%` }} />
      </div>

      <div key={avatar.id} className="animate-frame-in mt-3 [@media(min-height:760px)]:mt-4">
        <AvatarCard avatar={avatar} priority />
      </div>

      <div className="mt-3 [@media(min-height:760px)]:mt-4">
        <MonthYearPicker value={guess} min={bounds.min} max={bounds.max} onChange={onGuess} />
      </div>

      <StickyAction>
        <button type="button" className="btn btn-primary w-full" onClick={onAnswer}>
          <span className="shutter" aria-hidden="true" />
          Ответить
        </button>
      </StickyAction>
    </main>
  )
}
