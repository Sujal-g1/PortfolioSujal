import { useEffect, useRef, useState } from "react"

const EyeGame = () => {
  const [rotate, setRotate] = useState(0)
  const [isHoveringEye, setIsHoveringEye] = useState(false)

  const eye1Ref = useRef(null)
  const eye2Ref = useRef(null)
  const audioCtxRef = useRef(null)
  const lastHoverSoundAtRef = useRef(0)

  // Distinct hover sound when entering an eye (different pitch/wave from click blips)
  const playEyeHoverSound = () => {
    const nowMs = Date.now()
    if (nowMs - lastHoverSoundAtRef.current < 140) return
    lastHoverSoundAtRef.current = nowMs

    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext) return

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext()
    }

    const ctx = audioCtxRef.current
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {})
    }

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    // Gentle upward shimmer to distinguish eye hover from downward click blips
    osc.type = "triangle"
    osc.frequency.setValueAtTime(340, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(620, ctx.currentTime + 0.065)

    gain.gain.setValueAtTime(0.045, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.065)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start()
    osc.stop(ctx.currentTime + 0.065)
  }

  useEffect(() => {
    const updateAngle = (clientX, clientY) => {
      // Aim toward the midpoint between both eyes for cohesive gaze tracking
      const el1 = eye1Ref.current
      const el2 = eye2Ref.current

      let centerX = window.innerWidth / 2
      let centerY = window.innerHeight / 2

      if (el1 && el2) {
        const r1 = el1.getBoundingClientRect()
        const r2 = el2.getBoundingClientRect()
        centerX = (r1.left + r1.width / 2 + (r2.left + r2.width / 2)) / 2
        centerY = (r1.top + r1.height / 2 + (r2.top + r2.height / 2)) / 2
      }

      const deltaX = clientX - centerX
      const deltaY = clientY - centerY
      const angle = Math.atan2(deltaY, deltaX) * (180 / Math.PI)
      setRotate(angle)
    }

    const onPointerMove = (e) => {
      updateAngle(e.clientX, e.clientY)
    }

    const onTouchMove = (e) => {
      if (e.touches && e.touches[0]) {
        updateAngle(e.touches[0].clientX, e.touches[0].clientY)
      }
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true })
    window.addEventListener("touchmove", onTouchMove, { passive: true })

    return () => {
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("touchmove", onTouchMove)
    }
  }, [])

  const handleEyeEnter = () => {
    setIsHoveringEye(true)
    playEyeHoverSound()
  }

  const handleEyeLeave = () => {
    setIsHoveringEye(false)
  }

  const eyeSizeStyle = {
    width: "clamp(112px, 26vw, 220px)",
    height: "clamp(112px, 26vw, 220px)",
  }

  return (
    <section
      aria-label="Interactive eyes"
      className="eyes w-full min-h-[60vh] sm:min-h-[75vh] md:h-screen overflow-hidden bg-black"
    >
      <div
        data-scroll
        data-scroll-speed="-.5"
        className="relative w-full h-full min-h-[60vh] sm:min-h-[75vh] md:h-full flex items-center justify-center px-6 py-16 bg-gradient-to-b from-black via-zinc-950 to-black"
      >
        <div className="flex items-center justify-center gap-6 sm:gap-10 md:gap-14">
          {/* Eye 1 */}
          <div
            ref={eye1Ref}
            style={eyeSizeStyle}
            onPointerEnter={handleEyeEnter}
            onPointerLeave={handleEyeLeave}
            onClick={playEyeHoverSound}
            className={`cursor-pointer rounded-full bg-[#F5F5F5] flex items-center justify-center transition-all duration-300 shadow-[0_0_30px_rgba(245,191,3,0.08)] ${
              isHoveringEye
                ? "ring-2 ring-[#f5bf03] shadow-[0_0_36px_rgba(245,191,3,0.28)] scale-[1.03]"
                : "ring-1 ring-white/15"
            }`}
          >
            <div className="w-2/3 h-2/3 rounded-full bg-zinc-950 relative overflow-hidden border border-white/10">
              <div
                style={{ transform: `rotate(${rotate}deg)` }}
                className="absolute inset-0 flex items-center justify-end p-2 sm:p-3 transition-transform duration-75 ease-out"
              >
                <div className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 rounded-full bg-[#f5bf03] shadow-[0_0_10px_rgba(245,191,3,0.75)]" />
              </div>
            </div>
          </div>

          {/* Eye 2 */}
          <div
            ref={eye2Ref}
            style={eyeSizeStyle}
            onPointerEnter={handleEyeEnter}
            onPointerLeave={handleEyeLeave}
            onClick={playEyeHoverSound}
            className={`cursor-pointer rounded-full bg-[#F5F5F5] flex items-center justify-center transition-all duration-300 shadow-[0_0_30px_rgba(245,191,3,0.08)] ${
              isHoveringEye
                ? "ring-2 ring-[#f5bf03] shadow-[0_0_36px_rgba(245,191,3,0.28)] scale-[1.03]"
                : "ring-1 ring-white/15"
            }`}
          >
            <div className="w-2/3 h-2/3 rounded-full bg-zinc-950 relative overflow-hidden border border-white/10">
              <div
                style={{ transform: `rotate(${rotate}deg)` }}
                className="absolute inset-0 flex items-center justify-end p-2 sm:p-3 transition-transform duration-75 ease-out"
              >
                <div className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 rounded-full bg-[#f5bf03] shadow-[0_0_10px_rgba(245,191,3,0.75)]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default EyeGame