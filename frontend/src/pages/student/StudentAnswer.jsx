// Student answering screen (mobile-first): shows the active question, accepts
// an answer + confidence, prevents double submission, and polls for updates.
// Students never see answer keys, other participants, or teacher-only data.

import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Card, Spinner } from '../../components/ui'
import { fetchQuestions } from '../../services/api'
import { usePolling } from '../../services/usePolling'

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

  if (!questions) return <Spinner />
  const active = questions.find((q) => q.status === 'active')

  const canSubmit = confidence !== null && (active.type === 'mcq' ? selected !== null : shortAnswer.trim().length > 0)

  const handleSubmit = async () => {
    if (!canSubmit) return
    // Part 4: POST answer + confidence; the Java backend rejects duplicates
    // (DuplicateResponseException) and closed questions (SessionClosedException).
    setSubmitted(true)
    navigate(`/student/${sessionId}/done`)
  }

  return (
    <div className="mx-auto min-h-screen max-w-md px-4 py-6">
      <div className="mb-4 flex items-center gap-2">
        <img src="/pulse.svg" alt="" className="h-7 w-7" />
        <span className="font-bold">Class<span className="text-brand-600">Pulse</span></span>
        <span className="ml-auto rounded-full bg-slate-200 px-2 py-0.5 font-mono text-xs text-slate-600">{sessionId}</span>
      </div>

      {!active && (
        <Card className="text-center">
          <p className="text-lg font-semibold">Waiting for your teacher…</p>
          <p className="mt-1 text-sm text-slate-500">A question will appear here as soon as it is launched. Keep this page open.</p>
          <div className="mt-4 flex justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-brand-600" />
          </div>
        </Card>
      )}

      {active && !submitted && (
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-brand-600">Question live now</p>
          <h1 className="mt-1 text-lg font-semibold leading-snug">{active.text}</h1>

          {active.type === 'mcq' ? (
            <div className="mt-4 space-y-2">
              {active.options.map((opt, i) => (
                <button
                  key={i}
                  onClick={() => setSelected(i)}
                  className={`w-full rounded-lg border-2 px-4 py-3 text-left text-sm transition ${
                    selected === i ? 'border-brand-600 bg-brand-50 font-medium text-brand-800' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {'ABCD'[i]}. {opt}
                </button>
              ))}
            </div>
          ) : (
            <textarea
              rows={4}
              value={shortAnswer}
              onChange={(e) => setShortAnswer(e.target.value)}
              placeholder="Type your answer…"
              className="mt-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
            />
          )}

          <p className="mt-5 text-sm font-medium text-slate-700">How confident are you?</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {CONFIDENCE_LEVELS.map((level) => (
              <button
                key={level}
                onClick={() => setConfidence(level)}
                className={`rounded-lg border-2 px-3 py-2.5 text-sm transition ${
                  confidence === level ? 'border-brand-600 bg-brand-50 font-semibold text-brand-800' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                {level}
              </button>
            ))}
          </div>

          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
          <Button className="mt-4 w-full" onClick={handleSubmit} disabled={!canSubmit}>
            Submit answer
          </Button>
          {!canSubmit && <p className="mt-2 text-center text-xs text-slate-400">Choose your answer and a confidence level first.</p>}
        </Card>
      )}

      {active && submitted && (
        <Card className="text-center">
          <p className="text-3xl">✅</p>
          <p className="mt-2 text-lg font-semibold">Answer submitted!</p>
          <p className="mt-1 text-sm text-slate-500">Waiting for your teacher… you can close this page or keep it open.</p>
        </Card>
      )}
    </div>
  )
}
