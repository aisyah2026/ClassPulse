// Previous session detail: saved record of a past session with per-question
// results and the saved answer distribution of the most recent question.

import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  CONTAINER,
  Card,
  CardTitle,
  PageHeader,
  StatusBadge,
  Spinner,
  EmptyState,
  MetricCard,
  QuestionRow,
  Icon,
  buttonClass,
  CHART,
} from '../../components/TeacherUI'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { fetchSession, fetchQuestions, fetchAnalytics, fetchQuestionAnalytics } from '../../services/api'
import { ApiError } from '../../services/api'
import { useAuth } from '../../services/AuthContext'

export default function SessionDetail() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const { logout } = useAuth()
  const [session, setSession] = useState(null)
  const [questions, setQuestions] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [questionAnalytics, setQuestionAnalytics] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    // Promise.all-ish with individual catches: a 401 (token expired after a
    // backend restart or page refresh) redirects to login; other failures
    // surface a message instead of an infinite spinner.
    let fetchedAnalytics = null
    Promise.all([
      fetchSession(sessionId).catch((e) => { throw e }),
      fetchQuestions(sessionId),
      fetchAnalytics(sessionId),
    ])
      .then(async ([s, q, a]) => {
        if (cancelled) return
        setSession(s)
        setQuestions(q)
        setAnalytics(a)
        // Historical per-question distribution: use the most recent ended question.
        const ended = [...q].reverse().find((x) => x.status === 'ended')
        if (ended) {
          try {
            fetchedAnalytics = await fetchQuestionAnalytics(ended.id)
            if (!cancelled) setQuestionAnalytics(fetchedAnalytics)
          } catch { /* keep session-level fallback */ }
        }
      })
      .catch((e) => {
        if (cancelled) return
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          logout()
          navigate('/login', { replace: true })
          return
        }
        setError(e.message)
      })
    return () => { cancelled = true }
  }, [sessionId, logout, navigate])

  if (error) {
    return (
      <div className={CONTAINER}>
        <EmptyState title="Could not load this session" description={error} />
      </div>
    )
  }
  if (!session || !questions || !analytics) return <Spinner />

  return (
    <div className="pb-24">
      <PageHeader
        title={session.title}
        subtitle={
          <>
            {session.course ?? ''} · {new Date(session.createdAt).toLocaleString()} · Join code{' '}
            <span className="font-cap-mono font-medium text-cap-ink">{session.joinCode}</span>
          </>
        }
        actions={
          <Link to="/dashboard" className={buttonClass('secondary')}>
            Back to dashboard
          </Link>
        }
      />

      <div className={CONTAINER}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MetricCard icon="people" tone="blue" label="Participants joined" value={session.participantCount} />
          <MetricCard icon="inbox" tone="lilac" label="Responses submitted" value={session.responseCount} />
          <MetricCard icon="pulse" tone="butter" label="Status" value={<StatusBadge status={session.status} size="lg" />} />
        </div>

        <Card className="mt-4">
          <CardTitle icon="list" tone="blue">
            Questions and results
          </CardTitle>
          <div className="mt-5 space-y-2">
            {questions.map((q, i) => (
              <QuestionRow
                key={q.id}
                index={i}
                question={q}
                right={
                  <>
                    <StatusBadge status={q.status} />
                    {q.status === 'ended' && (
                      <Link to={`/sessions/${sessionId}/questions/${q.id}/ai`} className={buttonClass('secondary', 'sm')}>
                        <Icon name="sparkle" className="h-3.5 w-3.5" /> AI insights
                      </Link>
                    )}
                  </>
                }
              />
            ))}
          </div>
        </Card>

        <Card className="mt-4 max-w-[760px]">
          <CardTitle icon="chart" tone="butter" sub={`Most recent ended question: ${questionAnalytics?.questionText ?? '—'}`}>
            Saved answer distribution
          </CardTitle>
          <div className="mt-6 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={questionAnalytics?.answerDistribution ?? analytics.answerDistribution} margin={{ top: 24, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={CHART.grid} />
                <XAxis dataKey="option" tick={CHART.xTick} axisLine={{ stroke: CHART.axis }} tickLine={false} />
                <YAxis allowDecimals={false} tick={CHART.tick} axisLine={false} tickLine={false} />
                <Tooltip {...CHART.tooltip} />
                <Bar dataKey="count" fill={CHART.ink} radius={[6, 6, 0, 0]} label={CHART.barLabel} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  )
}
