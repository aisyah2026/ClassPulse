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
  CurlyArrowRight,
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
  const { data: questions, error: pollError } = usePolling(fetchSessionQuestions, 2000)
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

  if (pollError) {
    return (
      <StudentPage header={header} padX="px-5">
        <div className="cp-soft rounded-[12px] border-[1.5px] border-cp-ink bg-cp-surface p-5 shadow-cp-card">
          <h1 className="text-[24px] font-semibold leading-[1.2]">connection lost</h1>
          <p className="mt-2 text-[16px] leading-[1.5] text-cp-graphite">
            We couldn't reach the classroom. Check your internet connection, then refresh this page.
          </p>
        </div>
      </StudentPage>
    )
  }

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
        <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-16">
          <div>
            <h1 className="cp-soft mt-6 text-[44px] font-semibold leading-[1.08] md:text-[60px] lg:mt-0 lg:text-[64px]">
              waiting for your teacher…
            </h1>
            <p className="cp-soft mt-4 text-[20px] leading-[1.5] md:mt-6 md:max-w-[520px] md:text-[22px] lg:text-[24px]">
              a question will appear here as soon as it is launched.
            </p>

            <div className="relative mt-2 h-[84px] md:h-[96px] lg:mt-10 lg:h-auto">
              <HandCaption rotate={-3} className="absolute right-0 top-2 md:right-12 lg:static lg:inline-block">
                keep this page open!
              </HandCaption>
              <CurlyArrowDownLeft className="absolute left-[30%] top-8 h-[50px] w-[58px] md:top-10 md:h-[56px] md:w-[64px] lg:hidden" />
              <CurlyArrowRight className="ml-3 hidden h-[50px] w-[90px] align-middle lg:inline-block" />
            </div>
          </div>

          <SkyPanel className="flex h-[200px] items-center justify-center md:h-[300px] lg:h-[400px]">
            <DashedOrbit className="absolute h-32 w-32 md:h-48 md:w-48 lg:h-64 lg:w-64" />
            <Ghost className="cp-motion relative h-[66px] w-[60px] animate-cp-bob md:h-[92px] md:w-[84px] lg:h-[120px] lg:w-[110px]" />
            <Sparkle className="absolute -right-3 -top-4 h-9 w-9 md:h-12 md:w-12" rotate={14} />
          </SkyPanel>
        </div>
      </StudentPage>
    )
  }

  // ---- Submitted (kept from original flow) --------------------------------
  if (submitted) {
    return (
      <StudentPage header={header}>
        <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-16">
          <div className="mt-4 lg:mt-0">
            <CelebrationPanel />
          </div>
          <div>
            <h1 className="cp-soft mt-8 text-[44px] font-semibold leading-[1.08] md:text-[60px] lg:mt-0 lg:text-[64px]">answer submitted!</h1>
            <p className="cp-soft mt-4 text-[20px] leading-[1.5] md:mt-6 md:text-[22px] lg:text-[24px]">
              Waiting for your teacher… you can close this page or keep it open.
            </p>
          </div>
        </div>
      </StudentPage>
    )
  }

  // ---- Active question ------------------------------------------------------
  const isMcq = active.type === 'mcq'

  return (
    <StudentPage header={header} padX="px-5">
      <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-16">
        {/* Question (sticky beside the answers on desktop) */}
        <div className="relative lg:sticky lg:top-10">
          {isMcq ? (
            <Bolt className="absolute right-1 top-0 h-10 w-9 md:h-12 md:w-11 lg:-top-2 lg:right-4" rotate={12} fill="#9bd8a9" />
          ) : (
            <Sparkle className="absolute right-1 top-0 h-9 w-9 md:h-11 md:w-11 lg:-top-2 lg:right-4" rotate={10} />
          )}
          <div className="mt-2 lg:mt-0">
            <LiveTag>question live now</LiveTag>
          </div>
          <h1 className="cp-soft mt-5 text-[26px] font-semibold leading-[1.25] md:mt-6 md:pr-16 md:text-[32px] lg:pr-0 lg:text-[40px] lg:leading-[1.2]">
            {active.text}
          </h1>
        </div>

        {/* Answer + confidence + submit */}
        <div>
          {isMcq ? (
            <div role="radiogroup" aria-label="Answer options" className="mt-6 grid gap-3 md:mt-8 md:grid-cols-2 lg:mt-0">
              {active.options.map((opt, i) => {
                const isSelected = selected === i
                return (
                  <button
                    key={i}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelected(i)}
                    className={`flex min-h-[60px] w-full items-center gap-[14px] rounded-[12px] text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cp-ink md:min-h-[72px] ${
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
            <div className="mt-6 rounded-[12px] bg-cp-surface p-[14px] shadow-cp-card md:mt-8 lg:mt-0">
              <label htmlFor="short-answer" className="sr-only">
                Your answer
              </label>
              <textarea
                id="short-answer"
                rows={5}
                value={shortAnswer}
                onChange={(e) => setShortAnswer(e.target.value)}
                placeholder="Type your answer…"
                className="cp-soft block w-full resize-none rounded-[8px] border-[1.5px] border-cp-ink bg-cp-surface px-3 py-2.5 text-[18px] leading-[1.5] text-cp-ink outline-none placeholder:text-cp-dim focus:shadow-[inset_0_0_0_1px_#030302] md:min-h-[200px]"
              />
            </div>
          )}

          {/* Handwritten caption + arrow down to the confidence grid */}
          <div className="relative mt-7 flex items-end gap-1 md:mt-9">
            <HandCaption rotate={-3} className="pl-1">
              <span id="confidence-label">how confident are you?</span>
            </HandCaption>
            <ShortArrowDown className="-mb-3 h-10 w-8" />
          </div>

          <div role="radiogroup" aria-labelledby="confidence-label" className="mt-4 grid grid-cols-2 gap-[10px] md:gap-3">
            {CONFIDENCE_LEVELS.map((level) => {
              const isSelected = confidence === level
              return (
                <button
                  key={level}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setConfidence(level)}
                  className={`cp-soft flex min-h-12 items-center justify-center gap-1.5 rounded-[20px] px-3 py-2 text-center text-[16px] leading-[1.2] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cp-ink md:min-h-14 md:text-[17px] ${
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
          <PillButton className="mt-8 md:h-[58px]" onClick={handleSubmit} disabled={!canSubmit}>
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
        </div>
      </div>
    </StudentPage>
  )
}
