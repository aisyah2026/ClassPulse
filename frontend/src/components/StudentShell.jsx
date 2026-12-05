// Student-only design system ("cosmic" theme). Mobile-first, dark environment,
// one blurple accent, all-caps display headings, no drop shadows (depth comes
// from contrasting panel colours). Used only by pages under pages/student/.

// Full-bleed page with a top bar. `sessionId` shows the joined session code,
// `live` adds a green "LIVE" indicator when a question is active.
export function StudentShell({ children, sessionId, live = false, center = false }) {
  return (
    <div className="cosmic-bg relative min-h-screen overflow-hidden font-display text-fog antialiased">
      <FloatingProps />
      <div className="relative mx-auto flex min-h-screen max-w-md flex-col px-5 pb-10 pt-5">
        <header className="flex items-center gap-2.5">
          <img src="/pulse.svg" alt="" className="h-8 w-8 rounded-[10px]" />
          <span className="cosmic-display text-[17px] tracking-[0.01em] text-white">ClassPulse</span>
          {sessionId && (
            <span className="ml-auto inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold tracking-[0.08em] text-white">
              {live && <LiveDot />}
              <span className="font-mono">{sessionId}</span>
            </span>
          )}
        </header>
        <main className={`flex flex-1 flex-col ${center ? 'justify-center' : 'pt-8'}`}>{children}</main>
      </div>
    </div>
  )
}

// Decorative scene props at the page edges (the "floating characters" of the
// style guide, rendered with CSS so no image assets or libraries are needed).
function FloatingProps() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {/* Glossy planet */}
      <div className="motion-safe-only absolute -right-10 top-24 h-32 w-32 animate-float-slow rounded-full bg-[radial-gradient(circle_at_32%_28%,#c9b8ff_0%,#8b31a0_45%,#2a0f4a_100%)] opacity-80" />
      {/* Crystal */}
      <div className="motion-safe-only absolute -left-5 top-[58%] animate-float">
        <div className="h-14 w-14 rotate-12 rounded-[16px] bg-[linear-gradient(135deg,#8891f2_0%,#5865f2_50%,#00b0f4_100%)] opacity-70" />
      </div>
      {/* Sparkles */}
      <span className="absolute left-[18%] top-[14%] h-1.5 w-1.5 rotate-45 bg-white/70" />
      <span className="absolute right-[22%] bottom-[12%] h-2 w-2 rotate-45 bg-hover-blurple/70" />
    </div>
  )
}

export function LiveDot() {
  return (
    <span className="relative inline-flex h-2 w-2">
      <span className="motion-safe-only absolute inset-0 animate-ping-soft rounded-full bg-spring-green" />
      <span className="relative h-2 w-2 rounded-full bg-spring-green" />
    </span>
  )
}

// Large rounded stage. Tone = the panel's own background (section identity).
const panelTones = {
  surface: 'bg-dark-charcoal',
  chrome: 'bg-not-quite-black',
  purple: 'bg-[linear-gradient(135deg,#8b31a0_0%,#c33b9c_100%)]',
  blue: 'bg-[linear-gradient(150deg,#0a6fa8_0%,#1b2a7a_100%)]',
  green: 'bg-[linear-gradient(150deg,#16834a_0%,#0b4d2e_100%)]',
}

export function Panel({ tone = 'surface', className = '', children }) {
  return <section className={`relative rounded-[24px] p-6 sm:p-8 ${panelTones[tone]} ${className}`}>{children}</section>
}

// Small uppercase label chip.
export function Eyebrow({ children, className = '' }) {
  return (
    <span className={`inline-flex self-start items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.08em] text-white ${className}`}>
      {children}
    </span>
  )
}

// Primary = blurple filled (tallest), secondary = white filled. Never two blurples together.
const buttonStyles = {
  primary:
    'bg-blurple text-white py-[19.5px] hover:bg-dark-blurple active:bg-dark-blurple disabled:bg-dim-grey disabled:text-greyple',
  secondary: 'bg-white text-not-quite-black border border-not-quite-black py-[15px] hover:bg-[#f6f6f6] disabled:opacity-60',
}

export function cosmicButtonClass(variant = 'primary') {
  return `inline-flex w-full items-center justify-center gap-2 rounded-[12px] px-6 text-base font-bold tracking-[0.016em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hover-blurple disabled:cursor-not-allowed ${buttonStyles[variant]}`
}

export function CosmicButton({ variant = 'primary', className = '', children, ...props }) {
  return (
    <button className={`${cosmicButtonClass(variant)} ${className}`} {...props}>
      {children}
    </button>
  )
}

// Selectable tile for MCQ options and confidence levels. Blurple marks the
// selected/focused state only.
export function ChoiceTile({ selected, onClick, children, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`w-full rounded-[16px] border-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hover-blurple ${
        selected
          ? 'border-blurple bg-blurple/15 text-white'
          : 'border-transparent bg-not-quite-black text-fog hover:border-dim-grey hover:text-white'
      } ${className}`}
    >
      {children}
    </button>
  )
}

export function CosmicSpinner({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16" role="status">
      <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-white/15 border-t-blurple" />
      <span className="text-sm font-semibold tracking-[0.016em] text-fog">{label}</span>
    </div>
  )
}

export function Motto({ className = '' }) {
  return <p className={`text-center text-xs font-semibold tracking-[0.06em] text-fog/70 ${className}`}>ClassPulse — Making Every Voice Count</p>
}
