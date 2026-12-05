// Teacher-facing top navigation with logo and logout.

import { useNavigate } from 'react-router-dom'
import { useAuth } from '../services/AuthContext'
import { logoutTeacher } from '../services/api'
import { BrandLink } from './TeacherUI'

export default function TeacherNav({ teacher }) {
  const navigate = useNavigate()
  const { logout: clearAuth } = useAuth()

  const logout = async () => {
    // Revokes the token on the Java backend, then clears the local session.
    try {
      await logoutTeacher()
    } catch {
      // Token may already be invalid (e.g. backend restarted) — clear locally anyway.
      clearAuth()
    }
    clearAuth()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-20 h-16 border-b border-cap-porcelain bg-cap-paper">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-4 px-5 md:px-8">
        <BrandLink />
        <div className="flex items-center gap-4">
          {teacher && <span className="hidden text-sm font-medium text-cap-charcoal sm:block">{teacher.fullName}</span>}
          <button
            type="button"
            onClick={logout}
            className="rounded-[8px] border border-cap-charcoal px-3 py-1.5 text-sm font-medium text-cap-charcoal transition-colors hover:bg-cap-porcelain focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cap-ink"
          >
            Log out
          </button>
        </div>
      </div>
    </header>
  )
}
