// Auth context for the teacher session, backed by the Java API (Part 4).
// The token lives in memory (services/authToken.js) — a refresh logs the
// teacher out, and the backend invalidates tokens on restart anyway.

import { createContext, useContext, useState } from 'react'
import { setAuthToken, clearAuthToken } from './authToken'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [teacher, setTeacher] = useState(null)
  const [token, setToken] = useState(null)

  const login = (teacherData, tokenValue) => {
    setTeacher(teacherData)
    setToken(tokenValue)
    setAuthToken(tokenValue)
  }

  const logout = () => {
    setTeacher(null)
    setToken(null)
    clearAuthToken()
  }

  return <AuthContext.Provider value={{ teacher, token, login, logout }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
