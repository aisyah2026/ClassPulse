// Student join screen: enter session code (QR scans lead here with ?code=).
// No student account; a temporary anonymous participant ID is generated on join.

import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  StudentPage,
  StudentHeader,
  HeaderLinkPill,
  PillButton,
  HandCaption,
  CurlyArrowDownLeft,
  MarkerWord,
  HandAlertIcon,
  Bolt,
  Sparkle,
  Heart,
} from '../../components/StudentDecor'

export default function StudentJoin() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [code, setCode] = useState(params.get('code') ?? '')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError(null)
    const trimmed = code.trim().toUpperCase()
    if (trimmed.length < 4) {
      setError('Enter the join code shown by your teacher.')
      return
    }
    setBusy(true)
    try {
      // Part 4: backend validates the code, checks the session is open,
      // and returns a temporary anonymous participant ID.
      await new Promise((r) => setTimeout(r, 300))
      navigate(`/student/${trimmed}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <StudentPage
      header={
        <StudentHeader>
          <HeaderLinkPill to="/login">teacher? log in here</HeaderLinkPill>
        </StudentHeader>
      }
    >
      <Bolt className="absolute right-8 top-6 h-10 w-9" rotate={14} />

      <h1 className="cp-soft mt-6 max-w-[280px] text-[48px] font-semibold leading-[1.08]">join your classroom</h1>

      <div className="relative mt-4">
        <p className="cp-soft pr-10 text-[20px] leading-[1.5]">
          your answers stay <MarkerWord>anonymous</MarkerWord>.
        </p>
        <Sparkle className="absolute -top-1 right-0 h-7 w-7" rotate={12} />
      </div>

      {/* Handwritten caption with an arrow curling down-left to the sticker */}
      <div className="relative mt-3 h-[76px]">
        <HandCaption rotate={4} className="absolute right-2 top-0">
          no account needed
        </HandCaption>
        <CurlyArrowDownLeft className="absolute left-[38%] top-6 h-[52px] w-[60px]" />
      </div>

      <form onSubmit={submit} noValidate className="mt-1">
        {/* Name-label sticker holding the join-code field (no other fields: anonymity) */}
        <div className="-rotate-[1.5deg] rounded-[8px] border border-cp-ink bg-cp-surface px-[18px] pb-[18px] pt-4 shadow-cp-card">
          <label htmlFor="join-code" className="cp-soft block text-[18px] font-medium">
            session join code
          </label>
          <input
            id="join-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. K7QP2M"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'join-error' : undefined}
            className={`mt-3 h-14 w-full rounded-[8px] border-[1.5px] bg-cp-surface px-3 text-center font-cp-mono text-[24px] font-medium tracking-[0.28em] text-cp-ink outline-none placeholder:tracking-[0.12em] placeholder:text-cp-dim ${
              error
                ? 'border-cp-papaya shadow-[inset_0_0_0_1px_#ff4500]'
                : 'border-cp-ink focus:shadow-[inset_0_0_0_1px_#030302]'
            }`}
          />
          {error && (
            <p id="join-error" role="alert" className="mt-3 flex items-start gap-2 text-base leading-[1.4]">
              <HandAlertIcon className="mt-px h-5 w-5 shrink-0" />
              {error}
            </p>
          )}
        </div>

        <PillButton type="submit" className="mt-7" disabled={busy}>
          {busy ? 'joining…' : <>join session <span aria-hidden="true">→</span></>}
        </PillButton>
      </form>

      <div className="relative mt-6 h-12">
        <Heart className="absolute bottom-0 left-2 h-10 w-11" rotate={-12} />
      </div>
    </StudentPage>
  )
}
