import { useCallback, useEffect, useMemo, useRef } from "react"
import gsap from "gsap"
import Planet from "../components/Planet"
import { Canvas } from "@react-three/fiber"
import { Environment, Float, Lightformer } from "@react-three/drei"
import { useMediaQuery } from "react-responsive"
import AnimatedHeaderSection from "../components/AnimatedHeaderSection"

const REVEAL_VIDEO_SRC = "/images/pex2.mp4"

// Deterministic pseudo-random helper so jagged edges stay crisp & natural
const pseudoNoise = (seed) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123
  return x - Math.floor(x)
}

// Generate a repeatable cotton-paper fiber texture tile with subtle ink/pulp flecks
const createPaperGrainPattern = (targetCtx) => {
  const tile = document.createElement("canvas")
  const size = 180
  tile.width = size
  tile.height = size
  const tCtx = tile.getContext("2d")

  tCtx.fillStyle = "#f7f5f0"
  tCtx.fillRect(0, 0, size, size)

  for (let i = 0; i < 820; i++) {
    const x = pseudoNoise(i * 1.13) * size
    const y = pseudoNoise(i * 2.71) * size
    const r = 0.35 + pseudoNoise(i * 3.91) * 1.35
    const variant = pseudoNoise(i * 5.17)

    if (variant > 0.55) {
      tCtx.fillStyle = "rgba(255, 255, 255, 0.65)"
    } else if (variant > 0.12) {
      tCtx.fillStyle = "rgba(188, 180, 168, 0.36)"
    } else {
      tCtx.fillStyle = "rgba(95, 90, 82, 0.22)"
    }

    tCtx.beginPath()
    tCtx.arc(x, y, r, 0, Math.PI * 2)
    tCtx.fill()
  }

  tCtx.lineWidth = 0.7
  for (let i = 0; i < 180; i++) {
    const x1 = pseudoNoise(i * 7.3) * size
    const y1 = pseudoNoise(i * 11.1) * size
    const angle = pseudoNoise(i * 13.7) * Math.PI * 2
    const len = 4 + pseudoNoise(i * 17.9) * 11

    tCtx.strokeStyle =
      i % 2 === 0
        ? "rgba(255, 255, 255, 0.72)"
        : "rgba(172, 164, 150, 0.35)"
    tCtx.beginPath()
    tCtx.moveTo(x1, y1)
    tCtx.lineTo(x1 + Math.cos(angle) * len, y1 + Math.sin(angle) * len)
    tCtx.stroke()
  }

  return targetCtx.createPattern(tile, "repeat")
}

// Procedural Web Audio synthesizer for crisp paper-tearing & vice-versa paper-sealing sounds
const createPaperSoundEngine = () => {
  let audioCtx = null
  let noiseBuffer = null
  let lastTriggerTime = 0

  const init = () => {
    if (audioCtx) return
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) return

    audioCtx = new AudioContextClass()

    const bufferSize = audioCtx.sampleRate * 1.5
    noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate)
    const data = noiseBuffer.getChannelData(0)

    let b0 = 0
    let b1 = 0
    let b2 = 0
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.997 * b0 + white * 0.029
      b1 = 0.985 * b1 + white * 0.032
      b2 = 0.95 * b2 + white * 0.048
      const snap = Math.random() > 0.985 ? (Math.random() * 2 - 1) * 1.4 : 0
      data[i] = (b0 + b1 + b2 + white * 0.25 + snap) * 0.45
    }
  }

  const playTearBurst = (speed = 20) => {
    init()
    if (!audioCtx || !noiseBuffer) return
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {})
    }

    const now = audioCtx.currentTime
    if (now - lastTriggerTime < 0.042) return
    lastTriggerTime = now

    const intensity = Math.min(Math.max(speed / 45, 0.25), 1)
    const duration = 0.055 + intensity * 0.05

    const source = audioCtx.createBufferSource()
    source.buffer = noiseBuffer
    const maxOffset = Math.max(0.1, noiseBuffer.duration - duration - 0.05)
    source.start(now, Math.random() * maxOffset, duration)

    const filter = audioCtx.createBiquadFilter()
    filter.type = "bandpass"
    filter.frequency.setValueAtTime(
      1700 + intensity * 1400 + (Math.random() - 0.5) * 400,
      now
    )
    filter.Q.setValueAtTime(1.8 + Math.random() * 1.2, now)

    const highShelf = audioCtx.createBiquadFilter()
    highShelf.type = "highshelf"
    highShelf.frequency.setValueAtTime(3200, now)
    highShelf.gain.setValueAtTime(6, now)

    const gain = audioCtx.createGain()
    const peakGain = 0.06 + intensity * 0.09
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration)

    source.connect(filter)
    filter.connect(highShelf)
    highShelf.connect(gain)
    gain.connect(audioCtx.destination)
  }

  const playResealRustle = () => {
    if (!audioCtx || !noiseBuffer || audioCtx.state !== "running") return

    const now = audioCtx.currentTime
    const duration = 0.45

    const source = audioCtx.createBufferSource()
    source.buffer = noiseBuffer
    source.start(now, Math.random() * 0.8, duration)

    const filter = audioCtx.createBiquadFilter()
    filter.type = "bandpass"
    filter.frequency.setValueAtTime(2400, now)
    filter.frequency.exponentialRampToValueAtTime(950, now + duration)
    filter.Q.setValueAtTime(1.4, now)

    const gain = audioCtx.createGain()
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.045, now + duration * 0.65)
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration)

    source.connect(filter)
    filter.connect(gain)
    gain.connect(audioCtx.destination)
  }

  const destroy = () => {
    if (audioCtx) {
      audioCtx.close().catch(() => {})
      audioCtx = null
    }
  }

  return { playTearBurst, playResealRustle, destroy }
}

const Hero = () => {
  const isSmallMobile = useMediaQuery({ maxWidth: 639 })
  const isTablet = useMediaQuery({ minWidth: 640, maxWidth: 1023 })

  const stageRef = useRef(null)
  const revealCanvasRef = useRef(null)
  const drawingRef = useRef(null)
  const hideTimerRef = useRef(null)
  const healTweenRef = useRef(null)
  const soundEngineRef = useRef(null)

  const pointerRef = useRef({
    x: 0,
    y: 0,
    active: false,
  })

  const planetScale = useMemo(() => {
    if (isSmallMobile) return 0.45
    if (isTablet) return 0.72
    return 1
  }, [isSmallMobile, isTablet])

  const cameraConfig = useMemo(
    () => ({
      position: [0, 0, isSmallMobile ? -12 : -10],
      fov: isSmallMobile ? 20 : 17.5,
      near: 1,
      far: 25,
    }),
    [isSmallMobile]
  )

  useEffect(() => {
    const canvas = revealCanvasRef.current
    const stage = stageRef.current
    if (!canvas || !stage) return

    gsap.set(canvas, { opacity: 0 })
    soundEngineRef.current = createPaperSoundEngine()

    const innerMask = document.createElement("canvas")
    const deckleMask = document.createElement("canvas")
    const outerMask = document.createElement("canvas")
    const rimLayer = document.createElement("canvas")
    const compositeLayer = document.createElement("canvas")

    const ctx = canvas.getContext("2d")
    const innerCtx = innerMask.getContext("2d")
    const deckleCtx = deckleMask.getContext("2d")
    const outerCtx = outerMask.getContext("2d")
    const rimCtx = rimLayer.getContext("2d")
    const compCtx = compositeLayer.getContext("2d")

    const paperPattern = createPaperGrainPattern(rimCtx)

    const video = document.createElement("video")
    video.src = REVEAL_VIDEO_SRC
    video.muted = true
    video.loop = true
    video.playsInline = true
    video.preload = "auto"

    const drawing = {
      innerMask,
      deckleMask,
      outerMask,
      rimLayer,
      compositeLayer,
      innerCtx,
      deckleCtx,
      outerCtx,
      rimCtx,
      compCtx,
      ctx,
      paperPattern,
      width: 0,
      height: 0,
      dpr: 1,
      video,
      loaded: false,
      lastActive: 0,
      strokeIndex: 0,
      isHealing: false,
      healProgress: 0,
    }

    drawingRef.current = drawing

    const handleLoadedData = () => {
      drawing.loaded = true
    }
    video.addEventListener("loadeddata", handleLoadedData)
    video.load()

    const resize = () => {
      const rect = stage.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)

      drawing.width = rect.width
      drawing.height = rect.height
      drawing.dpr = dpr

      const w = Math.round(rect.width * dpr)
      const h = Math.round(rect.height * dpr)

      ;[canvas, innerMask, deckleMask, outerMask, rimLayer, compositeLayer].forEach(
        (c) => {
          c.width = w
          c.height = h
        }
      )

      ;[ctx, innerCtx, deckleCtx, outerCtx, rimCtx, compCtx].forEach((cCtx) => {
        cCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
      })
    }

    resize()

    const observer = new ResizeObserver(resize)
    observer.observe(stage)

    let rafId

    const render = (now) => {
      const idle = now - drawing.lastActive

      if (drawing.isHealing || idle > 450) {
        const eraseAlpha = drawing.isHealing
          ? 0.08 + drawing.healProgress * 0.18
          : 0.022

        ;[drawing.innerCtx, drawing.deckleCtx, drawing.outerCtx].forEach((mCtx) => {
          mCtx.save()
          mCtx.globalCompositeOperation = "destination-out"
          mCtx.fillStyle = `rgba(0, 0, 0, ${eraseAlpha})`
          mCtx.fillRect(0, 0, drawing.width, drawing.height)
          mCtx.restore()
        })
      }

      const { video: vid, width, height } = drawing

      if (
        drawing.loaded &&
        vid.readyState >= 2 &&
        vid.videoWidth > 0 &&
        width > 0 &&
        height > 0
      ) {
        ctx.clearRect(0, 0, width, height)
        rimCtx.clearRect(0, 0, width, height)
        compCtx.clearRect(0, 0, width, height)

        const vidRatio = vid.videoWidth / vid.videoHeight
        const canvasRatio = width / height
        let drawW = width
        let drawH = height
        let offsetX = 0
        let offsetY = 0

        if (vidRatio > canvasRatio) {
          drawW = height * vidRatio
          offsetX = (width - drawW) / 2
        } else {
          drawH = width / vidRatio
          offsetY = (height - drawH) / 2
        }

        // Step A: Masked video cutout
        compCtx.globalCompositeOperation = "source-over"
        compCtx.drawImage(vid, offsetX, offsetY, drawW, drawH)

        compCtx.globalCompositeOperation = "destination-in"
        compCtx.drawImage(drawing.innerMask, 0, 0, width, height)

        // Step B: Textured cotton-paper rim
        rimCtx.globalCompositeOperation = "source-over"
        rimCtx.drawImage(drawing.outerMask, 0, 0, width, height)

        rimCtx.globalCompositeOperation = "source-in"
        rimCtx.fillStyle = drawing.paperPattern || "#f4f2ed"
        rimCtx.fillRect(0, 0, width, height)

        // Step C: Composite outer textured rim with shadow
        ctx.save()
        ctx.globalCompositeOperation = "source-over"
        ctx.shadowColor = "rgba(0, 0, 0, 0.2)"
        ctx.shadowBlur = 7
        ctx.shadowOffsetX = 1.5
        ctx.shadowOffsetY = 2.5
        ctx.drawImage(drawing.rimLayer, 0, 0, width, height)
        ctx.restore()

        // Step D: Secondary uneven inner deckled paper ply
        ctx.save()
        ctx.globalCompositeOperation = "source-over"
        ctx.globalAlpha = 0.88
        ctx.shadowColor = "rgba(0, 0, 0, 0.25)"
        ctx.shadowBlur = 4
        ctx.shadowOffsetX = 1
        ctx.shadowOffsetY = 1
        ctx.drawImage(drawing.deckleMask, 0, 0, width, height)
        ctx.restore()

        // Step E: Composite video cutout on top with deep inner cast shadow
        ctx.save()
        ctx.globalCompositeOperation = "source-over"
        ctx.shadowColor = "rgba(15, 13, 11, 0.62)"
        ctx.shadowBlur = 13
        ctx.shadowOffsetX = 3
        ctx.shadowOffsetY = 4
        ctx.drawImage(drawing.compositeLayer, 0, 0, width, height)
        ctx.restore()
      }

      rafId = requestAnimationFrame(render)
    }

    rafId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(rafId)
      observer.disconnect()
      video.removeEventListener("loadeddata", handleLoadedData)
      video.pause()
      video.removeAttribute("src")
      video.load()
      if (hideTimerRef.current) hideTimerRef.current.kill()
      if (healTweenRef.current) healTweenRef.current.kill()
      if (soundEngineRef.current) soundEngineRef.current.destroy()
      gsap.killTweensOf(canvas)
      drawingRef.current = null
    }
  }, [])

  // Asymmetrical, uneven torn paper polygon driven by cursor velocity & angle
  const drawJaggedPolygon = (
    targetCtx,
    cx,
    cy,
    rx,
    ry,
    angle,
    seedOffset,
    extraRim = 0,
    withBorderGraphics = false,
    speedFactor = 0
  ) => {
    const segments = 128
    const vertices = []
    targetCtx.beginPath()

    // Per-stamp phase shifts break symmetry so no two stamps mirror each other
    const p1 = pseudoNoise(seedOffset * 1.31) * Math.PI * 2
    const p2 = pseudoNoise(seedOffset * 2.87) * Math.PI * 2
    const p3 = pseudoNoise(seedOffset * 4.19) * Math.PI * 2

    for (let i = 0; i <= segments; i++) {
      const idx = i % segments
      const a = (idx / segments) * Math.PI * 2

      // 1. Asymmetric low-frequency warp (creates uneven torn flaps & lopsided bulges)
      const asymmetricFlap =
        Math.sin(a + p1) * (0.22 + speedFactor * 0.14) +
        Math.cos(a * 2 + p2) * (0.18 + speedFactor * 0.12) +
        Math.sin(a * 3 + p3) * 0.14

      // 2. Trailing rip tail behind the cursor direction (a ≈ PI)
      const trailPull =
        Math.cos(a - Math.PI) > 0
          ? Math.pow(Math.cos(a - Math.PI), 2) * (0.15 + speedFactor * 0.35)
          : 0

      // 3. Sharp jagged paper teeth & fine cellulose noise
      const microTooth = (pseudoNoise(idx * 1.7 + seedOffset) - 0.5) * 0.21
      const fineFiber = (pseudoNoise(idx * 4.3 + seedOffset * 2) - 0.5) * 0.12

      const radiusScale = Math.max(
        0.42,
        1 + asymmetricFlap + trailPull + microTooth + fineFiber
      )

      // Make the white torn paper rim thicker on one side of the rip than the other
      const unevenRim =
        extraRim > 0
          ? extraRim * (0.45 + 0.85 * (0.5 + 0.5 * Math.sin(a + p2)))
          : 0

      const px = Math.cos(a) * (rx * radiusScale + unevenRim)
      const py = Math.sin(a) * (ry * radiusScale + unevenRim)

      const rotatedX = px * Math.cos(angle) - py * Math.sin(angle)
      const rotatedY = px * Math.sin(angle) + py * Math.cos(angle)

      const vx = cx + rotatedX
      const vy = cy + rotatedY

      if (i < segments) {
        vertices.push({ x: vx, y: vy, a })
      }

      if (i === 0) {
        targetCtx.moveTo(vx, vy)
      } else {
        targetCtx.lineTo(vx, vy)
      }
    }

    targetCtx.closePath()
    targetCtx.fill()

    // Graphic details along the outer paper border: fibers, micro-shards, & stipple marks
    if (withBorderGraphics) {
      targetCtx.lineWidth = 0.95
      targetCtx.strokeStyle = "white"
      for (let i = 0; i < vertices.length; i += 2) {
        const v = vertices[i]
        const n = pseudoNoise(i * 3.1 + seedOffset)
        if (n > 0.3) {
          const fiberAngle = v.a + angle + (n - 0.5) * 0.95
          const fiberLen = 3.5 + n * (9 + speedFactor * 5)
          targetCtx.beginPath()
          targetCtx.moveTo(v.x, v.y)
          targetCtx.lineTo(
            v.x + Math.cos(fiberAngle) * fiberLen,
            v.y + Math.sin(fiberAngle) * fiberLen
          )
          targetCtx.stroke()
        }
      }

      for (let i = 0; i < vertices.length; i += 6) {
        const v = vertices[i]
        const n = pseudoNoise(i * 6.7 + seedOffset)
        if (n > 0.46) {
          const outAngle = v.a + angle
          const dist = 3 + n * 10
          const gx = v.x + Math.cos(outAngle) * dist
          const gy = v.y + Math.sin(outAngle) * dist

          targetCtx.beginPath()
          if (n > 0.76) {
            targetCtx.moveTo(gx, gy)
            targetCtx.lineTo(gx + 3.4, gy + 1.5)
            targetCtx.lineTo(gx + 1.2, gy + 3.8)
            targetCtx.closePath()
          } else {
            targetCtx.arc(gx, gy, 0.9 + (n - 0.46) * 2.2, 0, Math.PI * 2)
          }
          targetCtx.fill()
        }
      }
    }
  }

  // Stamp overlapping asymmetrical paper tears along cursor path
  const paintPaperTear = useCallback(
    (x, y, previousX, previousY, speed) => {
      const drawing = drawingRef.current
      if (!drawing) return

      if (drawing.isHealing) {
        drawing.isHealing = false
        drawing.healProgress = 0
        if (healTweenRef.current) healTweenRef.current.kill()
      }

      const { innerCtx, deckleCtx, outerCtx } = drawing
      const dx = x - previousX
      const dy = y - previousY
      const distance = Math.sqrt(dx * dx + dy * dy)
      const angle = Math.atan2(dy, dx)

      // Normal vector perpendicular to cursor movement for organic lateral wobble
      const perpX = -Math.sin(angle)
      const perpY = Math.cos(angle)

      const speedFactor = Math.min(speed / 45, 1)
      const baseWidth = isSmallMobile ? 52 : 78
      const expansion = Math.min(speed * 0.6, 95)

      const innerDeckleRim = isSmallMobile ? 5 : 8
      const outerRimThickness = isSmallMobile ? 11 : 17

      const steps = Math.max(1, Math.ceil(distance / 14))

      innerCtx.save()
      deckleCtx.save()
      outerCtx.save()

      innerCtx.fillStyle = "white"
      deckleCtx.fillStyle = "#ece8de"
      outerCtx.fillStyle = "white"

      for (let s = 1; s <= steps; s++) {
        const t = s / steps
        drawing.strokeIndex += 1
        const seed = drawing.strokeIndex * 0.43

        // Irregular width & lateral jitter per step so the tear wanders organically
        const widthJitter = 0.78 + pseudoNoise(seed * 2.1) * 0.48
        const heightJitter = 0.72 + pseudoNoise(seed * 3.7) * 0.55
        const lateralShift =
          (pseudoNoise(seed * 5.3) - 0.5) * (14 + speedFactor * 18)

        const ix = previousX + dx * t + perpX * lateralShift
        const iy = previousY + dy * t + perpY * lateralShift

        const rx = (baseWidth + expansion) * widthJitter
        const ry = (baseWidth * 0.62 + expansion * 0.25) * heightJitter

        // Slight rotational twist per stamp so teeth never line up uniformly
        const stampAngle = angle + (pseudoNoise(seed * 1.9) - 0.5) * 0.55

        // Layer 1: Inner video reveal cutout
        drawJaggedPolygon(
          innerCtx,
          ix,
          iy,
          rx,
          ry,
          stampAngle,
          seed,
          0,
          false,
          speedFactor
        )
        // Layer 2: Middle deckled paper ply (slightly shifted for uneven tear width)
        drawJaggedPolygon(
          deckleCtx,
          ix + perpX * 2.5,
          iy + perpY * 2.5,
          rx,
          ry,
          stampAngle + 0.12,
          seed + 0.65,
          innerDeckleRim,
          false,
          speedFactor
        )
        // Layer 3: Outer textured paper rim + graphic fibers/shards
        drawJaggedPolygon(
          outerCtx,
          ix - perpX * 2,
          iy - perpY * 2,
          rx,
          ry,
          stampAngle - 0.08,
          seed + 1.35,
          outerRimThickness,
          true,
          speedFactor
        )
      }

      innerCtx.restore()
      deckleCtx.restore()
      outerCtx.restore()

      drawing.lastActive = performance.now()
    },
    [isSmallMobile]
  )

  // Vice-versa effect: physically re-seal the torn paper inward before hiding
  const scheduleHideOverlay = useCallback(() => {
    const canvas = revealCanvasRef.current
    if (!canvas) return

    if (hideTimerRef.current) {
      hideTimerRef.current.kill()
    }

    hideTimerRef.current = gsap.delayedCall(1.3, () => {
      const drawing = drawingRef.current
      if (!drawing) return

      drawing.isHealing = true
      drawing.healProgress = 0

      if (soundEngineRef.current) {
        soundEngineRef.current.playResealRustle()
      }

      if (healTweenRef.current) {
        healTweenRef.current.kill()
      }

      healTweenRef.current = gsap.to(drawing, {
        healProgress: 1,
        duration: 0.75,
        ease: "power2.inOut",
      })

      gsap.to(canvas, {
        opacity: 0,
        duration: 0.85,
        ease: "power2.inOut",
        onComplete: () => {
          if (drawingRef.current) {
            drawingRef.current.innerCtx.clearRect(
              0,
              0,
              drawingRef.current.width,
              drawingRef.current.height
            )
            drawingRef.current.deckleCtx.clearRect(
              0,
              0,
              drawingRef.current.width,
              drawingRef.current.height
            )
            drawingRef.current.outerCtx.clearRect(
              0,
              0,
              drawingRef.current.width,
              drawingRef.current.height
            )
            drawingRef.current.isHealing = false
            drawingRef.current.healProgress = 0
            drawingRef.current.video.pause()
          }
          pointerRef.current.active = false
        },
      })
    })
  }, [])

  const handlePointerMove = useCallback(
    (e) => {
      const stage = stageRef.current
      const canvas = revealCanvasRef.current
      const drawing = drawingRef.current
      if (!stage || !canvas || !drawing) return

      if (drawing.video.paused) {
        drawing.video.play().catch(() => {})
      }

      const rect = stage.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      const state = pointerRef.current

      gsap.to(canvas, {
        opacity: 1,
        duration: 0.22,
        ease: "power2.out",
        overwrite: "auto",
      })

      if (state.active) {
        const dx = x - state.x
        const dy = y - state.y
        const distance = Math.sqrt(dx * dx + dy * dy)
        if (distance > 1.5) {
          paintPaperTear(x, y, state.x, state.y, distance)
          soundEngineRef.current?.playTearBurst(distance)
        }
      } else {
        paintPaperTear(x, y, x, y, 12)
        soundEngineRef.current?.playTearBurst(18)
      }

      state.x = x
      state.y = y
      state.active = true

      scheduleHideOverlay()
    },
    [paintPaperTear, scheduleHideOverlay]
  )

  const handlePointerLeave = useCallback(() => {
    pointerRef.current.active = false
    scheduleHideOverlay()
  }, [scheduleHideOverlay])

  const text = "I make creative websites that feels real"

  return (
    <section
      id="home"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative w-full h-dvh bg-[#E5E4E1] select-none"
    >
      <div
        ref={stageRef}
        className="relative flex flex-col justify-end h-full w-full overflow-hidden"
      >
        {/* Realistic asymmetrical paper-tear video overlay */}
        <canvas
          ref={revealCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 w-full h-full"
        />

        {/* Hero text */}
        <div className="relative z-20 pointer-events-none">
          <AnimatedHeaderSection
            subTitle="404 No Bugs Found"
            title="Sujal Garg"
            text={text}
            textColor="text-black"
          />
        </div>

        {/* 3D Planet */}
        <figure
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 w-full h-dvh"
          style={{
            transform: isSmallMobile
              ? "translateY(-12%)"
              : isTablet
                ? "translateY(-5%)"
                : "translateY(0)",
          }}
        >
          <Canvas
            shadows
            dpr={[1, 2]}
            camera={cameraConfig}
            gl={{
              antialias: true,
              powerPreference: "high-performance",
            }}
          >
            <ambientLight intensity={0.5} />

            <Float speed={0.8}>
              <Planet scale={planetScale} />
            </Float>

            <Environment resolution={isSmallMobile ? 128 : 256}>
              <group rotation={[-Math.PI / 3, 4, 1]}>
                <Lightformer
                  form="circle"
                  intensity={2}
                  position={[0, 5, -9]}
                  scale={10}
                />
                <Lightformer
                  form="circle"
                  intensity={2}
                  position={[0, 3, 1]}
                  scale={10}
                />
                <Lightformer
                  form="circle"
                  intensity={2}
                  position={[-5, -1, -1]}
                  scale={10}
                />
                <Lightformer
                  form="circle"
                  intensity={2}
                  position={[10, 1, 0]}
                  scale={16}
                />
              </group>
            </Environment>
          </Canvas>
        </figure>
      </div>
    </section>
  )
}

export default Hero