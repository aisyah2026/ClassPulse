// Student answering screen (mobile-first): shows the active question, accepts
// an answer + confidence, prevents double submission, and polls for updates.
// Students never see answer keys, other participants, or teacher-only data.

import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { fetchQuestions } from '../../services/api'
import { usePolling } from '../../services/usePolling'
import {
  StudentPage,
  StudentHeader,
  SessionPill,
  PillButton,
  LiveTag,
  SkyPanel,
  HandCaption,
  CurlyArrowDownLeft,
  ShortArrowDown,
  MarkerCircle,
  HandTick,
  DashedOrbit,
  CelebrationPanel,
  SoftLoader,
  Bolt,
  Sparkle,
  Heart,
  Ghost,
} from '../../components/StudentDecor'

const CONFIDENCE_LEVELS = ['Very confident', 'Somewhat confident', 'Just guessing', 'Not sure']

export default function StudentAnswer() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  // Stable fetcher so usePolling keeps its 2-second interval instead of
  // restarting (and re-fetching immediately) on every render.
  const fetchSessionQuestions = useCallback(() => fetchQuestions(sessionId), [sessionId])
  const { data: questions } = usePolling(fetchSessionQuestions, 2000)
  const [selected, setSelected] = useState(null)
  const [shortAnswer, setShortAnswer] = useState('')
  const [confidence, setConfidence] = useState(null)
  const [submitted, setSubmitted] = useState(false) // Part 4: tracked per participant on the backend
  const [error, setError] = useState(null)

  useEffect(() => {
    setSelected(null)
    setShortAnswer('')
    setConfidence(null)
    setSubmitted(false)
  }, [sessionId])

  const header = (
    <StudentHeader>
      <SessionPill code={sessionId} />
    </StudentHeader>
  )

  if (!questions) {
    return (
      <StudentPage header={header} padX="px-5">
        <SoftLoader />
      </StudentPage>
    )
  }

  const active = questions.find((q) => q.status === 'active')

  const canSubmit =
    active && confidence !== null && (active.type === 'mcq' ? selected !== null : shortAnswer.trim().length > 0)

  const handleSubmit = async () => {
    if (!canSubmit) return
    // Part 4: POST answer + confidence; the Java backend rejects duplicates
    // (DuplicateResponseException) and closed questions (SessionClosedException).
    setSubmitted(true)
    navigate(`/student/${sessionId}/done`)
  }

  // ---- Waiting: no active question ----------------------------------------
  if (!active) {
    return (
      <StudentPage header={header}>
        <h1 className="cp-soft mt-6 text-[44px] font-semibold leading-[1.08]">waiting for your teacher…</h1>
        <p className="cp-soft mt-4 text-[20px] leading-[1.5]">a question will appear here as soon as it is launched.</p>

        <div className="relative mt-2 h-[84px]">
          <HandCaption rotate={-3} className="absolute right-0 top-2">
            keep this page open!
          </HandCaption>
          <CurlyArrowDownLeft className="absolute left-[30%] top-8 h-[50px] w-[58px]" />
        </div>

        <SkyPanel className="flex h-[200px] items-center justify-center">
          <DashedOrbit size={128} className="absolute" />
          <Ghost className="cp-motion relative h-[66px] w-[60px] animate-cp-bob" />
          <Sparkle className="absolute -right-3 -top-4 h-9 w-9" rotate={14} />
        </SkyPanel>
      </StudentPage>
    )
  }

  // ---- Submitted (kept from original flow) --------------------------------
  if (submitted) {
    return (
      <StudentPage header={header}>
        <div className="mt-4">
          <CelebrationPanel />
        </div>
        <h1 className="cp-soft mt-8 text-[44px] font-semibold leading-[1.08]">answer submitted!</h1>
        <p className="cp-soft mt-4 text-[20px] leading-[1.5]">Waiting for your teacher… you can close this page or keep it open.</p>
      </StudentPage>
    )
  }

  // ---- Active question ------------------------------------------------------
  const isMcq = active.type === 'mcq'

  return (
    <StudentPage header={header} padX="px-5">
      {isMcq ? (
        <Bolt className="absolute right-6 top-0 h-10 w-9" rotate={12} fill="#9bd8a9" />
      ) : (
        <Sparkle className="absolute right-6 top-0 h-9 w-9" rotate={10} />
      )}

      <div className="mt-2">
        <LiveTag>question live now</LiveTag>
      </div>
      <h1 className="cp-soft mt-5 text-[26px] font-semibold leading-[1.25]">{active.text}</h1>

      {isMcq ? (
        <div role="radiogroup" aria-label="Answer options" className="mt-6 space-y-3">
          {active.options.map((opt, i) => {
            const isSelected = selected === i
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setSelected(i)}
                className={`flex min-h-[60px] w-full items-center gap-[14px] rounded-[12px] text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cp-ink ${
                  isSelected
                    ? 'border-[2.5px] border-cp-ink bg-cp-marigold px-[13px] py-[9px] shadow-cp-card'
                    : 'border-[1.5px] border-cp-ink bg-cp-surface px-[14px] py-[10px] hover:bg-cp-canvas'
                }`}
              >
                <span className="cp-soft relative flex h-9 w-9 shrink-0 items-center justify-center text-[20px] font-semibold">
                  {'ABCD'[i]}
                  {isSelected && (
                    <MarkerCircle className="absolute left-1/2 top-1/2 h-[46px] w-[50px] -translate-x-1/2 -translate-y-1/2" />
                  )}
                </span>
                <span className="font-cp-mono text-[15px] font-medium leading-[1.4]">{opt}</span>
              </button>
            )
          })}
        </div>
      ) : (
        <div className="mt-6 rounded-[12px] bg-cp-surface p-[14px] shadow-cp-card">
          <label htmlFor="short-answer" className="sr-only">
            Your answer
          </label>
          <textarea
            id="short-answer"
            rows={5}
            value={shortAnswer}
            onChange={(e) => setShortAnswer(e.target.value)}
            placeholder="Type your answer…"
            className="cp-soft block w-full resize-none rounded-[8px] border-[1.5px] border-cp-ink bg-cp-surface px-3 py-2.5 text-[18px] leading-[1.5] text-cp-ink outline-none placeholder:text-cp-dim focus:shadow-[inset_0_0_0_1px_#030302]"
          />
        </div>
      )}

      {/* Handwritten caption + arrow down to the confidence grid */}
      <div className="relative mt-7 flex items-end gap-1">
        <HandCaption rotate={-3} className="pl-1">
          <span id="confidence-label">how confident are you?</span>
        </HandCaption>
        <ShortArrowDown className="-mb-3 h-10 w-8" />
      </div>

      <div role="radiogroup" aria-labelledby="confidence-label" className="mt-4 grid grid-cols-2 gap-[10px]">
        {CONFIDENCE_LEVELS.map((level) => {
          const isSelected = confidence === level
          return (
            <button
              key={level}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setConfidence(level)}
              className={`cp-soft flex min-h-12 items-center justify-center gap-1.5 rounded-[20px] px-3 py-2 text-center text-[16px] leading-[1.2] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cp-ink ${
                isSelected
                  ? 'border-[2.5px] border-cp-ink bg-cp-marigold font-semibold'
                  : 'border-[1.5px] border-cp-ink bg-cp-surface hover:bg-cp-canvas'
              }`}
            >
              {isSelected && <HandTick className="h-4 w-4 shrink-0" />}
              {level}
            </button>
          )
        })}
      </div>

      {error && (
        <p role="alert" className="cp-soft mt-4 text-base">
          {error}
        </p>
      )}
      <PillButton className="mt-8" onClick={handleSubmit} disabled={!canSubmit}>
        submit answer <span aria-hidden="true">→</span>
      </PillButton>
      {!canSubmit && (
        <p className="cp-soft mt-3 text-center text-base leading-[1.5] text-cp-graphite">
          Choose your answer and a confidence level first.
        </p>
      )}

      <div className="relative mt-4 h-12">
        <Heart className="absolute bottom-0 right-4 h-10 w-11" rotate={10} />
      </div>
    </StudentPage>
  )
}
