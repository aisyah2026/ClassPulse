// Student join screen: enter session code (QR scans lead here with ?code=).
// No student account; a temporary anonymous participant ID is generated on join.

import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { StudentShell, Panel, Eyebrow, CosmicButton, Motto } from '../../components/StudentShell'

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
      <Eyebrow>
        <span aria-hidden="true">🔒</span> Anonymous
      </Eyebrow>
      <h1 className="cosmic-display mt-4 text-[44px] text-white">Join your classroom</h1>
      <p className="mt-4 max-w-[340px] text-base leading-[1.5] tracking-[0.013em] text-fog">
        No account needed — your answers stay anonymous.
      </p>

      <Panel className="mt-8">
        <form onSubmit={submit} noValidate>
          <label htmlFor="join-code" className="block text-sm font-bold uppercase tracking-[0.08em] text-white">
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
            className={`mt-3 w-full rounded-[12px] border-2 bg-not-quite-black px-4 py-4 text-center font-mono text-2xl font-bold tracking-[0.3em] text-white outline-none transition-colors placeholder:text-base placeholder:tracking-[0.12em] placeholder:text-greyple focus:border-blurple ${
              error ? 'border-ekko-red' : 'border-dim-grey'
            }`}
          />
          {error && (
            <p id="join-error" role="alert" className="mt-3 text-sm font-semibold text-[#ff7a9f]">
              {error}
            </p>
          )}
          <CosmicButton type="submit" className="mt-6" disabled={busy}>
            {busy ? 'Joining…' : 'Join session'}
          </CosmicButton>
        </form>
      </Panel>

      <div className="mt-auto pt-10">
        <Motto />
        <p className="mt-2 text-center text-xs">
          <Link to="/login" className="font-semibold text-fog/70 underline-offset-4 hover:text-white hover:underline">
            Teacher? Log in here
          </Link>
        </p>
      </div>
    </StudentShell>
  )
}
