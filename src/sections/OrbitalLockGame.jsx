import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react'
import CustomCursor from '../components/CustomCursor'

const CROSS_PATH = `
  M106 0
  C101.58 0 98 3.58 98 8
  V68
  C98 84.57 84.57 98 68 98
  H8
  C3.58 98 0 101.58 0 106
  V134
  C0 138.42 3.58 142 8 142
  H68
  C84.57 142 98 155.43 98 172
  V232
  C98 236.42 101.58 240 106 240
  H134
  C138.42 240 142 236.42 142 232
  V172
  C142 155.43 155.43 142 172 142
  H232
  C236.42 142 240 138.42 240 134
  V106
  C240 101.58 236.42 98 232 98
  H172
  C155.43 98 142 84.57 142 68
  V8
  C142 3.58 138.42 0 134 0
  Z
`

const BEST_SCORE_KEY = 'syraxx-orbital-best'

const normalizeAngle = (deg) => ((deg % 360) + 360) % 360

const angleDiff = (a, b) => {
  const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b))
  return diff > 180 ? 360 - diff : diff
}

const polarToCartesian = (cx, cy, r, angleInDegrees) => {
  const rad = ((angleInDegrees - 90) * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  }
}

const describeArc = (cx, cy, r, startAngle, endAngle) => {
  const start = polarToCartesian(cx, cy, r, endAngle)
  const end = polarToCartesian(cx, cy, r, startAngle)
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1'
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`
}

const OrbitalLockGame = () => {
  const [status, setStatus] = useState('idle') // 'idle' | 'playing' | 'gameover'
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [bestScore, setBestScore] = useState(() => {
    if (typeof window === 'undefined') return 0
    return Number(window.localStorage.getItem(BEST_SCORE_KEY)) || 0
  })
  const [feedback, setFeedback] = useState('')
  const [soundEnabled, setSoundEnabled] = useState(true)

  // Live animation refs (updated at 60fps without React re-renders)
  const cursorAngleRef = useRef(0)
  const directionRef = useRef(1)
  const speedRef = useRef(125) // deg/sec
  const targetCenterRef = useRef(45)
  const targetSpanRef = useRef(44) // total degrees width
  const lastFrameRef = useRef(null)
  const rafRef = useRef(null)
  const audioCtxRef = useRef(null)

  // DOM refs for direct GPU updates
  const pointerGroupRef = useRef(null)
  const targetArcRef = useRef(null)
  const pulseRingRef = useRef(null)

  const playTone = useCallback(
    (type) => {
      if (!soundEnabled) return
      const AudioContextClass = window.AudioContext || window.webkitAudioContext
      if (!AudioContextClass) return

      try {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioContextClass()
        }
        const ctx = audioCtxRef.current
        if (ctx.state === 'suspended') ctx.resume().catch(() => {})

        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        const now = ctx.currentTime

        if (type === 'perfect') {
          osc.type = 'sine'
          osc.frequency.setValueAtTime(587.33, now) // D5
          osc.frequency.exponentialRampToValueAtTime(880, now + 0.12) // A5
          gain.gain.setValueAtTime(0.08, now)
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14)
        } else if (type === 'hit') {
          osc.type = 'triangle'
          osc.frequency.setValueAtTime(440, now)
          osc.frequency.exponentialRampToValueAtTime(554.37, now + 0.09)
          gain.gain.setValueAtTime(0.06, now)
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11)
        } else {
          osc.type = 'sawtooth'
          osc.frequency.setValueAtTime(190, now)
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

  const syncTargetArc = useCallback(() => {
    if (!targetArcRef.current) return
    const halfSpan = targetSpanRef.current / 2
    const start = targetCenterRef.current - halfSpan
    const end = targetCenterRef.current + halfSpan
    targetArcRef.current.setAttribute('d', describeArc(150, 150, 114, start, end))
  }, [])

  const spawnNextTarget = useCallback((nextScore) => {
    // Pick a new angle at least 75 degrees away from current pointer
    const offset = 85 + Math.random() * 190
    targetCenterRef.current = normalizeAngle(
      cursorAngleRef.current + directionRef.current * offset
    )
    // Gradually narrow target window and increase speed
    targetSpanRef.current = Math.max(20, 44 - nextScore * 0.65)
    speedRef.current = Math.min(310, 125 + nextScore * 4.5)
    syncTargetArc()
  }, [syncTargetArc])

  const startGame = useCallback(() => {
    cursorAngleRef.current = 0
    directionRef.current = 1
    speedRef.current = 125
    targetCenterRef.current = 90
    targetSpanRef.current = 44
    lastFrameRef.current = performance.now()

    setScore(0)
    setStreak(0)
    setFeedback('')
    setStatus('playing')
    syncTargetArc()
  }, [syncTargetArc])

  const triggerPulse = useCallback((isPerfect) => {
    const ring = pulseRingRef.current
    if (!ring) return
    ring.style.stroke = isPerfect ? '#F5D061' : '#FFFFFF'
    ring.style.opacity = '0.85'
    ring.style.transform = 'scale(1.12)'
    setTimeout(() => {
      if (!ring) return
      ring.style.opacity = '0'
      ring.style.transform = 'scale(1)'
    }, 180)
  }, [])

  const handleAction = useCallback(() => {
    if (status === 'idle' || status === 'gameover') {
      startGame()
      return
    }

    const diff = angleDiff(cursorAngleRef.current, targetCenterRef.current)
    const halfSpan = targetSpanRef.current / 2

    if (diff <= halfSpan) {
      const isPerfect = diff <= halfSpan * 0.35
      const pointsEarned = isPerfect ? 2 : 1
      const nextScore = score + pointsEarned

      directionRef.current *= -1
      setScore(nextScore)
      setStreak((prev) => prev + 1)
      setFeedback(isPerfect ? 'PERFECT +2' : 'LOCKED +1')
      playTone(isPerfect ? 'perfect' : 'hit')
      triggerPulse(isPerfect)

      if (nextScore > bestScore) {
        setBestScore(nextScore)
        window.localStorage.setItem(BEST_SCORE_KEY, String(nextScore))
      }

      spawnNextTarget(nextScore)
    } else {
      playTone('miss')
      setFeedback('SIGNAL LOST')
      setStatus('gameover')
    }
  }, [status, score, bestScore, startGame, playTone, triggerPulse, spawnNextTarget])

  // Animation loop while playing
  useEffect(() => {
    if (status !== 'playing') {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      return undefined
    }

    lastFrameRef.current = performance.now()

    const tick = (now) => {
      const dt = (now - (lastFrameRef.current || now)) / 1000
      lastFrameRef.current = now

      cursorAngleRef.current = normalizeAngle(
        cursorAngleRef.current + directionRef.current * speedRef.current * dt
      )

      if (pointerGroupRef.current) {
        pointerGroupRef.current.setAttribute(
          'transform',
          `rotate(${cursorAngleRef.current.toFixed(2)} 150 150)`
        )
      }

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [status])

  // Initial arc draw + Spacebar shortcut
  useEffect(() => {
    syncTargetArc()
  }, [syncTargetArc])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'Space') {
        e.preventDefault()
        handleAction()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleAction])

  return (
    <main className="relative flex flex-col items-center justify-between w-full min-h-screen px-6 py-8 overflow-hidden bg-black text-white select-none">
      <CustomCursor />

      {/* Golden Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] sm:w-[520px] sm:h-[520px] rounded-full blur-[140px] opacity-20"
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

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-[#F5D061]">
            <Trophy size={14} />
            <span className="tabular-nums">Best / {bestScore}</span>
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="p-2 rounded-full border border-white/15 bg-white/[0.04] text-white/70 hover:border-[#D4AF37]/60 hover:text-[#F5D061] transition-colors"
          >
            {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>
        </div>
      </header>

      {/* Center Interactive Game Stage */}
      <section className="relative z-10 flex flex-col items-center text-center my-auto">
        <div className="mb-2 flex items-center gap-3 text-[11px] uppercase tracking-[0.28em] text-[#D4AF37]">
          <span>+</span>
          <span className="text-white/75">Orbital Lock</span>
          <span>+</span>
        </div>

        {/* Live Score Display */}
        <div
          className="font-black leading-none tracking-[-0.05em] tabular-nums mb-2"
          style={{
            fontSize: 'clamp(3.5rem, 10vw, 5.5rem)',
            background:
              'linear-gradient(180deg, #FFFFFF 20%, #F5D061 70%, #B8860B 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          {score}
        </div>

        {/* Status / Streak Pill */}
        <div className="h-6 mb-4 flex items-center justify-center">
          {feedback ? (
            <span
              className={`text-[11px] font-semibold uppercase tracking-[0.24em] ${
                status === 'gameover' ? 'text-red-400' : 'text-[#F5D061]'
              }`}
            >
              {feedback}
            </span>
          ) : (
            <span className="text-[11px] uppercase tracking-[0.22em] text-white/40">
              {streak > 0 ? `Streak ×${streak}` : 'Tap ring or press Space'}
            </span>
          )}
        </div>

        {/* Interactive Orbital SVG Dial */}
        <button
          type="button"
          onClick={handleAction}
          aria-label="Lock orbital signal"
          className="group relative w-[270px] h-[270px] sm:w-[320px] sm:h-[320px] rounded-full flex items-center justify-center cursor-pointer focus:outline-none active:scale-[0.98] transition-transform"
        >
          <svg viewBox="0 0 300 300" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id="goldArcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="50%" stopColor="#F5D061" />
                <stop offset="100%" stopColor="#D4AF37" />
              </linearGradient>
            </defs>

            {/* Outer hairline boundary */}
            <circle
              cx="150"
              cy="150"
              r="134"
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="1"
              strokeDasharray="4 6"
            />

            {/* Main orbit track */}
            <circle
              cx="150"
              cy="150"
              r="114"
              fill="rgba(255,255,255,0.015)"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="10"
            />

            {/* Hit feedback pulse ring */}
            <circle
              ref={pulseRingRef}
              cx="150"
              cy="150"
              r="114"
              fill="none"
              stroke="#F5D061"
              strokeWidth="2"
              style={{
                opacity: 0,
                transformOrigin: '150px 150px',
                transition: 'transform 180ms ease-out, opacity 180ms ease-out',
              }}
            />

            {/* Golden Target Zone Arc */}
            <path
              ref={targetArcRef}
              fill="none"
              stroke="url(#goldArcGrad)"
              strokeWidth="12"
              strokeLinecap="round"
            />

            {/* Orbiting White-Gold Needle */}
            <g ref={pointerGroupRef}>
              <line
                x1="150"
                y1="26"
                x2="150"
                y2="48"
                stroke="#FFFFFF"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <circle
                cx="150"
                cy="36"
                r="6"
                fill="#F5D061"
                stroke="#000000"
                strokeWidth="2"
              />
            </g>

            {/* Center Brand Cross */}
            <g transform="translate(124, 124) scale(0.216)">
              <path
                d={CROSS_PATH}
                fill={
                  status === 'gameover'
                    ? 'rgba(248, 113, 113, 0.25)'
                    : 'rgba(212, 175, 55, 0.16)'
                }
                stroke={status === 'gameover' ? '#F87171' : '#D4AF37'}
                strokeWidth="8"
              />
            </g>
          </svg>

          {/* Center Prompt Overlay when Idle or Game Over */}
          {status !== 'playing' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-full bg-black/65 backdrop-blur-[2px]">
              <span className="px-5 py-2 rounded-full border border-[#D4AF37]/60 bg-black/90 text-xs font-semibold uppercase tracking-[0.22em] text-[#F5D061] group-hover:bg-[#F5D061] group-hover:text-black transition-colors inline-flex items-center gap-2">
                {status === 'gameover' ? (
                  <>
                    <RotateCcw size={13} />
                    Retry
                  </>
                ) : (
                  'Start'
                )}
              </span>
            </div>
          )}
        </button>
      </section>

      {/* Bottom HUD Footer */}
      <footer className="relative z-10 flex items-center justify-between w-full max-w-5xl text-[11px] uppercase tracking-[0.2em] text-white/45">
        <span>SYRAXX / ARCADE</span>
        <span className="text-[#D4AF37]/85">CLICK OR SPACE TO LOCK</span>
      </footer>
    </main>
  )
}

export default OrbitalLockGame