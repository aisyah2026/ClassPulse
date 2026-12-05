import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Card, Input, Alert } from '../../components/ui'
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
      // Part 4: real credentials are verified by the Java backend (salted hash).
      const res = await loginTeacher(form)
      login(res.teacher, res.token)
      navigate('/dashboard')
    } catch {
      setServerError('Invalid email or password.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8">
      <Card className="w-full max-w-md">
        <div className="mb-6 text-center">
          <img src="/pulse.svg" alt="ClassPulse logo" className="mx-auto h-10 w-10" />
          <h1 className="mt-3 text-xl font-bold">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-500">Log in to your teacher dashboard</p>
        </div>
        {serverError && <Alert kind="error">{serverError}</Alert>}
        <form onSubmit={submit} className="mt-4 space-y-4">
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            error={errors.email}
            placeholder="you@university.edu"
          />
          <Input
            label="Password"
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            error={errors.password}
          />
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Logging in…' : 'Log in'}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-500">
          New teacher?{' '}
          <Link to="/register" className="font-medium text-brand-600 hover:underline">Register</Link>
        </p>
        <p className="mt-2 text-center text-sm">
          <Link to="/join" className="text-slate-400 hover:underline">Student? Join a classroom</Link>
        </p>
      </Card>
    </div>
  )
}
