import type { AvatarRecord, TimelineBounds } from '../types'
import { formatNumber } from '../lib/date'
import { AvatarCard } from './AvatarCard'
import { MonthYearPicker } from './MonthYearPicker'
import { StickyAction } from './StickyAction'
import { ArrowRightIcon } from './icons'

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
      <div className="flex items-center justify-between">
        <span className="chip">
          Раунд <span className="tabular text-tg-text">{roundNumber}</span>
          <span className="text-tg-hint">/</span>
          <span className="tabular">{totalRounds}</span>
        </span>
        <span className="tabular text-[13px] font-medium text-tg-hint">
          <span className="text-tg-text">{formatNumber(score)}</span> очков
        </span>
      </div>

      <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-[color:var(--line)]">
        <div
          className="h-full rounded-full bg-amber transition-[width] duration-500 ease-out"
          style={{ width: `${Math.max(4, progress)}%` }}
        />
      </div>

      <div key={avatar.id} className="animate-pop-in mt-4">
        <AvatarCard avatar={avatar} priority />
      </div>

      <div className="mt-4">
        <MonthYearPicker value={guess} min={bounds.min} max={bounds.max} onChange={onGuess} />
      </div>

      <StickyAction>
        <button type="button" className="btn btn-primary w-full" onClick={onAnswer}>
          Ответить
          <ArrowRightIcon className="h-4 w-4" />
        </button>
      </StickyAction>
    </main>
  )
}
