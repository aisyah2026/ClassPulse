// Public landing page (Capacities style, shared with the teacher interface).
// Same content and links as before: log in, register, and the student join link.
// Sections fade up as they scroll into view (disabled for reduced motion).

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CONTAINER, BrandLink, LogoMark, Card, Icon, IconTile, LiveDot, buttonClass } from '../components/TeacherUI'

const FEATURES = [
  {
    icon: 'mic',
    tone: 'blue',
    title: 'Voice dictation',
    text: 'Teachers speak questions aloud and edit the transcription.',
  },
  {
    icon: 'qr',
    tone: 'lilac',
    title: 'Anonymous answers',
    text: 'Students join by QR code — no accounts, no judgement.',
  },
  {
    icon: 'sparkle',
    tone: 'butter',
    title: 'AI insights',
    text: 'Spot misconceptions and get teaching recommendations.',
  },
]

// True once the element has scrolled into view (then stays true).
function useInView(threshold = 0.2) {
  const ref = useRef(null)
  // With reduced motion, show everything straight away (no reveal at all).
  const [inView, setInView] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const el = ref.current
    if (inView) return undefined
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return undefined
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          observer.disconnect()
        }
      },
      { threshold, rootMargin: '0px 0px -8% 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [threshold, inView])
  return [ref, inView]
}

// Class + style for an element that fades/slides in after `delay` ms once `inView`.
function revealProps(inView, delay = 0, extra = '') {
  return {
    className: `cap-reveal ${extra} ${inView ? 'is-in' : ''}`,
    style: { '--reveal-delay': `${delay}ms` },
  }
}

// Wrapper that reveals its children when scrolled into view.
function Reveal({ delay = 0, className = '', children }) {
  const [ref, inView] = useInView()
  const { className: rc, style } = revealProps(inView, delay)
  return (
    <div ref={ref} className={`${rc} ${className}`} style={style}>
      {children}
    </div>
  )
}

export default function Landing() {
  return (
    <div className="flex min-h-screen flex-col bg-cap-paper font-cap-ui text-cap-graphite antialiased">
      <header className="sticky top-0 z-20 h-16 border-b border-cap-porcelain bg-cap-paper">
        <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-3 px-5 md:px-8">
          <BrandLink to="/" />
          <nav aria-label="Account" className="flex items-center gap-2">
            <Link to="/login" className={buttonClass('secondary', 'sm')}>
              Log in
            </Link>
            <Link to="/register" className={buttonClass('primary', 'sm')}>
              Register
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="cap-glow-strong relative overflow-hidden">
          <div className={`${CONTAINER} pb-16 pt-14 text-center md:pb-20 md:pt-24`}>
            <Reveal>
              <p className="inline-flex items-center gap-2 rounded-full border border-cap-honey bg-cap-butter px-3 py-1 text-xs font-semibold uppercase tracking-[0.35px] text-cap-amber md:text-sm">
                <LiveDot pulse /> Classroom participation, live
              </p>
            </Reveal>
            <Reveal delay={90}>
              <h1 className="mx-auto mt-6 max-w-[820px] font-cap-display text-[44px] font-bold leading-[1.04] tracking-[-1.4px] text-cap-ink sm:text-[56px] md:text-[72px] md:tracking-[-2.4px]">
                Making Every Voice Count
              </h1>
            </Reveal>
            <Reveal delay={180}>
              <p className="mx-auto mt-5 max-w-[600px] text-base leading-[1.6] text-cap-graphite md:text-xl">
                AI-powered classroom participation and understanding analysis. Teachers create questions in seconds;
                students answer anonymously and confidently.
              </p>
            </Reveal>
            <Reveal delay={270} className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to="/register" className={buttonClass('primary')}>
                Get started <Icon name="arrowRight" />
              </Link>
              <Link to="/join" className={buttonClass('secondary')}>
                Student? Join a classroom
              </Link>
            </Reveal>

            <HeroPreview />
          </div>
        </section>

        {/* Features */}
        <section className={`${CONTAINER} py-16 md:py-24`}>
          <Reveal className="mx-auto max-w-[640px] text-center">
            <h2 className="text-[28px] font-bold leading-[1.2] tracking-[-0.7px] text-cap-ink md:text-[40px] md:tracking-[-1.2px]">
              Built for the whole lesson
            </h2>
            <p className="mt-3 text-[15px] leading-[1.6] text-cap-graphite md:text-lg">
              From asking the question to understanding the answers.
            </p>
          </Reveal>
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={i * 120}>
                <Card className="h-full transition-shadow hover:shadow-cap-hover">
                  <IconTile icon={f.icon} tone={f.tone} size="lg" />
                  <h3 className="mt-5 text-lg font-semibold tracking-[-0.3px] text-cap-ink">{f.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-[1.6] text-cap-graphite">{f.text}</p>
                </Card>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Student call-out */}
        <section className={`${CONTAINER} pb-20 md:pb-28`}>
          <Reveal>
            <div className="cap-glow-warm flex flex-col items-start gap-5 rounded-2xl border border-cap-honey px-6 py-8 md:flex-row md:items-center md:justify-between md:px-10 md:py-10">
              <div className="flex items-start gap-4">
                <IconTile icon="people" tone="white" size="lg" />
                <div>
                  <h2 className="text-[22px] font-bold leading-[1.25] tracking-[-0.5px] text-cap-ink md:text-[28px]">
                    Student? Join a classroom
                  </h2>
                  <p className="mt-1.5 text-[15px] leading-[1.6] text-cap-charcoal">
                    Scan the QR code or enter the join code from your teacher. No account needed.
                  </p>
                </div>
              </div>
              <Link to="/join" className={`${buttonClass('primary')} shrink-0`}>
                Join a classroom <Icon name="arrowRight" />
              </Link>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-cap-porcelain">
        <div className={`${CONTAINER} flex flex-col items-center justify-between gap-3 py-6 text-center text-xs text-cap-graphite sm:flex-row sm:text-left`}>
          <span className="inline-flex items-center gap-2 font-semibold text-cap-ink">
            <LogoMark className="h-5 w-5" />
            ClassPulse
          </span>
          <span>ClassPulse — FOP Group Project · Track 1: Student Learning &amp; Education</span>
        </div>
      </footer>
    </div>
  )
}

// Decorative product frame: an illustrative live question whose answer bars
// grow when it scrolls into view, plus gently floating notes on wide screens.
function HeroPreview() {
  const [ref, inView] = useInView(0.25)
  const bars = [
    ['A', 'int[] a = new int[10];', 66, true],
    ['B', 'int a[10];', 19],
    ['C', 'array<int> a(10);', 9],
    ['D', 'int a = new int[10];', 6],
  ]
  const note = 'absolute z-10 hidden rounded-xl border p-4 text-left shadow-cap-card xl:block'
  const join = revealProps(inView, 650)
  const rate = revealProps(inView, 800)
  const insight = revealProps(inView, 500)
  const frame = revealProps(inView, 150, 'cap-reveal-zoom')

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none relative mx-auto mt-14 max-w-[880px] select-none md:mt-20">
      {/* Floating objects (desktop) */}
      <div className={`${note} -left-36 bottom-8 w-[170px] -rotate-[5deg] border-cap-honey bg-cap-butter ${join.className}`} style={join.style}>
        <div className="cap-float">
          <p className="text-xs font-semibold uppercase tracking-[0.35px] text-cap-amber">Join code</p>
          <p className="mt-1.5 font-cap-mono text-xl font-medium tracking-[0.12em] text-cap-ink">K7QP2M</p>
        </div>
      </div>
      <div className={`${note} -right-36 top-[48%] w-[160px] rotate-[4deg] border-cap-stone bg-cap-paper ${rate.className}`} style={rate.style}>
        <div className="cap-float" style={{ '--float-delay': '-2s' }}>
          <IconTile icon="pulse" tone="butter" size="sm" />
          <p className="mt-2 font-cap-display text-[28px] font-bold leading-none tracking-[-0.7px] text-cap-ink">94%</p>
          <p className="mt-1 text-xs text-cap-graphite">participation</p>
        </div>
      </div>
      <div className={`${note} -right-40 top-4 w-[210px] rotate-[3deg] border-cap-lilac-edge bg-cap-paper ${insight.className}`} style={insight.style}>
        <div className="cap-float" style={{ '--float-delay': '-4s' }}>
          <div className="flex items-center gap-2">
            <IconTile icon="sparkle" tone="lilac" size="sm" />
            <p className="text-sm font-semibold text-cap-ink">AI insight</p>
          </div>
          <p className="mt-2 text-[13px] leading-[1.5] text-cap-graphite">Some students mix up declaring and sizing an array.</p>
        </div>
      </div>

      {/* Product frame */}
      <div className={frame.className} style={frame.style}>
        <div className="rounded-2xl border border-cap-stone bg-cap-paper p-2 shadow-cap-frame md:p-3">
          <div className="flex items-center gap-1.5 px-2 pb-2 pt-1 md:px-3">
            <span className="h-2.5 w-2.5 rounded-full bg-cap-stone" />
            <span className="h-2.5 w-2.5 rounded-full bg-cap-stone" />
            <span className="h-2.5 w-2.5 rounded-full bg-cap-stone" />
            <span className="ml-3 truncate text-xs text-cap-ash">Live classroom · Week 6 — Arrays and Counters</span>
          </div>
          <div className="rounded-xl border border-cap-porcelain bg-cap-paper p-5 text-left md:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-cap-honey bg-cap-butter px-2.5 py-0.5 text-xs font-medium text-cap-amber">Launched</span>
              <span className="text-xs text-cap-graphite">Multiple choice · 32 responses</span>
            </div>
            <p className="mt-3 font-cap-display text-lg font-bold leading-snug tracking-[-0.4px] text-cap-ink md:text-2xl">
              Which of the following correctly declares an array of 10 integers in Java?
            </p>
            <ul className="mt-5 space-y-3.5">
              {bars.map(([letter, label, pct, correct], i) => (
                <li key={letter}>
                  <div className="flex items-baseline gap-3 text-sm">
                    <span className="w-4 shrink-0 font-semibold text-cap-ink">{letter}</span>
                    <span className="min-w-0 flex-1 truncate font-cap-mono text-[13px] text-cap-charcoal">{label}</span>
                    <span className="shrink-0 font-medium text-cap-ink">{pct}%</span>
                  </div>
                  <div className="ml-7 mt-1.5 h-2 overflow-hidden rounded-full bg-cap-porcelain">
                    <div
                      className={`cap-bar h-full rounded-full ${correct ? 'bg-cap-ink' : 'bg-cap-ash'}`}
                      style={{ width: inView ? `${pct}%` : '0%', '--reveal-delay': `${450 + i * 120}ms` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
