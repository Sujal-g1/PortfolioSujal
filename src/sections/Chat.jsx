import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCheck,
  Copy,
  LoaderCircle,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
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

const QUICK_PROMPTS = [
  {
    label: 'Project inquiry',
    text: "Hi Sujal, I'd love to discuss a potential project with you.",
  },
  {
    label: 'Role / Opportunity',
    text: 'Hi Sujal, I came across your portfolio and wanted to connect about an opportunity.',
  },
  {
    label: 'Quick hello',
    text: 'Hey Sujal! Just wanted to say hello and connect.',
  },
]

const SOUND_STORAGE_KEY = 'syraxx-chat-sound'
const MAX_MESSAGE_LENGTH = 5000

const formatTime = (date) =>
  new Date(date).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })

const formatDateLabel = (date) => {
  const target = new Date(date)
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfTarget = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  )
  const diffDays = Math.round((startOfToday - startOfTarget) / 86400000)

  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  return target.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: target.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  })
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

const MessageBubble = memo(({ item, showMeta, isGroupedTop }) => {
  const isVisitor = item.sender === 'visitor'
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(item.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // Ignore clipboard failures
    }
  }, [item.content])

  return (
    <div
      className={`group flex ${isVisitor ? 'justify-end' : 'justify-start'} ${
        isGroupedTop ? 'mt-1.5' : 'mt-4'
      }`}
    >
      <div
        className={`max-w-[85%] md:max-w-[70%] flex flex-col ${
          isVisitor ? 'items-end' : 'items-start'
        }`}
      >
        <div className="relative flex items-end gap-2">
          <div
            className={`px-4 py-2.5 rounded-xl text-[14px] leading-[21px] whitespace-pre-wrap break-words transition-all ${
              isVisitor
                ? 'bg-gradient-to-br from-[#F0C75E] via-[#D8AD42] to-[#B68923] text-[#0A0803] font-medium rounded-br-sm shadow-[0_6px_24px_rgba(216,173,66,0.22)] border border-[#F5D67B]/50'
                : 'bg-[#121212] border border-white/[0.10] text-white/95 rounded-bl-sm shadow-[0_4px_20px_rgba(0,0,0,0.4)]'
            }`}
          >
            {item.content}
          </div>

          {!isVisitor && (
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy message"
              title="Copy message"
              className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1.5 rounded-md border border-white/10 bg-[#141414] text-white/50 hover:text-[#E4B84E] hover:border-[#E4B84E]/40 transition-all"
            >
              {copied ? (
                <Check size={12} className="text-[#E4B84E]" />
              ) : (
                <Copy size={12} />
              )}
            </button>
          )}
        </div>

        {showMeta && (
          <div
            className={`flex items-center gap-1.5 mt-1.5 px-0.5 ${
              isVisitor ? 'justify-end' : ''
            }`}
          >
            <span className="text-[11px] leading-[16px] tracking-[0.04em] text-white/40">
              {formatTime(item.created_at)}
            </span>
            {isVisitor && (
              <CheckCheck
                size={13}
                className={
                  item.optimistic ? 'text-white/25' : 'text-[#E4B84E]'
                }
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
})

MessageBubble.displayName = 'MessageBubble'

const Chat = () => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [soundEnabled, setSoundEnabled] = useState(() => {
    if (typeof window === 'undefined') return true
    return window.localStorage.getItem(SOUND_STORAGE_KEY) !== 'false'
  })

  useEffect(() => {
    window.localStorage.setItem(SOUND_STORAGE_KEY, String(soundEnabled))
  }, [soundEnabled])

  const [conversation, setConversation] = useState(null)
  const [messages, setMessages] = useState([])
  const [message, setMessage] = useState('')

  const [loading, setLoading] = useState(false)
  const [initializing, setInitializing] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const messagesEndRef = useRef(null)
  const textareaRef = useRef(null)

  // Auto-resize composer textarea
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`
  }, [message])

  // Scroll smoothly when message count changes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  // Focus chat composer when conversation becomes active
  useEffect(() => {
    if (conversation?.id) {
      textareaRef.current?.focus()
    }
  }, [conversation?.id])

  // Initialize existing visitor session once
  useEffect(() => {
    let mounted = true

    const initConversation = async () => {
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession()

        if (sessionError) throw sessionError
        if (!session?.user) return

        const { data, error: conversationError } = await supabase
          .from('conversations')
          .select('*')
          .eq('visitor_id', session.user.id)
          .maybeSingle()

        if (conversationError) throw conversationError

        if (mounted && data) {
          setConversation(data)
          setName(data.visitor_name)
          setEmail(data.visitor_email)
        }
      } catch (err) {
        console.error('Chat initialization failed:', err)
        if (mounted) {
          setError(err.message || 'Unable to load your conversation.')
        }
      } finally {
        if (mounted) {
          setInitializing(false)
        }
      }
    }

    initConversation()

    return () => {
      mounted = false
    }
  }, [])

  // Fetch message history and subscribe to realtime inserts
  useEffect(() => {
    if (!conversation?.id) return

    let active = true

    const fetchMessages = async () => {
      const { data, error: fetchError } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversation.id)
        .order('created_at', { ascending: true })

      if (fetchError) {
        console.error('Message fetch failed:', fetchError)
        return
      }

      if (active) {
        setMessages(data || [])
      }
    }

    fetchMessages()

    const channel = supabase
      .channel(`visitor-chat-${conversation.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversation.id}`,
        },
        (payload) => {
          setMessages((current) => {
            if (current.some((item) => item.id === payload.new.id)) {
              return current
            }
            return [...current, payload.new]
          })
        }
      )
      .subscribe()

    return () => {
      active = false
      supabase.removeChannel(channel)
    }
  }, [conversation?.id])

  // Group messages with date dividers and consecutive sender collapsing
  const renderedTimeline = useMemo(() => {
    const items = []
    let lastDateLabel = null

    messages.forEach((msg, index) => {
      const dateLabel = formatDateLabel(msg.created_at)
      if (dateLabel !== lastDateLabel) {
        items.push({
          type: 'date',
          id: `date-${dateLabel}-${index}`,
          label: dateLabel,
        })
        lastDateLabel = dateLabel
      }

      const prev = messages[index - 1]
      const next = messages[index + 1]

      const sameSenderAsPrev =
        prev &&
        prev.sender === msg.sender &&
        formatDateLabel(prev.created_at) === dateLabel &&
        new Date(msg.created_at) - new Date(prev.created_at) < 120000

      const sameSenderAsNext =
        next &&
        next.sender === msg.sender &&
        formatDateLabel(next.created_at) === dateLabel &&
        new Date(next.created_at) - new Date(msg.created_at) < 120000

      items.push({
        type: 'message',
        id: msg.id,
        data: msg,
        isGroupedTop: Boolean(sameSenderAsPrev),
        showMeta: !sameSenderAsNext,
      })
    })

    return items
  }, [messages])

  // Start or resume visitor conversation
  const startConversation = useCallback(
    async (event) => {
      event.preventDefault()

      const trimmedName = name.trim()
      const trimmedEmail = email.trim()

      if (!trimmedName || !trimmedEmail) {
        setError('Please enter your name and email.')
        return
      }

      setLoading(true)
      setError('')

      try {
        let {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession()

        if (sessionError) throw sessionError

        if (!session) {
          const { data, error: authError } =
            await supabase.auth.signInAnonymously()

          if (authError) throw authError
          session = data.session
        }

        if (!session?.user) {
          throw new Error('Could not create your visitor session.')
        }

        const { data: existing, error: existingError } = await supabase
          .from('conversations')
          .select('*')
          .eq('visitor_id', session.user.id)
          .maybeSingle()

        if (existingError) throw existingError

        let activeConversation = existing

        if (!activeConversation) {
          const { data, error: insertError } = await supabase
            .from('conversations')
            .insert({
              visitor_id: session.user.id,
              visitor_name: trimmedName,
              visitor_email: trimmedEmail,
            })
            .select()
            .single()

          if (insertError) throw insertError
          activeConversation = data
        }

        setConversation(activeConversation)
        setName(activeConversation.visitor_name)
        setEmail(activeConversation.visitor_email)
      } catch (err) {
        console.error('Starting conversation failed:', err)
        setError(err.message || 'Something went wrong. Please try again.')
      } finally {
        setLoading(false)
      }
    },
    [name, email]
  )

  // Send message with optimistic UI update
  const sendMessage = useCallback(
    async (event) => {
      event?.preventDefault()

      const content = message.trim()
      if (!content || !conversation?.id || sending) return

      const tempId = `temp-${Date.now()}`
      const optimisticMessage = {
        id: tempId,
        conversation_id: conversation.id,
        sender: 'visitor',
        content,
        created_at: new Date().toISOString(),
        optimistic: true,
      }

      setSending(true)
      setMessage('')
      setError('')
      setMessages((current) => [...current, optimisticMessage])

      try {
        const { data, error: insertError } = await supabase
          .from('messages')
          .insert({
            conversation_id: conversation.id,
            sender: 'visitor',
            content,
          })
          .select()
          .single()

        if (insertError) throw insertError

        setMessages((current) => {
          const withoutTemp = current.filter((item) => item.id !== tempId)
          if (withoutTemp.some((item) => item.id === data.id)) {
            return withoutTemp
          }
          return [...withoutTemp, data]
        })
      } catch (err) {
        console.error('Sending message failed:', err)
        setMessages((current) => current.filter((item) => item.id !== tempId))
        setMessage(content)
        setError(err.message || 'Message could not be sent.')
      } finally {
        setSending(false)
        textareaRef.current?.focus()
      }
    },
    [message, conversation?.id, sending]
  )

  const handleComposerKeyDown = useCallback(
    (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault()
        sendMessage()
      }
    },
    [sendMessage]
  )

  const applyQuickPrompt = useCallback((promptText) => {
    setMessage(promptText)
    textareaRef.current?.focus()
  }, [])

  if (initializing) {
    return (
      <div className="min-h-screen bg-[#080808] flex items-center justify-center">
        <LoaderCircle className="w-5 h-5 text-[#E4B84E] animate-spin" />
      </div>
    )
  }

  return (
    <main className="relative min-h-screen bg-[#080808] text-white font-['Geist',sans-serif] antialiased selection:bg-[#E4B84E] selection:text-[#0A0803] flex flex-col overflow-x-hidden">
      <CustomCursor soundEnabled={soundEnabled} />

      {/* Subtle White & Gold Architectural Background Texture */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
        {/* Fine white hairline grid */}
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.6) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />
        {/* Soft golden radial ambient glow */}
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[420px] w-[720px] rounded-full bg-[radial-gradient(circle,rgba(228,184,78,0.11)_0%,transparent_70%)] blur-2xl" />
        <div className="absolute bottom-0 right-0 h-[320px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.035)_0%,transparent_70%)] blur-2xl" />
      </div>

      {/* Header */}
      <header className="relative z-10 h-16 px-5 md:px-10 bg-[#080808]/90 backdrop-blur-md border-b border-white/[0.08] flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-[14px] leading-[20px] text-white/60 hover:text-white transition-colors"
        >
          <ArrowLeft size={16} strokeWidth={1.75} className="text-[#E4B84E]" />
          <span>Back</span>
        </Link>

        {/* <Link
          to="/"
          className="text-[16px] font-semibold tracking-[0.08em] text-white"
        >
          SYRA<span className="text-[#E4B84E]">X</span>X
        </Link> */}

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full border border-[#E4B84E]/30 bg-[#E4B84E]/[0.08] text-[11px] font-medium tracking-[0.06em] uppercase text-[#F0C75E]">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E4B84E] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#E4B84E]" />
            </span>
            {/* <span>Direct Channel</span> */}
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            aria-label={soundEnabled ? 'Mute click sound' : 'Enable click sound'}
            title={soundEnabled ? 'Mute click sound' : 'Enable click sound'}
            className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#121212] text-white/60 transition-all duration-200 hover:border-[#E4B84E]/50 hover:text-[#E4B84E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B84E]"
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <section className="relative z-10 flex-1 flex items-center justify-center px-5 py-10 md:py-16">
        {!conversation ? (
          /* VISITOR ONBOARDING */
          <div className="w-full max-w-[440px]">
            <div className="mb-8">
              {/* <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#E4B84E]/35 bg-[#E4B84E]/[0.08] text-[11px] font-medium tracking-[0.08em] uppercase text-[#F0C75E] mb-4">
                <Sparkles size={12} />
                <span>Direct Connection</span>
              </div> */}

              <h1 className="text-[40px] md:text-[50px] font-normal leading-[1.08] tracking-[-0.05em] text-white">
                Let&apos;s talk<span className="text-[#E4B84E]">.</span>
              </h1>

              <p className="text-[15px] leading-[24px] text-white/60 mt-3">
                Have an idea, an opportunity, or a technical question? Start a
                direct conversation below.
              </p>
            </div>

            <form
              onSubmit={startConversation}
              className="relative overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0D0D0D]/95 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85)] sm:p-7"
            >
              {/* Top white-to-gold metallic hairline */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#E4B84E]/70 to-transparent"
              />

              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-sm font-medium text-white">
                  Introduce yourself
                </h2>
                <span className="px-2.5 py-0.5 rounded-full border border-[#E4B84E]/30 bg-[#E4B84E]/10 text-[11px] font-medium tracking-[0.08em] text-[#F0C75E]">
                  01 / 02
                </span>
              </div>

              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="visitor-name"
                    className="mb-2 block text-xs font-medium tracking-[0.02em] text-white/75"
                  >
                    Your name
                  </label>
                  <input
                    id="visitor-name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="What should I call you?"
                    maxLength={80}
                    autoComplete="name"
                    required
                    className="h-11 w-full rounded-lg border border-white/[0.12] bg-white/[0.04] px-3.5 text-sm text-white outline-none transition-colors placeholder:text-white/30 hover:border-white/25 focus:border-[#E4B84E] focus:bg-white/[0.06]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="visitor-email"
                    className="mb-2 block text-xs font-medium tracking-[0.02em] text-white/75"
                  >
                    Email address
                  </label>
                  <input
                    id="visitor-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    maxLength={254}
                    autoComplete="email"
                    required
                    className="h-11 w-full rounded-lg border border-white/[0.12] bg-white/[0.04] px-3.5 text-sm text-white outline-none transition-colors placeholder:text-white/30 hover:border-white/25 focus:border-[#E4B84E] focus:bg-white/[0.06]"
                  />
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="mt-4 text-xs leading-5 text-red-400"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#F0C75E] via-[#D8AD42] to-[#B68923] px-4 text-sm font-semibold text-[#0A0803] shadow-[0_8px_28px_rgba(216,173,66,0.28)] transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B84E] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={15} className="animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    Start conversation
                    <ArrowUpRight size={15} />
                  </>
                )}
              </button>

              <p className="mt-4 text-center text-xs leading-5 text-white/40">
                Your details identify this thread so you can pick up where you
                left off.
              </p>
            </form>
          </div>
        ) : (
          /* CHAT WORKSPACE */
          <div className="relative w-full max-w-[820px] h-[min(720px,calc(100vh-140px))] min-h-[500px] flex flex-col bg-[#0C0C0C] border border-white/[0.12] rounded-2xl shadow-[0_24px_90px_rgba(0,0,0,0.9)] overflow-hidden">
            {/* Top golden highlight edge */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 z-10 h-[1px] bg-gradient-to-r from-transparent via-[#E4B84E]/75 to-transparent"
            />

            {/* Thread Header */}
            <div className="px-5 md:px-6 py-4 border-b border-white/[0.08] flex items-center justify-between bg-[#101010]">
              <div className="flex items-center gap-3">
                <div className="relative w-10 h-10 rounded-full border border-[#E4B84E]/50 bg-gradient-to-br from-[#E4B84E]/20 to-white/[0.04] flex items-center justify-center text-[14px] font-semibold text-[#F0C75E]">
                  S
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#E4B84E] ring-2 ring-[#101010]" />
                </div>

                <div>
                  <h2 className="text-[14px] font-medium leading-[20px] text-white">
                    Sujal Garg
                  </h2>
                  <p className="text-[12px] leading-[16px] tracking-[0.03em] text-white/50">
                    Personal thread · Usually replies promptly
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="hidden sm:inline text-[11px] uppercase tracking-[0.08em] text-white/35">
                  02 / 02
                </span>
                <span className="inline-flex items-center px-3 py-1 rounded-full border border-[#E4B84E]/40 bg-[#E4B84E]/10 text-[12px] font-medium text-white max-w-[160px] truncate">
                  {conversation.visitor_name}
                </span>
              </div>
            </div>

            {/* Messages Feed with subtle white dot-matrix texture */}
            <div
              className="flex-1 overflow-y-auto px-5 md:px-6 py-6 bg-[#0A0A0A]"
              style={{
                backgroundImage:
                  'radial-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }}
            >
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4 max-w-md mx-auto">
                  <div className="w-12 h-12 rounded-full border border-[#E4B84E]/40 bg-[#E4B84E]/10 flex items-center justify-center text-[#F0C75E] mb-4 shadow-[0_0_30px_rgba(228,184,78,0.15)]">
                    <Sparkles size={18} />
                  </div>
                  <p className="text-[16px] font-medium text-white">
                    Start the conversation
                  </p>
                  <p className="text-[13px] leading-[20px] text-white/55 mt-1.5">
                    Write your message below or pick a quick starter to get
                    going.
                  </p>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                    {QUICK_PROMPTS.map((prompt) => (
                      <button
                        key={prompt.label}
                        type="button"
                        onClick={() => applyQuickPrompt(prompt.text)}
                        className="px-3.5 py-1.5 rounded-full border border-white/[0.14] bg-[#141414] text-[12px] font-medium text-white/90 hover:border-[#E4B84E] hover:bg-[#E4B84E]/15 hover:text-[#F0C75E] transition-colors"
                      >
                        {prompt.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  {renderedTimeline.map((entry) =>
                    entry.type === 'date' ? (
                      <div
                        key={entry.id}
                        className="my-4 flex items-center justify-center gap-3"
                      >
                        <span className="h-px flex-1 bg-gradient-to-r from-transparent via-white/10 to-white/15" />
                        <span className="px-2.5 py-0.5 rounded-full border border-white/10 bg-[#121212] text-[10px] font-medium tracking-[0.08em] uppercase text-[#E4B84E]">
                          {entry.label}
                        </span>
                        <span className="h-px flex-1 bg-gradient-to-l from-transparent via-white/10 to-white/15" />
                      </div>
                    ) : (
                      <MessageBubble
                        key={entry.id}
                        item={entry.data}
                        isGroupedTop={entry.isGroupedTop}
                        showMeta={entry.showMeta}
                      />
                    )
                  )}
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Inline Error Banner */}
            {error && (
              <div
                role="alert"
                className="px-5 py-2.5 flex items-center justify-between bg-[#141010] border-t border-red-500/20"
              >
                <p className="text-[13px] text-red-400">{error}</p>
                <button
                  type="button"
                  onClick={() => setError('')}
                  aria-label="Dismiss error"
                  className="text-white/50 hover:text-white transition-colors"
                >
                  <X size={15} />
                </button>
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={sendMessage}
              className="p-4 border-t border-white/[0.08] bg-[#101010]"
            >
              <div className="flex items-end gap-2 bg-[#161616] border border-white/[0.12] rounded-xl pl-4 pr-2 py-2 transition-colors focus-within:border-[#E4B84E]">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={handleComposerKeyDown}
                  placeholder="Write a message..."
                  maxLength={MAX_MESSAGE_LENGTH}
                  className="flex-1 min-w-0 max-h-[140px] resize-none bg-transparent outline-none text-[14px] leading-[22px] text-white placeholder:text-white/35 py-1.5"
                />

                <button
                  type="submit"
                  disabled={!message.trim() || sending}
                  className="h-[38px] px-4 rounded-full bg-gradient-to-r from-[#F0C75E] via-[#D8AD42] to-[#B68923] text-[#0A0803] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 shadow-[0_4px_16px_rgba(216,173,66,0.25)] hover:brightness-110 transition-all disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
                  aria-label="Send message"
                >
                  {sending ? (
                    <LoaderCircle size={15} className="animate-spin" />
                  ) : (
                    <>
                      <span>Send</span>
                      <Send size={13} />
                    </>
                  )}
                </button>
              </div>

              <div className="mt-2 px-1 flex items-center justify-between text-[11px] text-white/35">
                <span>Press Enter to send · Shift + Enter for new line</span>
                {message.length > MAX_MESSAGE_LENGTH - 500 && (
                  <span className="text-[#E4B84E]">
                    {message.length} / {MAX_MESSAGE_LENGTH}
                  </span>
                )}
              </div>
            </form>
          </div>
        )}
      </section>
    </main>
  )
}

export default Chat