/** Публичный репозиторий-шаблон: сюда ведёт ссылка «поставь звезду». */
export const GITHUB_REPO_URL = 'https://github.com/dan1el4-ik/avatar-archive'

const rawDonateUrl = import.meta.env.VITE_DONATE_URL?.trim() ?? ''

/** Ссылка на донат из VITE_DONATE_URL. Пустая строка — блок скрыт. */
export const DONATE_URL = /^https?:\/\/\S+$/i.test(rawDonateUrl) ? rawDonateUrl : ''

/** Открывает внешнюю ссылку: внутри Telegram — через WebApp.openLink. */
export function openExternal(url: string): void {
  if (typeof window === 'undefined') return

  const webApp = window.Telegram?.WebApp
  if (webApp?.openLink) {
    try {
      webApp.openLink(url)
      return
    } catch {
      /* падаем в обычный window.open */
    }
  }

  window.open(url, '_blank', 'noopener,noreferrer')
}
