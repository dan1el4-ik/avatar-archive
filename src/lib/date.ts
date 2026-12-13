/** Русские названия месяцев: именительный и родительный падежи. */
export const MONTHS_NOMINATIVE = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
] as const

export const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
] as const

export const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'май',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
] as const

export interface DateParts {
  year: number
  month: number
  day: number
}

const ISO_PATTERN = /^(\d{4})-(\d{2})-(\d{2})/

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function parseISODate(iso: string): DateParts | null {
  const match = ISO_PATTERN.exec(iso ?? '')
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  return { year, month, day }
}

/** Индекс месяца `год * 12 + (месяц - 1)` — удобен для таймлайна. */
export function toMonthIndex(year: number, month: number): number {
  return year * 12 + (month - 1)
}

export function monthIndexFromISO(iso: string): number {
  const parts = parseISODate(iso)
  if (!parts) return Number.NaN
  return toMonthIndex(parts.year, parts.month)
}

export function fromMonthIndex(index: number): { year: number; month: number } {
  const year = Math.floor(index / 12)
  return { year, month: index - year * 12 }
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
}

export function formatMonthYear(index: number): string {
  if (!Number.isFinite(index)) return '—'
  const { year, month } = fromMonthIndex(index)
  return `${MONTHS_NOMINATIVE[month]} ${year}`
}

export function formatMonthShort(index: number): string {
  if (!Number.isFinite(index)) return '—'
  const { year, month } = fromMonthIndex(index)
  return `${MONTHS_SHORT[month]} ${year}`
}

export function formatFullDate(iso: string): string {
  const parts = parseISODate(iso)
  if (!parts) return 'Дата неизвестна'
  return `${parts.day} ${MONTHS_GENITIVE[parts.month - 1]} ${parts.year}`
}

export function formatYearRange(minIndex: number, maxIndex: number): string {
  if (!Number.isFinite(minIndex) || !Number.isFinite(maxIndex)) return '—'
  const from = fromMonthIndex(minIndex).year
  const to = fromMonthIndex(maxIndex).year
  return from === to ? `${from}` : `${from}–${to}`
}

/** Русское склонение: pluralRu(3, ['месяц', 'месяца', 'месяцев']) -> 'месяца'. */
export function pluralRu(count: number, forms: [string, string, string]): string {
  const absolute = Math.abs(count) % 100
  const lastDigit = absolute % 10
  if (absolute > 10 && absolute < 20) return forms[2]
  if (lastDigit > 1 && lastDigit < 5) return forms[1]
  if (lastDigit === 1) return forms[0]
  return forms[2]
}

export function monthsLabel(count: number): string {
  return `${count} ${pluralRu(count, ['месяц', 'месяца', 'месяцев'])}`
}

export function daysLabel(count: number): string {
  return `${count} ${pluralRu(count, ['день', 'дня', 'дней'])}`
}

export function roundsLabel(count: number): string {
  return `${count} ${pluralRu(count, ['раунд', 'раунда', 'раундов'])}`
}

export function photosLabel(count: number): string {
  return `${count} ${pluralRu(count, ['фото', 'фото', 'фото'])}`
}

const numberFormatter = new Intl.NumberFormat('ru-RU')

export function formatNumber(value: number): string {
  return numberFormatter.format(Math.round(value))
}
