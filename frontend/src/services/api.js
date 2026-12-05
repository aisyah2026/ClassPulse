// ---------------------------------------------------------------------------
// API service layer — real Java backend (Part 4).
// Every function talks to the ClassPulse Java server over REST + JSON.
// The teacher token is supplied by AuthContext via setAuthToken()/getAuthToken().
// Mock data removed (Part 4): all calls hit the real Java backend.
// ---------------------------------------------------------------------------

import { getAuthToken, clearAuthToken } from './authToken'

// Same-origin API base: works on the teacher's machine (localhost) AND on
// phones that opened the app via the LAN address in the QR code.
const API_BASE = `${window.location.origin}/api`

/**
 * Core request helper. Throws ApiError (with .status) on non-2xx responses
 * so screens can show meaningful messages (401 -> re-login, 409 -> duplicate, etc).
 */
async function request(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (auth) {
    const token = getAuthToken()
    if (token) headers['Authorization'] = `Bearer ${token}`
  }
  let res
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the ClassPulse server. Is the backend running?')
  }
  let data = null
  try {
    data = await res.json()
  } catch {
    // non-JSON body
  }
  if (!res.ok) {
    throw new ApiError(res.status, data?.error ?? `Request failed (${res.status}).`)
  }
  return data
}

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

// ---------------- authentication ----------------

export async function registerTeacher({ fullName, email, password }) {
  const res = await request('/accounts/register', {
    method: 'POST',
    body: { fullName, email, password },
  })
  return { token: res.token, teacher: res.teacher }
}

export async function loginTeacher({ email, password }) {
  const res = await request('/accounts/login', { method: 'POST', body: { email, password } })
  return { token: res.token, teacher: res.teacher }
}

export async function logoutTeacher() {
  try {
    await request('/accounts/logout', { method: 'POST', auth: true })
  } finally {
    clearAuthToken()
  }
}

// ---------------- sessions (teacher) ----------------

export async function fetchSessions() {
  const res = await request('/sessions', { auth: true })
  return res.sessions
}

export async function fetchSession(sessionId) {
  const res = await request(`/sessions/${encodeURIComponent(sessionId)}`, { auth: true })
  return res.session
}

export async function createSession({ title, course }) {
  const res = await request('/sessions', { method: 'POST', auth: true, body: { title, course } })
  return res.session
}

export async function endSession(sessionId) {
  const res = await request(`/sessions/${encodeURIComponent(sessionId)}/end`, { method: 'POST', auth: true })
  return res.session
}

// ---------------- questions (teacher) ----------------

export async function fetchQuestions(sessionId) {
  const res = await request(`/sessions/${encodeURIComponent(sessionId)}/questions`, { auth: true })
  return res.questions
}

export async function createQuestion(payload) {
  const res = await request('/questions', { method: 'POST', auth: true, body: payload })
  return res.question
}

export async function launchQuestion(questionId) {
  const res = await request(`/questions/${encodeURIComponent(questionId)}/launch`, { method: 'POST', auth: true })
  return res.question
}

export async function endQuestion(questionId) {
  const res = await request(`/questions/${encodeURIComponent(questionId)}/end`, { method: 'POST', auth: true })
  return res.question
}

// ---------------- student flow ----------------

/** Validates a join code with the backend and returns {participantId, sessionId}. */
export async function joinSession(joinCode) {
  // A stable per-browser token lets the backend return the SAME participant
  // id when the same browser re-joins (idempotent join).
  let participationToken = null
  try {
    participationToken = sessionStorage.getItem(`cp-participationToken-${joinCode}`)
    if (!participationToken) {
      participationToken = `pt-${crypto.randomUUID()}`
      sessionStorage.setItem(`cp-participationToken-${joinCode}`, participationToken)
    }
  } catch {
    participationToken = `pt-${crypto.randomUUID()}` // private mode: session-scoped anyway
  }
  const res = await request(`/sessions/${encodeURIComponent(joinCode)}/join`, {
    method: 'POST',
    body: { participationToken },
  })
  return { participantId: res.participantId, sessionId: res.sessionId }
}

/** Active question for students (no auth, no answer key in the payload). */
export async function fetchActiveQuestion(sessionId) {
  const res = await request(`/sessions/${encodeURIComponent(sessionId)}/questions/active`)
  return res.question // may be null
}

export async function submitResponse({ sessionId, participantId, questionId, answer, confidence }) {
  const res = await request('/responses', {
    method: 'POST',
    body: { sessionId, participantId, questionId, answer, confidence },
  })
  return res.response
}

// ---------------- analytics (teacher) ----------------

export async function fetchAnalytics(sessionId) {
  return request(`/sessions/${encodeURIComponent(sessionId)}/analytics`, { auth: true })
}

/** Per-question analytics (owner-only) — used by history/session-detail views. */
export async function fetchQuestionAnalytics(questionId) {
  return request(`/questions/${encodeURIComponent(questionId)}/analytics`, { auth: true })
}

// ---------------- AI insights (Part 6 — not yet implemented) ----------------

export async function fetchAiInsights(_sessionId, _questionId) {
  // Placeholder until Part 6 wires the Java AIAnalysisService endpoint.
  await new Promise((r) => setTimeout(r, 300))
  return {
    isMock: true,
    summary: 'AI analysis will be generated by the Java backend in Part 6.',
    misconceptions: [],
    recommendations: [],
    followUpQuestion: '',
  }
}
