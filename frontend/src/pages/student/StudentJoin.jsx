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
  CurlyArrowRight,
  MarkerWord,
  HandAlertIcon,
  Bolt,
  Sparkle,
  Heart,
} from '../../components/StudentDecor'
import { joinSession } from '../../services/api'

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
    // Backend join codes are exactly 6 characters ([A-Z2-9], no I/1/O/0).
    if (trimmed.length !== 6) {
      setError('The join code has 6 letters — check with your teacher.')
      return
    }
    setBusy(true)
    try {
      // Backend validates the code, checks the session is open, and returns
      // a temporary anonymous participant ID (no student identity involved).
      const { participantId, sessionId } = await joinSession(trimmed)
      try {
        sessionStorage.setItem(`cp-participant-${sessionId}`, participantId)
        sessionStorage.setItem(`cp-joinCode-${sessionId}`, trimmed)
      } catch { /* private mode */ }
      navigate(`/student/${sessionId}`)
    } catch (err) {
      setError(err.message)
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
      <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-20">
        {/* Left (desktop) / top (phone, tablet): headline, intro, caption */}
        <div className="relative">
          <Bolt className="absolute right-2 top-0 h-10 w-9 md:right-6 md:h-14 md:w-12 lg:-right-4 lg:-top-6" rotate={14} />

          <h1 className="cp-soft mt-6 max-w-[280px] text-[48px] font-semibold leading-[1.08] md:max-w-[440px] md:text-[64px] lg:mt-0 lg:max-w-[480px] lg:text-[72px]">
            join your classroom
          </h1>

          <div className="relative mt-4 md:mt-6">
            <p className="cp-soft pr-10 text-[20px] leading-[1.5] md:text-[22px] lg:text-[24px]">
              your answers stay <MarkerWord>anonymous</MarkerWord>.
            </p>
            <Sparkle className="absolute -top-1 right-0 h-7 w-7 md:right-24 md:h-9 md:w-9 lg:right-6" rotate={12} />
          </div>

          {/* Handwritten caption + arrow: down-left to the sticker (phone/tablet), right to it (desktop) */}
          <div className="relative mt-3 h-[76px] md:h-[88px] lg:mt-10 lg:h-auto">
            <HandCaption rotate={4} className="absolute right-2 top-0 md:right-16 lg:static lg:inline-block">
              no account needed
            </HandCaption>
            <CurlyArrowDownLeft className="absolute left-[38%] top-6 h-[52px] w-[60px] md:top-8 md:h-[56px] md:w-[66px] lg:hidden" />
            <CurlyArrowRight className="ml-3 hidden h-[50px] w-[90px] align-middle lg:inline-block" />
          </div>
        </div>

        {/* Right (desktop) / below (phone, tablet): join-code sticker + button */}
        <form onSubmit={submit} noValidate className="mt-1 md:mx-auto md:w-full md:max-w-lg lg:mt-0 lg:max-w-none">
          {/* Name-label sticker holding the join-code field (no other fields: anonymity) */}
          <div className="-rotate-[1.5deg] rounded-[8px] border border-cp-ink bg-cp-surface px-[18px] pb-[18px] pt-4 shadow-cp-card md:px-7 md:pb-7 md:pt-6">
            <label htmlFor="join-code" className="cp-soft block text-[18px] font-medium md:text-[20px]">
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
              className={`mt-3 h-14 w-full rounded-[8px] border-[1.5px] bg-cp-surface px-3 text-center font-cp-mono text-[24px] font-medium tracking-[0.28em] text-cp-ink outline-none placeholder:tracking-[0.12em] placeholder:text-cp-dim md:h-16 md:text-[28px] ${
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

          <PillButton type="submit" className="mt-7 md:h-[58px]" disabled={busy}>
            {busy ? 'joining…' : <>join session <span aria-hidden="true">→</span></>}
          </PillButton>

          <div className="relative mt-6 h-12">
            <Heart className="absolute bottom-0 left-2 h-10 w-11 lg:-left-8" rotate={-12} />
          </div>
        </form>
      </div>
    </StudentPage>
  )
}
