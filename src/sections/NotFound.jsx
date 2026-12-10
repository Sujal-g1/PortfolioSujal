import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import CustomCursor from '../components/CustomCursor'
import { motion, AnimatePresence } from 'framer-motion'

const LOADER_DURATION = 1800 // ms for cross fill + counter on 404 entry
const NAME_DURATION = 1700 // matches wipe-up timing from Loader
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

const PUNCHLINES = [
  'Wrong orbit. Still gold.',
  'Nothing here—except sharp taste.',
  '404: Page went off-grid.',
  'Lost in the build. Built to return.',
]

const NotFound = () => {
  // Loader state
  const [fill, setFill] = useState(false)
  const [exit, setExit] = useState(false)
  const [loaderDone, setLoaderDone] = useState(false)
  const [percent, setPercent] = useState(0)
  const counterRafRef = useRef(null)

  // SYRAXX wipe-up state
  const [wipeUp, setWipeUp] = useState(false)

  // 404 interactive state
  const [mouse, setMouse] = useState({ x: 0, y: 0 })
  const [wavePhase, setWavePhase] = useState(0)
  const [lineIndex, setLineIndex] = useState(0)
  const waveRafRef = useRef(null)

  // Trigger SYRAXX wipe-up right after mount
  useEffect(() => {
    const wipeTimer = requestAnimationFrame(() => {
      setWipeUp(true)
    })
    return () => cancelAnimationFrame(wipeTimer)
  }, [])

  // Run cross + counter loader animation on mount
  useEffect(() => {
    const startTimer = setTimeout(() => {
      setFill(true)
      const startedAt = performance.now()

      const tick = (now) => {
        const elapsed = now - startedAt
        const t = Math.min(elapsed / LOADER_DURATION, 1)
        const eased = 1 - Math.pow(1 - t, 3)

        setPercent(Math.floor(eased * 100))

        if (t < 1) {
          counterRafRef.current = requestAnimationFrame(tick)
        } else {
          setPercent(100)
        }
      }

      counterRafRef.current = requestAnimationFrame(tick)
    }, 200)

    const exitTimer = setTimeout(() => setExit(true), 2250)
    const doneTimer = setTimeout(() => setLoaderDone(true), 2950)

    return () => {
      clearTimeout(startTimer)
      clearTimeout(exitTimer)
      clearTimeout(doneTimer)
      if (counterRafRef.current) cancelAnimationFrame(counterRafRef.current)
    }
  }, [])

  // Pointer parallax for 404 stage
  useEffect(() => {
    const handleMove = (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2
      const y = (e.clientY / window.innerHeight - 0.5) * 2
      setMouse({ x, y })
    }
    window.addEventListener('pointermove', handleMove, { passive: true })
    return () => window.removeEventListener('pointermove', handleMove)
  }, [])

  // Continuous golden wave motion
  useEffect(() => {
    const start = performance.now()
    const tick = (now) => {
      setWavePhase(((now - start) / 1000) * 1.45)
      waveRafRef.current = requestAnimationFrame(tick)
    }
    waveRafRef.current = requestAnimationFrame(tick)
    return () => {
      if (waveRafRef.current) cancelAnimationFrame(waveRafRef.current)
    }
  }, [])

  // Auto-cycle punchy lines
  useEffect(() => {
    const interval = setInterval(() => {
      setLineIndex((prev) => (prev + 1) % PUNCHLINES.length)
    }, 4500)
    return () => clearInterval(interval)
  }, [])

  const cycleLine = () => {
    setLineIndex((prev) => (prev + 1) % PUNCHLINES.length)
  }

  const buildWavePath = (amp, freq, speedOffset, yBase) => {
    const points = []
    const steps = 24
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const x = t * 1440
      const y =
        yBase +
        Math.sin(t * Math.PI * 2 * freq + wavePhase + speedOffset) * amp
      points.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
    }
    return `${points.join(' ')} L 1440 400 L 0 400 Z`
  }

  return (
    <main className="relative flex flex-col items-center justify-between w-full min-h-screen px-6 py-10 overflow-hidden bg-black text-white select-none">
      <CustomCursor />

      {/* 404 Entry Loader Overlay (Black + White + Gold) */}
      {!loaderDone && (
        <div
          className={`
            fixed inset-0 z-50 bg-black flex items-center justify-center overflow-hidden
            transition-opacity duration-700
            ${exit ? 'opacity-0 pointer-events-none' : 'opacity-100'}
          `}
        >
          {/* Ghosted SYRAXX Watermark */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden px-2">
            <div
              transition-style="in:wipe:up"
              className="font-black uppercase whitespace-nowrap text-center"
              style={{
                fontSize: 'clamp(4.25rem, 23vw, 26.25rem)',
                lineHeight: 0.8,
                letterSpacing: '-0.06em',
                color: '#FFFFFF',
                opacity: 0.06,
                clipPath: wipeUp ? 'inset(0% 0% 0% 0%)' : 'inset(100% 0% 0% 0%)',
                transition: `clip-path ${NAME_DURATION}ms cubic-bezier(0.76, 0, 0.24, 1)`,
              }}
            >
              SYRAXX
            </div>
          </div>

          {/* Animated Cross + Gold Meter */}
          <div
            className={`
              relative z-10 transition-transform duration-900 ease-[cubic-bezier(0.76,0,0.24,1)]
              ${exit ? 'scale-[5]' : 'scale-100'}
            `}
            style={{
              width: 'clamp(210px, 25vw, 360px)',
              height: 'clamp(210px, 25vw, 360px)',
            }}
          >
            {/* Empty Cross Outline */}
            <svg viewBox="0 0 240 240" className="absolute inset-0 w-full h-full">
              <g opacity="0.18">
                <path
                  d={CROSS_PATH}
                  fill="none"
                  stroke="#D4AF37"
                  strokeWidth="2"
                />
              </g>
            </svg>

            {/* White-to-Gold Filled Cross */}
            <div
              className="absolute inset-0"
              style={{
                clipPath: fill ? 'inset(0% 0 0 0)' : 'inset(100% 0 0 0)',
                transition: `clip-path ${LOADER_DURATION}ms cubic-bezier(0.76, 0, 0.24, 1)`,
              }}
            >
              <svg viewBox="0 0 240 240" className="w-full h-full">
                <defs>
                  <linearGradient id="goldCrossGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="55%" stopColor="#F5D061" />
                    <stop offset="100%" stopColor="#D4AF37" />
                  </linearGradient>
                </defs>
                <path d={CROSS_PATH} fill="url(#goldCrossGrad)" />
              </svg>
            </div>

            {/* Golden Progress Ring */}
            <div
              className="absolute flex items-center justify-center rounded-full"
              style={{
                width: 'clamp(44px, 15%, 68px)',
                height: 'clamp(44px, 15%, 68px)',
                right: '-6%',
                bottom: '16%',
                border: '1.5px solid rgba(212, 175, 55, 0.35)',
              }}
            >
              <div
                className="w-full h-full rounded-full"
                style={{
                  background: 'radial-gradient(circle, #F5D061 0%, #D4AF37 75%)',
                  opacity: percent / 100,
                  transition: 'opacity 150ms linear',
                }}
              />
            </div>

            {/* Build + Counter */}
            <div
              className="absolute flex items-center gap-3"
              style={{ left: '6%', bottom: '-16%' }}
            >
              <span
                className="uppercase"
                style={{
                  color: 'rgba(212, 175, 55, 0.75)',
                  fontSize: 'clamp(11px, 1vw, 13px)',
                  letterSpacing: '0.16em',
                }}
              >
                404 / Build
              </span>
              <span
                className="text-white font-medium tabular-nums"
                style={{ fontSize: 'clamp(11px, 1vw, 13px)' }}
              >
                {percent}%
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Golden Ambient Glow */}
      <div
        className="pointer-events-none absolute w-[340px] h-[340px] sm:w-[500px] sm:h-[500px] rounded-full blur-[135px] opacity-20 transition-transform duration-500 ease-out"
        style={{
          background: 'radial-gradient(circle, #D4AF37 0%, #F5D061 50%, transparent 75%)',
          transform: `translate(${mouse.x * 45}px, ${mouse.y * 35}px)`,
        }}
      />

      {/* Giant Ghosted Watermark with Wipe-Up + Parallax */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden transition-transform duration-300 ease-out"
        style={{
          zIndex: 0,
          transform: `translate(${mouse.x * -24}px, ${mouse.y * -18}px)`,
        }}
      >
        <div
          transition-style="in:wipe:up"
          className="font-black uppercase whitespace-nowrap text-center"
          style={{
            fontSize: 'clamp(5rem, 25vw, 27rem)',
            lineHeight: 0.8,
            letterSpacing: '-0.06em',
            color: '#FFFFFF',
            opacity: 0.055,
            clipPath: wipeUp ? 'inset(0% 0% 0% 0%)' : 'inset(100% 0% 0% 0%)',
            transition: `clip-path ${NAME_DURATION}ms cubic-bezier(0.76, 0, 0.24, 1)`,
          }}
        >
          SYRAXX
        </div>
      </div>

      {/* Top HUD Bar */}
      <header className="relative z-10 flex items-center justify-between w-full max-w-6xl text-xs uppercase tracking-[0.2em] text-white/60">
        <div className="flex items-center gap-2.5">
          <span
            className="inline-block w-2 h-2 rounded-full"
            style={{ background: 'linear-gradient(135deg, #F5D061, #D4AF37)' }}
          />
          <span className="text-[#F5D061]">Signal Lost</span>
        </div>
        <span className="tabular-nums text-white/75">ERR / 404</span>
      </header>

      {/* Center Editorial Stack */}
      <section
        className="relative z-10 flex flex-col items-center text-center my-auto transition-transform duration-300 ease-out"
        style={{
          transform: `translate(${mouse.x * 14}px, ${mouse.y * 10}px)`,
        }}
      >
        <div
          className="mb-4 flex items-center gap-3 text-xs uppercase tracking-[0.28em]"
          style={{ color: '#D4AF37' }}
        >
          <span>+</span>
          <span className="text-white/75">Route Uncharted</span>
          <span>+</span>
        </div>

        <h1
          className="font-black leading-none tracking-[-0.06em] tabular-nums"
          style={{
            fontSize: 'clamp(6.5rem, 20vw, 15rem)',
            background: 'linear-gradient(180deg, #FFFFFF 15%, #F5D061 65%, #B8860B 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          404
        </h1>

        {/* Punchy Line (Click to cycle) */}

<button
  type="button"
  onClick={cycleLine}
  title="Click for another line"
  className="group relative mt-4 h-9 flex items-center justify-center overflow-hidden cursor-pointer focus:outline-none"
>
  <AnimatePresence mode="wait" initial={false}>
    <motion.span
      key={lineIndex}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="block text-base sm:text-xl font-medium tracking-tight text-white group-hover:text-[#F5D061] transition-colors will-change-transform"
    >
      {PUNCHLINES[lineIndex]}
    </motion.span>
  </AnimatePresence>
</button>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
  {/* Primary White Wipe-Up CTA */}
  <Link
    to="/"
    className="
      group relative isolate overflow-hidden
      inline-flex items-center gap-3
      px-7 py-3 rounded-full
      border border-white/40
      text-xs font-semibold uppercase tracking-[0.22em] text-white
      transition-all duration-300
      hover:scale-[1.03] active:scale-[0.98]
      hover:text-black hover:border-white
      before:absolute before:inset-0 before:-z-10
      before:bg-white before:translate-y-full
      before:transition-transform before:duration-500
      before:ease-[cubic-bezier(0.22,1,0.36,1)]
      hover:before:translate-y-0
    "
  >
    <span>Back to Base</span>
    <span
      aria-hidden="true"
      className="transition-transform duration-300 group-hover:translate-x-1"
    >
      -&gt;
    </span>
  </Link>
</div>

 <div className='mt-8 flex flex-wrap items-center justify-center gap-4'>

   {/* orbital lock*/}
  <Link
    to="/orbital"
    className="
      group relative isolate overflow-hidden
      inline-flex items-center gap-3
      px-7 py-3 rounded-full
      border border-[#D4AF37]/60 bg-[#D4AF37]/10
      text-xs font-semibold uppercase tracking-[0.22em] text-[#F5D061]
      transition-all duration-300
      hover:scale-[1.03] active:scale-[0.98]
      hover:text-black hover:border-[#F5D061]
      before:absolute before:inset-0 before:-z-10
      before:bg-gradient-to-r before:from-[#F5D061] before:to-[#D4AF37]
      before:translate-y-full
      before:transition-transform before:duration-500
      before:ease-[cubic-bezier(0.22,1,0.36,1)]
      hover:before:translate-y-0
    "
  >
    <span>Play Orbital Lock</span>
    <span
      aria-hidden="true"
      className="transition-transform duration-300 group-hover:translate-x-1"
    >
      -&gt;
    </span>
  </Link>

   {/* 2048*/}
  <Link
    to="/game2048"
    className="
      group relative isolate overflow-hidden
      inline-flex items-center gap-3
      px-7 py-3 rounded-full
      border border-[#D4AF37]/60 bg-[#D4AF37]/10
      text-xs font-semibold uppercase tracking-[0.22em] text-[#F5D061]
      transition-all duration-300
      hover:scale-[1.03] active:scale-[0.98]
      hover:text-black hover:border-[#F5D061]
      before:absolute before:inset-0 before:-z-10
      before:bg-gradient-to-r before:from-[#F5D061] before:to-[#D4AF37]
      before:translate-y-full
      before:transition-transform before:duration-500
      before:ease-[cubic-bezier(0.22,1,0.36,1)]
      hover:before:translate-y-0
    "
  >
    <span>Play 2048</span>
    <span
      aria-hidden="true"
      className="transition-transform duration-300 group-hover:translate-x-1"
    >
      -&gt;
    </span>
  </Link>

   {/* gravity shift*/}
  <Link
    to="/gravity"
    className="
      group relative isolate overflow-hidden
      inline-flex items-center gap-3
      px-7 py-3 rounded-full
      border border-[#D4AF37]/60 bg-[#D4AF37]/10
      text-xs font-semibold uppercase tracking-[0.22em] text-[#F5D061]
      transition-all duration-300
      hover:scale-[1.03] active:scale-[0.98]
      hover:text-black hover:border-[#F5D061]
      before:absolute before:inset-0 before:-z-10
      before:bg-gradient-to-r before:from-[#F5D061] before:to-[#D4AF37]
      before:translate-y-full
      before:transition-transform before:duration-500
      before:ease-[cubic-bezier(0.22,1,0.36,1)]
      hover:before:translate-y-0
    "
  >
    <span>Play Gravity Shift</span>
    <span
      aria-hidden="true"
      className="transition-transform duration-300 group-hover:translate-x-1"
    >
      -&gt;
    </span>
  </Link>

  {/*  circuit router */}
  <Link
    to="/circuit"
    className="
      group relative isolate overflow-hidden
      inline-flex items-center gap-3
      px-7 py-3 rounded-full
      border border-[#D4AF37]/60 bg-[#D4AF37]/10
      text-xs font-semibold uppercase tracking-[0.22em] text-[#F5D061]
      transition-all duration-300
      hover:scale-[1.03] active:scale-[0.98]
      hover:text-black hover:border-[#F5D061]
      before:absolute before:inset-0 before:-z-10
      before:bg-gradient-to-r before:from-[#F5D061] before:to-[#D4AF37]
      before:translate-y-full
      before:transition-transform before:duration-500
      before:ease-[cubic-bezier(0.22,1,0.36,1)]
      hover:before:translate-y-0
    "
  >
    <span>Play Circuit Router</span>
    <span
      aria-hidden="true"
      className="transition-transform duration-300 group-hover:translate-x-1"
    >
      -&gt;
    </span>
  </Link>

 </div>
        
      </section>

      {/* Layered Animated Golden & White SVG Waves */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-44 sm:h-60 overflow-hidden"
        style={{ zIndex: 1 }}
      >
        <svg
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="w-full h-full"
        >
          <defs>
            <linearGradient id="goldWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.28" />
              <stop offset="50%" stopColor="#F5D061" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.08" />
            </linearGradient>
          </defs>

          {/* Back wave */}
          <path
            d={buildWavePath(26, 1.5, 1.2, 155)}
            fill="rgba(255, 255, 255, 0.04)"
          />

          {/* Mid gold wave */}
          <path
            d={buildWavePath(20, 2, 0, 185)}
            fill="url(#goldWaveGrad)"
          />

          {/* White wave crest stroke */}
          <path
            d={buildWavePath(20, 2, 0, 185).split(' L 1440')[0]}
            fill="none"
            strokeOpacity="0.7"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
        </svg>
      </div>

      {/* Bottom HUD Footer */}
      <footer className="relative z-10 flex items-center justify-between w-full max-w-6xl text-[11px] uppercase tracking-[0.2em] text-white/45">
        <span>SYRAXX / ARCHIVE</span>
        <span className="text-[#D4AF37]/85">0% FOUND • 100% RECOVERABLE</span>
      </footer>
    </main>
  )
}

export default NotFound