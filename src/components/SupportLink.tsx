import { DONATE_URL, openExternal } from '../lib/links'

/** Ссылка «Поддержать проект»: рендерится только если задан VITE_DONATE_URL. */
export function SupportLink() {
  if (!DONATE_URL) return null

  return (
    <a
      href={DONATE_URL}
      target="_blank"
      rel="noreferrer noopener"
      onClick={(event) => {
        event.preventDefault()
        openExternal(DONATE_URL)
      }}
      className="text-center text-[11px] text-tg-hint underline decoration-dotted underline-offset-4 transition hover:text-tg-text"
    >
      ☕ Поддержать проект
    </a>
  )
}
