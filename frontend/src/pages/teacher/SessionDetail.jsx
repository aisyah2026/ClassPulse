// Previous session detail: saved record of a past session with per-question
// results and stored analytics.

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  CONTAINER,
  Card,
  CardTitle,
  PageHeader,
  StatusBadge,
  Spinner,
  MetricCard,
  QuestionRow,
  Icon,
  buttonClass,
  CHART,
} from '../../components/TeacherUI'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { fetchSession, fetchQuestions, fetchAnalytics } from '../../services/api'

export default function SessionDetail() {
  const { sessionId } = useParams()
  const [session, setSession] = useState(null)
  const [questions, setQuestions] = useState(null)
  const [analytics, setAnalytics] = useState(null)

  useEffect(() => {
    fetchSession(sessionId).then(setSession)
    fetchQuestions(sessionId).then(setQuestions)
    fetchAnalytics(sessionId).then(setAnalytics)
  }, [sessionId])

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
          <CardTitle icon="chart" tone="butter">
            Saved answer distribution
          </CardTitle>
          <div className="mt-6 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.answerDistribution} margin={{ top: 24, right: 8, left: -12, bottom: 0 }}>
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
