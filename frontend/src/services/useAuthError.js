// Shared 401 handling for teacher screens: when a polling or one-shot fetch
// fails with 401/403 (token expired after a backend restart or page refresh),
// clear the local session and send the teacher to login.

import { useCallback } from 'react'
import { useAuth } from './AuthContext'
import { useNavigate } from 'react-router-dom'
import { ApiError } from './api'

export function useAuthError() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  // Stable identity: pages list this handler in effect dependencies, so an
  // unstable function would restart effects (and re-fetch) on every render.
  const handleAuthError = useCallback(
    (err) => {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        logout()
        navigate('/login', { replace: true })
        return true
      }
      return false
    },
    [logout, navigate],
  )

  return handleAuthError
}
