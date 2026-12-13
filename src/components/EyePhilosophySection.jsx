import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/all"
import { useGSAP } from "@gsap/react"

gsap.registerPlugin(ScrollTrigger)

const QUOTE_LINES = [
  "No one is better than anyone,",
  "it's just the amount of hardwork",
  "someone has put in.",
]

const GOLD_WORDS = new Set(["hardwork"])

const EyePhilosophySection = () => {
  const [hoveredEye, setHoveredEye] = useState(null) // 1 | 2 | null

  const outerWrapperRef = useRef(null)
  const sectionRef = useRef(null)
  const eye1Ref = useRef(null)
  const eye2Ref = useRef(null)
  const iris1Ref = useRef(null)
  const iris2Ref = useRef(null)
  const audioCtxRef = useRef(null)
  const lastHoverSoundAtRef = useRef(0)

  const tokenizedLines = useMemo(
    () =>
      QUOTE_LINES.map((line) =>
        line.split(" ").map((word) => {
          const clean = word.toLowerCase().replace(/[^a-z]/g, "")
          return {
            word,
            isGoldWord: GOLD_WORDS.has(clean),
            chars: Array.from(word),
          }
        })
      ),
    []
  )

  const playEyeHoverSound = useCallback(() => {
    const nowMs = Date.now()
    if (nowMs - lastHoverSoundAtRef.current < 140) return
    lastHoverSoundAtRef.current = nowMs

    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) return

    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContextClass()
      }

      const ctx = audioCtxRef.current
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {})
      }

      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = "triangle"
      osc.frequency.setValueAtTime(340, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(620, ctx.currentTime + 0.065)

      gain.gain.setValueAtTime(0.045, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.065)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start()
      osc.stop(ctx.currentTime + 0.065)
    } catch {
      // Ignore Web Audio restrictions
    }
  }, [])

  // 60fps direct DOM gaze tracking
  useEffect(() => {
    let rafId = null

    const updateAngle = (clientX, clientY) => {
      if (rafId) cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(() => {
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
        const angle = (Math.atan2(deltaY, deltaX) * (180 / Math.PI)).toFixed(2)
        const transformValue = `rotate(${angle}deg)`

        if (iris1Ref.current) iris1Ref.current.style.transform = transformValue
        if (iris2Ref.current) iris2Ref.current.style.transform = transformValue
      })
    }

    const onPointerMove = (e) => updateAngle(e.clientX, e.clientY)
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
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [])

  // About-style outer shell scroll scale + inner staggered reveal
  useGSAP(
    () => {
      if (sectionRef.current && outerWrapperRef.current) {
        gsap.fromTo(
          sectionRef.current,
          { scale: 0.94 },
          {
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: outerWrapperRef.current,
              start: "top 85%",
              end: "top 25%",
              scrub: 0.6,
            },
          }
        )
      }

      gsap.from(".eye-quote-reveal", {
        y: 36,
        opacity: 0,
        duration: 0.85,
        stagger: 0.12,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 75%",
          once: true,
        },
      })
    },
    { scope: outerWrapperRef }
  )

  const handleEyeEnter = (eyeId) => {
    setHoveredEye(eyeId)
    playEyeHoverSound()
  }

  const eyeSizeStyle = {
    width: "clamp(84px, 16vw, 152px)",
    height: "clamp(84px, 16vw, 152px)",
  }

  return (
    <div
      ref={outerWrapperRef}
      className="w-full px-3 sm:px-5 md:px-8 py-6 sm:py-10 bg-transparent"
    >
      <section
        ref={sectionRef}
        id="philosophy"
        aria-label="Interactive eyes and core philosophy"
        className="eyes relative w-full overflow-hidden bg-black text-white rounded-3xl md:rounded-[3rem] border border-white/15 shadow-[0_24px_80px_rgba(0,0,0,0.85)] py-20 sm:py-28 md:py-36 px-5 sm:px-8 md:px-12 lg:px-16 select-none will-change-transform"
      >
        {/* Subtle architectural grid & ambient gold glow */}
        <div
          aria-hidden="true"
          className="syraxx-grid pointer-events-none absolute inset-0 opacity-55"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-80 w-80 sm:h-[520px] sm:w-[520px] rounded-full bg-[#f5bf03]/[0.08] blur-[140px]"
        />

        {/* Top & bottom metallic gold hairlines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#f5bf03]/60 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-[#f5bf03]/35 to-transparent"
        />

        <div
          data-scroll
          data-scroll-speed="-.25"
          className="relative z-10 mx-auto max-w-6xl"
        >
          {/* Top HUD Strip */}
          <div className="eye-quote-reveal mb-12 sm:mb-16 flex items-center justify-between border-b border-white/15 pb-4">
            <div className="flex items-center gap-3 text-[11px] sm:text-xs uppercase tracking-[0.26em] text-[#f5bf03]">
              <span>+</span>
              <span>Vision &amp; Ethos</span>
            </div>
            {/* <span className="text-[11px] uppercase tracking-[0.22em] text-white/40">
              00 / FOCUS
            </span> */}
          </div>

          {/* Dual Gaze-Tracking Eyes Centered Above Quote */}
          <div className="eye-quote-reveal mb-12 sm:mb-16 flex items-center justify-center gap-5 sm:gap-9 md:gap-12">
            {[
              { id: 1, eyeRef: eye1Ref, irisRef: iris1Ref },
              { id: 2, eyeRef: eye2Ref, irisRef: iris2Ref },
            ].map(({ id, eyeRef, irisRef }) => {
              const isHovered = hoveredEye === id
              return (
                <div
                  key={id}
                  ref={eyeRef}
                  style={eyeSizeStyle}
                  onPointerEnter={() => handleEyeEnter(id)}
                  onPointerLeave={() => setHoveredEye(null)}
                  onClick={playEyeHoverSound}
                  className={`cursor-pointer rounded-full bg-[#F5F5F5] flex items-center justify-center transition-all duration-300 shadow-[0_0_30px_rgba(245,191,3,0.08)] ${
                    isHovered
                      ? "ring-2 ring-[#f5bf03] shadow-[0_0_36px_rgba(245,191,3,0.32)] scale-[1.04]"
                      : "ring-1 ring-white/15"
                  }`}
                >
                  <div className="w-2/3 h-2/3 rounded-full bg-zinc-950 relative overflow-hidden border border-white/10">
                    <div
                      ref={irisRef}
                      className="absolute inset-0 flex items-center justify-end p-2 sm:p-2.5 will-change-transform"
                    >
                      <div className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 rounded-full bg-[#f5bf03] shadow-[0_0_10px_rgba(245,191,3,0.8)]" />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Interactive Dotted-Matrix Quote */}
          <blockquote className="syraxx-dot-stage flex flex-col items-center text-center gap-2 sm:gap-3 font-black uppercase tracking-[-0.04em] leading-[1.08] text-[clamp(1.65rem,4.9vw,4.35rem)]">
            {tokenizedLines.map((words, lineIdx) => (
              <div
                key={lineIdx}
                className="eye-quote-reveal flex flex-wrap justify-center gap-x-[0.28em] gap-y-1"
              >
                {words.map(({ word, isGoldWord, chars }, wIdx) => (
                  <span key={`${lineIdx}-${wIdx}`} className="syraxx-dot-word">
                    {chars.map((char, cIdx) => (
                      <span
                        key={`${lineIdx}-${wIdx}-${cIdx}`}
                        className={`syraxx-dot-letter ${isGoldWord ? "is-gold" : ""}`}
                      >
                        {char}
                      </span>
                    ))}
                  </span>
                ))}
              </div>
            ))}
          </blockquote>

          {/* Bottom Attribution Bar */}
          <div className="eye-quote-reveal mt-12 sm:mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5 text-[11px] sm:text-xs uppercase tracking-[0.22em]">
            {/* <div className="flex items-center gap-3 text-white/70">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#f5bf03]" />
              <span>Principle · Unattributed</span>
            </div> */}
            {/* <span className="text-white/40">Move cursor to guide gaze &amp; gold</span> */}
          </div>
        </div>
      </section>
    </div>
  )
}

export default EyePhilosophySection