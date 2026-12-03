import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Clock3,
  Eye,
  Globe2,
  LoaderCircle,
  LogOut,
  Monitor,
  RefreshCw,
  Smartphone,
  Sparkles,
  Tablet,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

const PLUS_PATH = `
  M106 0
  C101.58 0 98 3.58 98 8
  V68
  C98 84.57 84.57 98 68 98
  H8
  C3.58 98 0 101.58 0 106
  V134
  C0 138.42 3.58 142 8 142
  H68
  C84.57 142 98 155.43 98 172
  V232
  C98 236.42 101.58 240 106 240
  H134
  C138.42 240 142 236.42 142 232
  V172
  C142 155.43 155.43 142 172 142
  H232
  C236.42 142 240 138.42 240 134
  V106
  C240 101.58 236.42 98 232 98
  H172
  C155.43 98 142 84.57 142 68
  V8
  C142 3.58 138.42 0 134 0
  Z
`

const SOUND_PRESETS = [
  { type: 'sine', startFreq: 520, endFreq: 180, duration: 0.045, volume: 0.06 },
  { type: 'triangle', startFreq: 680, endFreq: 240, duration: 0.04, volume: 0.05 },
  { type: 'sine', startFreq: 420, endFreq: 150, duration: 0.05, volume: 0.06 },
]

const SOUND_STORAGE_KEY = 'syraxx-chat-sound'

const formatNumber = (value = 0) =>
  new Intl.NumberFormat('en-IN').format(Number(value) || 0)

const getLabel = (item, fallback = 'Direct / Unknown') => {
  const value =
    item?.key ??
    item?.name ??
    item?.label ??
    item?.requestPath ??
    item?.country ??
    item?.referrerHostname ??
    item?.deviceType

  if (typeof value === 'string' || typeof value === 'number') {
    const str = String(value).trim()
    return str || fallback
  }

  if (value && typeof value === 'object') {
    const nested =
      value.day ??
      value.requestPath ??
      value.country ??
      value.referrerHostname ??
      value.deviceType ??
      value.value
    return nested ? String(nested) : fallback
  }

  return fallback
}

const getMetric = (item, metric = 'pageviews') =>
  Number(item?.[metric] ?? item?.count ?? item?.value ?? 0)

const getDeviceIcon = (label) => {
  const normalized = label.toLowerCase()
  if (normalized.includes('mobile') || normalized.includes('phone')) {
    return Smartphone
  }
  if (normalized.includes('tablet') || normalized.includes('ipad')) {
    return Tablet
  }
  return Monitor
}

const CustomCursor = memo(({ soundEnabled }) => {
  const cursorRef = useRef(null)
  const iconRef = useRef(null)
  const audioCtxRef = useRef(null)
  const soundEnabledRef = useRef(soundEnabled)

  useEffect(() => {
    soundEnabledRef.current = soundEnabled
  }, [soundEnabled])

  const playClickSound = useCallback((presetIndex = null) => {
    if (!soundEnabledRef.current) return
    if (window.matchMedia('(pointer: coarse)').matches) return

    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) return

    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContextClass()
      }

      const context = audioCtxRef.current
      if (context.state === 'suspended') {
        context.resume().catch(() => {})
      }

      const preset =
        presetIndex !== null
          ? SOUND_PRESETS[presetIndex]
          : SOUND_PRESETS[Math.floor(Math.random() * SOUND_PRESETS.length)]

      const oscillator = context.createOscillator()
      const gain = context.createGain()
      const now = context.currentTime

      oscillator.type = preset.type
      oscillator.frequency.setValueAtTime(preset.startFreq, now)
      oscillator.frequency.exponentialRampToValueAtTime(
        preset.endFreq,
        now + preset.duration
      )

      gain.gain.setValueAtTime(preset.volume, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + preset.duration)

      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start(now)
      oscillator.stop(now + preset.duration)
    } catch (error) {
      console.debug('Cursor audio unavailable:', error)
    }
  }, [])

  useEffect(() => {
    const coarsePointer = window.matchMedia('(pointer: coarse)')
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (coarsePointer.matches || reducedMotion.matches) return undefined

    let mouseX = -100
    let mouseY = -100
    let currentX = -100
    let currentY = -100
    let animationId

    const interactiveSelector = 'a, button, [role="button"], .cursor-pointer'

    const onMouseMove = (event) => {
      mouseX = event.clientX
      mouseY = event.clientY
    }

    const onMouseOver = (event) => {
      if (
        event.target instanceof Element &&
        event.target.closest(interactiveSelector)
      ) {
        iconRef.current?.classList.add('scale-150', 'rotate-45')
      }
    }

    const onMouseOut = (event) => {
      if (
        event.target instanceof Element &&
        event.target.closest(interactiveSelector) &&
        (!event.relatedTarget ||
          !(event.relatedTarget instanceof Element) ||
          !event.relatedTarget.closest(interactiveSelector))
      ) {
        iconRef.current?.classList.remove('scale-150', 'rotate-45')
      }
    }

    const onPointerDown = (event) => {
      if (event.pointerType === 'touch') return
      const isInteractive =
        event.target instanceof Element &&
        event.target.closest(interactiveSelector)
      playClickSound(isInteractive ? 1 : null)
    }

    const onMouseLeave = () => {
      if (cursorRef.current) cursorRef.current.style.opacity = '0'
    }

    const onMouseEnter = () => {
      if (cursorRef.current) cursorRef.current.style.opacity = '1'
    }

    const animate = () => {
      currentX += (mouseX - currentX) * 0.18
      currentY += (mouseY - currentY) * 0.18

      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`
      }

      animationId = window.requestAnimationFrame(animate)
    }

    window.addEventListener('mousemove', onMouseMove, { passive: true })
    window.addEventListener('mouseover', onMouseOver)
    window.addEventListener('mouseout', onMouseOut)
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    document.documentElement.addEventListener('mouseleave', onMouseLeave)
    document.documentElement.addEventListener('mouseenter', onMouseEnter)

    animationId = window.requestAnimationFrame(animate)

    return () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseover', onMouseOver)
      window.removeEventListener('mouseout', onMouseOut)
      window.removeEventListener('pointerdown', onPointerDown)
      document.documentElement.removeEventListener('mouseleave', onMouseLeave)
      document.documentElement.removeEventListener('mouseenter', onMouseEnter)
      window.cancelAnimationFrame(animationId)

      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {})
      }
      audioCtxRef.current = null
    }
  }, [playClickSound])

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[9999] hidden h-8 w-8 items-center justify-center opacity-0 transition-opacity duration-150 md:flex"
    >
      <div
        ref={iconRef}
        className="flex h-full w-full items-center justify-center transition-transform duration-150 ease-out"
      >
        <svg
          viewBox="0 0 240 240"
          className="h-full w-full overflow-visible drop-shadow-[0_0_8px_rgba(245,191,3,0.45)]"
        >
          <path
            d={PLUS_PATH}
            fill="rgba(245, 191, 3, 0.22)"
            stroke="#f5bf03"
            strokeWidth="12"
          />
        </svg>
      </div>
    </div>
  )
})

CustomCursor.displayName = 'CustomCursor'

const MetricCard = memo(({ label, value, formattedValue, description, icon: Icon, badge }) => (
  <div className="group relative overflow-hidden rounded-2xl border border-white/[0.10] bg-[#0C0C0C] p-5 shadow-[0_16px_50px_rgba(0,0,0,0.65)] transition-colors duration-300 hover:border-[#E4B84E]/40">
    {/* Top subtle gold highlight */}
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#E4B84E]/50 to-transparent opacity-60 transition-opacity group-hover:opacity-100"
    />

    <div className="flex items-center justify-between gap-2">
      <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-white/55">
        {label}
      </p>
      <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E4B84E]/30 bg-[#E4B84E]/[0.08]">
        <Icon size={16} className="text-[#F0C75E]" />
      </div>
    </div>

    <div className="mt-4 flex items-baseline justify-between gap-2">
      <p className="text-3xl font-normal tracking-[-0.04em] text-white tabular-nums">
        {formattedValue ?? formatNumber(value)}
      </p>
      {badge && (
        <span className="rounded-full border border-[#E4B84E]/30 bg-[#E4B84E]/10 px-2 py-0.5 text-[10px] font-medium tracking-[0.04em] text-[#F0C75E]">
          {badge}
        </span>
      )}
    </div>

    <p className="mt-2 text-xs text-white/45">{description}</p>
  </div>
))

MetricCard.displayName = 'MetricCard'

const DataList = memo(
  ({ title, icon: Icon, items, metric = 'pageviews', isDeviceList = false }) => {
    const { topItems, max, total } = useMemo(() => {
      const sliced = items.slice(0, 6)
      const highest = Math.max(1, ...sliced.map((item) => getMetric(item, metric)))
      const sum = items.reduce((acc, item) => acc + getMetric(item, metric), 0)
      return { topItems: sliced, max: highest, total: sum }
    }, [items, metric])

    return (
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.10] bg-[#0C0C0C] p-5 sm:p-6 shadow-[0_16px_50px_rgba(0,0,0,0.65)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent"
        />

        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4B84E]/30 bg-[#E4B84E]/[0.08]">
              <Icon size={15} className="text-[#F0C75E]" />
            </div>
            <h2 className="text-sm font-medium text-white">{title}</h2>
          </div>

          {topItems.length > 0 && (
            <span className="text-[11px] tracking-[0.04em] text-white/35">
              Top {topItems.length}
            </span>
          )}
        </div>

        {topItems.length === 0 ? (
          <div className="flex h-36 items-center justify-center rounded-xl border border-white/[0.06] bg-[#090909] text-xs text-white/40">
            No data available yet.
          </div>
        ) : (
          <div className="space-y-4">
            {topItems.map((item, index) => {
              const label = getLabel(item)
              const value = getMetric(item, metric)
              const barWidth = (value / max) * 100
              const sharePercent =
                total > 0 ? Math.round((value / total) * 100) : 0
              const RowIcon = isDeviceList ? getDeviceIcon(label) : null

              return (
                <div key={`${label}-${index}`} className="group">
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                    <span className="inline-flex min-w-0 items-center gap-2 text-white/80 group-hover:text-white transition-colors">
                      {RowIcon && (
                        <RowIcon
                          size={13}
                          className="shrink-0 text-[#E4B84E]/80"
                        />
                      )}
                      <span className="truncate">{label}</span>
                    </span>

                    <div className="flex shrink-0 items-center gap-2 tabular-nums">
                      <span className="text-[11px] text-white/35">
                        {sharePercent}%
                      </span>
                      <span className="font-medium text-white/90">
                        {formatNumber(value)}
                      </span>
                    </div>
                  </div>

                  <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#B68923] via-[#D8AD42] to-[#F0C75E] transition-all duration-500"
                      style={{ width: `${Math.max(2, barWidth)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    )
  }
)

DataList.displayName = 'DataList'

const TrafficChart = memo(({ items }) => {
  const [hoveredIndex, setHoveredIndex] = useState(null)

  const { values, max, avg } = useMemo(() => {
    const mapped = items.map((item) => ({
      label: item.timestamp
        ? new Date(item.timestamp).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
          })
        : getLabel(item),
      value: getMetric(item),
    }))
    const highest = Math.max(1, ...mapped.map((i) => i.value))
    const sum = mapped.reduce((acc, i) => acc + i.value, 0)
    const average = mapped.length > 0 ? Math.round(sum / mapped.length) : 0
    return { values: mapped, max: highest, avg: average }
  }, [items])

  const activePoint = hoveredIndex !== null ? values[hoveredIndex] : null

  return (
    <section className="relative overflow-hidden rounded-2xl border border-white/[0.10] bg-[#0C0C0C] p-5 sm:p-6 shadow-[0_20px_70px_rgba(0,0,0,0.75)]">
      {/* Top white-to-gold metallic hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#E4B84E]/75 to-transparent"
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-medium text-white">Traffic overview</h2>
          <p className="mt-1 text-xs text-white/45">
            Daily page views over the last 30 days
          </p>
        </div>

        <div className="flex items-center gap-3">
          {activePoint ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E4B84E]/45 bg-[#E4B84E]/10 px-3 py-1 text-xs text-[#F0C75E]">
              <span>{activePoint.label}:</span>
              <span className="font-semibold tabular-nums">
                {formatNumber(activePoint.value)} views
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#121212] px-3 py-1 text-xs text-white/60">
              <span className="h-2 w-2 rounded-full bg-[#E4B84E]" />
              <span>Avg {formatNumber(avg)} / day</span>
            </div>
          )}
        </div>
      </div>

      {values.length === 0 ? (
        <div className="flex h-56 items-center justify-center rounded-xl border border-white/[0.06] bg-[#090909] text-sm text-white/40">
          No traffic data available yet.
        </div>
      ) : (
        <div
          className="rounded-xl border border-white/[0.07] bg-[#090909] p-4 sm:p-5"
          style={{
            backgroundImage:
              'radial-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          <div
            className="flex h-52 items-end gap-1 sm:gap-1.5"
            onMouseLeave={() => setHoveredIndex(null)}
          >
            {values.map((item, index) => {
              const isHovered = hoveredIndex === index
              return (
                <div
                  key={`${item.label}-${index}`}
                  onMouseEnter={() => setHoveredIndex(index)}
                  className="group relative flex h-full min-w-0 flex-1 cursor-pointer items-end"
                >
                  <div
                    className={`w-full rounded-t-sm transition-all duration-200 ${
                      isHovered
                        ? 'bg-gradient-to-t from-[#D8AD42] to-[#F5D67B] shadow-[0_0_16px_rgba(240,199,94,0.35)]'
                        : 'bg-[#D8AD42]/65 hover:bg-[#F0C75E]'
                    }`}
                    style={{
                      height: `${Math.max(3, (item.value / max) * 100)}%`,
                    }}
                  />
                </div>
              )
            })}
          </div>

          <div className="mt-4 flex justify-between border-t border-white/[0.06] pt-3 text-[11px] text-white/40">
            <span>{values[0]?.label}</span>
            <span>{values[Math.floor(values.length / 2)]?.label}</span>
            <span>{values[values.length - 1]?.label}</span>
          </div>
        </div>
      )}
    </section>
  )
})

TrafficChart.displayName = 'TrafficChart'

export default function AdminAnalytics() {
  const navigate = useNavigate()

  const [soundEnabled, setSoundEnabled] = useState(() => {
    if (typeof window === 'undefined') return true
    return window.localStorage.getItem(SOUND_STORAGE_KEY) !== 'false'
  })

  useEffect(() => {
    window.localStorage.setItem(SOUND_STORAGE_KEY, String(soundEnabled))
  }, [soundEnabled])

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [analytics, setAnalytics] = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)

  const abortControllerRef = useRef(null)

  const loadAnalytics = useCallback(
    async (isRefresh = false) => {
      abortControllerRef.current?.abort()
      const controller = new AbortController()
      abortControllerRef.current = controller

      if (isRefresh) setRefreshing(true)
      else setLoading(true)

      setError('')

      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession()

        if (sessionError || !session) {
          navigate('/admin/login', { replace: true })
          return
        }

        const { data: isAdmin, error: adminError } =
          await supabase.rpc('is_chat_admin')

        if (adminError || !isAdmin) {
          await supabase.auth.signOut()
          navigate('/admin/login', { replace: true })
          return
        }

       const response = await fetch('/api/analytics', {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          signal: controller.signal,
        })

        const contentType = response.headers.get('content-type') || ''
        if (!contentType.includes('application/json')) {
          throw new Error(
            'Analytics API returned HTML/JS instead of JSON. Check that api/analytics.js is at the project root.'
          )
        }

        const result = await response.json()

        if (response.status === 401 || response.status === 403) {
          await supabase.auth.signOut()
          navigate('/admin/login', { replace: true })
          return
        }

        if (!response.ok) {
          throw new Error(result.error || 'Unable to load analytics.')
        }

        if (!controller.signal.aborted) {
          setAnalytics(result)
          setLastUpdated(new Date())
        }
      } catch (err) {
        if (err.name === 'AbortError') return
        console.error('Analytics loading error:', err)
        setError(err.message || 'Something went wrong.')
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [navigate]
  )

  useEffect(() => {
    loadAnalytics()
    return () => abortControllerRef.current?.abort()
  }, [loadAnalytics])

  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut()
    navigate('/admin/login', { replace: true })
  }, [navigate])

  const { totals, viewsPerVisitor, peakDay } = useMemo(() => {
    const t = analytics?.totals || {}
    const pv = Number(t.pageviews) || 0
    const uv = Number(t.visitors) || 0
    const ratio = uv > 0 ? (pv / uv).toFixed(1) : '0.0'

    const daily = analytics?.daily || []
    let best = null
    for (const entry of daily) {
      const val = getMetric(entry)
      if (!best || val > best.value) {
        best = {
          value: val,
          label: entry.timestamp
            ? new Date(entry.timestamp).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
              })
            : getLabel(entry),
        }
      }
    }

    return { totals: t, viewsPerVisitor: ratio, peakDay: best }
  }, [analytics])

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080808] text-white">
        <div className="flex items-center gap-3 text-sm text-white/60">
          <LoaderCircle size={18} className="animate-spin text-[#E4B84E]" />
          <span>Loading analytics...</span>
        </div>
      </main>
    )
  }

  return (
    <main className="relative min-h-screen bg-[#080808] text-white font-['Geist',sans-serif] antialiased selection:bg-[#E4B84E] selection:text-[#0A0803] overflow-x-hidden">
      <CustomCursor soundEnabled={soundEnabled} />

      {/* Subtle White & Gold Architectural Background Texture */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.6) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[420px] w-[780px] rounded-full bg-[radial-gradient(circle,rgba(228,184,78,0.10)_0%,transparent_70%)] blur-2xl" />
      </div>

      {/* Top Navigation */}
      <header className="relative z-10 h-16 px-5 md:px-10 bg-[#080808]/90 backdrop-blur-md border-b border-white/[0.08] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="text-[16px] font-semibold tracking-[0.08em] text-white"
          >
            SYRA<span className="text-[#E4B84E]">X</span>X
          </Link>
          <span className="px-2.5 py-0.5 rounded-full border border-[#E4B84E]/35 bg-[#E4B84E]/[0.10] text-[10px] font-semibold tracking-[0.08em] uppercase text-[#F0C75E]">
            Analytics
          </span>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <Link
            to="/admin/messages"
            className="inline-flex h-9 items-center gap-2 rounded-full border border-white/10 bg-[#121212] px-3.5 text-xs font-medium text-white/75 transition-colors hover:border-[#E4B84E]/50 hover:text-[#F0C75E]"
          >
            <ArrowLeft size={14} className="text-[#E4B84E]" />
            <span className="hidden sm:inline">Inbox</span>
          </Link>

          <button
            type="button"
            onClick={() => loadAnalytics(true)}
            disabled={refreshing}
            aria-label="Refresh analytics"
            title="Refresh analytics"
            className="inline-flex h-9 items-center gap-2 rounded-full border border-white/10 bg-[#121212] px-3.5 text-xs font-medium text-white/75 transition-colors hover:border-[#E4B84E]/50 hover:text-[#F0C75E] disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={refreshing ? 'animate-spin text-[#E4B84E]' : ''}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            aria-label={soundEnabled ? 'Mute click sound' : 'Enable click sound'}
            title={soundEnabled ? 'Mute click sound' : 'Enable click sound'}
            className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#121212] text-white/60 transition-all duration-200 hover:border-[#E4B84E]/50 hover:text-[#E4B84E]"
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-white/10 bg-[#121212] px-3.5 text-xs font-medium text-white/65 transition-colors hover:border-red-500/40 hover:text-red-400"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-8 sm:px-7 lg:px-10">
        {/* Page Title & Metadata Bar */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E4B84E]/35 bg-[#E4B84E]/[0.08] px-3 py-1 text-[11px] font-medium uppercase tracking-[0.08em] text-[#F0C75E] mb-3">
              <BarChart3 size={12} />
              <span>Telemetry · Last 30 Days</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-normal tracking-[-0.04em] text-white">
              Traffic &amp; Audience<span className="text-[#E4B84E]">.</span>
            </h1>
          </div>

          {lastUpdated && (
            <p className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#0E0E0E] px-3 py-1 text-[11px] text-white/45">
              <Clock3 size={12} className="text-[#E4B84E]" />
              <span>Updated {lastUpdated.toLocaleTimeString('en-IN')}</span>
            </p>
          )}
        </div>

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="mb-6 flex items-center justify-between rounded-2xl border border-red-500/25 bg-red-500/[0.07] px-5 py-3.5 text-sm text-red-300"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => loadAnalytics(true)}
              className="rounded-full border border-red-400/30 px-3 py-1 text-xs font-medium text-red-200 hover:bg-red-500/15 transition-colors"
            >
              Try again
            </button>
          </div>
        )}

        {/* KPI Grid */}
        <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Page views"
            value={totals.pageviews}
            description="Total pages viewed across portfolio"
            icon={Eye}
          />
          <MetricCard
            label="Unique visitors"
            value={totals.visitors}
            description="Distinct sessions recorded"
            icon={Users}
          />
          <MetricCard
            label="Views / visitor"
            formattedValue={viewsPerVisitor}
            description="Average pages explored per session"
            icon={Sparkles}
          />
          <MetricCard
            label="Tracked days"
            value={analytics?.daily?.length || 0}
            badge={peakDay ? `Peak: ${formatNumber(peakDay.value)}` : undefined}
            description={
              peakDay
                ? `Highest traffic on ${peakDay.label}`
                : 'Days with returned traffic data'
            }
            icon={Activity}
          />
        </section>

        {/* Daily Traffic Chart */}
        <div className="mb-6">
          <TrafficChart items={analytics?.daily || []} />
        </div>

        {/* Breakdown Lists */}
        <section className="grid gap-5 lg:grid-cols-2">
          <DataList
            title="Top pages"
            icon={ArrowUpRight}
            items={analytics?.pages || []}
          />
          <DataList
            title="Top countries"
            icon={Globe2}
            items={analytics?.countries || []}
          />
          <DataList
            title="Traffic sources"
            icon={ArrowDownLeft}
            items={analytics?.referrers || []}
          />
          <DataList
            title="Devices"
            icon={Monitor}
            items={analytics?.devices || []}
            isDeviceList
          />
        </section>

        {/* Footer */}
        <footer className="mt-12 border-t border-white/[0.08] pt-6 text-center text-[11px] tracking-[0.06em] uppercase text-white/30">
          Powered by <span className="text-[#E4B84E]">Vercel Web Analytics</span>
        </footer>
      </div>
    </main>
  )
}