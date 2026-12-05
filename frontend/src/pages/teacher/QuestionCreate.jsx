// Question creation: manual entry or browser voice dictation (Web Speech API),
// MCQ / short-answer, answer key or rubric, and launch action.

import { useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { createQuestion } from '../../services/api'
import {
  CONTAINER,
  Button,
  Card,
  CardTitle,
  Input,
  PageHeader,
  PillSelector,
  Textarea,
  Notice,
  ErrorText,
  Icon,
} from '../../components/TeacherUI'

const SPEECH_SUPPORTED = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window

function getRecognizer() {
  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!Ctor) return null
  const rec = new Ctor()
  rec.lang = 'en-US'
  rec.continuous = true
  rec.interimResults = true
  return rec
}

export default function QuestionCreate() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const [type, setType] = useState('mcq')
  const [text, setText] = useState('')
  const [options, setOptions] = useState(['', '', '', ''])
  const [correctIndex, setCorrectIndex] = useState(0)
  // MCQ: answerKey is the correct option letter (backend contract), the note is separate.
  const answerKeyLetter = 'ABCD'[correctIndex]
  const [answerKey, setAnswerKey] = useState('') // short-answer expected answer text
  const [answerKeyNote, setAnswerKeyNote] = useState('') // teacher-only note (MCQ or short)
  const [rubric, setRubric] = useState('')
  const [listening, setListening] = useState(false)
  const [error, setError] = useState(null)
  const [formErrors, setFormErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const recRef = useRef(null)

  const startDictation = () => {
    const rec = getRecognizer()
    if (!rec) {
      setError('Speech recognition is not supported in this browser. Please type the question instead.')
      return
    }
    setError(null)
    recRef.current = rec
    rec.onresult = (event) => {
      let transcript = ''
      for (const result of event.results) transcript += result[0].transcript
      setText(transcript.trim())
    }
    rec.onend = () => setListening(false)
    rec.onerror = (e) => {
      setListening(false)
      if (e.error === 'not-allowed') setError('Microphone permission was denied. Check browser settings or type manually.')
      else setError(`Speech recognition error: ${e.error}`)
    }
    rec.start()
    setListening(true)
  }

  const stopDictation = () => {
    recRef.current?.stop()
    setListening(false)
  }

  const validate = () => {
    const errs = {}
    if (!text.trim()) errs.text = 'Question text is required.'
    if (type === 'mcq') {
      if (options.some((o) => !o.trim())) errs.options = 'All answer options must be filled.'
      // answerKey is derived from correctIndex, so nothing extra to check here.
    } else if (!answerKey.trim() && !rubric.trim()) {
      errs.answerKey = 'Provide an expected answer or a marking rubric.'
    }
    return errs
  }

  const submit = async (launch) => {
    const errs = validate()
    setFormErrors(errs)
    if (Object.keys(errs).length > 0) return
    setBusy(true)
    setError(null)
    try {
      // MCQ: answerKey = correct option letter ("A"-"D") per MultipleChoiceQuestion's contract.
      const payload =
        type === 'mcq'
          ? { sessionId, type, text, options, answerKey: answerKeyLetter, answerKeyNote, launch }
          : { sessionId, type, text, answerKey, answerKeyNote, rubric, launch }
      await createQuestion(payload)
      navigate(`/sessions/${sessionId}/live`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="pb-24">
      <PageHeader title="Create question" subtitle="Dictate with your voice or type manually — review before launching" />

      <div className={`${CONTAINER} grid grid-cols-1 items-start gap-4 lg:grid-cols-2`}>
        <Card className="space-y-6">
          <PillSelector
            label="Question type"
            value={type}
            onChange={setType}
            options={[
              { value: 'mcq', label: 'Multiple choice', icon: 'list' },
              { value: 'short', label: 'Short answer', icon: 'shortText' },
            ]}
          />

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="question-text" className="text-sm font-semibold text-cap-ink">
                Question text
              </label>
              {SPEECH_SUPPORTED ? (
                listening ? (
                  <Button type="button" size="sm" onClick={stopDictation}>
                    <span className="h-2 w-2 rounded-full bg-white" aria-hidden="true" /> Stop
                  </Button>
                ) : (
                  <Button type="button" variant="secondary" size="sm" onClick={startDictation}>
                    <Icon name="mic" className="h-3.5 w-3.5" /> Dictate
                  </Button>
                )
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[13px] text-cap-graphite">
                  <Icon name="mic" className="h-3.5 w-3.5" /> Voice input unavailable — type instead
                </span>
              )}
            </div>
            <Textarea
              id="question-text"
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              error={formErrors.text}
              placeholder={listening ? 'Listening… speak your question' : 'Type or dictate the question'}
            />
            {listening && (
              <p className="mt-1.5 text-[13px] text-cap-amber" role="status">
                Listening… speak now. Click Stop when done, then edit the transcription above.
              </p>
            )}
            {error && <ErrorText>{error}</ErrorText>}
          </div>

          {type === 'mcq' ? (
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-cap-ink">Answer options</legend>
              <div className="space-y-2">
                {options.map((opt, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="correct"
                      checked={correctIndex === i}
                      onChange={() => setCorrectIndex(i)}
                      title="Mark as correct answer"
                      aria-label={`Mark option ${'ABCD'[i]} as the correct answer`}
                      className="h-4 w-4 shrink-0 accent-[#1a1a1d]"
                    />
                    <span className="w-3 shrink-0 text-sm font-bold text-cap-ink" aria-hidden="true">
                      {'ABCD'[i]}
                    </span>
                    <div className="min-w-0 flex-1">
                      <Input
                        value={opt}
                        onChange={(e) => setOptions(options.map((o, j) => (j === i ? e.target.value : o)))}
                        placeholder={`Option ${'ABCD'[i]}`}
                        aria-label={`Option ${'ABCD'[i]}`}
                        className="font-cap-mono text-sm"
                      />
                    </div>
                  </div>
                ))}
              </div>
              {formErrors.options && <ErrorText>{formErrors.options}</ErrorText>}
              <p className="mt-2 text-[13px] text-cap-graphite">Select the radio button to mark the correct option.</p>
            </fieldset>
          ) : (
            <>
              <Textarea
                label="Expected answer (used for preliminary keyword matching)"
                rows={2}
                value={answerKey}
                onChange={(e) => setAnswerKey(e.target.value)}
                error={formErrors.answerKey}
                placeholder="Model answer students should ideally give"
              />
              <Textarea
                label="Marking rubric (optional)"
                rows={2}
                value={rubric}
                onChange={(e) => setRubric(e.target.value)}
                placeholder="What counts as a complete / partial answer"
              />
            </>
          )}

          {type === 'mcq' && (
            <Input
              label="Answer key note (visible to you only)"
              value={answerKeyNote}
              onChange={(e) => setAnswerKeyNote(e.target.value)}
              placeholder={`Why option ${answerKeyLetter} is correct`}
            />
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardTitle icon="question" tone="lilac">
              Preview
            </CardTitle>
            <div className="mt-5 rounded-xl border border-cap-stone bg-cap-porcelain p-4 md:p-5">
              <p className={`text-base font-semibold leading-[1.5] ${text ? 'text-cap-ink' : 'text-cap-graphite'}`}>
                {text || 'Your question will appear here…'}
              </p>
              {type === 'mcq' && (
                <ul className="mt-4 space-y-2">
                  {options.map((opt, i) => {
                    const correct = correctIndex === i
                    return (
                      <li
                        key={i}
                        className={`flex items-center justify-between gap-3 rounded-[8px] border px-3 py-2 text-sm ${
                          correct ? 'border-cap-honey bg-cap-butter font-medium text-cap-amber' : 'border-cap-stone bg-cap-paper text-cap-ink'
                        }`}
                      >
                        <span className="min-w-0 break-words">
                          <span className="font-semibold">{'ABCD'[i]}.</span>{' '}
                          {opt ? <span className="font-cap-mono">{opt}</span> : <span className="text-cap-graphite">empty</span>}
                        </span>
                        {correct && (
                          <>
                            <Icon name="check" className="h-4 w-4 text-cap-amber" />
                            <span className="sr-only">(correct answer)</span>
                          </>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
            <Notice kind="warm" className="mt-4">
              The answer key is never shown to students. Short-answer keyword matching is a preliminary assessment only —
              use AI insights for deeper analysis.
            </Notice>
          </Card>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => submit(true)} disabled={busy}>
              {busy ? (
                'Working…'
              ) : (
                <>
                  Launch question <Icon name="arrowRight" />
                </>
              )}
            </Button>
            <Button variant="secondary" onClick={() => submit(false)} disabled={busy}>
              Save without launching
            </Button>
            <Button variant="ghost" onClick={() => navigate(-1)}>
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
