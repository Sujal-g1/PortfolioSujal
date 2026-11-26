import { useState, useRef } from "react"
import AnimatedHeaderSection from "../components/AnimatedHeaderSection"
import { projects } from "../constants"
import { Icon } from "@iconify/react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/all"
import { useGSAP } from "@gsap/react"

gsap.registerPlugin(ScrollTrigger)

const Works = () => {
  const [currentIdx, setCurrentIdx] = useState(null)

  const sectionRef = useRef(null)
  const previewRef = useRef(null)
  const moveX = useRef(null)
  const moveY = useRef(null)

  const projectRefs = useRef([])
  const descriptionRefs = useRef([])

  const text = `Featured projects that have been meticulously
  crafted with passion to drive
  results & impact`

  useGSAP(
    () => {
      if (previewRef.current) {
        moveX.current = gsap.quickTo(previewRef.current, "x", {
          duration: 0.9,
          ease: "power3.out",
        })

        moveY.current = gsap.quickTo(previewRef.current, "y", {
          duration: 1.1,
          ease: "power3.out",
        })
      }

      const validCards = projectRefs.current.filter(Boolean)
      if (validCards.length > 0) {
        gsap.from(validCards, {
          y: 48,
          opacity: 0,
          duration: 0.75,
          stagger: 0.14,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 80%",
            once: true,
          },
        })
      }
    },
    { scope: sectionRef }
  )

  const handleMouseEnter = (idx) => {
    if (window.innerWidth < 768) return

    setCurrentIdx(idx)

    const project = projectRefs.current[idx]
    const description = descriptionRefs.current[idx]

    if (project) {
      gsap.to(project, {
        paddingTop: 28,
        paddingBottom: 28,
        duration: 0.35,
        ease: "power3.out",
      })
    }

    if (description) {
      gsap.fromTo(
        description,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.35,
          delay: 0.08,
          ease: "power3.out",
        }
      )
    }

    if (previewRef.current) {
      gsap.to(previewRef.current, {
        opacity: 1,
        scale: 1,
        duration: 0.25,
        ease: "power2.out",
      })
    }
  }

  const handleMouseLeave = (idx) => {
    if (window.innerWidth < 768) return

    const project = projectRefs.current[idx]
    const description = descriptionRefs.current[idx]

    if (description) {
      gsap.to(description, {
        opacity: 0,
        y: 12,
        duration: 0.2,
        ease: "power2.in",
      })
    }

    if (project) {
      gsap.to(project, {
        paddingTop: 20,
        paddingBottom: 20,
        duration: 0.35,
        ease: "power3.inOut",
      })
    }

    if (previewRef.current) {
      gsap.to(previewRef.current, {
        opacity: 0,
        scale: 0.94,
        duration: 0.25,
        ease: "power2.out",
      })
    }

    setCurrentIdx(null)
  }

  const handleMouseMove = (e) => {
    if (window.innerWidth < 768 || !moveX.current || !moveY.current) return

    const previewWidth = previewRef.current?.offsetWidth || 360
    const previewHeight = previewRef.current?.offsetHeight || 240
    const pad = 24

    const clampedX = Math.min(
      Math.max(e.clientX + pad, pad),
      window.innerWidth - previewWidth - pad
    )
    const clampedY = Math.min(
      Math.max(e.clientY + pad, pad),
      window.innerHeight - previewHeight - pad
    )

    moveX.current(clampedX)
    moveY.current(clampedY)
  }

  return (
    <section
      ref={sectionRef}
      id="work"
      className="flex flex-col min-h-screen overflow-x-clip"
    >
      <AnimatedHeaderSection
        subTitle="Logic meets Aesthetics, Seamlessly"
        title="Works"
        text={text}
        textColor="text-black"
        withScrollTrigger={true}
      />

      <div
        className="relative flex flex-col font-light"
        onMouseMove={handleMouseMove}
      >
        {projects.map((project, idx) => (
          <a
            key={project.id}
            ref={(el) => (projectRefs.current[idx] = el)}
            href={project.href}
            target="_blank"
            rel="noopener noreferrer"
            className="relative flex flex-col gap-3 sm:gap-4 py-5 cursor-pointer group"
            onMouseEnter={() => handleMouseEnter(idx)}
            onMouseLeave={() => handleMouseLeave(idx)}
          >
            {/* Hover background on desktop */}
            <div className="absolute inset-0 bg-black -z-10 opacity-0 transition-opacity duration-300 md:group-hover:opacity-100" />

            {/* Title row */}
            <div className="flex items-center justify-between gap-4 px-5 sm:px-8 md:px-10 text-black transition-all duration-300 md:group-hover:px-12 md:group-hover:text-white">
              <h2 className="text-xl sm:text-2xl lg:text-[32px] leading-tight">
                {project.name}
              </h2>

              <Icon
                icon="lucide:arrow-up-right"
                className="shrink-0 size-5 md:size-6 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </div>

            {/* Divider */}
            <div className="w-full h-px bg-black/20 md:bg-black/80" />

            {/* Frameworks */}
            <div className="flex flex-wrap px-5 sm:px-8 md:px-10 text-[11px] sm:text-xs md:text-sm leading-relaxed uppercase transition-all duration-300 gap-x-3 sm:gap-x-5 gap-y-1 md:group-hover:px-12">
              {project.frameworks.map((framework) => (
                <p
                  key={framework.id}
                  className="text-black/80 transition-colors duration-300 md:text-black md:group-hover:text-white"
                >
                  {framework.name}
                </p>
              ))}
            </div>

            {/* Desktop hover description */}
            <div
              ref={(el) => (descriptionRefs.current[idx] = el)}
              className="hidden md:block px-10 pt-2 md:px-12 md:max-w-2xl lg:max-w-3xl"
              style={{
                opacity: 0,
                transform: "translateY(14px)",
              }}
            >
              <p className="text-base leading-relaxed text-white/75 lg:text-lg">
                {project.description}
              </p>
            </div>

            {/* Mobile & small-screen preview card */}
            <div className="px-5 sm:px-8 md:hidden mt-1">
              <div className="relative w-full h-56 sm:h-72 overflow-hidden rounded-xl bg-zinc-900">
                <img
                  src={project.image}
                  alt={`${project.name} preview`}
                  loading="lazy"
                  className="object-cover w-full h-full"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
                />
                <p className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-xs sm:text-sm leading-relaxed text-white/95 line-clamp-3">
                  {project.description}
                </p>
              </div>
            </div>
          </a>
        ))}
      </div>

      {/* Desktop floating preview image */}
      <div
        ref={previewRef}
        aria-hidden="true"
        className="fixed top-0 left-0 z-50 hidden md:block pointer-events-none w-80 lg:w-96 xl:w-[28rem] aspect-video overflow-hidden rounded-lg border-4 border-black bg-zinc-950 shadow-2xl opacity-0"
      >
        {currentIdx !== null && projects[currentIdx] && (
          <img
            src={projects[currentIdx].image}
            alt={`${projects[currentIdx].name} preview`}
            className="object-cover w-full h-full"
          />
        )}
      </div>
    </section>
  )
}

export default Works