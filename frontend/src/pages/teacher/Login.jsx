import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Input, Notice, BrandLink, TextLink, IconTile, Icon } from '../../components/TeacherUI'
import { loginTeacher } from '../../services/api'
import { useAuth } from '../../services/AuthContext'

export default function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setServerError(null)
    const errs = {}
    if (!form.email.includes('@')) errs.email = 'Enter a valid email address.'
    if (!form.password) errs.password = 'Password is required.'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    setBusy(true)
    try {
      const res = await loginTeacher(form)
      login(res.teacher, res.token)
      navigate('/dashboard')
    } catch (err) {
      setServerError(
        err.status === 0
          ? err.message
          : err.status === 401
            ? 'Invalid email or password.'
            : err.message
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-cap-paper font-cap-ui text-cap-graphite antialiased">
      <div className="cap-glow-strong pointer-events-none absolute inset-x-0 top-0 h-[680px]" aria-hidden="true" />
      <FloatingObjects />

      <main className="relative mx-auto flex min-h-screen w-full max-w-[440px] flex-col justify-center px-5 py-14">
        <div className="text-center">
          <BrandLink />
          <h1 className="mt-8 font-cap-display text-[40px] font-bold leading-[1.05] tracking-[-1.2px] text-cap-ink md:text-[48px] md:tracking-[-1.44px]">
            Welcome back
          </h1>
          <p className="mt-3 text-base leading-[1.56] text-cap-graphite md:text-lg">Log in to your teacher dashboard</p>
        </div>

        {serverError && (
          <Notice kind="warm" role="alert" className="mt-6">
            {serverError}
          </Notice>
        )}

        <Card className="mt-6">
          <form onSubmit={submit} className="space-y-5">
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              error={errors.email}
              placeholder="you@university.edu"
            />
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              error={errors.password}
            />
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? (
                'Logging in…'
              ) : (
                <>
                  Log in <Icon name="arrowRight" />
                </>
              )}
            </Button>
          </form>
        </Card>

        <p className="mt-6 text-center text-sm text-cap-graphite">
          New teacher? <TextLink to="/register" tone="amber">Register</TextLink>
        </p>
        <p className="mt-2 text-center text-sm">
          <TextLink to="/join">Student? Join a classroom</TextLink>
        </p>
      </main>
    </div>
  )
}

// Decorative "knowledge objects" floating around the form (wide screens only).
function FloatingObjects() {
  const note = 'absolute w-[210px] rounded-xl border bg-cap-paper p-4 shadow-cap-card'
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden select-none min-[960px]:block">
      <div className={`${note} left-[calc(50%-500px)] top-[20%] -rotate-[4deg] border-cap-blue-edge`}>
        <IconTile icon="calendar" tone="blue" size="sm" />
        <p className="mt-2.5 text-sm font-semibold leading-snug text-cap-ink">Week 6 — Arrays and Counters</p>
        <p className="mt-1 font-cap-mono text-xs text-cap-graphite">FOP WIX1002</p>
      </div>
      <div className={`${note} left-[calc(50%+300px)] top-[16%] w-[170px] rotate-[5deg] border-cap-honey bg-cap-butter`}>
        <p className="text-xs font-semibold uppercase tracking-[0.35px] text-cap-amber">Join code</p>
        <p className="mt-1.5 font-cap-mono text-xl font-medium tracking-[0.12em] text-cap-ink">K7QP2M</p>
      </div>
      <div className={`${note} left-[calc(50%-480px)] top-[62%] w-[230px] rotate-[3deg] border-cap-lilac-edge`}>
        <div className="flex items-center gap-2">
          <IconTile icon="shortText" tone="lilac" size="sm" />
          <p className="text-sm font-semibold text-cap-ink">Short answer</p>
        </div>
        <p className="mt-2 text-[13px] leading-[1.5] text-cap-graphite">In your own words, explain what an array counter is used for.</p>
      </div>
      <div className={`${note} left-[calc(50%+320px)] top-[64%] w-[150px] -rotate-[3deg] border-cap-stone`}>
        <IconTile icon="pulse" tone="butter" size="sm" />
        <p className="mt-2 font-cap-display text-[28px] font-bold leading-none tracking-[-0.7px] text-cap-ink">94%</p>
        <p className="mt-1 text-xs text-cap-graphite">participation</p>
      </div>
    </div>
  )
}
