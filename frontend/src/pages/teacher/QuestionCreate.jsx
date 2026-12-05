// Question creation: manual entry or browser voice dictation (Web Speech API),
// MCQ / short-answer, answer key or rubric, and launch action.

import { useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Card, Input, PageHeader, Select, Textarea, Alert } from '../../components/ui'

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
  const [answerKey, setAnswerKey] = useState('')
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
      if (!answerKey.trim()) errs.answerKey = 'Provide the correct answer.'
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
    try {
      // Part 4: POST to the Java backend; launch/end become backend actions.
      await new Promise((r) => setTimeout(r, 300))
      navigate(`/sessions/${sessionId}/live`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Create question" subtitle="Dictate with your voice or type manually — review before launching" />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-4">
          <Select label="Question type" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="mcq">Multiple choice</option>
            <option value="short">Short answer</option>
          </Select>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Question text</span>
              {SPEECH_SUPPORTED ? (
                <Button
                  type="button"
                  variant={listening ? 'danger' : 'secondary'}
                  className="!px-3 !py-1.5 text-xs"
                  onClick={listening ? stopDictation : startDictation}
                >
                  {listening ? '● Stop' : '🎤 Dictate'}
                </Button>
              ) : (
                <span className="text-xs text-slate-400">🎤 Voice input unavailable — type instead</span>
              )}
            </div>
            <Textarea
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              error={formErrors.text}
              placeholder={listening ? 'Listening… speak your question' : 'Type or dictate the question'}
            />
            {listening && <p className="mt-1 text-xs text-brand-600">Listening… speak now. Click Stop when done, then edit the transcription above.</p>}
            {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
          </div>

          {type === 'mcq' ? (
            <div>
              <span className="mb-1 block text-sm font-medium text-slate-700">Answer options</span>
              <div className="space-y-2">
                {options.map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correct"
                      checked={correctIndex === i}
                      onChange={() => setCorrectIndex(i)}
                      title="Mark as correct answer"
                      className="h-4 w-4 accent-brand-600"
                    />
                    <Input
                      value={opt}
                      onChange={(e) => setOptions(options.map((o, j) => (j === i ? e.target.value : o)))}
                      placeholder={`Option ${'ABCD'[i]}`}
                    />
                  </div>
                ))}
              </div>
              {formErrors.options && <p className="mt-1 text-xs text-red-600">{formErrors.options}</p>}
              <p className="mt-1 text-xs text-slate-500">Select the radio button to mark the correct option.</p>
            </div>
          ) : (
            <>
              <Textarea
                label="Expected answer (used for preliminary keyword matching)"
                rows={2}
                value={answerKey}
                onChange={(e) => setAnswerKey(e.target.value)}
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
              value={answerKey}
              onChange={(e) => setAnswerKey(e.target.value)}
              placeholder="Why option A is correct"
              error={formErrors.answerKey}
            />
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <h3 className="font-semibold">Preview</h3>
            <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="font-medium text-slate-800">{text || 'Your question will appear here…'}</p>
              {type === 'mcq' && (
                <ul className="mt-3 space-y-1.5">
                  {options.map((opt, i) => (
                    <li key={i} className={`rounded-md border px-3 py-2 text-sm ${correctIndex === i ? 'border-emerald-300 bg-emerald-50 font-medium text-emerald-800' : 'border-slate-200 bg-white text-slate-600'}`}>
                      {'ABCD'[i]}. {opt || <span className="text-slate-400">empty</span>}
                      {correctIndex === i && ' ✓'}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Alert kind="warning">
              The answer key is never shown to students. Short-answer keyword matching is a preliminary assessment only —
              use AI insights for deeper analysis.
            </Alert>
          </Card>
          <div className="flex gap-2">
            <Button onClick={() => submit(true)} disabled={busy}>{busy ? 'Working…' : 'Launch question'}</Button>
            <Button variant="secondary" onClick={() => submit(false)} disabled={busy}>Save without launching</Button>
            <Button variant="ghost" onClick={() => navigate(-1)}>Cancel</Button>
          </div>
        </div>
      </div>
    </>
  )
}
