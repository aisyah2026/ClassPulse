// Student-only design system ("study desk" theme). Mobile-first, light.
// Cool grey canvas, white cards, a single violet accent (iris) for interactive
// elements and active states, pill-shaped filled buttons, soft shadows.
// Used only by pages under pages/student/.

// Page frame: white top bar + centred content column.
// `sessionId` shows the joined session code; `live` adds a live indicator.
export function StudentShell({ children, sessionId, live = false, center = false }) {
  return (
    <div className="flex min-h-screen flex-col bg-chalk font-student text-ink antialiased">
      <header className="sticky top-0 z-10 bg-white shadow-soft">
        <div className="mx-auto flex h-14 max-w-md items-center gap-2 px-4">
          <img src="/pulse.svg" alt="" className="h-8 w-8" />
          <span className="text-base font-semibold text-ink">
            Class<span className="text-iris">Pulse</span>
          </span>
          {sessionId && (
            <span className="ml-auto inline-flex items-center gap-2 rounded-full bg-chalk px-3 py-1 text-xs text-slate-veil">
              {live && <LiveDot />}
              <span className="font-mono font-semibold tracking-wider">{sessionId}</span>
            </span>
          )}
        </div>
      </header>
      <main className={`mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-10 ${center ? 'justify-center pt-6' : 'pt-8'}`}>
        {children}
      </main>
    </div>
  )
}

export function LiveDot() {
  return (
    <span className="relative inline-flex h-2 w-2" aria-hidden="true">
      <span className="motion-safe-only absolute inset-0 animate-ping-soft rounded-full bg-iris" />
      <span className="relative h-2 w-2 rounded-full bg-iris" />
    </span>
  )
}

// Content card: white surface over the grey canvas, 8px radius, hairline edge.
export function StudyCard({ className = '', children }) {
  return <section className={`rounded-[8px] border border-mist-border bg-white p-6 shadow-soft ${className}`}>{children}</section>
}

// Feature card: 24px-radius pastel frame with a white 8px inner panel.
// Pastels are decorative only (never on buttons, inputs or text).
const pastels = {
  lilac: 'bg-lilac',
  cyan: 'bg-pastel-cyan',
  magenta: 'bg-pastel-magenta',
  peach: 'bg-pastel-peach',
}

export function FeatureCard({ tone = 'lilac', className = '', children }) {
  return (
    <section className={`rounded-[24px] p-2 ${pastels[tone]} ${className}`}>
      <div className="rounded-[8px] bg-white px-6 py-8 text-center">{children}</div>
    </section>
  )
}

// Small label pill, e.g. "Question live now".
export function Tag({ children, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 self-start rounded-full bg-lilac-wash px-3 py-1 text-xs font-semibold text-iris ${className}`}>
      {children}
    </span>
  )
}

// Filled pill (primary) and outlined pill (secondary) buttons.
const buttonStyles = {
  primary: 'bg-iris text-white shadow-press hover:bg-iris-dark disabled:opacity-40 disabled:hover:bg-iris',
  outline: 'border border-iris bg-transparent text-iris hover:bg-lilac-wash',
}

export function pillButtonClass(variant = 'primary') {
  return `inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-base font-semibold leading-6 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris disabled:cursor-not-allowed ${buttonStyles[variant]}`
}

export function PillButton({ variant = 'primary', className = '', children, ...props }) {
  return (
    <button className={`${pillButtonClass(variant)} ${className}`} {...props}>
      {children}
    </button>
  )
}

// Selectable tile for MCQ options and confidence levels; iris marks selection.
export function ChoiceTile({ selected, onClick, children, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`w-full rounded-[8px] border text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris ${
        selected
          ? 'border-iris bg-lilac-wash text-ink ring-1 ring-iris'
          : 'border-mist-border bg-white text-deep-indigo hover:border-fog-mist'
      } ${className}`}
    >
      {children}
    </button>
  )
}

export function StudySpinner({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16" role="status">
      <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-mist-border border-t-iris" />
      <span className="text-sm text-slate-veil">{label}</span>
    </div>
  )
}

export function Motto({ className = '' }) {
  return <p className={`text-center text-xs leading-[18px] text-slate-veil ${className}`}>ClassPulse — Making Every Voice Count</p>
}

// Decorative fanned flashcards (A–D) in the pastel feature tints.
export function FlashcardStack() {
  const cards = [
    { letter: 'A', tone: 'bg-pastel-cyan', pos: '-rotate-12 -translate-x-16' },
    { letter: 'B', tone: 'bg-pastel-magenta', pos: '-rotate-4 -translate-x-6' },
    { letter: 'C', tone: 'bg-lilac', pos: 'rotate-4 translate-x-6' },
    { letter: 'D', tone: 'bg-pastel-peach', pos: 'rotate-12 translate-x-16' },
  ]
  return (
    <div aria-hidden="true" className="relative mx-auto h-24 w-40">
      {cards.map((c) => (
        <div
          key={c.letter}
          className={`absolute left-1/2 top-2 -ml-8 flex h-20 w-16 items-center justify-center rounded-[8px] border border-white text-xl font-bold text-ink shadow-press ${c.tone} ${c.pos}`}
        >
          {c.letter}
        </div>
      ))}
    </div>
  )
}
