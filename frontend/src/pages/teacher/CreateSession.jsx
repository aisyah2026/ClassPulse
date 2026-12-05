import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CONTAINER, Button, Card, Input, PageHeader, Notice, Icon } from '../../components/TeacherUI'
import { createSession } from '../../services/api'

export default function CreateSession() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', course: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setServerError(null)
    const errs = {}
    if (!form.title.trim()) errs.title = 'Session title is required.'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    setBusy(true)
    try {
      // Backend generates the unique session ID + join code.
      const session = await createSession(form)
      navigate(`/sessions/${session.id}`)
    } catch (err) {
      setServerError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="pb-24">
      <PageHeader title="Create a new session" subtitle="Students will join this session with a code or QR scan" />
      <div className={CONTAINER}>
        <Card className="max-w-[560px]">
          <form onSubmit={submit} className="space-y-5">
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
            {serverError && (
              <Notice kind="warm" role="alert">
                {serverError}
              </Notice>
            )}
            <Notice kind="info">
              A unique session ID and a short join code will be generated automatically when you create the session.
            </Notice>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy}>
                {busy ? (
                  'Creating…'
                ) : (
                  <>
                    Create session <Icon name="arrowRight" />
                  </>
                )}
              </Button>
              <Button type="button" variant="secondary" onClick={() => navigate(-1)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  )
}
