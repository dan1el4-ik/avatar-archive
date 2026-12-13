import { useEffect, useMemo, useState } from 'react'
import type { AvatarRecord, GamePhase, RoundResult } from './types'
import { loadAvatars, middleMonth, pickSession, timelineBounds } from './lib/avatars'
import { scoreForGuess, totalScore } from './lib/score'
import { hapticImpact, hapticNotification } from './lib/telegram'
import { useTelegram } from './hooks/useTelegram'
import { StartScreen } from './components/StartScreen'
import { RoundScreen } from './components/RoundScreen'
import { RoundResultScreen } from './components/RoundResultScreen'
import { FinalScreen } from './components/FinalScreen'
import { LeaderboardScreen } from './components/LeaderboardScreen'
import { ArrowRightIcon, PhotoIcon, SparkIcon } from './components/icons'

export default function App() {
  const { webApp } = useTelegram()

  const [phase, setPhase] = useState<GamePhase>('loading')
  const [avatars, setAvatars] = useState<AvatarRecord[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)
  const [session, setSession] = useState<AvatarRecord[]>([])
  const [rounds, setRounds] = useState<RoundResult[]>([])
  const [lastResult, setLastResult] = useState<RoundResult | null>(null)
  const [guess, setGuess] = useState(0)
  const [selectedRounds, setSelectedRounds] = useState(5)
  const [leaderboardFrom, setLeaderboardFrom] = useState<'start' | 'final'>('start')

  const bounds = useMemo(() => timelineBounds(avatars), [avatars])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    loadAvatars(controller.signal)
      .then((list) => {
        if (!active) return
        if (list.length === 0) {
          setLoadError(
            'В архиве пока нет ни одной аватарки. Запустите scripts/sync_avatars.py — и здесь появятся ваши фото.',
          )
          setPhase('error')
          return
        }
        const loadedBounds = timelineBounds(list)
        setAvatars(list)
        setSelectedRounds(Math.min(5, list.length))
        setGuess(middleMonth(loadedBounds))
        setPhase('start')
      })
      .catch((cause: unknown) => {
        if (!active) return
        setLoadError(
          cause instanceof Error
            ? cause.message
            : 'Не удалось загрузить архив аватарок.',
        )
        setPhase('error')
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [])

  const handleStart = () => {
    if (avatars.length === 0) return

    const count = Math.max(1, Math.min(selectedRounds, avatars.length))
    setSession(pickSession(avatars, count))
    setRounds([])
    setLastResult(null)
    setGuess(middleMonth(bounds))
    setPhase('round')
    hapticImpact(webApp, 'medium')
  }

  const handleAnswer = () => {
    const current = session[rounds.length]
    if (!current) return

    const points = scoreForGuess(current.date, guess)
    const result: RoundResult = {
      avatar: current,
      guessMonthIndex: guess,
      points,
    }

    setRounds((previous) => [...previous, result])
    setLastResult(result)
    setPhase('result')
    hapticNotification(webApp, points >= 700 ? 'success' : points > 0 ? 'warning' : 'error')
  }

  const handleNext = () => {
    if (!lastResult) return
    if (rounds.length >= session.length) {
      setPhase('final')
      return
    }
    setGuess(middleMonth(bounds))
    setPhase('round')
    hapticImpact(webApp, 'light')
  }

  const handleRestart = () => {
    setRounds([])
    setLastResult(null)
    setSession([])
    setGuess(middleMonth(bounds))
    setPhase('start')
  }

  const openLeaderboard = (from: 'start' | 'final') => {
    setLeaderboardFrom(from)
    setPhase('leaderboard')
  }

  const currentAvatar = session[rounds.length]
  const isHeaderVisible = phase === 'start' || phase === 'final'

  return (
    <div className="flex min-h-dvh flex-col">
      {isHeaderVisible ? <AppHeader count={avatars.length} /> : null}

      {phase === 'loading' ? <LoadingScreen /> : null}

      {phase === 'error' ? <ErrorScreen message={loadError} /> : null}

      {phase === 'start' ? (
        <StartScreen
          avatars={avatars}
          bounds={bounds}
          selectedRounds={selectedRounds}
          onSelectRounds={setSelectedRounds}
          onStart={handleStart}
          onOpenLeaderboard={() => openLeaderboard('start')}
        />
      ) : null}

      {phase === 'round' && currentAvatar && bounds.max >= bounds.min ? (
        <RoundScreen
          avatar={currentAvatar}
          roundNumber={rounds.length + 1}
          totalRounds={session.length}
          score={totalScore(rounds)}
          bounds={bounds}
          guess={guess}
          onGuess={setGuess}
          onAnswer={handleAnswer}
        />
      ) : null}

      {phase === 'result' && lastResult ? (
        <RoundResultScreen
          result={lastResult}
          roundNumber={rounds.length}
          totalRounds={session.length}
          isLast={rounds.length >= session.length}
          onNext={handleNext}
        />
      ) : null}

      {phase === 'final' ? (
        <FinalScreen
          rounds={rounds}
          webApp={webApp}
          defaultName={webApp?.initDataUnsafe?.user?.first_name ?? ''}
          onRestart={handleRestart}
          onOpenLeaderboard={() => openLeaderboard('final')}
        />
      ) : null}

      {phase === 'leaderboard' ? (
        <LeaderboardScreen onBack={() => setPhase(leaderboardFrom)} />
      ) : null}
    </div>
  )
}

function AppHeader({ count }: { count: number }) {
  return (
    <header className="mx-auto flex w-full max-w-md items-center justify-between px-5 pt-4">
      <div className="flex items-center gap-2.5">
        <div className="grid h-9 w-9 place-items-center rounded-xl border border-[color:var(--line)] bg-[color:var(--card-strong)] text-accent">
          <SparkIcon className="h-4 w-4" />
        </div>
        <div className="leading-tight">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em]">Архив аватарок</p>
          <p className="text-[11px] text-tg-hint">угадай дату установки</p>
        </div>
      </div>
      <span className="chip">
        <PhotoIcon className="h-3.5 w-3.5" />
        <span className="tabular">{count}</span>
      </span>
    </header>
  )
}

function LoadingScreen() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-5 pb-16">
      <div className="h-11 w-11 animate-spin rounded-full border-2 border-[color:var(--line)] border-t-amber" />
      <p className="text-sm text-tg-hint">Открываю архив аватарок…</p>
    </main>
  )
}

function ErrorScreen({ message }: { message: string | null }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 px-5 pb-14">
      <div className="surface p-5">
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-amber/10 text-amber">
          <PhotoIcon className="h-5 w-5" />
        </div>
        <h2 className="mt-4 font-display text-2xl leading-tight">Архив не загрузился</h2>
        <p className="mt-2 text-sm leading-relaxed text-tg-hint">{message}</p>
        <div className="mt-4 rounded-xl border border-[color:var(--line)] bg-black/25 p-3 text-[12px] leading-relaxed text-tg-hint">
          <p className="font-semibold text-tg-text">Как наполнить архив</p>
          <p className="mt-1">1. Сгенерируйте сессию: python scripts/generate_session.py</p>
          <p>2. Локально: python scripts/sync_avatars.py</p>
          <p>3. В CI: Actions → Update avatars → Run workflow</p>
        </div>
      </div>
      <button type="button" className="btn btn-secondary w-full" onClick={() => window.location.reload()}>
        Обновить страницу
        <ArrowRightIcon className="h-4 w-4" />
      </button>
    </main>
  )
}
