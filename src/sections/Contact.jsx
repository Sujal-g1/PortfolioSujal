import { useRef } from "react"
import { Link } from "react-router-dom"
import { useGSAP } from "@gsap/react"
import AnimatedHeaderSection from "../components/AnimatedHeaderSection"
import Marquee from "../components/Marquee"
import { socials } from "../constants"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/all"
import ResumeDownloadButton from "../components/ResumeDownloadButton"
import DirectChatBanner from "../components/DirectChatBanner"

gsap.registerPlugin(ScrollTrigger)

const Contact = () => {
  const sectionRef = useRef(null)

  const text = `Have a question or a project idea?
  I’d love to hear from you and discuss how we can bring it to life!
  `

  const items = [
    "just imagine, I code",
    "just imagine, I code",
    "just imagine, I code",
    "just imagine, I code",
    "just imagine, I code",
  ]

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
            {/* E-mail */}
            <div className="social-link flex flex-col">
              <h2 className="text-[22px] sm:text-[26px] lg:text-[32px] leading-none text-white/90">
                E-mail
              </h2>
              <div className="w-full h-px my-3 bg-white/30" />
              <a
                href="mailto:sujalgarg.work@gmail.com"
                className="text-base sm:text-xl tracking-widest lowercase break-all text-white/80 hover:text-[#f5bf03] transition-colors duration-300"
              >
                sujalgarg.work@gmail.com
              </a>
            </div>

            {/* Social Media */}
            <div className="social-link flex flex-col">
              <h2 className="text-[22px] sm:text-[26px] lg:text-[32px] leading-none text-white/90">
                Social Media
              </h2>
              <div className="w-full h-px my-3 bg-white/30" />
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {socials.map((social, idx) => (
                  <a
                    key={idx}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs leading-loose tracking-widest uppercase md:text-sm text-white/75 hover:text-white transition-colors duration-200"
                  >
                    {"{ "}
                    {social.name}
                    {" }"}
                  </a>
                ))}
              </div>
            </div>

            {/* Resume */}
            <div className="social-link flex flex-col items-start">
              <h2 className="text-[22px] sm:text-[26px] lg:text-[32px] leading-none text-white/90">
                Resume
              </h2>
              <div className="w-full h-px my-3 bg-white/30" />
              <ResumeDownloadButton />
            </div>

              <DirectChatBanner />
          </div>
        </div>
      </div>

      <Marquee items={items} className="text-white bg-transparent py-4 sm:py-6" />
    </section>
  )
}

export default Contact