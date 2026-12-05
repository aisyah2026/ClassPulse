// Auth context for the teacher session.
// Part 1: in-memory only (mock token). Part 4 swaps login/logout for real
// Java-backend calls; the token will be kept in memory, not localStorage,
// since localStorage is not used as a permanent application database.

import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [teacher, setTeacher] = useState(null)
  const [token, setToken] = useState(null)

  const login = (teacherData, tokenValue) => {
    setTeacher(teacherData)
    setToken(tokenValue)
  }
  const logout = () => {
    setTeacher(null)
    setToken(null)
  }

  return <AuthContext.Provider value={{ teacher, token, login, logout }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
