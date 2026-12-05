// Shared 401 handling for teacher screens: when a polling or one-shot fetch
// fails with 401/403 (token expired after a backend restart or page refresh),
// clear the local session and send the teacher to login.

import { useAuth } from './AuthContext'
import { useNavigate } from 'react-router-dom'
import { ApiError } from './api'

export function useAuthError() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  /** Returns true and redirects when the error is an auth failure. */
  const handleAuthError = (err) => {
    if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
      logout()
      navigate('/login', { replace: true })
      return true
    }
    return false
  }

  return handleAuthError
}
