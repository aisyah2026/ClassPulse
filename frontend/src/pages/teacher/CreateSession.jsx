import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Input, PageHeader, Alert } from '../../components/ui'
import { createSession } from '../../services/api'

export default function CreateSession() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', course: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.title.trim()) errs.title = 'Session title is required.'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    setBusy(true)
    try {
      // Part 4: backend generates the unique session ID + join code.
      const session = await createSession(form)
      navigate(`/sessions/${session.id}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Create a new session" subtitle="Students will join this session with a code or QR scan" />
      <Card className="max-w-lg">
        <form onSubmit={submit} className="space-y-4">
          <Input
            label="Session title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            error={errors.title}
            placeholder="Week 7 — Inheritance and Polymorphism"
          />
          <Input
            label="Course (optional)"
            value={form.course}
            onChange={(e) => setForm({ ...form, course: e.target.value })}
            placeholder="FOP WIX1002"
          />
          <Alert kind="info">
            A unique session ID and a short join code will be generated automatically when you create the session.
          </Alert>
          <div className="flex gap-2">
            <Button type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create session'}</Button>
            <Button type="button" variant="secondary" onClick={() => navigate(-1)}>Cancel</Button>
          </div>
        </form>
      </Card>
    </>
  )
}
