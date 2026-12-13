import { memo, useEffect, useMemo, useRef, useState } from "react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/all"
import { useGSAP } from "@gsap/react"
import { ArrowRight, ArrowUpRight } from "lucide-react"
import AnimatedHeaderSection from "../components/AnimatedHeaderSection"

gsap.registerPlugin(ScrollTrigger)

const LEVEL_CLASSES = [
  "bg-white/[0.04] border-white/[0.08]", // 0 commits — subtle empty slot
  "bg-[#5A440C] border-[#7A5D12]/70", // level 1 — deep antique bronze-gold
  "bg-[#9A7613] border-[#B88F19]/80", // level 2 — rich warm gold
  "bg-[#D4A418] border-[#f5bf03]", // level 3 — vibrant metallic gold
  "bg-[#f5bf03] border-[#FFE58F] shadow-[0_0_12px_rgba(245,191,3,0.55)]", // level 4 — bright peak gold
]

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]

const formatReadableDate = (isoDate) => {
  const date = new Date(`${isoDate}T00:00:00`)
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

const GithubActivity = ({ username = "Sujal-g1" }) => {
  const [weeks, setWeeks] = useState([])
  const [totalContributions, setTotalContributions] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [hoveredDay, setHoveredDay] = useState(null)
  const [hasScrolled, setHasScrolled] = useState(false)

  const sectionRef = useRef(null)
  const contentRef = useRef(null)
  const gridWrapperRef = useRef(null)

  const headerText = `Consistent daily commits and open-source
  iterations shipped over the
  past 52 weeks`

  // Fetch GitHub contribution calendar
  useEffect(() => {
    let active = true

    const fetchContributions = async () => {
      try {
        setLoading(true)
        setError(false)

        const res = await fetch(
          `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}?y=last`
        )
        if (!res.ok) throw new Error("Failed to load GitHub contributions")

        const json = await res.json()
        if (!active) return

        const days = Array.isArray(json.contributions) ? json.contributions : []
        const total =
          json.total?.lastYear ??
          days.reduce((sum, d) => sum + (Number(d.count) || 0), 0)

        const groupedWeeks = []
        let currentWeek = []

        if (days.length > 0) {
          const firstDayOfWeek = new Date(`${days[0].date}T00:00:00`).getDay()
          for (let pad = 0; pad < firstDayOfWeek; pad++) {
            currentWeek.push(null)
          }
        }

        for (const day of days) {
          currentWeek.push(day)
          if (currentWeek.length === 7) {
            groupedWeeks.push(currentWeek)
            currentWeek = []
          }
        }

        if (currentWeek.length > 0) {
          while (currentWeek.length < 7) currentWeek.push(null)
          groupedWeeks.push(currentWeek)
        }

        setWeeks(groupedWeeks)
        setTotalContributions(total)
      } catch (err) {
        console.error("GitHub calendar error:", err)
        if (active) setError(true)
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchContributions()
    return () => {
      active = false
    }
  }, [username])

  // Compute streaks, peak day & month markers
  const { longestStreak, activeDaysCount, peakDay, monthLabels } = useMemo(() => {
    const flatDays = weeks.flat().filter(Boolean)
    let longest = 0
    let running = 0
    let activeCount = 0
    let highest = null

    for (const day of flatDays) {
      if (day.count > 0) {
        activeCount += 1
        running += 1
        if (running > longest) longest = running
        if (!highest || day.count > highest.count) highest = day
      } else {
        running = 0
      }
    }

    const labels = []
    let lastMonth = -1
    weeks.forEach((week, weekIndex) => {
      const firstValid = week.find(Boolean)
      if (!firstValid) return
      const month = new Date(`${firstValid.date}T00:00:00`).getMonth()
      if (month !== lastMonth) {
        labels.push({ weekIndex, label: MONTH_NAMES[month] })
        lastMonth = month
      }
    })

    return {
      longestStreak: longest,
      activeDaysCount: activeCount,
      peakDay: highest,
      monthLabels: labels,
    }
  }, [weeks])

  // GSAP ScrollTrigger animations matching Services & Works
  useGSAP(
    () => {
      if (contentRef.current) {
        gsap.from(contentRef.current, {
          y: 60,
          opacity: 0,
          duration: 0.85,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: contentRef.current,
            start: "top 85%",
            once: true,
          },
        })
      }
    },
    { scope: sectionRef }
  )

  useGSAP(
    () => {
      if (loading || !gridWrapperRef.current) return
      const cols = gridWrapperRef.current.querySelectorAll(".gh-week-col")
      if (!cols.length) return

      gsap.fromTo(
        cols,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.5,
          stagger: 0.01,
          ease: "power2.out",
          clearProps: "transform",
        }
      )
    },
    { scope: sectionRef, dependencies: [loading, weeks.length] }
  )

  const handleGridScroll = (e) => {
    if (!hasScrolled && e.currentTarget.scrollLeft > 12) {
      setHasScrolled(true)
    }
  }

  return (
    <section
      ref={sectionRef}
      id="github"
      className="w-full bg-black text-white rounded-b-3xl md:rounded-b-[3rem] pb-20 md:pb-28 overflow-x-clip select-none"
    >
      {/* Matching Portfolio Animated Header */}
      <AnimatedHeaderSection
        subTitle="Proof of Work, Every Day"
        title="Commits"
        text={headerText}
        textColor="text-white"
        withScrollTrigger={true}
      />

      <div ref={contentRef} className="font-light">
        {/* Full-bleed Architectural Index Strip */}
        <div className="border-t border-white/25 px-5 py-6 sm:px-8 md:px-10 lg:px-14">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            {/* Inline Editorial Metrics */}
            <div className="grid grid-cols-3 gap-6 sm:flex sm:flex-wrap sm:items-center sm:gap-10 md:gap-14">
              <div>
                <span className="block text-[10px] sm:text-xs tracking-[0.25em] uppercase text-[#f5bf03]">
                  01 / Yearly
                </span>
                <p className="mt-1 text-xl sm:text-2xl md:text-3xl font-light tracking-tight text-white tabular-nums">
                  {loading ? "—" : totalContributions.toLocaleString("en-IN")}
                  <span className="ml-2 text-xs sm:text-sm text-white/45 font-normal">
                    commits
                  </span>
                </p>
              </div>

              <div className="hidden sm:block h-8 w-px bg-white/15" />

              <div>
                <span className="block text-[10px] sm:text-xs tracking-[0.25em] uppercase text-white/40">
                  02 / Streak
                </span>
                <p className="mt-1 text-xl sm:text-2xl md:text-3xl font-light tracking-tight text-white tabular-nums">
                  {loading ? "—" : `${longestStreak}d`}
                  <span className="ml-2 text-xs sm:text-sm text-white/45 font-normal">
                    longest
                  </span>
                </p>
              </div>

              <div className="hidden sm:block h-8 w-px bg-white/15" />

              <div>
                <span className="block text-[10px] sm:text-xs tracking-[0.25em] uppercase text-white/40">
                  03 / Peak
                </span>
                <p className="mt-1 text-xl sm:text-2xl md:text-3xl font-light tracking-tight text-white tabular-nums">
                  {loading ? "—" : `${peakDay?.count || 0}`}
                  <span className="ml-2 text-xs sm:text-sm text-white/45 font-normal">
                    in a day
                  </span>
                </p>
              </div>
            </div>

            {/* Wipe-Up GitHub Profile Link */}
            <a
              href={`https://github.com/${username}`}
              target="_blank"
              rel="noopener noreferrer"
              className="
                group relative isolate inline-flex items-center gap-3 self-start lg:self-center
                overflow-hidden rounded-full border border-white/35 px-6 py-3
                text-xs font-medium uppercase tracking-[0.2em] text-white
                transition-all duration-300 hover:border-white hover:text-black
                before:absolute before:inset-0 before:-z-10 before:translate-y-full
                before:bg-white before:transition-transform before:duration-500
                before:ease-[cubic-bezier(0.22,1,0.36,1)] hover:before:translate-y-0
              "
            >
              <span>@{username}</span>
              <ArrowUpRight
                size={15}
                className="text-[#f5bf03] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-black"
              />
            </a>
          </div>
        </div>

        {/* Hairline Divider */}
        <div className="w-full h-px bg-white/15" />

        {/* Full-Width Contribution Matrix Row */}
        <div className="px-5 pt-7 pb-6 sm:px-8 md:px-10 lg:px-14">
          {/* Top Inspect & Legend Bar */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="h-5 flex items-center">
              {hoveredDay ? (
                <p className="tracking-wider text-white">
                  <span className="text-[#f5bf03] font-medium tabular-nums">
                    {hoveredDay.count}{" "}
                    {hoveredDay.count === 1 ? "contribution" : "contributions"}
                  </span>{" "}
                  <span className="text-white/50">
                    — {formatReadableDate(hoveredDay.date)}
                  </span>
                </p>
              ) : (
                <p className="uppercase tracking-[0.2em] text-[11px] text-white/40">
                  {loading
                    ? "Syncing GitHub graph..."
                    : `${activeDaysCount} active shipping days logged`}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-white/40">
              <span>Less</span>
              <div className="flex items-center gap-1.5">
                {LEVEL_CLASSES.map((cls, i) => (
                  <span
                    key={i}
                    className={`h-2.5 w-2.5 rounded-[2px] border ${cls}`}
                  />
                ))}
              </div>
              <span>More</span>
            </div>
          </div>

          {/* Fluid 53-Column Matrix */}
          {loading ? (
            <div className="grid grid-cols-12 sm:grid-cols-26 gap-1.5 py-4">
              {Array.from({ length: 182 }).map((_, i) => (
                <div
                  key={i}
                  className="aspect-square rounded-[2px] bg-white/[0.05] animate-pulse"
                />
              ))}
            </div>
          ) : error ? (
            <div className="flex h-36 flex-col items-center justify-center border border-white/15 rounded-xl text-center px-4">
              <p className="text-sm text-white/60">
                Unable to reach GitHub right now.
              </p>
              <a
                href={`https://github.com/${username}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 text-xs uppercase tracking-[0.2em] text-[#f5bf03] underline underline-offset-4"
              >
                Open GitHub Profile
              </a>
            </div>
          ) : (
            <>
              <div className="relative">
                <div
                  ref={gridWrapperRef}
                  onScroll={handleGridScroll}
                  onMouseLeave={() => setHoveredDay(null)}
                  className="no-scrollbar overflow-x-auto pb-1"
                >
                  <div className="min-w-[740px] w-full">
                    {/* Month Headers */}
                    <div
                      className="mb-2.5 grid gap-1 text-[11px] uppercase tracking-[0.15em] text-white/40"
                      style={{
                        gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {weeks.map((_, wIdx) => {
                        const found = monthLabels.find((m) => m.weekIndex === wIdx)
                        return (
                          <span key={wIdx} className="truncate">
                            {found ? found.label : ""}
                          </span>
                        )
                      })}
                    </div>

                    {/* Contribution Cells */}
                    <div
                      className="grid gap-1 sm:gap-1.5"
                      style={{
                        gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {weeks.map((week, wIdx) => (
                        <div
                          key={wIdx}
                          className="gh-week-col grid grid-rows-7 gap-1 sm:gap-1.5"
                        >
                          {week.map((day, dIdx) => {
                            if (!day) {
                              return (
                                <div
                                  key={`empty-${wIdx}-${dIdx}`}
                                  className="aspect-square w-full"
                                />
                              )
                            }

                            const level = Math.min(4, Math.max(0, day.level ?? 0))
                            const isHovered = hoveredDay?.date === day.date

                            return (
                              <button
                                key={day.date}
                                type="button"
                                onMouseEnter={() => setHoveredDay(day)}
                                onFocus={() => setHoveredDay(day)}
                                aria-label={`${day.count} contributions on ${day.date}`}
                                className={`aspect-square w-full rounded-[2px] sm:rounded-[3px] border transition-transform duration-150 focus:outline-none ${
                                  LEVEL_CLASSES[level]
                                } ${isHovered ? "ring-1 ring-white scale-125 z-10" : ""}`}
                              />
                            )
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Mobile-only right-edge gradient hint */}
                <div
                  aria-hidden="true"
                  className={`sm:hidden pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-black via-black/65 to-transparent transition-opacity duration-300 ${
                    hasScrolled ? "opacity-0" : "opacity-100"
                  }`}
                />
              </div>

              {/* Mobile-only scroll cue positioned cleanly below the bar */}
              <div
                className={`sm:hidden mt-3 flex items-center justify-end gap-1.5 text-[10px] uppercase tracking-[0.22em] text-[#f5bf03] transition-opacity duration-300 ${
                  hasScrolled ? "opacity-0 pointer-events-none" : "opacity-100"
                }`}
              >
                <span>Scroll right</span>
                <ArrowRight size={12} className="animate-pulse" />
              </div>
            </>
          )}
        </div>

        {/* Bottom Hairline Divider */}
        <div className="w-full h-px bg-white/15" />
      </div>
    </section>
  )
}

export default memo(GithubActivity)