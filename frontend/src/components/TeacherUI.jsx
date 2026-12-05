// Teacher design system ("Capacities" style): white canvas, ink headlines,
// graphite body, warm-grey borders, pastel icon tiles, warm sunlit accents.
// Used only by TeacherNav and pages/teacher/*. Prop names mirror ui.jsx so
// page logic stays the same. All icons are inline SVG (no icon libraries).

import { useId } from 'react'
import { Link } from 'react-router-dom'

// Centred content column: 1120px max, 20px side padding on phones, 32px from tablet up.
export const CONTAINER = 'mx-auto w-full max-w-[1120px] px-5 md:px-8'

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cap-ink'

// ---------------------------------------------------------------------------
// Icons (16px grid, 1.3 stroke, round caps)
// ---------------------------------------------------------------------------

const ICONS = {
  arrowRight: <path d="M3 8h10M9 4l4 4-4 4" />,
  arrowLeft: <path d="M13 8H3M7 4 3 8l4 4" />,
  plus: <path d="M8 3v10M3 8h10" />,
  list: (
    <>
      <path d="M6 4h7M6 8h7M6 12h7" />
      <circle cx="3" cy="4" r="0.6" fill="currentColor" />
      <circle cx="3" cy="8" r="0.6" fill="currentColor" />
      <circle cx="3" cy="12" r="0.6" fill="currentColor" />
    </>
  ),
  shortText: <path d="M3 4h10M3 8h6M3 12h4M9.5 11.5l1.6 1.6L14 10" />,
  people: (
    <>
      <circle cx="6" cy="5.8" r="2.2" />
      <path d="M2 13.2c.5-2.2 2-3.4 4-3.4s3.5 1.2 4 3.4" />
      <circle cx="11.3" cy="5.4" r="1.7" />
      <path d="M11 9.7c1.6.1 2.6 1.1 3 2.9" />
    </>
  ),
  inbox: <path d="M2.5 9.5 4.2 3.5h7.6l1.7 6v3h-11zM2.5 9.5h3.2l.8 1.6h3l.8-1.6h3.2" />,
  pulse: <path d="M1.5 8H4l1.5-3.5L8 11.5l1.5-5L11 8h3.5" />,
  chart: <path d="M3.5 13V8.5M8 13V4M12.5 13v-3M2 13.5h12" />,
  qr: (
    <>
      <rect x="2.5" y="2.5" width="4" height="4" rx="0.8" />
      <rect x="9.5" y="2.5" width="4" height="4" rx="0.8" />
      <rect x="2.5" y="9.5" width="4" height="4" rx="0.8" />
      <path d="M9.5 9.5h1.8v1.8M13.5 9.5v4h-4" />
    </>
  ),
  sparkle: <path d="M7 1.8c.5 2.9 1.4 3.8 4.3 4.3-2.9.5-3.8 1.4-4.3 4.3-.5-2.9-1.4-3.8-4.3-4.3 2.9-.5 3.8-1.4 4.3-4.3zM12.5 10.5v3.6M10.7 12.3h3.6" />,
  warning: (
    <>
      <path d="M8 2.2 14.3 13.3H1.7z" />
      <path d="M8 6.6v3" />
      <circle cx="8" cy="11.5" r="0.5" fill="currentColor" />
    </>
  ),
  info: (
    <>
      <circle cx="8" cy="8" r="6" />
      <path d="M8 7.3v4" />
      <circle cx="8" cy="5" r="0.5" fill="currentColor" />
    </>
  ),
  bulb: <path d="M6 12.3h4M6.6 14.3h2.8M5.6 10.3c-1.3-1-2.1-2.3-2.1-3.8a4.5 4.5 0 0 1 9 0c0 1.5-.8 2.8-2.1 3.8z" />,
  question: (
    <>
      <circle cx="8" cy="8" r="6" />
      <path d="M6.3 6.3a1.8 1.8 0 1 1 2.5 1.7c-.5.2-.8.6-.8 1.1v.4" />
      <circle cx="8" cy="11.6" r="0.5" fill="currentColor" />
    </>
  ),
  mic: <path d="M8 2a2 2 0 0 1 2 2v3.5a2 2 0 0 1-4 0V4a2 2 0 0 1 2-2zM4.2 7.4a3.8 3.8 0 0 0 7.6 0M8 11.2V14M6 14h4" />,
  stop: <rect x="4" y="4" width="8" height="8" rx="1.5" fill="currentColor" stroke="none" />,
  check: <path d="M3.5 8.5l3 3 6-7" />,
  calendar: (
    <>
      <rect x="2.5" y="3.5" width="11" height="10" rx="2" />
      <path d="M2.5 6.8h11M5.5 2v3M10.5 2v3" />
    </>
  ),
}

export function Icon({ name, className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  )
}

// ---------------------------------------------------------------------------
// Brand
// ---------------------------------------------------------------------------

export function LogoMark({ className = 'h-7 w-7' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#1a1a1d" />
      <polyline
        points="5,16 10,16 13,9 17,23 20,12 23,16 27,16"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function BrandLink({ to = '/dashboard', className = '' }) {
  return (
    <Link to={to} className={`inline-flex items-center gap-2.5 rounded-[6px] ${FOCUS} ${className}`}>
      <LogoMark />
      <span className="text-lg font-bold tracking-[-0.45px] text-cap-ink">ClassPulse</span>
    </Link>
  )
}

// ---------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------

const BUTTON_BASE = `inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`

const BUTTON_STYLES = {
  primary: {
    md: 'rounded-[6px] bg-cap-ink px-[14px] py-2 text-base text-white hover:bg-[#333338] disabled:hover:bg-cap-ink',
    sm: 'rounded-[6px] bg-cap-ink px-[10px] py-1 text-[13px] text-white hover:bg-[#333338]',
  },
  secondary: {
    md: 'rounded-[8px] border border-cap-charcoal px-3 py-[7px] text-base text-cap-charcoal hover:bg-cap-porcelain',
    sm: 'rounded-[6px] border border-cap-charcoal px-[10px] py-1 text-[13px] text-cap-charcoal hover:bg-cap-porcelain',
  },
  ghost: {
    md: 'rounded-[6px] px-3 py-2 text-base text-cap-charcoal hover:bg-cap-porcelain',
    sm: 'rounded-[6px] px-2 py-1 text-[13px] text-cap-charcoal hover:bg-cap-porcelain',
  },
}

// Class string so <Link>s can look like buttons (no button-inside-link nesting).
export function buttonClass(variant = 'primary', size = 'md') {
  return `${BUTTON_BASE} ${BUTTON_STYLES[variant][size]}`
}

export function Button({ variant = 'primary', size = 'md', className = '', children, ...props }) {
  return (
    <button className={`${buttonClass(variant, size)} ${className}`} {...props}>
      {children}
    </button>
  )
}

// Underlined text link (charcoal by default, amber on auth pages).
export function TextLink({ to, tone = 'charcoal', className = '', children }) {
  const color = tone === 'amber' ? 'font-semibold text-cap-amber' : 'font-medium text-cap-charcoal'
  return (
    <Link to={to} className={`rounded-[4px] underline underline-offset-4 hover:text-cap-ink ${color} ${FOCUS} ${className}`}>
      {children}
    </Link>
  )
}

// ---------------------------------------------------------------------------
// Surfaces
// ---------------------------------------------------------------------------

export function Card({ className = '', children }) {
  return (
    <div className={`rounded-2xl border border-cap-stone bg-cap-paper p-5 shadow-cap-card md:p-7 ${className}`}>{children}</div>
  )
}

const TILE_TONES = {
  blue: 'border-cap-blue-edge bg-cap-cloud',
  lilac: 'border-cap-lilac-edge bg-cap-lilac',
  butter: 'border-cap-honey bg-cap-butter',
  stone: 'border-cap-stone bg-cap-porcelain',
  white: 'border-cap-blue-edge bg-cap-paper',
}

const TILE_SIZES = {
  sm: ['h-6 w-6 rounded-[6px]', 'h-3.5 w-3.5'],
  md: ['h-8 w-8 rounded-[8px]', 'h-4 w-4'],
  notice: ['h-7 w-7 rounded-[8px]', 'h-4 w-4'],
  lg: ['h-10 w-10 rounded-[8px]', 'h-5 w-5'],
}

export function IconTile({ icon, tone = 'blue', size = 'md', iconClassName = 'text-cap-ink' }) {
  const [box, glyph] = TILE_SIZES[size]
  return (
    <span className={`inline-flex shrink-0 items-center justify-center border ${box} ${TILE_TONES[tone]}`} aria-hidden="true">
      <Icon name={icon} className={`${glyph} ${iconClassName}`} />
    </span>
  )
}

// Card title (h3) with its icon tile, optional sub-text and right-side content.
export function CardTitle({ icon, tone = 'blue', children, sub, right }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-2.5">
        <IconTile icon={icon} tone={tone} />
        <div className="min-w-0 pt-0.5">
          <h3 className="text-lg font-semibold leading-[1.56] tracking-[-0.45px] text-cap-ink">{children}</h3>
          {sub && <p className="mt-0.5 text-[13px] leading-[1.5] text-cap-graphite">{sub}</p>}
        </div>
      </div>
      {right}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Page structure
// ---------------------------------------------------------------------------

export function Eyebrow({ children }) {
  return <p className="text-xs font-semibold uppercase tracking-[0.35px] text-cap-amber md:text-sm">{children}</p>
}

// Full-width header band with the soft sunlit glow; title + subtitle left, actions right.
export function PageHeader({ eyebrow, title, titleAfter, subtitle, actions }) {
  return (
    <section className="cap-glow-header">
      <div className={`${CONTAINER} flex flex-wrap items-end justify-between gap-x-8 gap-y-5 pb-8 pt-10 md:pb-9 md:pt-14`}>
        <div className="min-w-0 max-w-3xl">
          {eyebrow && <div className="mb-3">{eyebrow}</div>}
          <div className="flex items-center gap-3">
            <h1 className="min-w-0 break-words font-cap-display text-[34px] font-bold leading-[1.08] tracking-[-1px] text-cap-ink md:text-[48px] md:leading-[1.05] md:tracking-[-1.44px]">
              {title}
            </h1>
            {titleAfter}
          </div>
          {subtitle && <p className="mt-3 text-base leading-[1.56] text-cap-graphite md:text-lg">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </section>
  )
}

export function SectionHeading({ children, sub }) {
  return (
    <div>
      <h2 className="text-[28px] font-bold leading-[1.25] tracking-[-0.7px] text-cap-ink md:text-[36px] md:tracking-[-0.9px]">{children}</h2>
      {sub && <p className="mt-2 text-[15px] leading-[1.6] text-cap-graphite">{sub}</p>}
    </div>
  )
}

// Full-width warm strip directly under the nav (dashboard live banner).
export function AnnouncementStrip({ children }) {
  return (
    <div className="cap-glow-warm border-b border-cap-honey">
      <div className={`${CONTAINER} py-2.5 text-center text-sm font-medium leading-[1.6] text-cap-amber`}>{children}</div>
    </div>
  )
}

export function LiveDot({ pulse = false, className = '' }) {
  return (
    <span
      className={`inline-block h-2 w-2 shrink-0 rounded-full bg-cap-amber ${pulse ? 'cap-motion animate-cap-pulse' : ''} ${className}`}
      aria-hidden="true"
    />
  )
}

// ---------------------------------------------------------------------------
// Feedback
// ---------------------------------------------------------------------------

// Warm (mock banner, answer-key warning, form server errors) or info (advisory notes).
export function Notice({ kind = 'info', className = '', children, ...props }) {
  const warm = kind === 'warm'
  return (
    <div
      className={`flex items-start gap-3 rounded-xl border px-[18px] py-3.5 text-sm leading-[1.6] ${
        warm ? 'cap-glow-warm border-cap-honey text-cap-amber' : 'border-cap-blue-edge bg-cap-cloud text-cap-charcoal'
      } ${className}`}
      {...props}
    >
      <IconTile
        icon={warm ? 'warning' : 'info'}
        tone={warm ? 'butter' : 'white'}
        size="notice"
        iconClassName={warm ? 'text-cap-amber' : 'text-cap-ink'}
      />
      <div className="min-w-0 pt-0.5">{children}</div>
    </div>
  )
}

// Amber form error with a warning icon (never red).
export function ErrorText({ id, children, className = '' }) {
  return (
    <p id={id} className={`mt-1.5 flex items-start gap-1.5 text-[13px] leading-[1.45] text-cap-amber ${className}`}>
      <Icon name="warning" className="mt-px h-3.5 w-3.5" />
      <span>{children}</span>
    </p>
  )
}

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-cap-graphite" role="status">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-cap-stone border-t-cap-ink" />
      <span className="text-sm">{label}</span>
    </div>
  )
}

export function EmptyState({ title, description, children, bare = false }) {
  const body = (
    <div className="flex flex-col items-center gap-2 py-6 text-center">
      <p className="text-lg font-semibold tracking-[-0.45px] text-cap-ink">{title}</p>
      {description && <p className="max-w-sm text-[15px] leading-[1.6] text-cap-graphite">{description}</p>}
      {children && <div className="mt-3">{children}</div>}
    </div>
  )
  return bare ? body : <Card>{body}</Card>
}

// ---------------------------------------------------------------------------
// Form fields
// ---------------------------------------------------------------------------

// "Course (optional)" → bold "Course" + regular graphite "(optional)".
function LabelText({ label }) {
  const m = typeof label === 'string' ? label.match(/^(.*?)\s*(\([^)]*\))$/) : null
  if (!m) return label
  return (
    <>
      {m[1]} <span className="font-normal text-cap-graphite">{m[2]}</span>
    </>
  )
}

const FIELD_BASE =
  'w-full rounded-[8px] border bg-cap-paper px-3 py-[9px] text-base text-cap-ink outline-none transition placeholder:text-cap-graphite/70 focus:ring-[3px] focus:ring-[rgba(26,26,29,0.08)]'

function fieldTone(error) {
  return error ? 'border-cap-amber focus:border-cap-amber' : 'border-cap-stone focus:border-cap-ink'
}

export function Input({ label, error, className = '', id, ...props }) {
  const autoId = useId()
  const inputId = id ?? autoId
  const errorId = `${inputId}-error`
  return (
    <div>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold text-cap-ink">
          <LabelText label={label} />
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`${FIELD_BASE} ${fieldTone(error)} ${className}`}
        {...props}
      />
      {error && <ErrorText id={errorId}>{error}</ErrorText>}
    </div>
  )
}

export function Textarea({ label, error, className = '', id, ...props }) {
  const autoId = useId()
  const inputId = id ?? autoId
  const errorId = `${inputId}-error`
  return (
    <div>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold text-cap-ink">
          <LabelText label={label} />
        </label>
      )}
      <textarea
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`${FIELD_BASE} leading-[1.5] ${fieldTone(error)} ${className}`}
        {...props}
      />
      {error && <ErrorText id={errorId}>{error}</ErrorText>}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Pills
// ---------------------------------------------------------------------------

const WARM_PILL = 'border-cap-honey bg-cap-butter text-cap-amber'
const NEUTRAL_PILL = 'border-cap-stone bg-cap-paper text-cap-charcoal'

export function StatusBadge({ status, size = 'sm' }) {
  const warm = status === 'active' || status === 'launched'
  const sizing = size === 'lg' ? 'px-3 py-1 text-base' : 'px-2.5 py-0.5 text-[13px]'
  return (
    <span className={`inline-flex items-center rounded-full border font-medium capitalize ${sizing} ${warm ? WARM_PILL : NEUTRAL_PILL}`}>
      {status}
    </span>
  )
}

export function NeutralPill({ children }) {
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[13px] font-medium ${NEUTRAL_PILL}`}>{children}</span>
}

// Pill radio group (e.g. question type). options: [{ value, label, icon }]
export function PillSelector({ label, value, onChange, options }) {
  const labelId = useId()
  return (
    <div>
      <p id={labelId} className="mb-2 text-sm font-semibold text-cap-ink">
        {label}
      </p>
      <div role="radiogroup" aria-labelledby={labelId} className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const selected = value === opt.value
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(opt.value)}
              className={`inline-flex items-center gap-2 rounded-full border px-[14px] py-[7px] text-sm font-medium transition-colors ${FOCUS} ${
                selected ? WARM_PILL : `${NEUTRAL_PILL} hover:border-cap-charcoal`
              }`}
            >
              <Icon name={opt.icon} className={`h-4 w-4 ${selected ? 'text-cap-amber' : 'text-cap-ink'}`} />
              {opt.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Data display
// ---------------------------------------------------------------------------

export function MetricCard({ icon, tone, label, value, sub }) {
  return (
    <Card className="flex flex-col items-center text-center">
      <IconTile icon={icon} tone={tone} />
      <div className="mt-3 font-cap-display text-[32px] font-bold leading-[1.1] tracking-[-0.8px] text-cap-ink md:text-[36px] md:tracking-[-0.9px]">
        {value}
      </div>
      <div className="mt-1.5 text-sm font-semibold text-cap-ink">{label}</div>
      {sub && <div className="mt-0.5 text-xs text-cap-graphite">{sub}</div>}
    </Card>
  )
}

// One question in a list: type tile, numbered text, meta line, status on the right.
export function QuestionRow({ index, question, meta, right }) {
  const isMcq = question.type === 'mcq'
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-cap-stone bg-cap-paper px-4 py-3 sm:flex-nowrap">
      <IconTile icon={isMcq ? 'list' : 'shortText'} tone={isMcq ? 'blue' : 'lilac'} />
      <div className="min-w-0 flex-1 basis-[calc(100%-44px)] sm:basis-0">
        <p className="truncate text-[15px] font-medium text-cap-ink">
          {index + 1}. {question.text}
        </p>
        {meta !== null && (
          <p className="text-[13px] text-cap-graphite">
            {meta ?? `${isMcq ? 'Multiple choice' : 'Short answer'} · ${question.responses} responses`}
          </p>
        )}
      </div>
      <div className="ml-11 flex shrink-0 items-center gap-2 sm:ml-0">{right}</div>
    </div>
  )
}

// Clickable dashboard session card.
export function SessionCard({ to, title, status, meta, stats }) {
  return (
    <Link
      to={to}
      className={`block rounded-2xl border border-cap-stone bg-cap-paper px-5 py-5 shadow-cap-card transition-shadow hover:shadow-cap-hover md:px-7 ${FOCUS}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <div className="flex min-w-0 items-start gap-4">
          <IconTile icon="calendar" tone="blue" size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold leading-[1.4] tracking-[-0.45px] text-cap-ink">{title}</h3>
              <StatusBadge status={status} />
            </div>
            <p className="mt-1 text-[13px] leading-[1.5] text-cap-graphite">{meta}</p>
          </div>
        </div>
        <div className="flex gap-4 pl-14 text-center min-[360px]:gap-6 md:gap-8 md:pl-0">
          {stats.map((s) => (
            <div key={s.label}>
              <div className="font-cap-display text-2xl font-bold tracking-[-0.5px] text-cap-ink">{s.value}</div>
              <div className="text-xs text-cap-graphite">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </Link>
  )
}

// Anonymised short answer with a quiet quotation-mark glyph.
export function QuoteCard({ answer, id, confidence }) {
  return (
    <Card className="relative flex flex-col justify-between overflow-hidden">
      <span aria-hidden="true" className="pointer-events-none absolute right-5 top-1 select-none text-[72px] leading-none text-cap-stone" style={{ fontFamily: "Georgia, serif" }}>
        “
      </span>
      <p className="relative pr-8 text-[15px] leading-[1.7] text-cap-graphite">{answer}</p>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-cap-porcelain pt-4">
        <span className="text-[13px] text-cap-graphite">
          participant <span className="font-cap-mono text-cap-ink">{id}</span>
        </span>
        <NeutralPill>{confidence}</NeutralPill>
      </div>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Chart styling (Recharts props)
// ---------------------------------------------------------------------------

export const CHART = {
  ink: '#1a1a1d',
  tick: { fill: '#5c5959', fontSize: 12 },
  xTick: { fill: '#5c5959', fontSize: 13 },
  grid: '#f5f4f3',
  axis: '#ecebea',
  tooltip: {
    contentStyle: { background: '#ffffff', border: '1px solid #ecebea', borderRadius: 8, fontSize: 13, color: '#1a1a1d' },
    cursor: { fill: '#f5f4f3' },
  },
  barLabel: { position: 'top', fill: '#1a1a1d', fontSize: 12, fontWeight: 600 },
}
