import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Input, Notice, BrandLink, TextLink, Icon } from '../../components/TeacherUI'
import { registerTeacher } from '../../services/api'
import { useAuth } from '../../services/AuthContext'

export default function Register() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState(null)
  const [busy, setBusy] = useState(false)

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const validate = () => {
    const errs = {}
    if (!form.fullName.trim()) errs.fullName = 'Full name is required.'
    if (!form.email.includes('@')) errs.email = 'Enter a valid email address.'
    if (form.password.length < 6) errs.password = 'Password must be at least 6 characters.'
    if (form.password !== form.confirm) errs.confirm = 'Passwords do not match.'
    return errs
  }

  const submit = async (e) => {
    e.preventDefault()
    setServerError(null)
    const errs = validate()
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    setBusy(true)
    try {
      const res = await registerTeacher(form)
      login(res.teacher, res.token)
      navigate('/dashboard')
    } catch (err) {
      setServerError(err.status === 0 ? err.message : err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-cap-paper font-cap-ui text-cap-graphite antialiased">
      <div className="cap-glow-strong pointer-events-none absolute inset-x-0 top-0 h-[680px]" aria-hidden="true" />

      <main className="relative mx-auto flex min-h-screen w-full max-w-[440px] flex-col justify-center px-5 py-14">
        <div className="text-center">
          <BrandLink />
          <h1 className="mt-8 font-cap-display text-[40px] font-bold leading-[1.05] tracking-[-1.2px] text-cap-ink md:text-[48px] md:tracking-[-1.44px]">
            Create your teacher account
          </h1>
          <p className="mt-3 text-base leading-[1.56] text-cap-graphite md:text-lg">Only teachers register — students join with a code.</p>
        </div>

        {serverError && (
          <Notice kind="warm" role="alert" className="mt-6">
            {serverError}
          </Notice>
        )}

        <Card className="mt-6">
          <form onSubmit={submit} className="space-y-5">
            <Input label="Full name" autoComplete="name" value={form.fullName} onChange={update('fullName')} error={errors.fullName} placeholder="Dr. Jane Smith" />
            <Input label="Email" type="email" autoComplete="email" value={form.email} onChange={update('email')} error={errors.email} placeholder="jane@university.edu" />
            <Input label="Password" type="password" autoComplete="new-password" value={form.password} onChange={update('password')} error={errors.password} placeholder="At least 6 characters" />
            <Input label="Confirm password" type="password" autoComplete="new-password" value={form.confirm} onChange={update('confirm')} error={errors.confirm} />
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? (
                'Creating account…'
              ) : (
                <>
                  Register <Icon name="arrowRight" />
                </>
              )}
            </Button>
          </form>
        </Card>

        <p className="mt-6 text-center text-sm text-cap-graphite">
          Already have an account? <TextLink to="/login" tone="amber">Log in</TextLink>
        </p>
      </main>
    </div>
  )
}
