// Student join screen: enter session code (QR scans lead here with ?code=).
// No student account; a temporary anonymous participant ID is generated on join.

import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { StudentShell, StudyCard, PillButton, Motto, FlashcardStack } from '../../components/StudentShell'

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
    <StudentShell>
      <div className="text-center">
        <FlashcardStack />
        <h1 className="mt-6 text-[32px] font-semibold leading-[41px] text-ink">Join your classroom</h1>
        <p className="mt-2 text-base leading-6 text-slate-veil">No account needed — your answers stay anonymous.</p>
      </div>

      <StudyCard className="mt-8">
        <form onSubmit={submit} noValidate>
          <label htmlFor="join-code" className="block text-sm font-semibold leading-5 text-ink">
            Session join code
          </label>
          <input
            id="join-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. K7QP2M"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={12}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'join-error' : undefined}
            className={`mt-2 w-full rounded-[4px] border bg-white px-4 py-3 text-center font-mono text-xl font-semibold tracking-[0.25em] text-ink outline-none transition-colors placeholder:text-base placeholder:font-normal placeholder:tracking-[0.1em] placeholder:text-fog-mist focus:border-iris focus:ring-1 focus:ring-iris ${
              error ? 'border-[#c4314b]' : 'border-mist-border'
            }`}
          />
          {error && (
            <p id="join-error" role="alert" className="mt-2 text-sm leading-5 text-[#c4314b]">
              {error}
            </p>
          )}
          <PillButton type="submit" className="mt-6" disabled={busy}>
            {busy ? 'Joining…' : 'Join session'}
          </PillButton>
        </form>
      </StudyCard>

      <div className="mt-8 text-center">
        <Link to="/login" className="text-base text-iris hover:underline">
          Teacher? Log in here
        </Link>
        <Motto className="mt-4" />
      </div>
    </StudentShell>
  )
}
