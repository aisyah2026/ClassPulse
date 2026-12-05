import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Card, Input, Alert } from '../../components/ui'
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
      login(res.teacher, 'mock-token')
      navigate('/dashboard')
    } catch {
      setServerError('Registration failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8">
      <Card className="w-full max-w-md">
        <div className="mb-6 text-center">
          <img src="/pulse.svg" alt="ClassPulse logo" className="mx-auto h-10 w-10" />
          <h1 className="mt-3 text-xl font-bold">Create your teacher account</h1>
          <p className="mt-1 text-sm text-slate-500">Only teachers register — students join with a code.</p>
        </div>
        {serverError && <Alert kind="error" >{serverError}</Alert>}
        <form onSubmit={submit} className="mt-4 space-y-4">
          <Input label="Full name" value={form.fullName} onChange={update('fullName')} error={errors.fullName} placeholder="Dr. Jane Smith" />
          <Input label="Email" type="email" value={form.email} onChange={update('email')} error={errors.email} placeholder="jane@university.edu" />
          <Input label="Password" type="password" value={form.password} onChange={update('password')} error={errors.password} placeholder="At least 6 characters" />
          <Input label="Confirm password" type="password" value={form.confirm} onChange={update('confirm')} error={errors.confirm} />
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Creating account…' : 'Register'}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand-600 hover:underline">Log in</Link>
        </p>
      </Card>
    </div>
  )
}
