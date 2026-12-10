import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react'
import CustomCursor from '../components/CustomCursor'

const BEST_SCORE_KEY = 'syraxx-2048-best'
const GRID_SIZE = 4

const TILE_STYLES = {
  2: 'bg-white/[0.04] border-white/15 text-white/90',
  4: 'bg-white/[0.08] border-white/25 text-white',
  8: 'bg-white/[0.14] border-white/35 text-white',
  16: 'bg-[#D4AF37]/15 border-[#D4AF37]/40 text-[#F5D061]',
  32: 'bg-[#D4AF37]/25 border-[#D4AF37]/55 text-[#F5D061]',
  64: 'bg-[#D4AF37]/35 border-[#F5D061]/70 text-white shadow-[0_0_20px_rgba(212,175,55,0.2)]',
  128: 'bg-gradient-to-br from-[#F5D061]/80 to-[#B8860B]/80 border-[#F5D061] text-black font-bold shadow-[0_0_25px_rgba(245,208,97,0.3)]',
  256: 'bg-gradient-to-br from-[#F5D061] to-[#C59B27] border-[#FFF3B0] text-black font-bold shadow-[0_0_30px_rgba(245,208,97,0.4)]',
  512: 'bg-gradient-to-br from-[#FFF3B0] via-[#F5D061] to-[#B8860B] border-white text-black font-extrabold shadow-[0_0_35px_rgba(245,208,97,0.5)]',
  1024: 'bg-gradient-to-br from-white via-[#F5D061] to-[#D4AF37] border-white text-black font-extrabold shadow-[0_0_40px_rgba(255,255,255,0.45)]',
  2048: 'bg-gradient-to-br from-white via-[#FFF3B0] to-[#D4AF37] border-white text-black font-black shadow-[0_0_50px_rgba(245,208,97,0.75)]',
}

const createEmptyGrid = () =>
  Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0))

const spawnTile = (grid) => {
  const emptyCells = []
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] === 0) emptyCells.push([r, c])
    }
  }
  if (emptyCells.length === 0) return grid

  const [row, col] = emptyCells[Math.floor(Math.random() * emptyCells.length)]
  const next = grid.map((r) => [...r])
  next[row][col] = Math.random() < 0.9 ? 2 : 4
  return next
}

const initGrid = () => spawnTile(spawnTile(createEmptyGrid()))

const slideRowLeft = (row) => {
  const filtered = row.filter((val) => val !== 0)
  const merged = []
  let points = 0
  let highestMerged = 0

  for (let i = 0; i < filtered.length; i++) {
    if (filtered[i] === filtered[i + 1]) {
      const doubled = filtered[i] * 2
      merged.push(doubled)
      points += doubled
      if (doubled > highestMerged) highestMerged = doubled
      i++
    } else {
      merged.push(filtered[i])
    }
  }

  while (merged.length < GRID_SIZE) merged.push(0)
  return { row: merged, points, highestMerged }
}

const rotateClockwise = (grid) =>
  grid[0].map((_, colIndex) => grid.map((row) => row[colIndex]).reverse())

const rotateCounterClockwise = (grid) =>
  grid[0].map((_, colIndex) =>
    grid.map((row) => row[GRID_SIZE - 1 - colIndex])
  )

const gridsEqual = (a, b) =>
  a.every((row, r) => row.every((val, c) => val === b[r][c]))

const hasMovesAvailable = (grid) => {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const val = grid[r][c]
      if (val === 0) return true
      if (r < GRID_SIZE - 1 && grid[r + 1][c] === val) return true
      if (c < GRID_SIZE - 1 && grid[r][c + 1] === val) return true
    }
  }
  return false
}

const TileCell = memo(({ value }) => {
  const styleClass =
    value === 0
      ? 'bg-white/[0.02] border-white/[0.06] text-transparent'
      : TILE_STYLES[value] || TILE_STYLES[2048]

  const sizeClass =
    value >= 1024
      ? 'text-xl sm:text-2xl'
      : value >= 128
        ? 'text-2xl sm:text-3xl'
        : 'text-2xl sm:text-4xl'

  return (
    <div
      className={`aspect-square rounded-xl border flex items-center justify-center tabular-nums tracking-tight transition-all duration-150 select-none ${styleClass} ${sizeClass}`}
    >
      {value > 0 ? value : ''}
    </div>
  )
})

TileCell.displayName = 'TileCell'

const Game2048 = () => {
  const [grid, setGrid] = useState(initGrid)
  const [score, setScore] = useState(0)
  const [bestScore, setBestScore] = useState(() => {
    if (typeof window === 'undefined') return 0
    return Number(window.localStorage.getItem(BEST_SCORE_KEY)) || 0
  })
  const [gameOver, setGameOver] = useState(false)
  const [won, setWon] = useState(false)
  const [keepPlaying, setKeepPlaying] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(true)

  const audioCtxRef = useRef(null)
  const touchStartRef = useRef(null)

  const playSound = useCallback(
    (type, mergedValue = 0) => {
      if (!soundEnabled) return
      const AudioContextClass = window.AudioContext || window.webkitAudioContext
      if (!AudioContextClass) return

      try {
        if (!audioCtxRef.current) audioCtxRef.current = new AudioContextClass()
        const ctx = audioCtxRef.current
        if (ctx.state === 'suspended') ctx.resume().catch(() => {})

        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        const now = ctx.currentTime

        if (type === 'merge') {
          const pitchBoost = Math.min(440, Math.log2(Math.max(2, mergedValue)) * 38)
          osc.type = 'sine'
          osc.frequency.setValueAtTime(320 + pitchBoost, now)
          osc.frequency.exponentialRampToValueAtTime(520 + pitchBoost, now + 0.08)
          gain.gain.setValueAtTime(0.06, now)
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09)
        } else if (type === 'slide') {
          osc.type = 'triangle'
          osc.frequency.setValueAtTime(220, now)
          osc.frequency.exponentialRampToValueAtTime(140, now + 0.045)
          gain.gain.setValueAtTime(0.035, now)
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05)
        } else {
          osc.type = 'sawtooth'
          osc.frequency.setValueAtTime(180, now)
          osc.frequency.exponentialRampToValueAtTime(75, now + 0.22)
          gain.gain.setValueAtTime(0.07, now)
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24)
        }

        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.25)
      } catch {
        // Ignore audio errors
      }
    },
    [soundEnabled]
  )

  const resetGame = useCallback(() => {
    setGrid(initGrid())
    setScore(0)
    setGameOver(false)
    setWon(false)
    setKeepPlaying(false)
  }, [])

  const move = useCallback(
    (direction) => {
      if (gameOver || (won && !keepPlaying)) return

      let working = grid.map((r) => [...r])
      if (direction === 'up') working = rotateCounterClockwise(working)
      else if (direction === 'right') working = working.map((r) => [...r].reverse())
      else if (direction === 'down') working = rotateClockwise(working)

      let gainedPoints = 0
      let highestMerged = 0

      working = working.map((row) => {
        const result = slideRowLeft(row)
        gainedPoints += result.points
        if (result.highestMerged > highestMerged) highestMerged = result.highestMerged
        return result.row
      })

      if (direction === 'up') working = rotateClockwise(working)
      else if (direction === 'right') working = working.map((r) => [...r].reverse())
      else if (direction === 'down') working = rotateCounterClockwise(working)

      if (gridsEqual(grid, working)) return

      const withNewTile = spawnTile(working)
      setGrid(withNewTile)

      if (gainedPoints > 0) {
        playSound('merge', highestMerged)
        setScore((prev) => {
          const next = prev + gainedPoints
          if (next > bestScore) {
            setBestScore(next)
            window.localStorage.setItem(BEST_SCORE_KEY, String(next))
          }
          return next
        })
      } else {
        playSound('slide')
      }

      if (!won && !keepPlaying && highestMerged >= 2048) {
        setWon(true)
        return
      }

      if (!hasMovesAvailable(withNewTile)) {
        setGameOver(true)
        playSound('gameover')
      }
    },
    [grid, gameOver, won, keepPlaying, bestScore, playSound]
  )

  useEffect(() => {
    const handleKeyDown = (event) => {
      const keyMap = {
        ArrowUp: 'up',
        w: 'up',
        W: 'up',
        ArrowDown: 'down',
        s: 'down',
        S: 'down',
        ArrowLeft: 'left',
        a: 'left',
        A: 'left',
        ArrowRight: 'right',
        d: 'right',
        D: 'right',
      }
      const dir = keyMap[event.key]
      if (!dir) return
      event.preventDefault()
      move(dir)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [move])

  const handleTouchStart = useCallback((event) => {
    const touch = event.touches[0]
    touchStartRef.current = { x: touch.clientX, y: touch.clientY }
  }, [])

  const handleTouchEnd = useCallback(
    (event) => {
      if (!touchStartRef.current) return
      const touch = event.changedTouches[0]
      const dx = touch.clientX - touchStartRef.current.x
      const dy = touch.clientY - touchStartRef.current.y
      touchStartRef.current = null

      if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left')
      else move(dy > 0 ? 'down' : 'up')
    },
    [move]
  )

  return (
    <main className="relative flex flex-col items-center justify-between w-full min-h-screen px-5 py-8 overflow-hidden bg-black text-white select-none">
      <CustomCursor />

      {/* Golden Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] sm:w-[540px] sm:h-[540px] rounded-full blur-[145px] opacity-20"
        style={{
          background:
            'radial-gradient(circle, #D4AF37 0%, #F5D061 50%, transparent 75%)',
        }}
      />

      {/* Ghosted SYRAXX Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
      >
        <div
          className="font-black uppercase whitespace-nowrap text-center"
          style={{
            fontSize: 'clamp(5rem, 25vw, 27rem)',
            lineHeight: 0.8,
            letterSpacing: '-0.06em',
            color: '#FFFFFF',
            opacity: 0.045,
          }}
        >
          SYRAXX
        </div>
      </div>

      {/* Top HUD Bar */}
      <header className="relative z-10 flex items-center justify-between w-full max-w-5xl text-xs uppercase tracking-[0.2em]">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-white/60 hover:text-[#F5D061] transition-colors"
        >
          <ArrowLeft size={15} className="text-[#D4AF37]" />
          <span>Back to Base</span>
        </Link>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={resetGame}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/15 bg-white/[0.04] text-[11px] text-white/75 hover:border-[#D4AF37]/60 hover:text-[#F5D061] transition-colors cursor-pointer"
          >
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="p-2 rounded-full border border-white/15 bg-white/[0.04] text-white/70 hover:border-[#D4AF37]/60 hover:text-[#F5D061] transition-colors cursor-pointer"
          >
            {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>
        </div>
      </header>

      {/* Center Game Board */}
      <section className="relative z-10 flex flex-col items-center w-full max-w-[420px] my-auto py-4">
        <div className="w-full flex items-end justify-between mb-5 px-1">
          <div>
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.28em] text-[#D4AF37] mb-1">
              <span>+</span>
              <span>Alchemy Grid</span>
            </div>
            <h1
              className="text-4xl sm:text-5xl font-black leading-none tracking-[-0.05em]"
              style={{
                background:
                  'linear-gradient(180deg, #FFFFFF 20%, #F5D061 70%, #B8860B 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              2048
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="px-3.5 py-2 rounded-xl border border-white/10 bg-[#0D0D0D] text-right min-w-[78px]">
              <p className="text-[9px] uppercase tracking-[0.18em] text-white/40">
                Score
              </p>
              <p className="text-base font-bold tabular-nums text-white mt-0.5">
                {score}
              </p>
            </div>

            <div className="px-3.5 py-2 rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/[0.08] text-right min-w-[78px]">
              <p className="text-[9px] uppercase tracking-[0.18em] text-[#F5D061]/80 flex items-center justify-end gap-1">
                <Trophy size={10} />
                Best
              </p>
              <p className="text-base font-bold tabular-nums text-[#F5D061] mt-0.5">
                {bestScore}
              </p>
            </div>
          </div>
        </div>

        {/* 4x4 Grid */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative w-full p-3 sm:p-3.5 rounded-2xl border border-white/[0.12] bg-[#0B0B0B]/95 shadow-[0_24px_80px_rgba(0,0,0,0.9)] touch-none"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37]/75 to-transparent"
          />

          <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
            {grid.map((row, rIdx) =>
              row.map((val, cIdx) => (
                <TileCell key={`${rIdx}-${cIdx}`} value={val} />
              ))
            )}
          </div>

          {(gameOver || (won && !keepPlaying)) && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-2xl bg-black/80 backdrop-blur-sm px-6 text-center">
              <div className="w-11 h-11 rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 flex items-center justify-center text-[#F5D061] mb-3">
                <Sparkles size={18} />
              </div>

              <h2
                className="text-3xl font-black tracking-tight uppercase"
                style={{
                  background:
                    'linear-gradient(180deg, #FFFFFF 20%, #F5D061 80%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {won ? '2048 Forged' : 'Grid Locked'}
              </h2>

              <p className="text-xs text-white/60 mt-1.5 mb-6">
                Final score:{' '}
                <span className="text-[#F5D061] font-semibold tabular-nums">
                  {score}
                </span>
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {won && !keepPlaying && (
                  <button
                    type="button"
                    onClick={() => setKeepPlaying(true)}
                    className="px-5 py-2.5 rounded-full border border-white/30 bg-white/10 text-xs font-semibold uppercase tracking-[0.18em] text-white hover:bg-white hover:text-black transition-colors cursor-pointer"
                  >
                    Continue
                  </button>
                )}

                <button
                  type="button"
                  onClick={resetGame}
                  className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#F5D061] to-[#C59B27] text-xs font-bold uppercase tracking-[0.18em] text-black hover:brightness-110 transition-all inline-flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw size={13} />
                  Play Again
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Bottom HUD Footer */}
      <footer className="relative z-10 flex items-center justify-between w-full max-w-5xl text-[11px] uppercase tracking-[0.2em] text-white/45">
        <span>SYRAXX / 2048</span>
        <span className="text-[#D4AF37]/85">ARROW KEYS, WASD OR SWIPE</span>
      </footer>
    </main>
  )
}

export default Game2048