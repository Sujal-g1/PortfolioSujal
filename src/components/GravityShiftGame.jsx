import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react'
import CustomCursor from './CustomCursor'

const BEST_SCORE_KEY = 'syraxx-gravity-best'
const PLAYER_SIZE = 24

const GravityShiftGame = () => {
  const [status, setStatus] = useState('idle') // 'idle' | 'playing' | 'gameover'
  const [score, setScore] = useState(0)
  const [bestScore, setBestScore] = useState(() => {
    if (typeof window === 'undefined') return 0
    return Number(window.localStorage.getItem(BEST_SCORE_KEY)) || 0
  })
  const [soundEnabled, setSoundEnabled] = useState(true)

  const containerRef = useRef(null)
  const canvasRef = useRef(null)
  const rafRef = useRef(null)
  const audioCtxRef = useRef(null)

  // Responsive logical canvas dimensions updated via ResizeObserver
  const dimsRef = useRef({
    width: 760,
    height: 360,
    railMargin: 32,
    playerX: 105,
    isMobile: false,
  })

  const stateRef = useRef({
    gravityDir: 1, // 1 = floor, -1 = ceiling
    playerY: 360 - 32 - PLAYER_SIZE,
    playerVy: 0,
    speed: 310,
    distanceScore: 0,
    bonusScore: 0,
    obstacles: [],
    shards: [],
    particles: [],
    spawnTimer: 0,
    lastTime: 0,
  })

  const playSound = useCallback(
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

        if (type === 'flip') {
          osc.type = 'triangle'
          osc.frequency.setValueAtTime(260, now)
          osc.frequency.exponentialRampToValueAtTime(520, now + 0.08)
          gain.gain.setValueAtTime(0.05, now)
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09)
        } else if (type === 'shard') {
          osc.type = 'sine'
          osc.frequency.setValueAtTime(660, now)
          osc.frequency.exponentialRampToValueAtTime(990, now + 0.1)
          gain.gain.setValueAtTime(0.065, now)
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12)
        } else {
          osc.type = 'sawtooth'
          osc.frequency.setValueAtTime(175, now)
          osc.frequency.exponentialRampToValueAtTime(60, now + 0.25)
          gain.gain.setValueAtTime(0.08, now)
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.27)
        }

        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.28)
      } catch {
        // Ignore audio errors
      }
    },
    [soundEnabled]
  )

  const spawnParticles = (x, y, color, count = 10) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = 50 + Math.random() * 160
      stateRef.current.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.45,
        maxLife: 0.45,
        color,
        size: 2 + Math.random() * 2.5,
      })
    }
  }

  const drawScene = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const { width, height, railMargin, playerX } = dimsRef.current
    const s = stateRef.current

    ctx.clearRect(0, 0, width, height)

    // Subtle background grid
    ctx.strokeStyle = 'rgba(255,255,255,0.035)'
    ctx.lineWidth = 1
    for (let x = 0; x < width; x += 38) {
      ctx.beginPath()
      ctx.moveTo(x, railMargin)
      ctx.lineTo(x, height - railMargin)
      ctx.stroke()
    }

    // Top & Bottom Metallic Rails
    ctx.strokeStyle = 'rgba(212,175,55,0.65)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, railMargin)
    ctx.lineTo(width, railMargin)
    ctx.moveTo(0, height - railMargin)
    ctx.lineTo(width, height - railMargin)
    ctx.stroke()

    // Shards (Golden Diamonds)
    for (const shard of s.shards) {
      ctx.save()
      ctx.translate(shard.x, shard.y)
      ctx.rotate(Math.PI / 4)
      ctx.fillStyle = '#F5D061'
      ctx.shadowColor = 'rgba(245,208,97,0.75)'
      ctx.shadowBlur = 12
      ctx.fillRect(-7, -7, 14, 14)
      ctx.restore()
    }

    // Obstacles (Monochrome Hazard Pillars)
    for (const obs of s.obstacles) {
      ctx.fillStyle = '#141414'
      ctx.strokeStyle = '#FFFFFF'
      ctx.lineWidth = 1.5
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h)
      ctx.strokeRect(obs.x, obs.y, obs.w, obs.h)

      // Gold hazard trim
      ctx.fillStyle = '#D4AF37'
      const trimY = obs.onCeiling ? obs.y + obs.h - 4 : obs.y
      ctx.fillRect(obs.x, trimY, obs.w, 4)
    }

    // Particles
    for (const p of s.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife)
      ctx.fillStyle = p.color
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size)
    }
    ctx.globalAlpha = 1

    // Player Core (Golden Square with Black Inner Cross)
    const py = s.playerY
    ctx.save()
    ctx.fillStyle = '#F5D061'
    ctx.shadowColor = 'rgba(245,208,97,0.65)'
    ctx.shadowBlur = 16
    ctx.fillRect(playerX, py, PLAYER_SIZE, PLAYER_SIZE)
    ctx.shadowBlur = 0

    ctx.strokeStyle = '#000000'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(playerX + PLAYER_SIZE / 2, py + 5)
    ctx.lineTo(playerX + PLAYER_SIZE / 2, py + PLAYER_SIZE - 5)
    ctx.moveTo(playerX + 5, py + PLAYER_SIZE / 2)
    ctx.lineTo(playerX + PLAYER_SIZE - 5, py + PLAYER_SIZE / 2)
    ctx.stroke()
    ctx.restore()
  }, [])

  // Keep canvas crisp & full-height on mobile and desktop
  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    const syncCanvasSize = () => {
      const rect = container.getBoundingClientRect()
      const logicalW = Math.max(280, Math.round(rect.width))
      const logicalH = Math.max(300, Math.round(rect.height))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const isMobile = logicalW < 520

      canvas.width = logicalW * dpr
      canvas.height = logicalH * dpr

      const ctx = canvas.getContext('2d')
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const prevDims = dimsRef.current
      const newRailMargin = isMobile ? 28 : 34
      dimsRef.current = {
        width: logicalW,
        height: logicalH,
        railMargin: newRailMargin,
        playerX: isMobile ? 64 : 110,
        isMobile,
      }

      // Snap player cleanly to active rail if idle or resized
      if (stateRef.current.gravityDir === 1) {
        const floorY = logicalH - newRailMargin - PLAYER_SIZE
        if (stateRef.current.playerY >= prevDims.height - prevDims.railMargin - PLAYER_SIZE - 4) {
          stateRef.current.playerY = floorY
        }
      } else {
        stateRef.current.playerY = Math.max(newRailMargin, stateRef.current.playerY)
      }

      drawScene()
    }

    syncCanvasSize()
    const observer = new ResizeObserver(syncCanvasSize)
    observer.observe(container)
    return () => observer.disconnect()
  }, [drawScene])

  const startGame = useCallback(() => {
    const { height, railMargin, isMobile } = dimsRef.current
    stateRef.current = {
      gravityDir: 1,
      playerY: height - railMargin - PLAYER_SIZE,
      playerVy: 0,
      speed: isMobile ? 245 : 315,
      distanceScore: 0,
      bonusScore: 0,
      obstacles: [],
      shards: [],
      particles: [],
      spawnTimer: 0.45,
      lastTime: performance.now(),
    }
    setScore(0)
    setStatus('playing')
  }, [])

  const flipGravity = useCallback(() => {
    if (status === 'idle' || status === 'gameover') {
      startGame()
      return
    }
    const s = stateRef.current
    s.gravityDir *= -1
    s.playerVy = s.gravityDir * 240
    playSound('flip')
    spawnParticles(
      dimsRef.current.playerX + PLAYER_SIZE / 2,
      s.playerY + PLAYER_SIZE / 2,
      '#FFFFFF',
      6
    )
  }, [status, startGame, playSound])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown') {
        e.preventDefault()
        flipGravity()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [flipGravity])

  useEffect(() => {
    if (status !== 'playing') {
      drawScene()
      return undefined
    }

    stateRef.current.lastTime = performance.now()

    const loop = (now) => {
      const s = stateRef.current
      const { width, height, railMargin, playerX, isMobile } = dimsRef.current
      const dt = Math.min(0.05, (now - s.lastTime) / 1000)
      s.lastTime = now

      const maxSpeed = isMobile ? 470 : 620
      const baseSpeed = isMobile ? 245 : 315
      s.speed = Math.min(maxSpeed, s.speed + dt * (isMobile ? 7.5 : 9))
      s.distanceScore += dt * 14

      // Player gravity physics scaled to arena height
      const playableH = height - railMargin * 2
      const gravityAccel = (playableH / 272) * 2650 * s.gravityDir
      s.playerVy += gravityAccel * dt
      s.playerY += s.playerVy * dt

      const minY = railMargin
      const maxY = height - railMargin - PLAYER_SIZE
      if (s.playerY <= minY) {
        s.playerY = minY
        s.playerVy = 0
      } else if (s.playerY >= maxY) {
        s.playerY = maxY
        s.playerVy = 0
      }

      // Spawn obstacles & golden shards proportional to arena height
      s.spawnTimer -= dt
      if (s.spawnTimer <= 0) {
        const onCeiling = Math.random() < 0.5
        const obsW = (isMobile ? 20 : 24) + Math.random() * 14
        const obsH = playableH * (0.21 + Math.random() * 0.16)
        const obsY = onCeiling ? railMargin : height - railMargin - obsH

        s.obstacles.push({
          x: width + 20,
          y: obsY,
          w: obsW,
          h: obsH,
          onCeiling,
        })

        if (Math.random() < 0.65) {
          const shardY = onCeiling
            ? height - railMargin - 26
            : railMargin + 26
          s.shards.push({
            x: width + 20 + obsW / 2,
            y: shardY,
            collected: false,
          })
        }

        const baseInterval = isMobile ? 1.15 : 1.25
        s.spawnTimer = Math.max(0.55, baseInterval - (s.speed - baseSpeed) / 480)
      }

      // Move & check collisions
      const py = s.playerY
      const pad = 3

      for (const obs of s.obstacles) {
        obs.x -= s.speed * dt
        const hit =
          playerX + PLAYER_SIZE - pad > obs.x &&
          playerX + pad < obs.x + obs.w &&
          py + PLAYER_SIZE - pad > obs.y &&
          py + pad < obs.y + obs.h

        if (hit) {
          playSound('crash')
          spawnParticles(playerX + PLAYER_SIZE / 2, py + PLAYER_SIZE / 2, '#F5D061', 22)
          drawScene()
          setStatus('gameover')
          return
        }
      }
      s.obstacles = s.obstacles.filter((o) => o.x + o.w > -20)

      for (const shard of s.shards) {
        shard.x -= s.speed * dt
        const dx = playerX + PLAYER_SIZE / 2 - shard.x
        const dy = py + PLAYER_SIZE / 2 - shard.y
        if (!shard.collected && Math.hypot(dx, dy) < 23) {
          shard.collected = true
          s.bonusScore += 15
          playSound('shard')
          spawnParticles(shard.x, shard.y, '#F5D061', 12)
        }
      }
      s.shards = s.shards.filter((sh) => !sh.collected && sh.x > -20)

      for (const p of s.particles) {
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.life -= dt
      }
      s.particles = s.particles.filter((p) => p.life > 0)

      const totalScore = Math.floor(s.distanceScore + s.bonusScore)
      setScore(totalScore)
      setBestScore((prev) => {
        if (totalScore > prev) {
          window.localStorage.setItem(BEST_SCORE_KEY, String(totalScore))
          return totalScore
        }
        return prev
      })

      drawScene()
      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [status, playSound, drawScene])

  return (
    <main className="relative flex flex-col items-center justify-between w-full min-h-dvh px-4 sm:px-6 py-5 sm:py-8 overflow-hidden bg-black text-white select-none">
      <CustomCursor />

      {/* Golden Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] h-[320px] sm:w-[560px] sm:h-[560px] rounded-full blur-[145px] opacity-20"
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
            fontSize: 'clamp(4.5rem, 25vw, 27rem)',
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
      <header className="relative z-10 flex items-center justify-between w-full max-w-5xl text-[11px] sm:text-xs uppercase tracking-[0.18em] sm:tracking-[0.2em]">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 sm:gap-2 text-white/60 hover:text-[#F5D061] transition-colors"
        >
          <ArrowLeft size={15} className="text-[#D4AF37]" />
          <span>Base</span>
        </Link>

        <div className="flex items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-1.5 sm:gap-2 text-[#F5D061]">
            <Trophy size={14} />
            <span className="tabular-nums">Best / {bestScore}</span>
          </div>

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

      {/* Center Game Stage */}
      <section className="relative z-10 flex flex-col items-center w-full max-w-3xl my-auto py-2">
        <div className="mb-1.5 flex items-center gap-2.5 text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-[#D4AF37]">
          <span>+</span>
          <span className="text-white/75">Gravity Shift</span>
          <span>+</span>
        </div>

        <div
          className="font-black leading-none tracking-[-0.05em] tabular-nums mb-4 sm:mb-5"
          style={{
            fontSize: 'clamp(2.75rem, 9vw, 5rem)',
            background:
              'linear-gradient(180deg, #FFFFFF 20%, #F5D061 70%, #B8860B 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          {score}
        </div>

        {/* Responsive Arena: Tall on mobile (h-[48dvh]), wide on desktop (sm:h-[340px]) */}
        <div
          ref={containerRef}
          onPointerDown={flipGravity}
          className="relative w-full h-[48dvh] min-h-[300px] max-h-[420px] sm:h-[340px] overflow-hidden rounded-2xl border border-white/[0.14] bg-[#090909]/95 shadow-[0_24px_80px_rgba(0,0,0,0.9)] cursor-pointer touch-none"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37]/75 to-transparent"
          />

          <canvas ref={canvasRef} className="block w-full h-full" />

          {status !== 'playing' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 backdrop-blur-[2px] px-5 text-center">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] sm:tracking-[0.26em] text-[#F5D061] mb-3.5">
                {status === 'gameover'
                  ? `Polarity Broken · Score ${score}`
                  : 'Tap Anywhere to Invert Gravity'}
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  startGame()
                }}
                className="px-7 py-2.5 rounded-full bg-gradient-to-r from-[#F5D061] to-[#C59B27] text-xs font-bold uppercase tracking-[0.2em] text-black hover:brightness-110 transition-all inline-flex items-center gap-2 cursor-pointer"
              >
                {status === 'gameover' ? (
                  <>
                    <RotateCcw size={13} />
                    Retry Run
                  </>
                ) : (
                  'Launch'
                )}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Bottom HUD Footer */}
      <footer className="relative z-10 flex items-center justify-between w-full max-w-5xl text-[10px] sm:text-[11px] uppercase tracking-[0.18em] sm:tracking-[0.2em] text-white/45">
        <span>SYRAXX / GRAVITY</span>
        <span className="text-[#D4AF37]/85">TAP OR SPACE TO INVERT</span>
      </footer>
    </main>
  )
}

export default GravityShiftGame