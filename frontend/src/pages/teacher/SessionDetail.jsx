// Previous session detail: saved record of a past session with per-question
// results and stored analytics.

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button, Card, PageHeader, StatusBadge, Spinner, StatCard } from '../../components/ui'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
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
    <>
      <PageHeader
        title={session.title}
        subtitle={`${session.course ?? ''} · ${new Date(session.createdAt).toLocaleString()} · Join code ${session.joinCode}`}
        actions={<Link to="/dashboard"><Button variant="secondary">Back to dashboard</Button></Link>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Participants joined" value={session.participantCount} />
        <StatCard label="Responses submitted" value={session.responseCount} />
        <StatCard label="Status" value={<StatusBadge status={session.status} />} />
      </div>

      <Card className="mt-4">
        <h3 className="font-semibold">Questions and results</h3>
        <div className="mt-3 space-y-2">
          {questions.map((q, i) => (
            <div key={q.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-800">{i + 1}. {q.text}</p>
                <p className="text-xs text-slate-500">
                  {q.type === 'mcq' ? 'Multiple choice' : 'Short answer'} · {q.responses} responses
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={q.status} />
                {q.status === 'ended' && (
                  <Link to={`/sessions/${sessionId}/questions/${q.id}/ai`}>
                    <Button variant="secondary" className="!px-3 !py-1.5 text-xs">AI insights</Button>
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="mt-4">
        <h3 className="font-semibold">Saved answer distribution</h3>
        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.answerDistribution}>
              <XAxis dataKey="option" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </>
  )
}
