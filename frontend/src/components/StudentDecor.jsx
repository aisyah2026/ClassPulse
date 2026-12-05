// Shared building blocks for the student screens ("notebook" design):
// page frame, header, pills, hand-drawn marks, stickers and the footer band.
// Used only by pages/student/*. All drawings are inline SVG (no icon libraries).

import { Link } from 'react-router-dom'

// ---------------------------------------------------------------------------
// Page frame
// ---------------------------------------------------------------------------

// Shared responsive container: phone column → wider tablet column → full desktop width.
const CONTAINER = 'mx-auto w-full max-w-md md:max-w-2xl lg:max-w-6xl'

// Full-height warm-paper page that fills the screen at every size. Content is
// vertically centred on large screens; the footer band always sits at the bottom.
export function StudentPage({ children, header, padX = 'px-6' }) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-cp-canvas font-cp-ui text-cp-ink antialiased">
      <div className={CONTAINER}>{header}</div>
      <main className={`relative flex flex-1 flex-col ${CONTAINER} ${padX} pb-10 md:justify-center md:px-10 md:pb-16 lg:px-12 lg:pb-20`}>
        {children}
      </main>
      <FooterBand />
    </div>
  )
}

export function StudentHeader({ children }) {
  return (
    <header className="flex items-center justify-between gap-3 p-4 md:px-8 md:py-6 lg:px-10">
      <BrandMark />
      {children}
    </header>
  )
}

export function BrandMark() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" role="img" aria-label="ClassPulse">
      <rect x="1" y="1" width="30" height="30" rx="9" fill="#ffffff" stroke="#030302" strokeWidth="2" />
      <polyline
        points="5,16 10,16 13,9 17,23 20,12 23,16 27,16"
        fill="none"
        stroke="#030302"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// Non-interactive pill with the joined session code.
export function SessionPill({ code }) {
  return (
    <span className="rounded-[20px] border-[1.5px] border-cp-ink bg-cp-surface px-3.5 py-1.5 font-cp-mono text-[15px] font-medium tracking-[0.12em] shadow-cp-button">
      <span className="sr-only">Session code </span>
      {code}
    </span>
  )
}

// Link pill in the header (e.g. "teacher? log in here").
export function HeaderLinkPill({ to, children }) {
  return (
    <Link
      to={to}
      className="inline-flex min-h-11 items-center rounded-[20px] border-[1.5px] border-cp-ink bg-cp-surface px-4 text-sm font-medium shadow-cp-button transition-transform hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cp-ink"
    >
      {children}
    </Link>
  )
}

export function FooterBand() {
  return (
    <footer className="cp-sky mt-auto w-full rounded-t-[56px]">
      <div className={`${CONTAINER} px-7 pb-8 pt-7 md:flex md:items-end md:justify-between md:gap-8 md:px-10 md:pb-10 md:pt-9 lg:px-12`}>
        <p className="font-cp-ui text-sm font-medium md:order-2 md:pb-1">ClassPulse</p>
        <p className="cp-soft mt-1 text-[26px] font-semibold leading-[1.15] md:mt-0 md:text-[34px] lg:text-[40px]">
          making every voice count.
        </p>
      </div>
    </footer>
  )
}

// ---------------------------------------------------------------------------
// Buttons, tags, panels
// ---------------------------------------------------------------------------

// Outlined pill (primary action). Never a solid colour fill.
export function pillClass(disabled = false) {
  const base =
    'cp-soft inline-flex h-[54px] w-full items-center justify-center gap-2 rounded-[20px] px-6 text-[19px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cp-ink'
  return disabled
    ? `${base} cursor-not-allowed border-[1.5px] border-dashed border-cp-stone bg-cp-surface/60 text-cp-dim`
    : `${base} border-[1.5px] border-cp-ink bg-cp-surface text-cp-ink shadow-cp-button hover:-translate-y-px hover:shadow-cp-card active:translate-y-0`
}

export function PillButton({ disabled, className = '', children, ...props }) {
  return (
    <button disabled={disabled} className={`${pillClass(disabled)} ${className}`} {...props}>
      {children}
    </button>
  )
}

// Status tag with a papaya "live" dot.
export function LiveTag({ children }) {
  return (
    <span className="inline-flex items-center gap-2 self-start rounded-[20px] border-[1.5px] border-cp-ink bg-cp-surface px-[14px] py-[5px] text-sm font-medium">
      <span className="h-[9px] w-[9px] rounded-full bg-cp-papaya ring-[1.5px] ring-cp-ink" aria-hidden="true" />
      {children}
    </span>
  )
}

export function SkyPanel({ className = '', children }) {
  return <div className={`cp-sky relative rounded-[12px] shadow-cp-card ${className}`}>{children}</div>
}

// ---------------------------------------------------------------------------
// Hand-drawn marks
// ---------------------------------------------------------------------------

// Papaya handwritten caption (always 24px — papaya text is never smaller).
export function HandCaption({ children, rotate = -3, className = '' }) {
  return (
    <p
      className={`cp-soft pointer-events-none select-none text-[24px] font-normal leading-[1.2] text-cp-papaya ${className}`}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      {children}
    </p>
  )
}

const arrowStroke = { fill: 'none', stroke: '#030302', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }

// Curly arrow from top-right down to bottom-left.
export function CurlyArrowDownLeft({ className = '' }) {
  return (
    <svg viewBox="0 0 80 70" className={`pointer-events-none ${className}`} aria-hidden="true">
      <path d="M70 6 C 74 30, 50 40, 34 34 C 20 29, 24 14, 34 20 C 44 26, 30 52, 10 62" {...arrowStroke} />
      <path d="M19.9 63.4 L10 62 L14.7 53.2" {...arrowStroke} />
    </svg>
  )
}

// Curly arrow pointing right (desktop two-column layouts).
export function CurlyArrowRight({ className = '' }) {
  return (
    <svg viewBox="0 0 90 50" className={`pointer-events-none ${className}`} aria-hidden="true">
      <path d="M4 30 C 20 44, 40 44, 46 30 C 50 20, 40 14, 36 22 C 32 32, 56 40, 84 24" {...arrowStroke} />
      <path d="M74 23.1 L84 24 L79.8 33.1" {...arrowStroke} />
    </svg>
  )
}

// Short arrow curling downward.
export function ShortArrowDown({ className = '' }) {
  return (
    <svg viewBox="0 0 40 50" className={`pointer-events-none ${className}`} aria-hidden="true">
      <path d="M8 4 C 30 10, 32 30, 20 44" {...arrowStroke} />
      <path d="M28.6 41.7 L20 44 L20.9 35.1" {...arrowStroke} />
    </svg>
  )
}

// Wobbly papaya underline under a single word; the word itself stays ink.
export function MarkerWord({ children }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      {children}
      <svg
        viewBox="0 0 100 10"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -bottom-[6px] left-0 h-[9px] w-full"
        aria-hidden="true"
      >
        <path d="M2 6 C 25 2, 55 9, 98 3" fill="none" stroke="#ff4500" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  )
}

// Papaya marker circle drawn around a selected option letter.
export function MarkerCircle({ className = '' }) {
  return (
    <svg viewBox="0 0 50 46" className={`pointer-events-none ${className}`} aria-hidden="true">
      <path
        d="M30 5 C 12 2, 3 14, 5 26 C 7 38, 22 44, 33 40 C 45 36, 48 22, 42 12 C 38 6, 30 4, 20 7"
        fill="none"
        stroke="#ff4500"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function HandTick({ className = '' }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
      <path d="M3 11 C 5 13, 7 15, 8 17 C 10 11, 13 6, 18 3" fill="none" stroke="#ff4500" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// Hand-drawn papaya circle with "!" for errors.
export function HandAlertIcon({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.5 C 6 2, 2.5 6.5, 3 12.5 C 3.5 18, 7.5 21.5, 12.5 21 C 18 20.5, 21.5 16.5, 21 11 C 20.5 6, 16.5 2.8, 11 3.5"
        fill="none"
        stroke="#ff4500"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M12 7.5 L12 13.5" stroke="#ff4500" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="12" cy="17" r="1.4" fill="#ff4500" />
    </svg>
  )
}

// Slowly rotating dashed hand-drawn circle with a papaya dot on its edge.
export function DashedOrbit({ className = 'h-32 w-32' }) {
  return (
    <svg
      viewBox="0 0 128 128"
      className={`pointer-events-none cp-motion animate-cp-spin ${className}`}
      aria-hidden="true"
    >
      <circle cx="64" cy="64" r="58" fill="none" stroke="#030302" strokeWidth="1.5" strokeDasharray="6 9" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx="64" cy="6" r="5" fill="#ff4500" stroke="#030302" strokeWidth="1.5" />
    </svg>
  )
}

// ---------------------------------------------------------------------------
// Stickers (decorative: aria-hidden, never interactive)
// ---------------------------------------------------------------------------

const stickerStroke = { stroke: '#030302', strokeWidth: 1.6, strokeLinejoin: 'round', strokeLinecap: 'round' }

function stickerProps(className, rotate) {
  return {
    className: `pointer-events-none select-none ${className}`,
    style: { transform: `rotate(${rotate}deg)` },
    'aria-hidden': 'true',
  }
}

export function Bolt({ className = '', rotate = 12, fill = '#fde99b' }) {
  return (
    <svg viewBox="0 0 24 28" {...stickerProps(className, rotate)}>
      <path d="M14 1 L3 16 H11 L8 27 L21 11 H13 Z" fill={fill} {...stickerStroke} />
    </svg>
  )
}

export function Sparkle({ className = '', rotate = 10, fill = '#9bd8a9' }) {
  return (
    <svg viewBox="0 0 24 24" {...stickerProps(className, rotate)}>
      <path d="M12 1 C13 8 16 11 23 12 C16 13 13 16 12 23 C11 16 8 13 1 12 C8 11 11 8 12 1 Z" fill={fill} {...stickerStroke} />
    </svg>
  )
}

export function Heart({ className = '', rotate = -10 }) {
  return (
    <svg viewBox="0 0 26 24" {...stickerProps(className, rotate)}>
      <path d="M13 22 C 4 15, 1 10, 3 6 C 5 2, 10 2, 13 6 C 16 2, 21 2, 23 6 C 25 10, 22 15, 13 22 Z" fill="#ff4500" {...stickerStroke} />
      <circle cx="9.5" cy="10" r="1.4" fill="#030302" />
      <circle cx="16.5" cy="10" r="1.4" fill="#030302" />
    </svg>
  )
}

export function Ghost({ className = '' }) {
  return (
    <svg viewBox="0 0 60 66" className={`pointer-events-none ${className}`} aria-hidden="true">
      <path
        d="M8 60 V28 C8 13 18 4 30 4 C42 4 52 13 52 28 V60 L45 54 L38 60 L30 54 L22 60 L15 54 Z"
        fill="#ffffff"
        {...stickerStroke}
      />
      <circle cx="23" cy="28" r="3" fill="#030302" />
      <circle cx="37" cy="28" r="3" fill="#030302" />
      <path d="M25 38 C 28 41, 32 41, 35 38" fill="none" {...stickerStroke} />
    </svg>
  )
}

// White hand-drawn circle with a thick papaya check mark.
export function BigCheck({ className = '' }) {
  return (
    <svg viewBox="0 0 100 100" {...stickerProps(className, -6)}>
      <path
        d="M50 6 C 25 5, 6 24, 7 50 C 8 76, 27 94, 52 93 C 77 92, 95 74, 94 49 C 93 24, 74 6, 48 7 Z"
        fill="#ffffff"
        stroke="#030302"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M30 52 L44 66 L72 34" fill="none" stroke="#ff4500" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// Sky panel with the check-mark sticker cluster (done + submitted screens).
export function CelebrationPanel() {
  return (
    <SkyPanel className="h-[190px] overflow-hidden md:h-[260px] lg:h-[400px]">
      <BigCheck className="absolute left-1/2 top-1/2 h-[112px] w-[112px] -translate-x-1/2 -translate-y-1/2 md:h-36 md:w-36 lg:h-48 lg:w-48" />
      <Bolt className="absolute left-6 top-5 h-9 w-8 md:left-10 md:top-8 md:h-12 md:w-11 lg:h-16 lg:w-14" rotate={-12} />
      <Heart className="absolute bottom-5 right-7 h-9 w-10 md:bottom-8 md:right-12 md:h-12 md:w-14 lg:h-16 lg:w-[72px]" rotate={12} />
      <Sparkle className="absolute right-8 top-6 h-7 w-7 md:right-14 md:top-10 md:h-9 md:w-9 lg:h-12 lg:w-12" rotate={8} />
      <Sparkle className="absolute bottom-6 left-10 h-6 w-6 md:bottom-10 md:left-16 md:h-8 md:w-8 lg:h-10 lg:w-10" rotate={-14} />
    </SkyPanel>
  )
}

// Soft loader: small dashed orbit + label (replaces the shared ui.jsx Spinner on student pages).
export function SoftLoader({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24" role="status">
      <DashedOrbit className="h-16 w-16" />
      <span className="cp-soft text-[19px]">{label}</span>
    </div>
  )
}
