import type { AvatarRecord, TimelineBounds } from '../types'
import { avatarUrl, newestAvatar } from '../lib/avatars'
import {
  formatNumber,
  formatYearRange,
  fromMonthIndex,
  photosLabel,
  roundsLabel,
} from '../lib/date'
import { GITHUB_REPO_URL } from '../lib/links'
import { SupportLink } from './SupportLink'
import { RefreshAvatars } from './RefreshAvatars'

interface StartScreenProps {
  avatars: AvatarRecord[]
  bounds: TimelineBounds
  selectedRounds: number
  onSelectRounds: (rounds: number) => void
  onStart: () => void
  onOpenLeaderboard: () => void
  onAvatarsRefreshed: (avatars: AvatarRecord[]) => void
}

const ROUND_CHOICES = [5, 10] as const

export function StartScreen({
  avatars,
  bounds,
  selectedRounds,
  onSelectRounds,
  onStart,
  onOpenLeaderboard,
  onAvatarsRefreshed,
}: StartScreenProps) {
  const newest = newestAvatar(avatars)
  const available = avatars.length
  const options = available >= 5 ? [...ROUND_CHOICES] : [available]
  // «Марафон» — все фото архива. Отдельная кнопка нужна, когда это не 5 и не 10.
  const showAll = available > 10 || (available > 5 && available < 10)
  const allSelected = showAll && selectedRounds === available
  const years = formatYearRange(bounds.min, bounds.max)
  const distinctYears = Math.max(1, fromMonthIndex(bounds.max).year - fromMonthIndex(bounds.min).year + 1)

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-5 pb-4 pt-1">
      {newest ? (
        <section className="animate-fade-up relative mx-auto mt-1 w-[54%] max-w-[190px]">
          <div className="relative rotate-[-3deg] rounded-[20px] bg-[#f6f1e6] p-2.5 pb-10 shadow-card transition-transform duration-500 hover:rotate-[-1.5deg]">
            <div className="relative aspect-square overflow-hidden rounded-[13px] bg-black">
              <img
                src={avatarUrl(newest.filename)}
                alt="Самая свежая аватарка из профиля"
                className="h-full w-full object-cover"
                loading="eager"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
            </div>
            <figcaption className="absolute inset-x-0 bottom-2.5 text-center font-mono text-[8.5px] uppercase tracking-[0.2em] text-[#6b6154]">
              сейчас в профиле
            </figcaption>
          </div>
          <div className="absolute -top-2 left-1/2 h-5 w-20 -translate-x-1/2 rotate-[-5deg] rounded-[2px] bg-white/25 backdrop-blur-[2px]" />
          <div className="absolute -right-1 -top-1 grid h-10 w-10 rotate-6 place-items-center rounded-full border border-[#ff6a3d] bg-[#140b08] font-mono text-[10px] font-bold text-[#ff8a5c] shadow-card">
            №{available}
          </div>
        </section>
      ) : null}

      <section className="animate-fade-up [animation-delay:60ms]">
        <p className="label">Telegram-аватарки · угадай дату</p>
        <h1 className="text-balance mt-2 font-display text-[clamp(1.3rem,6.1vw,1.85rem)] font-semibold leading-[1.14] tracking-tight">
          Когда я поставил это фото?
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-tg-hint">
          Смотри на кадр и выбирай месяц. Точное попадание — 1000 очков, промах — меньше.
        </p>
      </section>

      <section className="surface animate-fade-up grid grid-cols-3 divide-x divide-[color:var(--line)] [animation-delay:120ms]">
        <div className="px-2 py-3 text-center">
          <p className="tabular font-display text-[19px] font-semibold leading-none">{available}</p>
          <p className="label mt-2">кадров</p>
        </div>
        <div className="px-2 py-3 text-center">
          <p className="tabular whitespace-nowrap font-display text-[19px] font-semibold leading-none">{years}</p>
          <p className="label mt-2">годы</p>
        </div>
        <div className="px-2 py-3 text-center">
          <p className="tabular font-display text-[19px] font-semibold leading-none">{distinctYears}</p>
          <p className="label mt-2">лет плёнки</p>
        </div>
      </section>

      <RefreshAvatars avatars={avatars} onRefreshed={onAvatarsRefreshed} />

      <section className="animate-fade-up [animation-delay:180ms]">
        <div className="flex items-baseline justify-between">
          <p className="label">Длина сессии</p>
          <span className="font-mono text-[10px] text-tg-hint">{photosLabel(available)} в архиве</span>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2.5">
          {options.map((count) => {
            const isSelected = selectedRounds === count
            const isLocked = count > available
            return (
              <button
                key={count}
                type="button"
                aria-pressed={isSelected}
                disabled={isLocked}
                onClick={() => onSelectRounds(count)}
                className="option flex flex-col items-start gap-0.5 px-4 py-2.5 text-left"
              >
                <span
                  className={`tabular font-display text-[19px] font-semibold leading-tight ${
                    isSelected ? 'text-accent' : ''
                  }`}
                >
                  {count}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-tg-hint">
                  {isLocked
                    ? `нужно ${count} фото`
                    : count === available && !showAll
                      ? 'все фото'
                      : roundsLabel(count)}
                </span>
              </button>
            )
          })}
        </div>

        {showAll ? (
          <button
            type="button"
            aria-pressed={allSelected}
            onClick={() => onSelectRounds(available)}
            className="option mt-2.5 flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
          >
            <span className="flex items-baseline gap-2">
              <span
                className={`tabular font-display text-[19px] font-semibold leading-tight ${
                  allSelected ? 'text-accent' : ''
                }`}
              >
                {available}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-tg-hint">
                все аватарки · марафон
              </span>
            </span>
            <span className="shrink-0 font-mono text-[10px] text-tg-hint max-[359px]:hidden min-[360px]:inline">
              до {formatNumber(available * 1000)} очков
            </span>
          </button>
        ) : null}

        {available < 10 ? (
          <p className="mt-2 text-xs text-tg-hint [@media(max-height:700px)]:hidden">
            {available < 5
              ? `В архиве пока ${photosLabel(available)} — сыграем все.`
              : `${photosLabel(available)} в архиве: доступно до ${available} раундов.`}
          </p>
        ) : null}
      </section>

      <section className="surface animate-fade-up hidden overflow-hidden [@media(min-height:860px)]:block">
        {[
          'Смотри на аватарку из профиля',
          'Ставь месяц и год на таймлайне',
          'Забирай до 1000 очков за раунд',
        ].map((step, index) => (
          <div
            key={step}
            className="flex items-center gap-3 border-b border-[color:var(--line)] px-4 py-2.5 last:border-b-0"
          >
            <span className="font-mono text-[10px] font-semibold tracking-[0.1em] text-accent">
              0{index + 1}
            </span>
            <span className="text-[13px] text-tg-hint">{step}</span>
          </div>
        ))}
      </section>

      <div className="mt-auto flex flex-col gap-2.5 pt-2">
        <button type="button" className="btn btn-primary w-full" onClick={onStart}>
          <span className="shutter" aria-hidden="true" />
          Начать игру
        </button>
        <button type="button" className="btn btn-quiet w-full text-sm" onClick={onOpenLeaderboard}>
          🏆 Топ игроков
        </button>
        <p className="text-center font-mono text-[10px] uppercase tracking-[0.06em] text-tg-hint">
          {roundsLabel(Math.min(selectedRounds, available))} · без регистрации · архив обновляется сам
        </p>
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noreferrer"
          className="text-center font-mono text-[10px] uppercase tracking-[0.16em] text-tg-hint underline decoration-dotted underline-offset-4 transition hover:text-tg-text"
        >
          ⭐ Поставить звезду на GitHub
        </a>
        <SupportLink />
      </div>
    </main>
  )
}
