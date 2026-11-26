import { useEffect, useRef } from "react"

const PLUS_PATH = `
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

const SOUND_PRESETS = [
  { type: "sine", startFreq: 520, endFreq: 180, duration: 0.045, volume: 0.06 },
  { type: "triangle", startFreq: 680, endFreq: 240, duration: 0.04, volume: 0.05 },
  { type: "sine", startFreq: 420, endFreq: 150, duration: 0.05, volume: 0.06 },
]

const CustomCursor = () => {
  const cursorRef = useRef(null)
  const iconRef = useRef(null)
  const audioCtxRef = useRef(null)

  const playClickSound = (presetIndex = null) => {
    if (window.matchMedia("(pointer: coarse)").matches) return

    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext) return

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext()
    }

    const ctx = audioCtxRef.current
    if (ctx.state === "suspended") {
      ctx.resume()
    }

    const preset =
      presetIndex !== null
        ? SOUND_PRESETS[presetIndex]
        : SOUND_PRESETS[Math.floor(Math.random() * SOUND_PRESETS.length)]

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = preset.type
    osc.frequency.setValueAtTime(preset.startFreq, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(
      preset.endFreq,
      ctx.currentTime + preset.duration
    )

    gain.gain.setValueAtTime(preset.volume, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      ctx.currentTime + preset.duration
    )

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start()
    osc.stop(ctx.currentTime + preset.duration)
  }

  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return

    let mouseX = -100
    let mouseY = -100
    let currentX = -100
    let currentY = -100
    let animId

    const onMouseMove = (e) => {
      mouseX = e.clientX
      mouseY = e.clientY
    }

    const onMouseOver = (e) => {
      if (e.target.closest("a, button, .cursor-pointer")) {
        iconRef.current?.classList.add("scale-150", "rotate-45")
      }
    }

    const onMouseOut = (e) => {
      if (e.target.closest("a, button, .cursor-pointer")) {
        iconRef.current?.classList.remove("scale-150", "rotate-45")
      }
    }

    const onPointerDown = (e) => {
      if (e.target.closest("a, button, .cursor-pointer")) {
        playClickSound(1)
      } else {
        playClickSound()
      }
    }

    const animate = () => {
      currentX += (mouseX - currentX) * 0.18
      currentY += (mouseY - currentY) * 0.18

      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`
      }

      animId = requestAnimationFrame(animate)
    }

    window.addEventListener("mousemove", onMouseMove, { passive: true })
    window.addEventListener("mouseover", onMouseOver)
    window.addEventListener("mouseout", onMouseOut)
    window.addEventListener("pointerdown", onPointerDown, { passive: true })
    animId = requestAnimationFrame(animate)

    return () => {
      window.removeEventListener("mousemove", onMouseMove)
      window.removeEventListener("mouseover", onMouseOver)
      window.removeEventListener("mouseout", onMouseOut)
      window.removeEventListener("pointerdown", onPointerDown)
      cancelAnimationFrame(animId)
    }
  }, [])

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="fixed top-0 left-0 z-[9999] pointer-events-none hidden md:flex items-center justify-center w-8 h-8"
    >
      <div
        ref={iconRef}
        className="w-full h-full flex items-center justify-center transition-transform duration-150"
      >
        <svg
          viewBox="0 0 240 240"
          className="w-full h-full overflow-visible drop-shadow-[0_0_8px_rgba(245,191,3,0.45)]"
        >
          <path
            d={PLUS_PATH}
            fill="rgba(245, 191, 3, 0.22)"
            stroke="#f5bf03"
            strokeWidth="12"
          />
        </svg>
      </div>
    </div>
  )
}

export default CustomCursor






// import { useEffect, useRef } from "react"

// const CustomCursor = () => {
//   const cursorRef = useRef(null)
//   const audioCtxRef = useRef(null)

//   // Subtle Web Audio click sound (no external .mp3 file needed)
//   const playClickSound = () => {
//     if (window.matchMedia("(pointer: coarse)").matches) return

//     const AudioContext = window.AudioContext || window.webkitAudioContext
//     if (!AudioContext) return

//     if (!audioCtxRef.current) {
//       audioCtxRef.current = new AudioContext()
//     }

//     const ctx = audioCtxRef.current
//     if (ctx.state === "suspended") {
//       ctx.resume()
//     }

//     const osc = ctx.createOscillator()
//     const gain = ctx.createGain()

//     osc.type = "sine"
//     osc.frequency.setValueAtTime(520, ctx.currentTime)
//     osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.045)

//     gain.gain.setValueAtTime(0.06, ctx.currentTime)
//     gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.045)

//     osc.connect(gain)
//     gain.connect(ctx.destination)

//     osc.start()
//     osc.stop(ctx.currentTime + 0.045)
//   }

//   useEffect(() => {
//     if (window.matchMedia("(pointer: coarse)").matches) return

//     let mouseX = -100
//     let mouseY = -100
//     let currentX = -100
//     let currentY = -100
//     let animId

//     const onMouseMove = (e) => {
//       mouseX = e.clientX
//       mouseY = e.clientY
//     }

//     const onMouseOver = (e) => {
//       if (e.target.closest("a, button, .cursor-pointer")) {
//         cursorRef.current?.classList.add("scale-150", "bg-[#f5bf03]/35")
//       }
//     }

//     const onMouseOut = (e) => {
//       if (e.target.closest("a, button, .cursor-pointer")) {
//         cursorRef.current?.classList.remove("scale-150", "bg-[#f5bf03]/35")
//       }
//     }

//     const onPointerDown = () => {
//       playClickSound()
//     }

//     const animate = () => {
//       currentX += (mouseX - currentX) * 0.18
//       currentY += (mouseY - currentY) * 0.18

//       if (cursorRef.current) {
//         cursorRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`
//       }

//       animId = requestAnimationFrame(animate)
//     }

//     window.addEventListener("mousemove", onMouseMove, { passive: true })
//     window.addEventListener("mouseover", onMouseOver)
//     window.addEventListener("mouseout", onMouseOut)
//     window.addEventListener("pointerdown", onPointerDown, { passive: true })
//     animId = requestAnimationFrame(animate)

//     return () => {
//       window.removeEventListener("mousemove", onMouseMove)
//       window.removeEventListener("mouseover", onMouseOver)
//       window.removeEventListener("mouseout", onMouseOut)
//       window.removeEventListener("pointerdown", onPointerDown)
//       cancelAnimationFrame(animId)
//     }
//   }, [])

//   return (
//     <div
//       ref={cursorRef}
//       aria-hidden="true"
//       className="fixed top-0 left-0 z-[9999] pointer-events-none hidden md:block w-5 h-5 rounded-full border-2 border-[#f5bf03] bg-[#f5bf03]/20 transition-transform duration-75"
//     />
//   )
// }

// export default CustomCursor
