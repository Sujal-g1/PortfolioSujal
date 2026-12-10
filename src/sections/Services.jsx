import { useRef } from "react"
import AnimatedHeaderSection from "../components/AnimatedHeaderSection"
import { servicesData } from "../constants"
import { useGSAP } from "@gsap/react"
import { useMediaQuery } from "react-responsive"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/all"

gsap.registerPlugin(ScrollTrigger)

const Services = () => {
  const sectionRef = useRef(null)
  const serviceRef = useRef([])
  const isDesktop = useMediaQuery({ minWidth: "48rem" }) // 768px

  const text = `I make creative websites that feels real`

  useGSAP(
    () => {
      const cards = serviceRef.current.filter(Boolean)

      cards.forEach((el) => {
        gsap.from(el, {
          y: isDesktop ? 120 : 60,
          opacity: 0,
          duration: 0.85,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: el,
            start: "top 85%",
            once: true,
          },
        })
      })
    },
    { scope: sectionRef, dependencies: [isDesktop] }
  )

  return (
    <section
      ref={sectionRef}
      id="services"
      className="min-h-screen bg-black text-white rounded-t-3xl md:rounded-t-[3rem] pb-16 md:pb-24"
    >
      <AnimatedHeaderSection
        subTitle="Behind the Screen, Beyond the Scene"
        title="Services"
        text={text}
        textColor="text-white"
        withScrollTrigger={true}
      />

      <div className="relative">
        {servicesData.map((service, idx) => (
          <div
            ref={(ele) => (serviceRef.current[idx] = ele)}
            key={service.title || idx}
            className="sticky px-5 pt-6 pb-10 sm:px-8 sm:pt-8 sm:pb-12 md:px-10 lg:px-14 bg-black border-t border-white/25 transition-colors duration-300 shadow-[0_-12px_32px_rgba(0,0,0,0.85)]"
            style={
              isDesktop
                ? {
                    top: `calc(10vh + ${idx * 4.5}rem)`,
                    marginBottom: `${(servicesData.length - idx - 1) * 4.5}rem`,
                  }
                : {
                    top: `calc(4.5rem + ${idx * 0.75}rem)`,
                  }
            }
          >
            <div className="flex flex-col gap-5 sm:gap-6 font-light max-w-6xl">
              {/* Header row with service number + title */}
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-light tracking-tight text-white">
                  {service.title}
                </h2>
                <span className="text-xs sm:text-sm tracking-[0.25em] uppercase text-[#f5bf03] shrink-0">
                  0{idx + 1}
                </span>
              </div>

              {/* Service description */}
              <p className="text-sm sm:text-base md:text-xl lg:text-2xl tracking-wide sm:tracking-wider leading-relaxed text-white/60 max-w-4xl text-pretty">
                {service.description}
              </p>

              {/* Deliverables / Sub-items */}
              <div className="flex flex-col gap-2 sm:gap-3 pt-1 text-base sm:text-xl md:text-2xl lg:text-3xl text-white/85">
                {service.items.map((item, itemIdx) => (
                  <div
                    key={`item-${idx}-${itemIdx}`}
                    className="group/item"
                  >
                    <h3 className="flex items-baseline py-1 transition-transform duration-300 group-hover/item:translate-x-2">
                      <span className="mr-4 sm:mr-8 md:mr-12 text-xs sm:text-sm md:text-lg tracking-widest text-white/35 group-hover/item:text-[#f5bf03] transition-colors duration-300 shrink-0">
                        0{itemIdx + 1}
                      </span>
                      <span className="group-hover/item:text-white transition-colors duration-300">
                        {item.title}
                      </span>
                    </h3>

                    {itemIdx < service.items.length - 1 && (
                      <div className="w-full h-px my-2 bg-white/15" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export default Services