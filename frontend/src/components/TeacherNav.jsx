// Teacher-facing top navigation with logo and logout.

import { Link, useNavigate } from 'react-router-dom'
import { Button } from './ui'

export default function TeacherNav({ teacher }) {
  const navigate = useNavigate()

  const logout = () => {
    // Real token invalidation happens on the Java backend in Part 4.
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/dashboard" className="flex items-center gap-2 font-bold text-slate-800">
          <img src="/pulse.svg" alt="ClassPulse logo" className="h-7 w-7" />
          <span>
            Class<span className="text-brand-600">Pulse</span>
          </span>
        </Link>
        <div className="flex items-center gap-3">
          {teacher && <span className="hidden text-sm text-slate-500 sm:block">{teacher.fullName}</span>}
          <Button variant="secondary" onClick={logout}>
            Log out
          </Button>
        </div>
      </div>
    </header>
  )
}
