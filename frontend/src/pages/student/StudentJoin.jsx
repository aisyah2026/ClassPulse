// Student join screen: enter session code (QR scans lead here with ?code=).
// No student account; a temporary anonymous participant ID is generated on join.

import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Card, Input } from '../../components/ui'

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
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-8">
      <Card className="w-full max-w-sm text-center">
        <img src="/pulse.svg" alt="ClassPulse logo" className="mx-auto h-12 w-12" />
        <h1 className="mt-3 text-xl font-bold">Join your classroom</h1>
        <p className="mt-1 text-sm text-slate-500">No account needed — your answers stay anonymous.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <Input
            label="Session join code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. K7QP2M"
            className="text-center font-mono text-lg tracking-widest"
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Joining…' : 'Join session'}
          </Button>
        </form>
        <p className="mt-4 text-xs text-slate-400">ClassPulse — Making Every Voice Count</p>
        <p className="mt-1 text-xs">
          <Link to="/login" className="text-slate-400 hover:underline">Teacher? Log in here</Link>
        </p>
      </Card>
    </div>
  )
}
