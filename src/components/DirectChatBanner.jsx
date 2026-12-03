import { memo } from 'react'
import { ArrowUpRight, MessageSquare } from 'lucide-react'
import { Link } from 'react-router-dom'

const DirectChatBanner = memo(({ to = '/chat', className = '' }) => {
  return (
    <div
      className={`social-link group/card relative overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0B0B0B] p-6 sm:p-8 shadow-[0_20px_60px_rgba(0,0,0,0.75)] transition-colors duration-300 hover:border-[#E4B84E]/45 ${className}`}
    >
      {/* Top white-to-gold metallic hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#E4B84E]/75 to-transparent"
      />

      {/* Subtle white dot-matrix texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      {/* Ambient corner gold glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-[radial-gradient(circle,rgba(228,184,78,0.14)_0%,transparent_70%)] blur-xl transition-opacity duration-500 group-hover/card:opacity-100 opacity-70"
      />

      <div className="relative z-10 flex flex-col items-start">
        {/* Status Pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-[#E4B84E]/35 bg-[#E4B84E]/[0.08] px-3 py-1 text-[11px] font-medium uppercase tracking-[0.08em] text-[#F0C75E] mb-4">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E4B84E] opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#E4B84E]" />
          </span>
          {/* <span>Live Channel</span> */}
        </div>

        {/* Heading */}
        <div className="flex w-full items-baseline justify-between gap-4">
          <h2 className="text-[24px] sm:text-[28px] lg:text-[34px] font-normal leading-none tracking-[-0.03em] text-white">
            Direct Chat<span className="text-[#E4B84E]">.</span>
          </h2>
          <span className="text-[11px] font-medium tracking-[0.12em] uppercase text-white/35">
            Instant Thread
          </span>
        </div>

        {/* White-to-gold gradient divider */}
        <div className="w-full h-px my-4 bg-gradient-to-r from-white/25 via-[#E4B84E]/40 to-transparent" />

        {/* Description */}
        <p className="text-sm sm:text-[15px] leading-[24px] normal-case tracking-normal text-white/60 max-w-xl mb-6">
          Prefer a quick conversation instead of email? Jump into my live chat
          to ask about my work, projects, or availability.
        </p>

        {/* CTA Button with Wipe-Up Hover Effect */}
        <Link
          to={to}
          className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full border border-[#E4B84E]/55 bg-[#121212] px-6 py-3.5 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.1em] text-white transition-colors duration-300 hover:border-[#F0C75E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B84E]"
        >
          {/* Golden Wipe-Up Fill Layer */}
          <span
            aria-hidden="true"
            className="absolute inset-0 translate-y-full bg-gradient-to-r from-[#F0C75E] via-[#D8AD42] to-[#B68923] transition-transform duration-300 ease-out group-hover:translate-y-0 group-focus-visible:translate-y-0"
          />

          {/* Foreground Content */}
          <span className="relative z-10 inline-flex items-center gap-2.5 transition-colors duration-300 group-hover:text-[#0A0803] group-focus-visible:text-[#0A0803]">
            <MessageSquare
              size={15}
              strokeWidth={1.9}
              className="text-[#E4B84E] transition-colors duration-300 group-hover:text-[#0A0803] group-focus-visible:text-[#0A0803]"
            />
            <span>Start a Conversation</span>
            <ArrowUpRight
              size={16}
              strokeWidth={2}
              className="text-[#E4B84E] transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0A0803] group-focus-visible:text-[#0A0803]"
            />
          </span>
        </Link>
      </div>
    </div>
  )
})

DirectChatBanner.displayName = 'DirectChatBanner'

export default DirectChatBanner