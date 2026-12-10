import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Cpu,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react'
import CustomCursor from './CustomCursor'

const SIZE = 5
// Bitmask directions: 1 = Up, 2 = Right, 4 = Down, 8 = Left
const DIR_UP = 1
const DIR_RIGHT = 2
const DIR_DOWN = 4
const DIR_LEFT = 8

const OPPOSITE = {
  [DIR_UP]: DIR_DOWN,
  [DIR_RIGHT]: DIR_LEFT,
  [DIR_DOWN]: DIR_UP,
  [DIR_LEFT]: DIR_RIGHT,
}

const DELTAS = [
  { dir: DIR_UP, dr: -1, dc: 0 },
  { dir: DIR_RIGHT, dr: 0, dc: 1 },
  { dir: DIR_DOWN, dr: 1, dc: 0 },
  { dir: DIR_LEFT, dr: 0, dc: -1 },
]

const rotateMaskClockwise = (mask) => {
  let next = 0
  if (mask & DIR_UP) next |= DIR_RIGHT
  if (mask & DIR_RIGHT) next |= DIR_DOWN
  if (mask & DIR_DOWN) next |= DIR_LEFT
  if (mask & DIR_LEFT) next |= DIR_UP
  return next
}

// Generate a guaranteed solvable 5x5 circuit board via randomized DFS path + decoy traces
const generateBoard = (level) => {
  const masks = Array.from({ length: SIZE }, () => Array(SIZE).fill(0))
  const visited = Array.from({ length: SIZE }, () => Array(SIZE).fill(false))

  const dfs = (r, c) => {
    visited[r][c] = true
    if (r === SIZE - 1 && c === SIZE - 1) return true

    const shuffled = [...DELTAS].sort(() => Math.random() - 0.5)
    for (const { dir, dr, dc } of shuffled) {
      const nr = r + dr
      const nc = c + dc
      if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE || visited[nr][nc]) {
        continue
      }
      masks[r][c] |= dir
      masks[nr][nc] |= OPPOSITE[dir]
      if (dfs(nr, nc)) return true
      // Backtrack dead-end branch
      masks[r][c] &= ~dir
      masks[nr][nc] &= ~OPPOSITE[dir]
    }
    return false
  }

  dfs(0, 0)

  // Add decoy branches on non-path cells
  const shapes = [
    DIR_UP | DIR_DOWN, // straight
    DIR_UP | DIR_RIGHT, // corner
    DIR_UP | DIR_RIGHT | DIR_DOWN, // T-junction
  ]

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (masks[r][c] === 0) {
        masks[r][c] = shapes[Math.floor(Math.random() * shapes.length)]
      } else if (
        level > 1 &&
        !(r === 0 && c === 0) &&
        !(r === SIZE - 1 && c === SIZE - 1) &&
        Math.random() < 0.25 &&
        (masks[r][c] === (DIR_UP | DIR_DOWN) ||
          masks[r][c] === (DIR_LEFT | DIR_RIGHT))
      ) {
        // Occasionally upgrade a straight trace into a T-junction for extra complexity
        masks[r][c] |= DIR_RIGHT
      }
    }
  }

  // Scramble tile rotations (1 to 3 clockwise turns)
  return masks.map((row, r) =>
    row.map((mask, c) => {
      const turns = 1 + Math.floor(Math.random() * 3)
      let scrambled = mask
      for (let t = 0; t < turns; t++) {
        scrambled = rotateMaskClockwise(scrambled)
      }
      return {
        r,
        c,
        mask: scrambled,
        visualRotation: 0,
      }
    })
  )
}

// BFS from [0,0] to find all energized cells and check if [4,4] is powered
const evaluateCircuit = (board) => {
  const powered = new Set(['0,0'])
  const queue = [[0, 0]]

  while (queue.length > 0) {
    const [r, c] = queue.shift()
    const currentMask = board[r][c].mask

    for (const { dir, dr, dc } of DELTAS) {
      if (!(currentMask & dir)) continue
      const nr = r + dr
      const nc = c + dc
      if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE) continue

      const neighborMask = board[nr][nc].mask
      if (neighborMask & OPPOSITE[dir]) {
        const key = `${nr},${nc}`
        if (!powered.has(key)) {
          powered.add(key)
          queue.push([nr, nc])
        }
      }
    }
  }

  return {
    powered,
    solved: powered.has(`${SIZE - 1},${SIZE - 1}`),
  }
}

const TraceSvg = ({ mask, isPowered, isSource, isTarget }) => {
  const strokeColor = isPowered ? '#F5D061' : 'rgba(255, 255, 255, 0.24)'

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
      {mask & DIR_UP && (
        <line
          x1="50"
          y1="50"
          x2="50"
          y2="0"
          stroke={strokeColor}
          strokeWidth="10"
          strokeLinecap="round"
        />
      )}
      {mask & DIR_RIGHT && (
        <line
          x1="50"
          y1="50"
          x2="100"
          y2="50"
          stroke={strokeColor}
          strokeWidth="10"
          strokeLinecap="round"
        />
      )}
      {mask & DIR_DOWN && (
        <line
          x1="50"
          y1="50"
          x2="50"
          y2="100"
          stroke={strokeColor}
          strokeWidth="10"
          strokeLinecap="round"
        />
      )}
      {mask & DIR_LEFT && (
        <line
          x1="50"
          y1="50"
          x2="0"
          y2="50"
          stroke={strokeColor}
          strokeWidth="10"
          strokeLinecap="round"
        />
      )}

      {/* Center Solder Node */}
      <circle
        cx="50"
        cy="50"
        r={isSource || isTarget ? '16' : '10'}
        fill={isPowered ? '#F5D061' : '#161616'}
        stroke={isPowered ? '#FFFFFF' : 'rgba(255,255,255,0.35)'}
        strokeWidth="3"
      />
    </svg>
  )
}

const CircuitRouterGame = () => {
  const [level, setLevel] = useState(1)
  const [moves, setMoves] = useState(0)
  const [board, setBoard] = useState(() => generateBoard(1))
  const [soundEnabled, setSoundEnabled] = useState(true)

  const audioCtxRef = useRef(null)

  const { powered, solved } = useMemo(() => evaluateCircuit(board), [board])

  const playTone = useCallback(
    (type) => {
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

        if (type === 'rotate') {
          osc.type = 'triangle'
          osc.frequency.setValueAtTime(340, now)
          osc.frequency.exponentialRampToValueAtTime(480, now + 0.05)
          gain.gain.setValueAtTime(0.045, now)
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06)
        } else {
          osc.type = 'sine'
          osc.frequency.setValueAtTime(523.25, now) // C5
          osc.frequency.setValueAtTime(659.25, now + 0.08) // E5
          osc.frequency.setValueAtTime(783.99, now + 0.16) // G5
          gain.gain.setValueAtTime(0.075, now)
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34)
        }

        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.35)
      } catch {
        // Ignore audio errors
      }
    },
    [soundEnabled]
  )

  useEffect(() => {
    if (solved) playTone('solved')
  }, [solved, playTone])

  const handleTileClick = (r, c) => {
    if (solved) return
    playTone('rotate')
    setMoves((prev) => prev + 1)
    setBoard((prev) =>
      prev.map((row, rIdx) =>
        row.map((cell, cIdx) => {
          if (rIdx !== r || cIdx !== c) return cell
          return {
            ...cell,
            mask: rotateMaskClockwise(cell.mask),
            visualRotation: cell.visualRotation + 90,
          }
        })
      )
    )
  }

  const startNextLevel = () => {
    const next = level + 1
    setLevel(next)
    setMoves(0)
    setBoard(generateBoard(next))
  }

  const resetCurrentLevel = () => {
    setMoves(0)
    setBoard(generateBoard(level))
  }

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
            onClick={resetCurrentLevel}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/15 bg-white/[0.04] text-[11px] text-white/75 hover:border-[#D4AF37]/60 hover:text-[#F5D061] transition-colors cursor-pointer"
          >
            <RotateCcw size={13} />
            <span>New Grid</span>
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

      {/* Center Circuit Board */}
      <section className="relative z-10 flex flex-col items-center w-full max-w-[440px] my-auto py-4">
        {/* Header & Telemetry Strip */}
        <div className="w-full flex items-end justify-between mb-5 px-1">
          <div>
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.28em] text-[#D4AF37] mb-1">
              <span>+</span>
              <span>Node Router</span>
            </div>
            <h1
              className="text-3xl sm:text-4xl font-black leading-none tracking-[-0.04em] uppercase"
              style={{
                background:
                  'linear-gradient(180deg, #FFFFFF 20%, #F5D061 70%, #B8860B 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Circuit
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="px-3.5 py-2 rounded-xl border border-white/10 bg-[#0D0D0D] text-right min-w-[74px]">
              <p className="text-[9px] uppercase tracking-[0.18em] text-white/40">
                Moves
              </p>
              <p className="text-base font-bold tabular-nums text-white mt-0.5">
                {moves}
              </p>
            </div>

            <div className="px-3.5 py-2 rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/[0.08] text-right min-w-[74px]">
              <p className="text-[9px] uppercase tracking-[0.18em] text-[#F5D061]/80 flex items-center justify-end gap-1">
                <Cpu size={10} />
                Node
              </p>
              <p className="text-base font-bold tabular-nums text-[#F5D061] mt-0.5">
                0{level}
              </p>
            </div>
          </div>
        </div>

        {/* 5x5 Conductive Matrix */}
        <div className="relative w-full p-3 sm:p-4 rounded-2xl border border-white/[0.12] bg-[#0B0B0B]/95 shadow-[0_24px_80px_rgba(0,0,0,0.9)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37]/75 to-transparent"
          />

          <div className="grid grid-cols-5 gap-2 sm:gap-2.5">
            {board.map((row, rIdx) =>
              row.map((cell, cIdx) => {
                const key = `${rIdx},${cIdx}`
                const isPowered = powered.has(key)
                const isSource = rIdx === 0 && cIdx === 0
                const isTarget = rIdx === SIZE - 1 && cIdx === SIZE - 1

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleTileClick(rIdx, cIdx)}
                    aria-label={`Rotate node ${rIdx + 1}-${cIdx + 1}`}
                    className={`relative aspect-square rounded-xl border p-2 transition-all duration-200 cursor-pointer focus:outline-none ${
                      isPowered
                        ? 'border-[#F5D061]/70 bg-[#D4AF37]/[0.12] shadow-[0_0_18px_rgba(245,208,97,0.22)]'
                        : 'border-white/10 bg-white/[0.025] hover:border-white/30'
                    }`}
                  >
                    {isSource && (
                      <span className="absolute top-1 left-1.5 text-[8px] font-bold uppercase tracking-wider text-[#F5D061] flex items-center gap-0.5">
                        <Zap size={8} />
                        IN
                      </span>
                    )}

                    {isTarget && (
                      <span
                        className={`absolute bottom-1 right-1.5 text-[8px] font-bold uppercase tracking-wider ${
                          solved ? 'text-[#F5D061]' : 'text-white/45'
                        }`}
                      >
                        OUT
                      </span>
                    )}

                    <TraceSvg
                      mask={cell.mask}
                      isPowered={isPowered}
                      isSource={isSource}
                      isTarget={isTarget}
                    />
                  </button>
                )
              })
            )}
          </div>

          {/* Solved Overlay */}
          {solved && (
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
                Circuit Live
              </h2>

              <p className="text-xs text-white/60 mt-1.5 mb-6">
                Node 0{level} energized in{' '}
                <span className="text-[#F5D061] font-semibold tabular-nums">
                  {moves} moves
                </span>
              </p>

              <button
                type="button"
                onClick={startNextLevel}
                className="px-7 py-2.5 rounded-full bg-gradient-to-r from-[#F5D061] to-[#C59B27] text-xs font-bold uppercase tracking-[0.2em] text-black hover:brightness-110 transition-all cursor-pointer"
              >
                Next Node -&gt;
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Bottom HUD Footer */}
      <footer className="relative z-10 flex items-center justify-between w-full max-w-5xl text-[11px] uppercase tracking-[0.2em] text-white/45">
        <span>SYRAXX / CIRCUIT</span>
        <span className="text-[#D4AF37]/85">ROUTE POWER FROM IN TO OUT</span>
      </footer>
    </main>
  )
}

export default CircuitRouterGame