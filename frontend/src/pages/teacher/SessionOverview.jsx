// Session overview: join info (QR + code), question list, live controls.

import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import {
  CONTAINER,
  Button,
  Card,
  CardTitle,
  PageHeader,
  StatusBadge,
  Spinner,
  EmptyState,
  QuestionRow,
  Notice,
  Icon,
  buttonClass,
} from '../../components/TeacherUI'
import { fetchSession, fetchQuestions, endSession } from '../../services/api'
import { usePolling } from '../../services/usePolling'
import { useAuthError } from '../../services/useAuthError'

export default function SessionOverview() {
  const { sessionId } = useParams()
  const handleAuthError = useAuthError()
  const [actionError, setActionError] = useState(null)
  // Stable fetchers so usePolling keeps its intervals (an inline arrow
  // would restart the poll, and refetch, on every render).
  const fetchCurrentSession = useCallback(() => fetchSession(sessionId), [sessionId])
  const fetchSessionQuestions = useCallback(() => fetchQuestions(sessionId), [sessionId])
  const { data: session, error: sessionError } = usePolling(fetchCurrentSession, 5000)
  // Poll questions too so statuses stay current while a session is live.
  const { data: questions, error: questionsError } = usePolling(fetchSessionQuestions, 5000)

  const handleEndSession = async () => {
    setActionError(null)
    try {
      await endSession(sessionId)
    } catch (err) {
      if (!handleAuthError(err)) setActionError(err.message)
    }
  }

  if ((sessionError && handleAuthError(sessionError)) || (questionsError && !sessionError && handleAuthError(questionsError))) {
    return null
  }
  if (sessionError || questionsError) {
    return (
      <div className={CONTAINER}>
        <EmptyState
          title="Session unavailable"
          description="Could not reach the ClassPulse backend. Check that it is running, then refresh this page."
        />
      </div>
    )
  }
  if (!session) return <Spinner />

  // Build the join URL from the browser location so phones on the same
  // Wi-Fi can open it (works on any port or host the app is served from).
  const joinUrl = `${window.location.origin}/join?code=${session.joinCode}`

  return (
    <div className="pb-24">
      <PageHeader
        title={session.title}
        subtitle={
          <>
            {session.course ?? 'Classroom session'} · Join code{' '}
            <span className="font-cap-mono font-medium text-cap-ink">{session.joinCode}</span>
          </>
        }
        actions={
          <>
            <Link to={`/sessions/${sessionId}/live`} className={buttonClass('primary')}>
              Open live classroom <Icon name="arrowRight" />
            </Link>
            <Link to={`/sessions/${sessionId}/questions/new`} className={buttonClass('secondary')}>
              + New question
            </Link>
          </>
        }
      />

      <div className={CONTAINER}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card className="flex flex-col">
            <CardTitle icon="qr" tone="butter">
              Student join
            </CardTitle>
            <div className="mt-6 flex flex-1 flex-col items-center justify-center text-center">
              <div className="rounded-xl bg-cap-paper p-3.5 shadow-cap-frame">
                <QRCodeSVG value={joinUrl} size={164} fgColor="#1a1a1d" title={`QR code to join session ${session.joinCode}`} />
              </div>
              <p className="mt-5 text-xs text-cap-graphite">Students scan or enter code</p>
              <p className="mt-1 font-cap-mono text-[26px] font-medium tracking-[0.18em] text-cap-ink lg:text-[30px]">{session.joinCode}</p>
            </div>
          </Card>

          <Card className="md:col-span-2">
            <CardTitle icon="list" tone="blue">
              Questions
            </CardTitle>
            {!questions && <Spinner />}
            {questions && questions.length === 0 && (
              <EmptyState bare title="No questions yet" description="Create your first question — by voice or by typing.">
                <Link to={`/sessions/${sessionId}/questions/new`} className={buttonClass('primary')}>
                  Create question <Icon name="arrowRight" />
                </Link>
              </EmptyState>
            )}
            <div className="mt-5 space-y-2">
              {questions?.map((q, i) => (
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
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <Link to={`/sessions/${sessionId}/analytics`} className={buttonClass('secondary')}>
            <Icon name="chart" /> View analytics
          </Link>
          <Button variant="secondary" onClick={handleEndSession} disabled={session.status !== 'active'}>
            <Icon name="stop" className="h-3.5 w-3.5" /> {session.status === 'active' ? 'End session' : 'Session ended'}
          </Button>
          {actionError && (
            <Notice kind="warm" role="alert" className="w-full">
              {actionError}
            </Notice>
          )}
        </div>
      </div>
    </div>
  )
}
