import type { ReactNode } from 'react'

interface StickyActionProps {
  children: ReactNode
}

/**
 * Панель с главным действием: держится у нижней кромки, пока контент
 * прокручивается, и учитывает safe-area на iPhone.
 */
export function StickyAction({ children }: StickyActionProps) {
  return (
    <div className="sticky bottom-0 z-20 -mx-5 mt-auto px-5 pb-[max(0.9rem,env(safe-area-inset-bottom))] pt-6">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to top, var(--tg-bg) 42%, color-mix(in srgb, var(--tg-bg) 72%, transparent) 72%, transparent 100%)',
        }}
      />
      <div className="relative">{children}</div>
    </div>
  )
}
