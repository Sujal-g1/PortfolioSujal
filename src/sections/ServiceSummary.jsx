import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/all";

gsap.registerPlugin(ScrollTrigger);

const ServiceSummary = () => {
  const sectionRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // Subtle travel on mobile so words stay readable inside narrow viewports
      mm.add("(max-width: 767px)", () => {
        gsap.fromTo(
          "#title-service-1",
          { xPercent: -8 },
          {
            xPercent: 8,
            ease: "none",
            scrollTrigger: {
              trigger: "#title-service-1",
              start: "top bottom",
              end: "bottom top",
              scrub: 0.6,
            },
          }
        );

        gsap.fromTo(
          "#title-service-2",
          { xPercent: 10 },
          {
            xPercent: -10,
            ease: "none",
            scrollTrigger: {
              trigger: "#title-service-2",
              start: "top bottom",
              end: "bottom top",
              scrub: 0.6,
            },
          }
        );

        gsap.fromTo(
          "#title-service-3",
          { xPercent: -12 },
          {
            xPercent: 12,
            ease: "none",
            scrollTrigger: {
              trigger: "#title-service-3",
              start: "top bottom",
              end: "bottom top",
              scrub: 0.6,
            },
          }
        );

        gsap.fromTo(
          "#title-service-4",
          { xPercent: 10 },
          {
            xPercent: -10,
            ease: "none",
            scrollTrigger: {
              trigger: "#title-service-4",
              start: "top bottom",
              end: "bottom top",
              scrub: 0.6,
            },
          }
        );
      });

      // Wider kinetic parallax on tablet & desktop
      mm.add("(min-width: 768px)", () => {
        gsap.fromTo(
          "#title-service-1",
          { xPercent: -12 },
          {
            xPercent: 16,
            ease: "none",
            scrollTrigger: {
              trigger: "#title-service-1",
              start: "top bottom",
              end: "bottom top",
              scrub: 0.8,
            },
          }
        );

        gsap.fromTo(
          "#title-service-2",
          { xPercent: 16 },
          {
            xPercent: -16,
            ease: "none",
            scrollTrigger: {
              trigger: "#title-service-2",
              start: "top bottom",
              end: "bottom top",
              scrub: 0.8,
            },
          }
        );

        gsap.fromTo(
          "#title-service-3",
          { xPercent: -22 },
          {
            xPercent: 14,
            ease: "none",
            scrollTrigger: {
              trigger: "#title-service-3",
              start: "top bottom",
              end: "bottom top",
              scrub: 0.8,
            },
          }
        );

        gsap.fromTo(
          "#title-service-4",
          { xPercent: 20 },
          {
            xPercent: -14,
            ease: "none",
            scrollTrigger: {
              trigger: "#title-service-4",
              start: "top bottom",
              end: "bottom top",
              scrub: 0.8,
            },
          }
        );
      });
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      aria-label="Service capabilities summary"
      className="relative my-16 sm:my-24 md:my-32 overflow-hidden select-none font-light leading-[1.15] tracking-tight text-center contact-text-responsive"
      style={{ fontSize: "clamp(1.75rem, 6.2vw, 5.5rem)" }}
    >
      <div className="flex flex-col gap-2 sm:gap-4 md:gap-6">
        {/* Row 1 */}
        <div id="title-service-1" className="will-change-transform">
          <p>Architecture</p>
        </div>

        {/* Row 2 */}
        <div
          id="title-service-2"
          className="flex items-center justify-center gap-2.5 sm:gap-4 md:gap-6 whitespace-nowrap will-change-transform"
        >
          <p className="font-normal">Development</p>
          <span
            aria-hidden="true"
            className="inline-block w-8 sm:w-16 md:w-28 lg:w-36 h-[2px] md:h-1 bg-gold shrink-0 rounded-full"
          />
          <p>Deployment</p>
        </div>

        {/* Row 3 */}
        <div
          id="title-service-3"
          className="flex items-center justify-center gap-2.5 sm:gap-4 md:gap-6 whitespace-nowrap will-change-transform"
        >
          <p>APIs</p>
          <span
            aria-hidden="true"
            className="inline-block w-8 sm:w-16 md:w-28 lg:w-36 h-[2px] md:h-1 bg-gold shrink-0 rounded-full"
          />
          <p className="italic">Frontends</p>
          <span
            aria-hidden="true"
            className="inline-block w-8 sm:w-16 md:w-28 lg:w-36 h-[2px] md:h-1 bg-gold shrink-0 rounded-full"
          />
          <p>Scalability</p>
        </div>

        {/* Row 4 */}
        <div id="title-service-4" className="will-change-transform">
          <p>Databases</p>
        </div>
      </div>
    </section>
  );
};

export default ServiceSummary;