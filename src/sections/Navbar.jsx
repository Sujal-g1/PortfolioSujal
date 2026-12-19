


import { useEffect, useRef, useState } from 'react'
import { socials } from '../constants'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { Link } from 'react-scroll'
import ResumeDownloadButton from '../components/ResumeDownloadButton'
import { usePWAInstall } from '../hooks/usePWAInstall'

const Navbar = () => {
    const navRef = useRef(null)
    const linksRef = useRef([])
    const contactRef = useRef(null)
    const topLineRef = useRef(null)
    const bottomLineRef = useRef(null)

    const tl = useRef(null)
    const iconTl = useRef(null)

    const [isOpen, setIsOpen] = useState(false)
    const [showBurger, setShowBurger] = useState(true)

    const { canInstall, isIOS, hasNativePrompt, promptInstall } = usePWAInstall()
    const [iosHint, setIosHint] = useState(false)

        const handleInstallClick = async () => {
            if (hasNativePrompt) {
                await promptInstall()
                closeMenu()
            } else if (isIOS) {
                setIosHint(prev => !prev)
            }
        }

    const nav = ['home', 'services', 'about', 'work', 'contact']

    // GSAP menu animation
    useGSAP(() => {
        gsap.set(navRef.current, {
            xPercent: 100,
        })

        gsap.set([linksRef.current, contactRef.current], {
            autoAlpha: 0,
            x: -25,
        })

        tl.current = gsap.timeline({
            paused: true,
        })

        tl.current
            .to(navRef.current, {
                xPercent: 0,
                duration: 0.9,
                ease: 'power4.out',
            })
            .to(
                linksRef.current,
                {
                    autoAlpha: 1,
                    x: 0,
                    stagger: 0.1,
                    duration: 0.5,
                    ease: 'power3.out',
                },
                '-=0.45'
            )
            .to(
                contactRef.current,
                {
                    autoAlpha: 1,
                    x: 0,
                    duration: 0.5,
                    ease: 'power2.out',
                },
                '-=0.2'
            )

        // Hamburger to cross animation
        iconTl.current = gsap.timeline({
            paused: true,
        })

        iconTl.current
            .to(
                topLineRef.current,
                {
                    rotate: 45,
                    y: 4,
                    duration: 0.3,
                    ease: 'power2.inOut',
                }
            )
            .to(
                bottomLineRef.current,
                {
                    rotate: -45,
                    y: -4,
                    duration: 0.3,
                    ease: 'power2.inOut',
                },
                '<'
            )

    }, { scope: navRef })

    // Hide burger when scrolling down
    useEffect(() => {
        let lastScrollY = window.scrollY

        const handleScroll = () => {
            const currentScrollY = window.scrollY

            const shouldShow =
                currentScrollY < 10 ||
                currentScrollY < lastScrollY

            setShowBurger(prev =>
                prev === shouldShow ? prev : shouldShow
            )

            lastScrollY = currentScrollY
        }

        window.addEventListener('scroll', handleScroll, {
            passive: true,
        })

        return () => {
            window.removeEventListener('scroll', handleScroll)
        }
    }, [])

    // Toggle menu
    const toggleMenu = () => {
        if (isOpen) {
            tl.current?.reverse()
            iconTl.current?.reverse()
        } else {
            tl.current?.play()
            iconTl.current?.play()
        }

        setIsOpen(prev => !prev)
    }

    // Close menu after selecting a section
    const closeMenu = () => {
        if (!isOpen) return

        tl.current?.reverse()
        iconTl.current?.reverse()
        setIsOpen(false)
    }

    return (
        <>
            {/* Navigation panel */}
            <nav
                ref={navRef}
                aria-hidden={!isOpen}
                className="
                fixed top-0 right-0 z-40
                flex flex-col justify-between
                w-full h-dvh
                pl-16 sm:pl-24 pr-8 py-24
                overflow-y-auto
                uppercase
                bg-black text-white/80

                rounded-l-[50%_50%]

                md:w-1/2
                md:px-12 md:py-28
                md:rounded-none

                lg:px-16
              "
            >
                {/* Navigation links */}
                <div className="
                    flex flex-col
                    text-5xl
                    gap-y-3
                    px-10
                    lg:px-0
                    md:text-4xl
                    lg:text-6xl
                    lg:gap-y-4
                ">
                    {nav.map((section, index) => (
                        <div
                            key={section}
                            ref={el => linksRef.current[index] = el}
                        >
                            <Link
                                to={section}
                                smooth
                                offset={0}
                                duration={1500}
                                onClick={closeMenu}
                                className="
                                    inline-block
                                    cursor-pointer
                                    transition-colors
                                    duration-300
                                    hover:text-white
                                "
                            >
                                {section}
                            </Link>
                        </div>
                    ))}
                </div>

                {/* Contact information */}
                <div
                    ref={contactRef}
                    className="
                        flex flex-col
                        justify-between
                        gap-8
                        px-10
                        lg:px-0
                        py-5
                        md:flex-row
                        md:flex-wrap
                        md:items-end
                    "
                >
                    {/* Email */}
                    <div className="font-light">
                        <p className="mb-2 tracking-wider text-white/40">
                            E-mail
                        </p>

                        <a
                            href="mailto:sujalgarg.work@gmail.com"
                            className="
                                text-base
                                tracking-wider
                                lowercase
                                transition-colors
                                duration-300
                                hover:text-white
                                sm:text-lg
                            "
                        >
                            sujalgarg.work@gmail.com
                        </a>
                    </div>

                    {/* Social media */}
                    <div className="font-light">
                        <p className="mb-2 tracking-wider text-white/40">
                            Social Media
                        </p>

                        <div className="
                            flex flex-wrap
                            gap-x-3
                            gap-y-1
                        ">
                            {socials.map((social, index) => (
                                <a
                                    key={index}
                                    href={social.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="
                                        text-sm
                                        tracking-widest
                                        uppercase
                                        transition-colors
                                        duration-300
                                        hover:text-white
                                    "
                                >
                                    {'{ '}
                                    {social.name}
                                    {' }'}
                                </a>
                            ))}
                        </div>
                    </div>

                    {/* Resume */}
                    {/* <a
                        href="/resume.pdf"
                        download="Sujal-Garg-Resume.pdf"
                        className="
                            resume-btn
                            inline-flex
                            items-center
                            justify-center
                            gap-3
                            px-5 
                            py-3
                            mt-2
                            text-[11px]
                            tracking-widest
                            border border-white/30
                            rounded-full
                            transition-all
                            duration-300
                            hover:scale-105
                            hover:border-white
                            hover:bg-white
                            hover:text-black
                        "
                    >
                        Download Resume
                        <span className="text-lg">↓</span>
                    </a> */}

                    {/* <ResumeDownloadButton /> */}

                <div className="flex flex-col items-start gap-3">
    <ResumeDownloadButton />

    {canInstall && (
        <button
            type="button"
            onClick={handleInstallClick}
            className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full border border-white/55 bg-[#121212] px-6 py-3.5 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.1em] text-white cursor-pointer transition-colors duration-300 hover:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
            {/* White Wipe-Up Fill Layer */}
            <span
                aria-hidden="true"
                className="absolute inset-0 translate-y-full bg-gradient-to-r from-white via-zinc-100 to-zinc-300 transition-transform duration-300 ease-out group-hover:translate-y-0 group-focus-visible:translate-y-0"
            />

            {/* Foreground Content */}
            <span className="relative z-10 inline-flex items-center gap-2.5 transition-colors duration-300 group-hover:text-black group-focus-visible:text-black">
                <span>Install App</span>
                <span className="text-sm text-white/80 transition-all duration-300 group-hover:translate-y-0.5 group-hover:text-black group-focus-visible:text-black">
                    ↓
                </span>
            </span>
        </button>
    )}

    {iosHint && (
        <p className="text-xs normal-case tracking-normal text-white/60">
            On iPhone/iPad: tap Share → Add to Home Screen.
        </p>
    )}
</div>


                </div>
            </nav>

            {/* Hamburger button */}
            <button
                type="button"
                onClick={toggleMenu}
                aria-label={isOpen ? 'Close navigation' : 'Open navigation'}
                aria-expanded={isOpen}
                className={`
                    fixed top-4 right-5 md:right-10
                    z-50
                    flex flex-col
                    items-center justify-center
                    gap-[7px]
                    w-14 h-14
                    md:w-20 md:h-20
                    bg-black
                    rounded-full
                    cursor-pointer
                    transition-all duration-500
                    ${showBurger || isOpen
                        ? 'opacity-100 scale-100'
                        : 'opacity-0 scale-75 pointer-events-none'
                    }
                `}
            >
                <span
                    ref={topLineRef}
                    className="
                        block w-7 md:w-8
                        h-0.5
                        bg-white
                        rounded-full
                        origin-center
                    "
                />

                <span
                    ref={bottomLineRef}
                    className="
                        block w-7 md:w-8
                        h-0.5
                        bg-white
                        rounded-full
                        origin-center
                    "
                />
            </button>
        </>
    )
}

export default Navbar






// import { useEffect, useRef, useState } from 'react'
// import { socials } from '../constants'
// import { useGSAP } from '@gsap/react'
// import gsap from 'gsap'
// import { Link } from 'react-scroll'

// const Navbar = () => {

//     const navRef = useRef(null)
//     const linksRef = useRef([])
//     const contactRef = useRef(null)
//     const topLineRef = useRef(null)
//     const bottomLineRef = useRef(null)
//     const iconTl = useRef(null)

//     const [ isOpen, setIsOpen ] = useState(false)
//     const [showBurger, setShowBurger] = useState(true);

//     const nav = ["home", "services", "about", "work", "contact"]

//     const tl = useRef(null)

//     useGSAP(()=>{
//         gsap.set(navRef.current, { xPercent: 100})
//         gsap.set([linksRef.current, contactRef.current],{
//             autoAlpha: 0, // opacity 0 and visibility hidden
//             x: -20,
//         })
//         tl.current = gsap.timeline({ paused: true })

//        tl.current.to(navRef.current,{
//             xPercent:0,
//             duration:1,
//             ease:"power3.out"
//         }).to(linksRef.current,{
//              autoAlpha:1,
//              x:0,
//              stagger:0.1,
//              duration:0.5,
//              ease:"power2.out"
//              // "<" as they are in timeline, this means start at same time
//         },"<").to(contactRef.current,{
//             autoAlpha:1,
//             x:0,
//             duration:0.5,
//             ease:"power2.out"
//         },"<+0.2")

//         iconTl.current = 
//         gsap.timeline({paused:true}).to(topLineRef.current,{
//             rotate:45,
//             y:3.3,
//             duration:0.3,
//             ease:"power2.inOut"
//         }).to(bottomLineRef.current,{
//             rotate:-45,
//             y:-3.3,
//             duration:0.3,
//             ease:"power2.inOut"
//         },"<")
//     },[])


//     useEffect(()=>{
//         let lastScrollY = window.scrollY;
//         const handleScroll=()=>{
//         const currentScrollY = window.scrollY
//         setShowBurger(currentScrollY <= lastScrollY ||currentScrollY < 10 )
//         lastScrollY = currentScrollY;
//         }
//         window.addEventListener("scroll", handleScroll, {
//          passive: true,
//         })
//         return ()=> window.removeEventListener("scroll", handleScroll)
//     },[])

//     const toggleMenu = ()=>{
//         if(isOpen) {
//             tl.current.reverse() 
//             iconTl.current.reverse()
//         }
//         else{ 
//             tl.current.play() 
//             iconTl.current.play()
//         }

//         setIsOpen(!isOpen)
//     }


//   return (
//    <>
//     <nav
//         ref={navRef}
//         className="fixed z-50 flex flex-col justify-between w-full h-full px-10 uppercase bg-black text-white/80 py-28 gap-y-10 md:w-1/2 md:left-1/2"
//          >
//            <div className="flex flex-col text-5xl gap-y-2 md:text-4xl lg:text-6xl">
//              {nav.map(
//                (section, index) => (
//                  <div key={index} ref={(el) => (linksRef.current[index] = el)}>
//                    <Link
//                      className="transition-all duration-300 cursor-pointer hover:text-white"
//                      to={`${section}`}
//                      smooth
//                      offset={0}
//                      duration={2000}
//                    >
//                      {section}
//                    </Link>
//                  </div>
//                )
//              )}
//            </div>
//            <div
//              ref={contactRef}
//              className="flex flex-col flex-wrap justify-between gap-8 md:flex-row"
//            >
//             {/* mail */}
//              <div className="font-light">
//                <p className="tracking-wider text-white/50">E-mail</p>
//                <a className="text-xl tracking-widest lowercase text-pretty"
//                href="mailto:sujalgarg.work@gmail.com">
//                   sujalgarg.work@gmail.com
//                </a>
//              </div>
//              {/* social media */}
//              <div className="font-light">
//                <p className="tracking-wider text-white/50">Social Media</p>
//                <div className="flex flex-col flex-wrap md:flex-row gap-x-2">
//                  {socials.map((social, index) => (
//                    <a
//                      key={index}
//                      href={social.href}
//                      className="text-sm leading-loose tracking-widest uppercase hover:text-white transition-colors duration-300"
//                    >
//                      {"{ "}
//                      {social.name}
//                      {" }"}
//                    </a>
//                  ))}
//                </div>
//              </div>

//              {/* resume */}
//               <a
//                 href="/resume.pdf"
//                 download="Sujal-Garg-Resume.pdf"
//                 className="
//                 resume-btn
//                 inline-flex
//                 items-center
//                 justify-center
//                 text-sm
//                 gap-3
//                 px-4
//                 py-3
//                 mt-2
//                 tracking-widest
//                 border
//                 border-transparent
//                 rounded-full
//                 transition-all
//                 duration-300
//                 hover:scale-102
//                 hover:border-white
//                 "
//               >
//                 Download Resume
//                 <span className="text-lg">↓</span>
//               </a>
             
//            </div>
//      </nav>

//          {/* buttons */}
//          <div
//            className="fixed z-50 flex flex-col items-center justify-center gap-1 transition-all duration-300 bg-black rounded-full cursor-pointer w-14 h-14 md:w-20 md:h-20 top-4 right-10"
//            onClick={toggleMenu}
//            style={
//              showBurger
//                ? { clipPath: "circle(50% at 50% 50%)" }
//                : { clipPath: "circle(0% at 50% 50%)" }
//            }
//          >
//            <span
//              ref={topLineRef}
//              className="block w-8 h-0.5 bg-white rounded-full origin-center"/>
//            <span
//              ref={bottomLineRef}
//              className="block w-8 h-0.5 bg-white rounded-full origin-center" />
//          </div>
   
   
//    </>
//   )
// }

// export default Navbar




