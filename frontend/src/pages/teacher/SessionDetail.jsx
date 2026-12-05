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
  const [selectedQuestionId, setSelectedQuestionId] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    // Promise.all-ish with individual catches: a 401 (token expired after a
    // backend restart or page refresh) redirects to login; other failures
    // surface a message instead of an infinite spinner.
    Promise.all([
      fetchSession(sessionId),
      fetchQuestions(sessionId),
      fetchAnalytics(sessionId),
    ])
      .then(async ([s, q, a]) => {
        if (cancelled) return
        setSession(s)
        setQuestions(q)
        setAnalytics(a)
        // Historical per-question distribution: default to the most recent ended question.
        const ended = [...q].reverse().find((x) => x.status === 'ended')
        if (ended) {
          try {
            const qa = await fetchQuestionAnalytics(ended.id)
            if (!cancelled) setQuestionAnalytics(qa)
          } catch { /* keep fallback */ }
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
              <div key={q.id} className={selectedQuestionId === q.id ? 'rounded-xl ring-2 ring-cap-amber' : ''}>
                <button
                  type="button"
                  onClick={() => { setSelectedQuestionId(q.id); fetchQuestionAnalytics(q.id).then(setQuestionAnalytics).catch(() => {}) }}
                  className="block w-full text-left"
                  aria-pressed={selectedQuestionId === q.id}
                >
                  <QuestionRow
                    index={i}
                    question={q}
                    right={
                      <>
                        <span className="text-[13px] text-cap-graphite">{q.responses} responses</span>
                        <StatusBadge status={q.status} />
                      </>
                    }
                  />
                </button>
              </div>
            ))}
            {questions.length === 0 && (
              <p className="text-[15px] text-cap-graphite">No questions were created in this session.</p>
            )}
          </div>
          <p className="mt-3 text-[13px] text-cap-graphite">Select a question to view its saved analytics below.</p>
        </Card>

        {questionAnalytics ? (
          <>
            <Card className="mt-4 max-w-[760px]">
              <CardTitle
                icon="chart"
                tone="butter"
                sub={`${questionAnalytics.questionText} · ${questionAnalytics.responsesSubmitted} responses`}
              >
                Saved answer distribution
              </CardTitle>
              {questionAnalytics.questionType === 'mcq' ? (
                <div className="mt-6 h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={questionAnalytics.answerDistribution} margin={{ top: 24, right: 8, left: -12, bottom: 0 }}>
                      <CartesianGrid vertical={false} stroke={CHART.grid} />
                      <XAxis dataKey="option" tick={CHART.xTick} axisLine={{ stroke: CHART.axis }} tickLine={false} />
                      <YAxis allowDecimals={false} tick={CHART.tick} axisLine={false} tickLine={false} />
                      <Tooltip {...CHART.tooltip} />
                      <Bar dataKey="count" fill={CHART.ink} radius={[6, 6, 0, 0]} label={CHART.barLabel} maxBarSize={56} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="mt-4 text-[15px] text-cap-graphite">
                  Short-answer question — see the anonymised responses below.
                </p>
              )}
            </Card>

            <Card className="mt-4">
              <CardTitle icon="pulse" tone="blue" sub="How confident students felt when answering this question">
                Saved confidence distribution
              </CardTitle>
              <ul className="mt-5 space-y-2.5">
                {questionAnalytics.confidenceDistribution.map((entry) => (
                  <li key={entry.level} className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-cap-charcoal">{entry.level}</span>
                    <span className="font-semibold text-cap-ink">
                      {entry.count} <span className="font-normal text-cap-graphite">({entry.percent}%)</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>

            {questionAnalytics.shortAnswers.length > 0 && (
              <Card className="mt-4">
                <CardTitle icon="shortText" tone="lilac" sub="Only response content is shown — no student identities exist in ClassPulse.">
                  Anonymised short-answer responses
                </CardTitle>
                <div className="mt-5 space-y-3">
                  {questionAnalytics.shortAnswers.map((a) => (
                    <div key={a.label} className="rounded-[8px] border border-cap-stone bg-cap-paper px-4 py-3">
                      <p className="text-[15px] leading-[1.6] text-cap-ink">{a.answer}</p>
                      <p className="mt-1.5 text-[13px] text-cap-graphite">
                        {a.label} · {a.confidence}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </>
        ) : (
          <Card className="mt-4">
            <EmptyState bare title="No ended questions yet" description="Analytics appear here once a question has been ended." />
          </Card>
        )}
      </div>
    </div>
  )
}
