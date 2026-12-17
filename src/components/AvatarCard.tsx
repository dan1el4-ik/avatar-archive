import { useEffect, useState } from 'react'
import type { AvatarRecord } from '../types'
import { avatarUrl } from '../lib/avatars'
import { PhotoIcon } from './icons'

interface AvatarCardProps {
  avatar: AvatarRecord
  priority?: boolean
}

/** Кадр из архива: фото вписано целиком, фон — размытая копия, по углам метки кадрирования. */
export function AvatarCard({ avatar, priority = false }: AvatarCardProps) {
  const src = avatarUrl(avatar.filename)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setLoaded(false)
    setFailed(false)
  }, [src])

  return (
    <figure className="relative h-[min(34vh,430px)] w-full overflow-hidden rounded-[26px] border border-white/10 bg-black shadow-card [@media(min-height:760px)]:h-[min(46vh,440px)]">
      {failed ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-tg-hint">
          <PhotoIcon className="h-8 w-8" />
          <p className="font-mono text-[11px] uppercase tracking-[0.18em]">Кадр не проявился</p>
        </div>
      ) : (
        <>
          <img
            src={src}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full scale-125 object-cover opacity-35 blur-3xl saturate-150"
          />
          <img
            src={src}
            alt="Аватарка, дату установки которой нужно угадать"
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={`relative z-10 h-full w-full object-contain p-1.5 ${
              loaded ? 'animate-develop' : 'opacity-0'
            }`}
          />
        </>
      )}

      <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-black/55 via-transparent to-black/15" />

      {/* метки кадрирования как в видоискателе */}
      <span className="pointer-events-none absolute left-2.5 top-2.5 z-30 h-4 w-4 border-l-2 border-t-2 border-[color:var(--accent)] opacity-80" />
      <span className="pointer-events-none absolute right-2.5 top-2.5 z-30 h-4 w-4 border-r-2 border-t-2 border-[color:var(--accent)] opacity-80" />
      <span className="pointer-events-none absolute bottom-2.5 left-2.5 z-30 h-4 w-4 border-b-2 border-l-2 border-[color:var(--accent)] opacity-80" />
      <span className="pointer-events-none absolute bottom-2.5 right-2.5 z-30 h-4 w-4 border-b-2 border-r-2 border-[color:var(--accent)] opacity-80" />

      <span className="pointer-events-none absolute inset-0 z-30 rounded-[26px] ring-1 ring-inset ring-white/10" />
    </figure>
  )
}
