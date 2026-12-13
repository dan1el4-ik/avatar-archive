import { useEffect, useState } from 'react'
import type { TelegramUser, TelegramWebApp } from '../types/telegram'
import { applyTelegramTheme } from '../lib/telegram'

export interface TelegramContext {
  webApp: TelegramWebApp | null
  user: TelegramUser | null
  isTelegram: boolean
}

function getWebApp(): TelegramWebApp | null {
  if (typeof window === 'undefined') return null
  return window.Telegram?.WebApp ?? null
}

/**
 * Инициализация Mini App: ready + expand, подписка на смену темы,
 * прокидывание темы Telegram в CSS-переменные.
 */
export function useTelegram(): TelegramContext {
  const [webApp, setWebApp] = useState<TelegramWebApp | null>(getWebApp)

  // Скрипт Telegram подключается с async: если он пришёл позже первого рендера,
  // подхватываем WebApp в течение пары секунд.
  useEffect(() => {
    if (webApp) return

    let attempts = 0
    const timer = window.setInterval(() => {
      attempts += 1
      const found = getWebApp()
      if (found) {
        window.clearInterval(timer)
        setWebApp(found)
        return
      }
      if (attempts >= 20) window.clearInterval(timer)
    }, 100)

    return () => window.clearInterval(timer)
  }, [webApp])

  useEffect(() => {
    applyTelegramTheme(webApp)

    if (!webApp) return

    try {
      webApp.ready()
      webApp.expand()
      webApp.disableVerticalSwipes?.()
    } catch {
      /* не все клиенты поддерживают эти методы */
    }

    const handleThemeChange = () => applyTelegramTheme(webApp)

    try {
      webApp.onEvent('themeChanged', handleThemeChange)
    } catch {
      /* событие доступно не всегда */
    }

    return () => {
      try {
        webApp.offEvent('themeChanged', handleThemeChange)
      } catch {
        /* игнорируем */
      }
    }
  }, [webApp])

  const user = webApp?.initDataUnsafe?.user ?? null
  const isTelegram = Boolean(webApp && webApp.initData)

  return { webApp, user, isTelegram }
}
