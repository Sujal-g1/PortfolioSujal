import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Check,
  CheckCheck,
  Copy,
  Eye,
  EyeOff,
  LoaderCircle,
  LogOut,
  MessageCircle,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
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

const QUICK_REPLIES = [
  {
    label: 'Thanks for reaching out',
    text: "Thanks for reaching out! I've received your message and will get back to you shortly.",
  },
  {
    label: 'Share details',
    text: 'Sounds interesting — could you share a bit more context on timeline and scope?',
  },
  {
    label: 'Schedule a call',
    text: "I'd be happy to discuss this further. Let me know what time works best for a quick chat.",
  },
]

const SOUND_STORAGE_KEY = 'syraxx-chat-sound'
const MAX_REPLY_LENGTH = 5000

const formatTime = (date) =>
  new Date(date).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })

const formatShortDate = (date) =>
  new Date(date).toLocaleDateString([], {
    day: 'numeric',
    month: 'short',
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

const AdminMessageBubble = memo(({ item, showMeta, isGroupedTop }) => {
  const isOwner = item.sender === 'owner'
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
      className={`group flex ${isOwner ? 'justify-end' : 'justify-start'} ${
        isGroupedTop ? 'mt-1.5' : 'mt-4'
      }`}
    >
      <div
        className={`max-w-[85%] md:max-w-[68%] flex flex-col ${
          isOwner ? 'items-end' : 'items-start'
        }`}
      >
        <div className="relative flex items-end gap-2">
          <div
            className={`px-4 py-2.5 rounded-xl text-[14px] leading-[21px] whitespace-pre-wrap break-words transition-all ${
              isOwner
                ? 'bg-gradient-to-br from-[#F0C75E] via-[#D8AD42] to-[#B68923] text-[#0A0803] font-medium rounded-br-sm shadow-[0_6px_24px_rgba(216,173,66,0.22)] border border-[#F5D67B]/50'
                : 'bg-[#121212] border border-white/[0.10] text-white/95 rounded-bl-sm shadow-[0_4px_20px_rgba(0,0,0,0.4)]'
            }`}
          >
            {item.content}
          </div>

          {!isOwner && (
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy visitor message"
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
              isOwner ? 'justify-end' : ''
            }`}
          >
            <span className="text-[11px] leading-[16px] tracking-[0.04em] text-white/40">
              {formatTime(item.created_at)}
            </span>
            {isOwner && (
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

AdminMessageBubble.displayName = 'AdminMessageBubble'

const ConversationRow = memo(({ item, isSelected, hasUnread, onSelect }) => {
  const initial = item.visitor_name?.trim()?.charAt(0)?.toUpperCase() || '?'

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className={`w-full text-left px-5 py-4 border-b border-white/[0.08] transition-colors flex items-start gap-3.5 ${
        isSelected
          ? 'bg-[#E4B84E]/[0.10] border-l-2 border-l-[#E4B84E]'
          : 'hover:bg-white/[0.03]'
      }`}
    >
      <div
        className={`relative w-10 h-10 shrink-0 rounded-full border flex items-center justify-center text-[13px] font-semibold transition-colors ${
          isSelected
            ? 'border-[#F5D67B]/60 bg-gradient-to-br from-[#F0C75E] to-[#B68923] text-[#0A0803]'
            : 'border-white/[0.12] bg-[#141414] text-white'
        }`}
      >
        {initial}
        {hasUnread && (
          <span
            aria-label="New message"
            className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#E4B84E] ring-2 ring-[#0C0C0C]"
          />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[14px] font-medium text-white truncate">
            {item.visitor_name}
          </h3>
          <span className="text-[11px] tracking-[0.03em] text-white/40 shrink-0">
            {formatShortDate(item.last_activity || item.created_at)}
          </span>
        </div>

        <p className="text-[12px] text-white/50 truncate mt-0.5">
          {item.visitor_email}
        </p>

        <div className="mt-2 flex items-center justify-between">
          <span
            className={`text-[11px] font-medium ${
              hasUnread ? 'text-[#F0C75E]' : 'text-[#E4B84E]/80'
            }`}
          >
            {hasUnread ? 'New message received' : 'Open thread'}
          </span>
          <ArrowUpRight
            size={13}
            className={isSelected ? 'text-[#E4B84E]' : 'text-white/30'}
          />
        </div>
      </div>
    </button>
  )
})

ConversationRow.displayName = 'ConversationRow'

const Admin = () => {
  const [soundEnabled, setSoundEnabled] = useState(() => {
    if (typeof window === 'undefined') return true
    return window.localStorage.getItem(SOUND_STORAGE_KEY) !== 'false'
  })

  useEffect(() => {
    window.localStorage.setItem(SOUND_STORAGE_KEY, String(soundEnabled))
  }, [soundEnabled])

  const [checking, setChecking] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loginLoading, setLoginLoading] = useState(false)
  const [error, setError] = useState('')

  const [conversations, setConversations] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [unreadIds, setUnreadIds] = useState(() => new Set())
  const [refreshing, setRefreshing] = useState(false)

  const [selected, setSelected] = useState(null)
  const [messages, setMessages] = useState([])
  const [reply, setReply] = useState('')
  const [sending, setSending] = useState(false)
  const [loadingMessages, setLoadingMessages] = useState(false)

  const messagesEndRef = useRef(null)
  const textareaRef = useRef(null)
  const selectedIdRef = useRef(null)

  useEffect(() => {
    selectedIdRef.current = selected?.id || null
  }, [selected?.id])

  // Auto-resize reply textarea
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`
  }, [reply])

  // Scroll smoothly on message updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  // Verify that the logged-in user is an admin
  const verifyAdmin = useCallback(async () => {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession()

    if (sessionError) throw sessionError

    if (!session) {
      setIsAdmin(false)
      return false
    }

    const { data, error: adminError } = await supabase.rpc('is_chat_admin')

    if (adminError) throw adminError

    const authorized = data === true
    setIsAdmin(authorized)
    return authorized
  }, [])

  // Check session on page load
  useEffect(() => {
    let mounted = true

    verifyAdmin()
      .catch((err) => {
        console.error('Admin verification failed:', err)
        if (mounted) setError(err.message)
      })
      .finally(() => {
        if (mounted) setChecking(false)
      })

    return () => {
      mounted = false
    }
  }, [verifyAdmin])

  // Admin login
  const handleLogin = useCallback(
    async (event) => {
      event.preventDefault()
      setLoginLoading(true)
      setError('')

      try {
        const { error: loginError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })

        if (loginError) throw loginError

        const authorized = await verifyAdmin()

        if (!authorized) {
          await supabase.auth.signOut()
          throw new Error('This account does not have admin access.')
        }
      } catch (err) {
        console.error('Admin login failed:', err)
        setError(err.message || 'Login failed.')
      } finally {
        setLoginLoading(false)
      }
    },
    [email, password, verifyAdmin]
  )

  // Load all visitor conversations
  const loadConversations = useCallback(async () => {
    const { data, error: fetchError } = await supabase
      .from('conversations')
      .select('*')
      .order('created_at', { ascending: false })

    if (fetchError) throw fetchError
    setConversations(data || [])
  }, [])

  const handleManualRefresh = useCallback(async () => {
    if (refreshing) return
    setRefreshing(true)
    setError('')
    try {
      await loadConversations()
    } catch (err) {
      setError(err.message || 'Could not refresh conversations.')
    } finally {
      setRefreshing(false)
    }
  }, [loadConversations, refreshing])

  // Subscribe to realtime messages across all conversations once
  useEffect(() => {
    if (!isAdmin) return

    loadConversations().catch((err) => {
      console.error('Loading conversations failed:', err)
      setError(err.message)
    })

    const channel = supabase
      .channel('admin-all-messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        (payload) => {
          const incoming = payload.new
          const activeId = selectedIdRef.current

          setConversations((current) => {
            const exists = current.some(
              (item) => item.id === incoming.conversation_id
            )

            if (!exists) {
              loadConversations().catch(console.error)
              return current
            }

            // Move updated conversation to the top
            const updated = current.map((item) =>
              item.id === incoming.conversation_id
                ? { ...item, last_activity: incoming.created_at }
                : item
            )
            return updated.sort(
              (a, b) =>
                new Date(b.last_activity || b.created_at) -
                new Date(a.last_activity || a.created_at)
            )
          })

          if (activeId === incoming.conversation_id) {
            setMessages((current) => {
              if (current.some((item) => item.id === incoming.id)) {
                return current
              }
              return [...current, incoming]
            })
          } else if (incoming.sender === 'visitor') {
            setUnreadIds((prev) => {
              const next = new Set(prev)
              next.add(incoming.conversation_id)
              return next
            })
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [isAdmin, loadConversations])

  // Select a visitor conversation and load its messages
  const openConversation = useCallback(async (conversation) => {
    setSelected(conversation)
    setMessages([])
    setLoadingMessages(true)
    setError('')
    setUnreadIds((prev) => {
      if (!prev.has(conversation.id)) return prev
      const next = new Set(prev)
      next.delete(conversation.id)
      return next
    })

    const { data, error: fetchError } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversation.id)
      .order('created_at', { ascending: true })

    if (fetchError) {
      setError(fetchError.message)
    } else {
      setMessages(data || [])
    }

    setLoadingMessages(false)
    setTimeout(() => textareaRef.current?.focus(), 40)
  }, [])

  // Send an admin reply with optimistic UI update
  const sendReply = useCallback(
    async (event) => {
      event?.preventDefault()

      const content = reply.trim()
      if (!content || !selected?.id || sending) return

      const tempId = `temp-${Date.now()}`
      const optimisticMessage = {
        id: tempId,
        conversation_id: selected.id,
        sender: 'owner',
        content,
        created_at: new Date().toISOString(),
        optimistic: true,
      }

      setSending(true)
      setReply('')
      setError('')
      setMessages((current) => [...current, optimisticMessage])

      try {
        const { data, error: insertError } = await supabase
          .from('messages')
          .insert({
            conversation_id: selected.id,
            sender: 'owner',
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
        console.error('Reply failed:', err)
        setMessages((current) => current.filter((item) => item.id !== tempId))
        setReply(content)
        setError(err.message || 'Could not send reply.')
      } finally {
        setSending(false)
        textareaRef.current?.focus()
      }
    },
    [reply, selected?.id, sending]
  )

  const handleComposerKeyDown = useCallback(
    (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault()
        sendReply()
      }
    },
    [sendReply]
  )

  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut()
    setIsAdmin(false)
    setSelected(null)
    setMessages([])
  }, [])

  // Filter conversations by search query
  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return conversations
    return conversations.filter(
      (item) =>
        item.visitor_name?.toLowerCase().includes(q) ||
        item.visitor_email?.toLowerCase().includes(q)
    )
  }, [conversations, searchQuery])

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

  const SoundToggleButton = (
    <button
      type="button"
      onClick={() => setSoundEnabled((prev) => !prev)}
      aria-label={soundEnabled ? 'Mute click sound' : 'Enable click sound'}
      title={soundEnabled ? 'Mute click sound' : 'Enable click sound'}
      className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#121212] text-white/60 transition-all duration-200 hover:border-[#E4B84E]/50 hover:text-[#E4B84E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B84E]"
    >
      {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
    </button>
  )

  if (checking) {
    return (
      <div className="min-h-screen bg-[#080808] flex items-center justify-center">
        <LoaderCircle className="w-5 h-5 text-[#E4B84E] animate-spin" />
      </div>
    )
  }

  // Login screen
  if (!isAdmin) {
    return (
      <main className="relative min-h-screen bg-[#080808] text-white font-['Geist',sans-serif] antialiased selection:bg-[#E4B84E] selection:text-[#0A0803] flex flex-col overflow-x-hidden">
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
            <span>Back to portfolio</span>
          </Link>

          <Link
            to="/"
            className="text-[16px] font-semibold tracking-[0.08em] text-white"
          >
            SYRA<span className="text-[#E4B84E]">X</span>X
          </Link>

          <div className="flex items-center gap-2">{SoundToggleButton}</div>
        </header>

        {/* Login Card */}
        <section className="relative z-10 flex-1 flex items-center justify-center px-5 py-12">
          <div className="w-full max-w-[420px]">
            <div className="mb-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#E4B84E]/35 bg-[#E4B84E]/[0.08] text-[11px] font-medium tracking-[0.08em] uppercase text-[#F0C75E] mb-4">
                <ShieldCheck size={12} />
                <span>Restricted Access</span>
              </div>

              <h1 className="text-[36px] md:text-[44px] font-normal leading-[1.1] tracking-[-0.05em] text-white">
                Admin inbox<span className="text-[#E4B84E]">.</span>
              </h1>

              <p className="text-[15px] leading-[24px] text-white/60 mt-2.5">
                Sign in with your owner credentials to manage visitor threads.
              </p>
            </div>

            <form
              onSubmit={handleLogin}
              className="relative overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0D0D0D]/95 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85)] sm:p-7"
            >
              {/* Top white-to-gold metallic hairline */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#E4B84E]/70 to-transparent"
              />

              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="admin-email"
                    className="mb-2 block text-xs font-medium tracking-[0.02em] text-white/75"
                  >
                    Email address
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@syraxx.com"
                    className="h-11 w-full rounded-lg border border-white/[0.12] bg-white/[0.04] px-3.5 text-sm text-white outline-none transition-colors placeholder:text-white/30 hover:border-white/25 focus:border-[#E4B84E] focus:bg-white/[0.06]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="mb-2 block text-xs font-medium tracking-[0.02em] text-white/75"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="h-11 w-full rounded-lg border border-white/[0.12] bg-white/[0.04] pl-3.5 pr-10 text-sm text-white outline-none transition-colors placeholder:text-white/30 hover:border-white/25 focus:border-[#E4B84E] focus:bg-white/[0.06]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? 'Hide password' : 'Show password'
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 hover:text-[#E4B84E] transition-colors"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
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
                disabled={loginLoading}
                className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#F0C75E] via-[#D8AD42] to-[#B68923] px-4 text-sm font-semibold text-[#0A0803] shadow-[0_8px_28px_rgba(216,173,66,0.28)] transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B84E] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loginLoading ? (
                  <>
                    <LoaderCircle size={15} className="animate-spin" />
                    Authenticating...
                  </>
                ) : (
                  <>
                    Access inbox
                    <ArrowUpRight size={15} />
                  </>
                )}
              </button>
            </form>

          </div>
        </section>
      </main>
    )
  }

  // Inbox screen
  return (
    <main className="relative min-h-screen h-screen overflow-hidden bg-[#080808] text-white font-['Geist',sans-serif] antialiased selection:bg-[#E4B84E] selection:text-[#0A0803] flex flex-col">
      <CustomCursor soundEnabled={soundEnabled} />

      {/* Top Navigation */}
      <header className="relative z-10 h-16 shrink-0 px-5 md:px-8 bg-[#0B0B0B] border-b border-white/[0.08] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="text-[16px] font-semibold tracking-[0.08em] text-white"
          >
            SYRA<span className="text-[#E4B84E]">X</span>X
          </Link>
          <span className="px-2.5 py-0.5 rounded-full border border-[#E4B84E]/35 bg-[#E4B84E]/[0.10] text-[10px] font-semibold tracking-[0.08em] uppercase text-[#F0C75E]">
            Inbox
          </span>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          
          <Link
          to="/admin/analytics"
          className="inline-flex h-9 items-center gap-2 rounded-full border border-[#E4B84E]/30 bg-[#E4B84E]/[0.08] px-3 text-xs font-medium text-[#F0C75E] transition hover:bg-[#E4B84E]/15"
        >
          <BarChart3 size={14} />
          <span>Analytics</span>
        </Link>

          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={refreshing}
            aria-label="Refresh conversations"
            title="Refresh conversations"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#121212] text-white/60 transition-all duration-200 hover:border-[#E4B84E]/50 hover:text-[#E4B84E] disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={refreshing ? 'animate-spin' : ''}
            />
          </button>

          {SoundToggleButton}

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-9 items-center gap-2 px-3.5 rounded-full border border-white/10 bg-[#121212] text-xs font-medium text-white/70 hover:border-red-500/40 hover:text-red-400 transition-colors"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      <div className="relative z-10 flex-1 min-h-0 flex">
        {/* Conversation List */}
        <aside
          className={`w-full md:w-[340px] lg:w-[380px] shrink-0 bg-[#0B0B0B] border-r border-white/[0.08] flex flex-col ${
            selected ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="p-5 border-b border-white/[0.08] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#E4B84E]">
                  Visitor Threads
                </p>
                <h1 className="text-[22px] font-normal tracking-[-0.03em] text-white mt-0.5">
                  Messages
                </h1>
              </div>

              <span className="px-2.5 py-1 rounded-full border border-[#E4B84E]/30 bg-[#E4B84E]/10 text-[11px] font-medium text-[#F0C75E]">
                {conversations.length} total
              </span>
            </div>

            {/* Search Filter */}
            <div className="relative">
              <Search
                size={14}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/35 pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or email..."
                className="h-9 w-full rounded-lg border border-white/[0.12] bg-white/[0.04] pl-9 pr-8 text-[13px] text-white outline-none transition-colors placeholder:text-white/30 focus:border-[#E4B84E]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {filteredConversations.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-7">
                <div className="w-11 h-11 rounded-full border border-[#E4B84E]/35 bg-[#E4B84E]/10 flex items-center justify-center text-[#F0C75E] mb-3.5">
                  <MessageCircle size={18} />
                </div>
                <p className="text-sm font-medium text-white">
                  {searchQuery
                    ? 'No matching conversations'
                    : 'No conversations yet'}
                </p>
                <p className="text-xs text-white/45 mt-1.5">
                  {searchQuery
                    ? 'Try searching with a different name or email.'
                    : 'Visitor messages will appear here in real time.'}
                </p>
              </div>
            ) : (
              filteredConversations.map((item) => (
                <ConversationRow
                  key={item.id}
                  item={item}
                  isSelected={selected?.id === item.id}
                  hasUnread={unreadIds.has(item.id)}
                  onSelect={openConversation}
                />
              ))
            )}
          </div>
        </aside>

        {/* Selected Conversation */}
        <section
          className={`flex-1 min-w-0 bg-[#080808] flex flex-col ${
            selected ? 'flex' : 'hidden md:flex'
          }`}
        >
          {!selected ? (
            <div
              className="flex-1 flex flex-col items-center justify-center text-center px-6"
              style={{
                backgroundImage:
                  'radial-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }}
            >
              <div className="w-14 h-14 rounded-2xl border border-[#E4B84E]/35 bg-[#E4B84E]/10 flex items-center justify-center text-[#F0C75E] mb-4 shadow-[0_0_30px_rgba(228,184,78,0.12)]">
                <MessageCircle size={22} />
              </div>
              <h2 className="text-[20px] font-normal tracking-[-0.02em] text-white">
                Select a conversation
              </h2>
              <p className="text-xs text-white/50 mt-1.5 max-w-xs">
                Choose a visitor thread from the left panel to read and reply.
              </p>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="relative h-[68px] shrink-0 px-5 md:px-7 bg-[#0E0E0E] border-b border-white/[0.08] flex items-center justify-between gap-3">
                {/* Subtle top gold accent line */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#E4B84E]/50 to-transparent"
                />

                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="md:hidden p-1.5 -ml-1.5 rounded-md text-white/60 hover:text-white"
                    aria-label="Back to inbox"
                  >
                    <ArrowLeft size={18} />
                  </button>

                  <div className="w-10 h-10 shrink-0 rounded-full border border-[#E4B84E]/50 bg-gradient-to-br from-[#E4B84E]/20 to-white/[0.04] flex items-center justify-center text-sm font-semibold text-[#F0C75E]">
                    {selected.visitor_name?.trim()?.charAt(0)?.toUpperCase() ||
                      '?'}
                  </div>

                  <div className="min-w-0">
                    <h2 className="text-[14px] font-medium text-white truncate">
                      {selected.visitor_name}
                    </h2>
                    <a
                      href={`mailto:${selected.visitor_email}`}
                      className="text-[12px] text-white/50 hover:text-[#E4B84E] truncate block transition-colors"
                    >
                      {selected.visitor_email}
                    </a>
                  </div>
                </div>

                <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full border border-white/[0.12] bg-[#141414] text-[11px] font-medium text-white/65">
                  Started {formatShortDate(selected.created_at)}
                </span>
              </div>

              {/* Messages Feed with subtle white dot-matrix texture */}
              <div
                className="flex-1 overflow-y-auto px-4 md:px-8 py-6 bg-[#090909]"
                style={{
                  backgroundImage:
                    'radial-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px)',
                  backgroundSize: '24px 24px',
                }}
              >
                {loadingMessages ? (
                  <div className="h-full flex items-center justify-center">
                    <LoaderCircle className="w-5 h-5 animate-spin text-[#E4B84E]" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center px-4">
                    <p className="text-sm font-medium text-white">
                      No messages in this thread
                    </p>
                    <p className="text-xs text-white/50 mt-1">
                      Send a quick reply below to start chatting.
                    </p>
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
                        <AdminMessageBubble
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

              {/* Quick Reply Chips */}
              <div className="px-4 md:px-7 py-2.5 bg-[#0C0C0C] border-t border-white/[0.08] flex items-center gap-2 overflow-x-auto">
                {QUICK_REPLIES.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setReply(item.text)
                      textareaRef.current?.focus()
                    }}
                    className="shrink-0 px-3.5 py-1 rounded-full border border-white/[0.12] bg-[#141414] text-[11px] font-medium text-white/75 hover:border-[#E4B84E] hover:bg-[#E4B84E]/15 hover:text-[#F0C75E] transition-colors"
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Inline Error Banner */}
              {error && (
                <div
                  role="alert"
                  className="px-5 py-2 flex items-center justify-between bg-[#141010] border-t border-red-500/20"
                >
                  <p className="text-xs text-red-400">{error}</p>
                  <button
                    type="button"
                    onClick={() => setError('')}
                    aria-label="Dismiss error"
                    className="text-white/50 hover:text-white"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* Reply Composer */}
              <form
                onSubmit={sendReply}
                className="p-4 md:px-7 md:py-4 border-t border-white/[0.08] bg-[#0E0E0E]"
              >
                <div className="flex items-end gap-2 bg-[#161616] border border-white/[0.12] rounded-xl pl-4 pr-2 py-2 transition-colors focus-within:border-[#E4B84E]">
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    onKeyDown={handleComposerKeyDown}
                    placeholder="Write a reply..."
                    maxLength={MAX_REPLY_LENGTH}
                    className="flex-1 min-w-0 max-h-[140px] resize-none bg-transparent outline-none text-[14px] leading-[22px] text-white placeholder:text-white/35 py-1.5"
                  />

                  <button
                    type="submit"
                    disabled={!reply.trim() || sending}
                    className="h-[38px] px-4 rounded-full bg-gradient-to-r from-[#F0C75E] via-[#D8AD42] to-[#B68923] text-[#0A0803] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 shadow-[0_4px_16px_rgba(216,173,66,0.25)] hover:brightness-110 transition-all disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
                    aria-label="Send reply"
                  >
                    {sending ? (
                      <LoaderCircle size={15} className="animate-spin" />
                    ) : (
                      <>
                        <span>Reply</span>
                        <Send size={13} />
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-2 px-1 flex items-center justify-between text-[11px] text-white/35">
                  <span>Enter to send · Shift + Enter for new line</span>
                  {reply.length > MAX_REPLY_LENGTH - 500 && (
                    <span className="text-[#E4B84E]">
                      {reply.length} / {MAX_REPLY_LENGTH}
                    </span>
                  )}
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  )
}

export default Admin