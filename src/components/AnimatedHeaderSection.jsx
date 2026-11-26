
import { useRef, useEffect, useState } from 'react'
import AnimatedTextLines from './AnimatedTextLines'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'

const AnimatedHeaderSection = ({
  subTitle,
  title,
  text,
  textColor,
  withScrollTrigger = false,
}) => {
  const contextRef = useRef(null)
  const headerRef = useRef(null)

  const [currentTime, setCurrentTime] = useState('')
  const [userLocation, setUserLocation] = useState('')

  // TIME + LOCATION
  useEffect(() => {
    let isMounted = true

    const updateTime = () => {
      const time = new Intl.DateTimeFormat(undefined, {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(new Date())

      if (isMounted) setCurrentTime(time)
    }

    updateTime()
    const timeInterval = setInterval(updateTime, 1000)

    const getLocation = () => {
      if (!navigator.geolocation) {
        setUserLocation('LOCATION UNAVAILABLE')
        return
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords

          try {
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10&addressdetails=1`,
              {
                headers: {
                  'Accept-Language': 'en',
                },
              }
            )

            if (!response.ok) throw new Error('Location lookup failed')

            const data = await response.json()
            const address = data.address || {}

            const city =
              address.city ||
              address.town ||
              address.village ||
              address.municipality ||
              address.county

            if (!isMounted) return

            setUserLocation(
              city ? city.toUpperCase() : 'LOCATION FOUND'
            )
          } catch (error) {
            console.error('Reverse geocoding failed:', error)

            if (isMounted) {
              setUserLocation('LOCATION UNAVAILABLE')
            }
          }
        },
        (error) => {
          console.error('Location permission/error:', error)

          if (isMounted) {
            setUserLocation('LOCATION OFF')
          }
        },
        {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 300000,
        }
      )
    }

    getLocation()

    return () => {
      isMounted = false
      clearInterval(timeInterval)
    }
  }, [])

  // GSAP ANIMATION
  useGSAP(
    () => {
      const tl = gsap.timeline({
        scrollTrigger: withScrollTrigger
          ? {
              trigger: contextRef.current,
            }
          : undefined,
      })

      tl.from(contextRef.current, {
        y: '50vh',
        duration: 1,
        ease: 'circ.out',
      })

      tl.from(
        headerRef.current,
        {
          y: 200,
          duration: 1,
          ease: 'circ.out',
        },
        '<+0.2'
      )
    },
    { scope: contextRef }
  )

  return (
    <div
      ref={contextRef}
      className="relative w-full max-w-full overflow-x-clip"
    >

      {/* HEADER CONTENT */}

      <div
        style={{
          clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)',
        }}
        className="w-full"
      >
        <div
          ref={headerRef}
          className="
            flex flex-col justify-center
            gap-7 sm:gap-10 md:gap-16
            pt-10 sm:pt-14 md:pt-16
            w-full
          "
        >

          {/* SUBTITLE */}

          <p
            className={`
              px-5 sm:px-8 md:px-10
              text-[10px] sm:text-xs md:text-sm
              font-light uppercase
              tracking-[0.18em] sm:tracking-[0.35em] md:tracking-[0.5em]
              leading-relaxed
              ${textColor}
            `}
          >
            {subTitle}
          </p>

          {/* NAME + TIME */}

          <div
            className="
              flex flex-col
              items-start
              justify-between
              gap-5 sm:gap-4
              px-5 sm:px-8 md:px-10
              pb-2
              w-full min-w-0
              sm:flex-row sm:items-end
            "
          >

            {/* NAME */}

            <h1
              className={`
                ${textColor}
                uppercase
                banner-text-responsive
                leading-[0.85]
                tracking-[-0.055em]
                max-w-full
                min-w-0
                break-words
              `}
            >
              {title}
            </h1>

            {/* TIME + LOCATION */}

            <div
              className={`
                flex flex-wrap
                items-center
                gap-x-3 gap-y-1
                sm:justify-end
                sm:shrink-0
                font-light
                text-[10px] sm:text-xs md:text-sm
                tracking-[0.1em] sm:tracking-[0.15em]
                tabular-nums
                ${textColor}
              `}
            >
              <span className="whitespace-nowrap">
                {currentTime || '--:--:--'}
              </span>

              <span className="opacity-40 max-w-[150px] sm:max-w-[180px] truncate">
                {userLocation || 'LOCATING...'}
              </span>
            </div>

          </div>
        </div>
      </div>

      {/* DESCRIPTION */}

      <div
        className={`
          relative
          px-5 sm:px-8 md:px-10
          ${textColor}
          w-full
        `}
      >

        {/* DIVIDER */}

        <div className="w-full border-t border-current opacity-70" />

        {/* TEXT */}

        <div
          className="
            py-8 sm:py-12 md:py-16
            text-right
            w-full
          "
        >
          <AnimatedTextLines
            text={text}
            className={`
              font-light
              uppercase
              value-text-responsive
              leading-relaxed
              ${textColor}
            `}
          />
        </div>

      </div>
    </div>
  )
}

export default AnimatedHeaderSection
