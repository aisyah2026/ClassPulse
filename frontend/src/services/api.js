// ---------------------------------------------------------------------------
// API SERVICE LAYER (placeholder).
// Part 1 uses mock data only. From Part 4 onward, each exported function is
// replaced with a fetch() call to the Java backend REST endpoints, keeping
// the same signatures so pages do not need redesign.
// ---------------------------------------------------------------------------

import {
  mockTeacher,
  mockSessions,
  mockQuestions,
  mockAnswerDistribution,
  mockConfidenceDistribution,
  mockShortAnswers,
  mockAiInsights,
} from './mockData'

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms))

export async function registerTeacher(payload) {
  await delay()
  return { ok: true, teacher: { ...mockTeacher, email: payload.email, fullName: payload.fullName } }
}

export async function loginTeacher(payload) {
  await delay()
  return { ok: true, token: 'mock-token', teacher: { ...mockTeacher, email: payload.email } }
}

export async function fetchSessions() {
  await delay()
  return mockSessions
}

export async function fetchSession(sessionId) {
  await delay()
  return mockSessions.find((s) => s.id === sessionId) ?? mockSessions[0]
}

export async function createSession(payload) {
  await delay()
  return {
    id: 'ses-new',
    joinCode: Math.random().toString(36).slice(2, 8).toUpperCase(),
    status: 'active',
    ...payload,
  }
}

export async function fetchQuestions(_sessionId) {
  await delay()
  return mockQuestions
}

export async function fetchAnalytics(_sessionId) {
  await delay()
  return {
    participantsJoined: 34,
    responsesSubmitted: 32,
    participationRate: 94,
    answerDistribution: mockAnswerDistribution,
    confidenceDistribution: mockConfidenceDistribution,
    shortAnswers: mockShortAnswers,
  }
}

export async function fetchAiInsights(_questionId) {
  await delay(700)
  return mockAiInsights
}
