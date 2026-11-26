import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { skillGroups } from "../constants";

gsap.registerPlugin(ScrollTrigger);

const Skills = () => {
  const sectionRef = useRef(null);
  const rowsRef = useRef([]);

  useGSAP(
    () => {
      const rows = rowsRef.current.filter(Boolean);

      if (rows.length > 0) {
        gsap.from(rows, {
          y: 56,
          opacity: 0,
          stagger: 0.12,
          duration: 0.85,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 78%",
            once: true,
          },
        });
      }

      const listeners = [];

      rows.forEach((row) => {
        const title = row.querySelector(".skill-title");
        const number = row.querySelector(".skill-number");

        if (!title || !number) return;

        const moveTitleX = gsap.quickTo(title, "x", {
          duration: 0.3,
          ease: "power2.out",
        });

        const tintNumber = gsap.quickTo(number, "color", {
          duration: 0.25,
          ease: "power2.out",
        });

        const onEnter = () => {
          moveTitleX(12);
          tintNumber("#f5bf03");
        };

        const onLeave = () => {
          moveTitleX(0);
          tintNumber("rgba(255, 255, 255, 0.35)");
        };

        row.addEventListener("mouseenter", onEnter);
        row.addEventListener("mouseleave", onLeave);
        listeners.push({ row, onEnter, onLeave });
      });

      return () => {
        listeners.forEach(({ row, onEnter, onLeave }) => {
          row.removeEventListener("mouseenter", onEnter);
          row.removeEventListener("mouseleave", onLeave);
        });
      };
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      id="skills"
      className="min-h-screen px-5 py-20 overflow-x-clip text-white bg-black sm:px-8 sm:py-24 md:px-10 lg:px-14 md:py-32"
    >
      {/* Header */}
      <div className="mb-14 sm:mb-20 md:mb-28">
        <p className="mb-3 sm:mb-4 text-xs sm:text-sm tracking-[0.25em] sm:tracking-[0.3em] uppercase text-white/40">
          What I work with
        </p>

        <h2 className="text-[16vw] leading-[0.85] tracking-tight font-light sm:text-[13vw] md:text-[10vw] uppercase">
          Skills<span className="text-gold">.</span>
        </h2>
      </div>

      {/* Skills Rows */}
      <div className="border-t border-white/25">
        {skillGroups.map((group, index) => (
          <div
            key={group.number}
            ref={(el) => (rowsRef.current[index] = el)}
            className="group py-6 sm:py-8 md:py-10 border-b border-white/15"
          >
            <div className="flex flex-col gap-3 sm:gap-4 md:flex-row md:items-baseline md:gap-8 lg:gap-12">
              {/* Number */}
              <span
                className="skill-number text-xs sm:text-sm tracking-widest text-white/35 md:w-14 lg:w-16 shrink-0"
              >
                {group.number}
              </span>

              {/* Category */}
              <div className="md:w-[30%] lg:w-[28%] shrink-0">
                <h3 className="skill-title text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-light leading-tight will-change-transform">
                  {group.title}
                </h3>
              </div>

              {/* Skills List */}
              <div className="flex flex-wrap items-center gap-x-2.5 sm:gap-x-3 gap-y-1.5 sm:gap-y-2 text-sm sm:text-base md:text-xl lg:text-2xl font-light text-white/65 md:flex-1">
                {group.skills.map((skill, skillIndex) => (
                  <span
                    key={skill}
                    className="inline-flex items-center group-hover:text-white/90 transition-colors duration-300"
                  >
                    <span>{skill}</span>
                    {skillIndex !== group.skills.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="ml-2.5 sm:ml-3 text-gold/70 select-none"
                      >
                        /
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Statement */}
      <div className="flex justify-start sm:justify-end mt-12 sm:mt-16 md:mt-20">
        <p className="max-w-md text-sm sm:text-base md:text-lg leading-relaxed tracking-wide text-left sm:text-right text-white/45">
          Always learning, always building — with a focus on creating
          software that is useful, reliable, and enjoyable to use.
        </p>
      </div>
    </section>
  );
};

export default Skills;