// Session overview: join info (QR + code), question list, live controls.

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { Button, Card, PageHeader, StatusBadge, Spinner, EmptyState } from '../../components/ui'
import { fetchSession, fetchQuestions } from '../../services/api'
import { usePolling } from '../../services/usePolling'

export default function SessionOverview() {
  const { sessionId } = useParams()
  const { data: session } = usePolling(() => fetchSession(sessionId), 5000)
  const [questions, setQuestions] = useState(null)

  useEffect(() => {
    fetchQuestions(sessionId).then(setQuestions)
  }, [sessionId])

  if (!session) return <Spinner />

  // Build the join URL from the browser hostname so phones on the same
  // Wi-Fi can open it (not hardcoded to localhost).
  const joinUrl = `${window.location.protocol}//${window.location.hostname}:5173/join?code=${session.joinCode}`

  return (
    <>
      <PageHeader
        title={session.title}
        subtitle={`${session.course ?? 'Classroom session'} · Join code ${session.joinCode}`}
        actions={
          <>
            <Link to={`/sessions/${sessionId}/live`}><Button>Open live classroom</Button></Link>
            <Link to={`/sessions/${sessionId}/questions/new`}><Button variant="secondary">+ New question</Button></Link>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="flex flex-col items-center gap-3 text-center">
          <h3 className="self-start font-semibold">Student join</h3>
          <QRCodeSVG value={joinUrl} size={140} />
          <div>
            <p className="text-xs text-slate-500">Students scan or enter code</p>
            <p className="font-mono text-2xl font-bold tracking-widest text-brand-600">{session.joinCode}</p>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <h3 className="font-semibold">Questions</h3>
          {!questions && <Spinner />}
          {questions && questions.length === 0 && (
            <EmptyState title="No questions yet" description="Create your first question — by voice or by typing.">
              <Link to={`/sessions/${sessionId}/questions/new`} className="mt-3"><Button>Create question</Button></Link>
            </EmptyState>
          )}
          <div className="mt-3 space-y-2">
            {questions?.map((q, i) => (
              <div key={q.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{i + 1}. {q.text}</p>
                  <p className="text-xs text-slate-500">
                    {q.type === 'mcq' ? 'Multiple choice' : 'Short answer'} · {q.responses} responses
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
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
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link to={`/sessions/${sessionId}/analytics`}><Button variant="secondary">View analytics</Button></Link>
        <Button variant="danger">{session.status === 'active' ? 'End session' : 'Session ended'}</Button>
      </div>
    </>
  )
}
