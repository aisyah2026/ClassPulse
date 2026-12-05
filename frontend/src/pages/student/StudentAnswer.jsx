// Student answering screen (mobile-first): shows the active question, accepts
// an answer + confidence, prevents double submission, and polls for updates.
// Students never see answer keys, other participants, or teacher-only data.

import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { fetchQuestions } from '../../services/api'
import { usePolling } from '../../services/usePolling'
import {
  StudentShell,
  StudyCard,
  FeatureCard,
  Tag,
  LiveDot,
  PillButton,
  ChoiceTile,
  StudySpinner,
} from '../../components/StudentShell'

const CONFIDENCE_LEVELS = ['Very confident', 'Somewhat confident', 'Just guessing', 'Not sure']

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
        <StudySpinner />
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
        <FeatureCard tone="lilac">
          <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
            <span className="motion-safe-only absolute inset-0 animate-ping-soft rounded-full bg-lilac" />
            <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-lilac-wash">
              <img src="/pulse.svg" alt="" className="h-8 w-8" />
            </span>
          </div>
          <h1 className="mt-6 text-2xl font-bold leading-8 text-ink">Waiting for your teacher…</h1>
          <p className="mx-auto mt-2 max-w-[280px] text-base leading-6 text-slate-veil">
            A question will appear here as soon as it is launched. Keep this page open.
          </p>
        </FeatureCard>
      )}

      {active && !submitted && (
        <>
          <StudyCard>
            <Tag>
              <LiveDot /> Question live now
            </Tag>
            <h1 className="mt-4 text-xl font-semibold leading-7 text-ink">{active.text}</h1>
          </StudyCard>

          {active.type === 'mcq' ? (
            <fieldset className="mt-6">
              <legend className="sr-only">Answer options</legend>
              <div className="space-y-2">
                {active.options.map((opt, i) => (
                  <ChoiceTile key={i} selected={selected === i} onClick={() => setSelected(i)} className="flex items-center gap-4 p-4">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] text-sm font-semibold transition-colors ${
                        selected === i ? 'bg-iris text-white' : 'bg-chalk text-slate-veil'
                      }`}
                    >
                      {'ABCD'[i]}
                    </span>
                    <span className="text-base leading-6">{opt}</span>
                  </ChoiceTile>
                ))}
              </div>
            </fieldset>
          ) : (
            <label className="mt-6 block">
              <span className="sr-only">Your answer</span>
              <textarea
                rows={5}
                value={shortAnswer}
                onChange={(e) => setShortAnswer(e.target.value)}
                placeholder="Type your answer…"
                className="w-full resize-none rounded-[4px] border border-mist-border bg-white px-4 py-3 text-base leading-6 text-ink outline-none transition-colors placeholder:text-fog-mist focus:border-iris focus:ring-1 focus:ring-iris"
              />
            </label>
          )}

          <fieldset className="mt-8">
            <legend className="text-base font-semibold leading-6 text-ink">How confident are you?</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {CONFIDENCE_LEVELS.map((level) => (
                <ChoiceTile
                  key={level}
                  selected={confidence === level}
                  onClick={() => setConfidence(level)}
                  className={`min-h-14 px-4 py-3 text-center text-sm leading-5 ${confidence === level ? 'font-semibold' : ''}`}
                >
                  {level}
                </ChoiceTile>
              ))}
            </div>
          </fieldset>

          {error && <p className="mt-4 text-sm text-[#c4314b]">{error}</p>}
          <PillButton className="mt-8" onClick={handleSubmit} disabled={!canSubmit}>
            Submit answer
          </PillButton>
          {!canSubmit && (
            <p className="mt-2 text-center text-xs leading-[18px] text-slate-veil">Choose your answer and a confidence level first.</p>
          )}
        </>
      )}

      {active && submitted && (
        <FeatureCard tone="cyan">
          <p className="text-4xl">✅</p>
          <h1 className="mt-4 text-2xl font-bold leading-8 text-ink">Answer submitted!</h1>
          <p className="mt-2 text-base leading-6 text-slate-veil">Waiting for your teacher… you can close this page or keep it open.</p>
        </FeatureCard>
      )}
    </StudentShell>
  )
}
