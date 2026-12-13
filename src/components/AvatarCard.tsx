import { useEffect, useState } from 'react'
import type { AvatarRecord } from '../types'
import { avatarUrl } from '../lib/avatars'
import { PhotoIcon } from './icons'

interface AvatarCardProps {
  avatar: AvatarRecord
  priority?: boolean
}

/** Карточка аватарки: фото вписано целиком, фон — размытая копия. */
export function AvatarCard({ avatar, priority = false }: AvatarCardProps) {
  const src = avatarUrl(avatar.filename)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setLoaded(false)
    setFailed(false)
  }, [src])

  return (
    <figure className="relative h-[min(38vh,430px)] w-full overflow-hidden rounded-[28px] border border-white/10 bg-black/60 shadow-card [@media(min-height:760px)]:h-[min(46vh,440px)]">
      {failed ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-tg-hint">
          <PhotoIcon className="h-8 w-8" />
          <p className="text-sm">Фото не загрузилось</p>
        </div>
      ) : (
        <>
          <img
            src={src}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full scale-125 object-cover opacity-45 blur-2xl saturate-150"
          />
          <img
            src={src}
            alt="Аватарка, дату установки которой нужно угадать"
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={`relative z-10 h-full w-full object-contain p-1 transition-all duration-700 ease-out ${
              loaded ? 'scale-100 opacity-100 blur-0' : 'scale-[0.98] opacity-0 blur-md'
            }`}
          />
        </>
      )}

      <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
      <div className="pointer-events-none absolute inset-0 z-30 rounded-[28px] ring-1 ring-inset ring-white/10" />
    </figure>
  )
}
