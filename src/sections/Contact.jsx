import { useCallback, useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { useGSAP } from "@gsap/react"
import { ArrowUp, Check, Copy } from "lucide-react"
import AnimatedHeaderSection from "../components/AnimatedHeaderSection"
import { socials } from "../constants"
import gsap from "gsap"
import { Observer, ScrollTrigger } from "gsap/all"
import ResumeDownloadButton from "../components/ResumeDownloadButton"
import DirectChatBanner from "../components/DirectChatBanner"

gsap.registerPlugin(ScrollTrigger, Observer)

const MARQUEE_ITEMS = [
  "OPEN TO WORK",
  "FREELANCING",
  "INTERNSHIPS",
  "WORKING ON SOMETHING DIFFERENT",
  "ALWAYS LEARNING",
]

const Contact = () => {
  const sectionRef = useRef(null)
  const marqueeTrackRef = useRef(null)
  const [copied, setCopied] = useState(false)
  const [istTime, setIstTime] = useState("")

  const text = `Have a question or a project idea?
  I’d love to hear from you and discuss how we can bring it to life!
  `

  // Live IST clock for recruiters
  useEffect(() => {
    const updateClock = () => {
      const formatted = new Date().toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })
      setIstTime(formatted.toUpperCase())
    }

    updateClock()
    const interval = setInterval(updateClock, 30000)
    return () => clearInterval(interval)
  }, [])

  const handleCopyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText("sujalgarg.work@gmail.com")
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }, [])

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" })
  }, [])

  useGSAP(
    () => {
      gsap.from(".social-link", {
        y: 48,
        opacity: 0,
        duration: 0.75,
        stagger: 0.15,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 80%",
          once: true,
        },
      })

      // Wheel & touch velocity-driven marquee (continues moving even at page bottom)
      const track = marqueeTrackRef.current
      if (!track) return

      let xPercent = 0
      let direction = -1 // -1 = left, 1 = right
      let velocityBoost = 0
      const baseSpeed = 0.035 // gentle idle drift (% per tick)

      const updateTicker = () => {
        xPercent += (baseSpeed + velocityBoost) * direction
        velocityBoost *= 0.92 // smooth momentum decay

        // Seamless loop across the two identical halves (-50% to 0%)
        if (xPercent <= -50) xPercent += 50
        if (xPercent > 0) xPercent -= 50

        gsap.set(track, { xPercent })
      }

      gsap.ticker.add(updateTicker)

      const scrollObserver = Observer.create({
        type: "wheel,touch,pointer",
        onChangeY(self) {
          if (self.deltaY === 0) return
          direction = self.deltaY > 0 ? -1 : 1
          velocityBoost = Math.min(Math.abs(self.deltaY) * 0.012, 0.85)
        },
      })

      return () => {
        gsap.ticker.remove(updateTicker)
        scrollObserver.kill()
      }
    },
    { scope: sectionRef }
  )

  return (
    <section
      ref={sectionRef}
      id="contact"
      className="flex flex-col justify-between min-h-screen bg-black text-white overflow-x-clip"
    >
      <div>
        <AnimatedHeaderSection
          subTitle="You Dream It, I Code It"
          title="Contact"
          text={text}
          textColor="text-white"
          withScrollTrigger={true}
        />

        <div className="px-5 sm:px-8 md:px-10 font-light uppercase mb-14 md:mb-20">
          <div className="flex flex-col w-full gap-10">
            {/* E-mail with One-Click Copy */}
            <div className="social-link flex flex-col">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-[22px] sm:text-[26px] lg:text-[32px] leading-none text-white/90">
                  E-mail
                </h2>
                <span className="text-[11px] tracking-[0.2em] text-[#f5bf03]">
                  01 / DIRECT
                </span>
              </div>
              <div className="w-full h-px my-3 bg-white/30" />
              <div className="flex flex-wrap items-center justify-between gap-4">
                <a
                  href="mailto:sujalgarg.work@gmail.com"
                  className="text-base sm:text-xl tracking-widest lowercase break-all text-white/80 hover:text-[#f5bf03] transition-colors duration-300"
                >
                  sujalgarg.work@gmail.com
                </a>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-white/75 hover:border-[#f5bf03] hover:text-[#f5bf03] transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check size={13} className="text-[#f5bf03]" />
                      <span className="text-[#f5bf03]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Social Media */}
            <div className="social-link flex flex-col">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-[22px] sm:text-[26px] lg:text-[32px] leading-none text-white/90">
                  Social Media
                </h2>
                <span className="text-[11px] tracking-[0.2em] text-white/40">
                  02 / NETWORK
                </span>
              </div>
              <div className="w-full h-px my-3 bg-white/30" />
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {socials.map((social, idx) => (
                  <a
                    key={idx}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group text-xs leading-loose tracking-widest uppercase md:text-sm text-white/75 hover:text-[#f5bf03] transition-colors duration-200"
                  >
                    <span className="text-white/35 group-hover:text-[#f5bf03] transition-colors">
                      {"{ "}
                    </span>
                    {social.name}
                    <span className="text-white/35 group-hover:text-[#f5bf03] transition-colors">
                      {" }"}
                    </span>
                  </a>
                ))}
              </div>
            </div>

            {/* Resume */}
            <div className="social-link flex flex-col items-start">
              <div className="flex w-full items-baseline justify-between gap-4">
                <h2 className="text-[22px] sm:text-[26px] lg:text-[32px] leading-none text-white/90">
                  Resume
                </h2>
                <span className="text-[11px] tracking-[0.2em] text-white/40">
                  03 / CV
                </span>
              </div>
              <div className="w-full h-px my-3 bg-white/30" />
              <ResumeDownloadButton />
            </div>

            <DirectChatBanner />
          </div>
        </div>
      </div>

      {/* Bottom Scroll/Overscroll-Driven Marquee + Architectural Footer */}
      <footer className="relative border-t border-white/15 bg-[#050505]">
        {/* Top subtle gold accent line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#f5bf03]/60 to-transparent"
        />

        {/* Velocity-Reactive Horizontal Track (Works even at bottom of page) */}
        <div className="relative flex w-full overflow-hidden border-b border-white/10 py-5 sm:py-7">
          <div
            ref={marqueeTrackRef}
            className="flex w-max shrink-0 items-center whitespace-nowrap will-change-transform"
          >
            {[0, 1].map((dupIdx) => (
              <div
                key={dupIdx}
                aria-hidden={dupIdx === 1}
                className="flex shrink-0 items-center"
              >
                {MARQUEE_ITEMS.map((item, idx) => (
                  <div
                    key={`${dupIdx}-${idx}`}
                    className="flex shrink-0 items-center"
                  >
                    <span className="px-6 sm:px-10 text-xl sm:text-3xl md:text-4xl font-light uppercase tracking-[0.14em] text-white/90">
                      {item}
                    </span>
                    <span className="text-sm sm:text-lg text-[#f5bf03]">+</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Colophon Bar */}
        <div className="px-5 sm:px-8 md:px-10 py-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between text-[11px] uppercase tracking-[0.2em] text-white/45">
          {/* Left: Copyright & Live IST Status */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-white/80 font-medium">
              © {new Date().getFullYear()} Sujal Garg
            </span>
            <span className="text-white/20">·</span>
            <span className="inline-flex items-center gap-2 text-[#f5bf03]/90">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#f5bf03] opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#f5bf03]" />
              </span>
              {istTime ? `IST ${istTime}` : "INDIA"}
            </span>
          </div>

          {/* Center: Quick Arcade & Route Links */}
          <div className="flex flex-wrap items-center gap-5 text-white/50">
            <Link
              to="/game2048"
              className="hover:text-[#f5bf03] transition-colors"
            >
              2048
            </Link>
            <Link
              to="/orbital-lock"
              className="hover:text-[#f5bf03] transition-colors"
            >
              Orbital Lock
            </Link>
            <Link
              to="/gravity"
              className="hover:text-[#f5bf03] transition-colors"
            >
              Gravity Shift
            </Link>
            <Link
              to="/circuit"
              className="hover:text-[#f5bf03] transition-colors"
            >
              Circuit Router
            </Link>
          </div>

          {/* Right: Wipe-Up Back to Top Button */}
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Scroll back to top"
            className="
              group relative isolate inline-flex items-center gap-2.5 self-start sm:self-auto
              overflow-hidden rounded-full border border-white/25 bg-black
              px-4 py-2 text-[11px] font-medium uppercase tracking-[0.2em] text-white
              transition-colors duration-300 hover:border-[#f5bf03] hover:text-black cursor-pointer
              before:absolute before:inset-0 before:-z-10 before:translate-y-full
              before:bg-gradient-to-r before:from-[#FFF3B0] before:to-[#f5bf03]
              before:transition-transform before:duration-300 before:ease-out
              hover:before:translate-y-0
            "
          >
            <span>Back to Top</span>
            <ArrowUp
              size={13}
              className="text-[#f5bf03] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:text-black"
            />
          </button>
        </div>
      </footer>
    </section>
  )
}

export default Contact