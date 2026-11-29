


import { useRef, useState } from "react"
import AnimatedHeaderSection from "../components/AnimatedHeaderSection"
import AnimatedTextLines from "../components/AnimatedTextLines"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/all"
import { LineDotTopVertical } from "lucide-react"


gsap.registerPlugin(ScrollTrigger)

const About = () => {
  const sectionRef = useRef(null)
  const imgWrapRef = useRef(null)
  const imgRef = useRef(null)
  const [isImageHovered, setIsImageHovered] = useState(false)

  const text = `Passionate about clean architecture
  I build scalable, high-performance solutions 
  from prototype to production.`

const aboutBio = `Good software feels alive on the surface and holds up under pressure underneath. I’m a full-stack engineer who builds end-to-end across that boundary—pairing sharp, responsive interfaces with dependable APIs, data models, auth, and real-time pipelines.
I’m drawn to problems where speed, trust, and real-world stakes meet: privacy-first communication powered by real-time chat and WebRTC, practical AI built into healthcare workflows, and connected mobility platforms driven by live tracking and smart telemetry.`

const offClockItems = [
  { icon:  <LineDotTopVertical />, text: 'Prototyping fresh stacks and fast product experiments' },
  { icon: '🧠', text: 'Digging into AI systems, architecture, and cleaner ways to handle complexity' },
  { icon: '💻', text: 'Shipping side projects that stretch unfamiliar engineering edges' },
  { icon: '🎨', text: 'Obsessing over UI feel, motion, and visual rhythm until every detail clicks' },
  { icon: '🚀', text: 'Building, breaking things, learning fast, and rebuilding sharper' },
]

  useGSAP(
    () => {
      // Subtle section exit scale on scroll
      gsap.to(sectionRef.current, {
        scale: 0.96,
        ease: "power1.inOut",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "bottom 85%",
          end: "bottom 20%",
          scrub: 0.7,
        },
      })

      // Clip-path reveal for portrait image
      if (imgRef.current) {
        gsap.set(imgRef.current, {
          clipPath: "polygon(0 100%, 100% 100%, 100% 100%, 0% 100%)",
          scale: 1.08,
        })

        gsap.to(imgRef.current, {
          clipPath: "polygon(0 0%, 100% 0%, 100% 100%, 0% 100%)",
          scale: 1,
          duration: 1.35,
          ease: "power4.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: imgRef.current,
            start: "top 82%",
            once: true,
          },
        })
      }

      // Gentle vertical parallax on portrait wrapper
      if (imgWrapRef.current) {
        gsap.fromTo(
          imgWrapRef.current,
          { y: 24 },
          {
            y: -24,
            ease: "none",
            scrollTrigger: {
              trigger: imgWrapRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.8,
            },
          }
        )
      }

      // Staggered highlight chips
      gsap.from(".about-pill", {
        y: 20,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: ".about-highlights",
          start: "top 85%",
          once: true,
        },
      })
    },
    { scope: sectionRef }
  )

  const focusAreas = [
    "Full-Stack Web",
    "Real-Time & WebRTC",
    "AI Workflows",
    "System Design",
  ]

  return (
    <section
      ref={sectionRef}
      id="about"
      className="min-h-screen bg-black text-white rounded-b-3xl md:rounded-b-[3rem] overflow-x-clip pb-16 sm:pb-24 lg:pb-28"
    >
      <AnimatedHeaderSection
        subTitle="Code with purpose, Built to scale"
        title="About"
        text={text}
        textColor="text-white"
        withScrollTrigger={true}
      />

      <div className="px-5 sm:px-8 md:px-10 lg:px-14">
        <div className="flex flex-col lg:flex-row items-center lg:items-start justify-between gap-10 sm:gap-12 lg:gap-16">
          {/* Portrait Column */}
          <div
            ref={imgWrapRef}
            onPointerEnter={() => setIsImageHovered(true)}
            onPointerLeave={() => setIsImageHovered(false)}
            className="w-full max-w-[280px] sm:max-w-xs md:max-w-sm lg:w-[38%] lg:max-w-md shrink-0 will-change-transform cursor-pointer"
          >
            <div
              className={`relative p-2 rounded-3xl border bg-zinc-950/80 transition-all duration-500 ${
                isImageHovered
                  ? "border-white/15 shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
                  : "border-white/15 shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
              }`}
            >
                 {/* ? "border-[#f5bf03]/60 shadow-[0_20px_60px_rgba(245,191,3,0.16)]" */}
              <img
                ref={imgRef}
                src="images/img.png"
                alt="Sujal Garg"
                loading="lazy"
                className="w-full aspect-[4/5] object-cover rounded-2xl will-change-transform"
              />
            </div>
          </div>

          {/* Bio & Focus Column */}
          <div className="w-full lg:flex-1 flex flex-col gap-5 sm:gap-6">
            {/* Main Editorial Bio */}
            <div className="text-[15px] sm:text-xl md:text-2xl lg:text-[1.65rem] leading-[1.65] sm:leading-relaxed font-light tracking-normal sm:tracking-wide text-white/75">
              <AnimatedTextLines text={aboutBio} className="w-full" />
            </div>

            {/* Interactive Divider Line with Image-Hover Lighting */}
            <div
              aria-hidden="true"
              className="relative w-full h-[1px] my-1 overflow-hidden bg-white/15"
            >
              <span
                className={`block h-full w-full transition-all duration-700 ease-out ${
                  isImageHovered
                    ? "opacity-100 scale-x-100 shadow-[0_0_14px_2px_rgba(245,191,3,0.75)]"
                    : "opacity-0 scale-x-0"
                }`}
                style={{
                  transformOrigin: "left center",
                  background:
                    "linear-gradient(90deg, rgba(245,191,3,0.2) 0%, #f5bf03 50%, rgba(245,191,3,0.15) 100%)",
                }}
              />
            </div>

            {/* Off The Clock */}
            <div className="pt-1">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-white/40 mb-3">
                When I’m Off The Clock
              </p>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                {offClockItems.map((item) => (
                  <li
                    key={item.text}
                    className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2.5 text-xs sm:text-sm leading-snug text-white/75"
                  >
                    <span className="shrink-0 text-sm sm:text-base leading-none mt-0.5">
                      {/* {item.icon} */}
                      <LineDotTopVertical />
                    </span>
                    <span>{item.text}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Focus Pills */}
            <div className="about-highlights pt-4 border-t border-white/15">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-white/40 mb-3">
                Core Focus
              </p>
              <div className="flex flex-wrap gap-1.5 sm:gap-2.5">
                {focusAreas.map((item) => (
                  <span
                    key={item}
                    className="about-pill px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-[11px] sm:text-sm tracking-wide sm:tracking-wider uppercase rounded-full border border-white/15 bg-white/[0.03] text-white/80 hover:border-[#f5bf03]/70  transition-colors duration-300"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default About