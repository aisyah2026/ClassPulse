// Student answering screen (mobile-first): shows the active question, accepts
// an answer + confidence, prevents double submission, and polls for updates.
// Students never see answer keys, other participants, or teacher-only data.

import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { fetchQuestions } from '../../services/api'
import { usePolling } from '../../services/usePolling'
import { StudentShell, Panel, Eyebrow, LiveDot, CosmicButton, ChoiceTile, CosmicSpinner } from '../../components/StudentShell'

const CONFIDENCE_LEVELS = ['Very confident', 'Somewhat confident', 'Just guessing', 'Not sure']
// Small contextual marker per level (status colours, not the brand accent).
const CONFIDENCE_DOTS = ['bg-spring-green', 'bg-vivid-cerulean', 'bg-ember-orange', 'bg-greyple']

export default function StudentAnswer() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const { data: questions } = usePolling(() => fetchQuestions(sessionId), 2000)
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

  if (!questions) {
    return (
      <StudentShell sessionId={sessionId} center>
        <CosmicSpinner />
      </StudentShell>
    )
  }

  const active = questions.find((q) => q.status === 'active')

  const canSubmit =
    Boolean(active) && confidence !== null && (active.type === 'mcq' ? selected !== null : shortAnswer.trim().length > 0)

  const handleSubmit = async () => {
    if (!canSubmit) return
    // Part 4: POST answer + confidence; the Java backend rejects duplicates
    // (DuplicateResponseException) and closed questions (SessionClosedException).
    setSubmitted(true)
    navigate(`/student/${sessionId}/done`)
  }

  return (
    <StudentShell sessionId={sessionId} live={Boolean(active)} center={!active || submitted}>
      {!active && (
        <Panel tone="blue" className="overflow-hidden text-center">
          <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
            <span className="motion-safe-only absolute inset-0 animate-ping-soft rounded-full bg-white/30" />
            <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-white/15">
              <img src="/pulse.svg" alt="" className="h-9 w-9 rounded-[10px]" />
            </span>
          </div>
          <h1 className="cosmic-display mt-6 text-[34px] text-white">Waiting for your teacher…</h1>
          <p className="mx-auto mt-4 max-w-[300px] text-base leading-[1.5] text-white/85">
            A question will appear here as soon as it is launched. Keep this page open.
          </p>
        </Panel>
      )}

      {active && !submitted && (
        <>
          <Eyebrow>
            <LiveDot /> Question live now
          </Eyebrow>
          <h1 className="mt-4 text-[22px] font-extrabold leading-[1.3] tracking-[0.005em] text-white">{active.text}</h1>

          <Panel className="mt-6">
            {active.type === 'mcq' ? (
              <fieldset>
                <legend className="cosmic-display text-[20px] text-white">Pick an answer</legend>
                <div className="mt-4 space-y-3">
                  {active.options.map((opt, i) => (
                    <ChoiceTile key={i} selected={selected === i} onClick={() => setSelected(i)} className="flex items-center gap-3 p-3 pr-4">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-base font-black transition-colors ${
                          selected === i ? 'bg-blurple text-white' : 'bg-dark-charcoal text-white'
                        }`}
                      >
                        {'ABCD'[i]}
                      </span>
                      <span className="text-[15px] font-semibold leading-snug">{opt}</span>
                    </ChoiceTile>
                  ))}
                </div>
              </fieldset>
            ) : (
              <label className="block">
                <span className="cosmic-display block text-[20px] text-white">Your answer</span>
                <textarea
                  rows={5}
                  value={shortAnswer}
                  onChange={(e) => setShortAnswer(e.target.value)}
                  placeholder="Type your answer…"
                  className="mt-4 w-full resize-none rounded-[12px] border-2 border-dim-grey bg-not-quite-black px-4 py-3 text-base leading-[1.5] text-white outline-none transition-colors placeholder:text-greyple focus:border-blurple"
                />
              </label>
            )}

            <fieldset className="mt-8">
              <legend className="cosmic-display text-[20px] text-white">How confident are you?</legend>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {CONFIDENCE_LEVELS.map((level, i) => (
                  <ChoiceTile
                    key={level}
                    selected={confidence === level}
                    onClick={() => setConfidence(level)}
                    className="flex min-h-[64px] items-center gap-2.5 px-3.5 py-3"
                  >
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${CONFIDENCE_DOTS[i]}`} aria-hidden="true" />
                    <span className="text-sm font-bold leading-tight">{level}</span>
                  </ChoiceTile>
                ))}
              </div>
            </fieldset>

            {error && <p className="mt-4 text-sm font-semibold text-[#ff7a9f]">{error}</p>}
            <CosmicButton className="mt-8" onClick={handleSubmit} disabled={!canSubmit}>
              Submit answer
            </CosmicButton>
            {!canSubmit && (
              <p className="mt-3 text-center text-xs font-semibold text-greyple">Choose your answer and a confidence level first.</p>
            )}
          </Panel>
        </>
      )}

      {active && submitted && (
        <Panel tone="green" className="text-center">
          <p className="text-4xl">✅</p>
          <h1 className="cosmic-display mt-4 text-[34px] text-white">Answer submitted!</h1>
          <p className="mt-4 text-base leading-[1.5] text-white/85">Waiting for your teacher… you can close this page or keep it open.</p>
        </Panel>
      )}
    </StudentShell>
  )
}
