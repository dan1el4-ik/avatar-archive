import type { ChangeEvent, CSSProperties } from 'react'
import {
  MONTHS_NOMINATIVE,
  clamp,
  formatMonthShort,
  formatMonthYear,
  fromMonthIndex,
  toMonthIndex,
} from '../lib/date'

interface MonthYearPickerProps {
  value: number
  min: number
  max: number
  onChange: (value: number) => void
  disabled?: boolean
}

type RangeStyle = CSSProperties & { '--range-progress': string }

/**
 * Таймлайн-«транспортер плёнки» с шагом в один месяц
 * + синхронизированные селекторы месяца и года.
 * Значение — индекс месяца (`год * 12 + месяц - 1`).
 */
export function MonthYearPicker({ value, min, max, onChange, disabled = false }: MonthYearPickerProps) {
  const safeValue = clamp(value, min, max)
  const span = Math.max(0, max - min)
  const progress = span === 0 ? 100 : ((safeValue - min) / span) * 100

  const { year, month } = fromMonthIndex(safeValue)
  const minYear = fromMonthIndex(min).year
  const maxYear = fromMonthIndex(max).year

  const years: number[] = []
  for (let current = minYear; current <= maxYear; current += 1) {
    years.push(current)
  }

  const emit = (next: number) => {
    onChange(clamp(next, min, max))
  }

  const handleSlider = (event: ChangeEvent<HTMLInputElement>) => {
    emit(Number(event.target.value))
  }

  const handleMonth = (event: ChangeEvent<HTMLSelectElement>) => {
    emit(toMonthIndex(year, Number(event.target.value) + 1))
  }

  const handleYear = (event: ChangeEvent<HTMLSelectElement>) => {
    emit(toMonthIndex(Number(event.target.value), month + 1))
  }

  const rangeStyle: RangeStyle = { '--range-progress': `${progress}%` }

  return (
    <section className="surface p-4" aria-label="Выбор месяца и года">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="label flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 animate-rec-blink rounded-full bg-flash" aria-hidden="true" />
            Твой ответ
          </p>
          <p className="led mt-2 whitespace-nowrap font-mono text-[clamp(1.45rem,7vw,2rem)] font-bold leading-none tracking-tight">
            {formatMonthYear(safeValue)}
          </p>
        </div>
        <span className="chip mt-0.5 shrink-0 text-[9px] leading-none">
          {formatMonthShort(min)} — {formatMonthShort(max)}
        </span>
      </div>

      <input
        type="range"
        className="range mt-3"
        min={min}
        max={max}
        step={1}
        value={safeValue}
        onChange={handleSlider}
        disabled={disabled || span === 0}
        style={rangeStyle}
        aria-label="Месяц установки аватарки"
        aria-valuetext={formatMonthYear(safeValue)}
      />

      <div className="mono flex justify-between text-[10px] font-medium uppercase tracking-[0.12em] text-tg-hint">
        <span>{formatMonthShort(min)}</span>
        {span > 18 ? (
          <span className="hidden sm:inline">{formatMonthShort(Math.round((min + max) / 2))}</span>
        ) : null}
        <span>{formatMonthShort(max)}</span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <label className="block">
          <span className="label mb-1.5 block">Месяц</span>
          <select
            className="select disabled:opacity-50"
            value={month}
            onChange={handleMonth}
            disabled={disabled}
          >
            {MONTHS_NOMINATIVE.map((name, index) => (
              <option key={name} value={index}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="label mb-1.5 block">Год</span>
          <select
            className="select disabled:opacity-50"
            value={year}
            onChange={handleYear}
            disabled={disabled || years.length === 0}
          >
            {years.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="mt-3 hidden text-center text-[11px] text-tg-hint [@media(min-height:760px)]:block">
        Одно деление ползунка — один месяц
      </p>
    </section>
  )
}
