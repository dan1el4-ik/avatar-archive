import type { HapticImpactStyle, HapticNotificationType, TelegramWebApp } from '../types/telegram'

const DEFAULTS = {
  bg: '#08080c',
  text: '#f6f2e9',
  hint: '#9a938a',
  link: '#f5b544',
  button: '#f5b544',
  buttonText: '#1a1305',
}

function safeCall(action: () => void): void {
  try {
    action()
  } catch {
    /* методы Telegram WebApp доступны не во всех версиях клиента */
  }
}

/** Переносит цвета темы Telegram в CSS-переменные приложения. */
export function applyTelegramTheme(webApp: TelegramWebApp | null): void {
  if (typeof document === 'undefined') return

  const params = webApp?.themeParams ?? {}
  const bg = params.bg_color || params.secondary_bg_color || DEFAULTS.bg
  const root = document.documentElement

  root.style.setProperty('--tg-bg', bg)
  root.style.setProperty('--tg-text', params.text_color || DEFAULTS.text)
  root.style.setProperty('--tg-hint', params.hint_color || DEFAULTS.hint)
  root.style.setProperty('--tg-link', params.link_color || DEFAULTS.link)
  root.style.setProperty('--tg-button', params.button_color || DEFAULTS.button)
  root.style.setProperty('--tg-button-text', params.button_text_color || DEFAULTS.buttonText)

  root.dataset.telegramScheme = webApp?.colorScheme === 'light' ? 'light' : 'dark'

  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (meta) meta.content = bg

  safeCall(() => webApp?.setHeaderColor?.(bg))
  safeCall(() => webApp?.setBackgroundColor?.(bg))
}

export function hapticImpact(webApp: TelegramWebApp | null, style: HapticImpactStyle = 'light'): void {
  safeCall(() => webApp?.HapticFeedback?.impactOccurred(style))
}

export function hapticNotification(
  webApp: TelegramWebApp | null,
  type: HapticNotificationType = 'success',
): void {
  safeCall(() => webApp?.HapticFeedback?.notificationOccurred(type))
}

export function hapticSelection(webApp: TelegramWebApp | null): void {
  safeCall(() => webApp?.HapticFeedback?.selectionChanged())
}
