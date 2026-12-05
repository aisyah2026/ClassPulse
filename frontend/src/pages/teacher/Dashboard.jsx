import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CONTAINER,
  AnnouncementStrip,
  LiveDot,
  SectionHeading,
  SessionCard,
  Spinner,
  EmptyState,
  Icon,
  buttonClass,
} from '../../components/TeacherUI'
import { fetchSessions } from '../../services/api'
import { useAuth } from '../../services/AuthContext'
import { useAuthError } from '../../services/useAuthError'
import { useNavigate } from 'react-router-dom'

export default function Dashboard() {
  const { teacher } = useAuth()
  const navigate = useNavigate()
  const handleAuthError = useAuthError()
  const [sessions, setSessions] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchSessions()
      .then(setSessions)
      .catch((e) => {
        if (!handleAuthError(e)) setError(e.message)
      })
  }, [handleAuthError])

  const active = sessions?.filter((s) => s.status === 'active') ?? []

  return (
    <div className="pb-24">
      {active.length > 0 && (
        <AnnouncementStrip>
          <span className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <LiveDot />
            <span>
              Live session in progress: {active[0].title} (join code{' '}
              <span className="font-cap-mono font-medium">{active[0].joinCode}</span>)
            </span>
            <Link
              to={`/sessions/${active[0].id}/live`}
              className="rounded-[4px] font-semibold underline underline-offset-4 hover:text-cap-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cap-amber"
            >
              Open live classroom →
            </Link>
          </span>
        </AnnouncementStrip>
      )}

      <section className="cap-glow-strong">
        <div className={`${CONTAINER} flex flex-col items-center pb-14 pt-16 text-center md:pb-[88px] md:pt-24`}>
          <h1 className="font-cap-display text-[44px] font-bold leading-[1.05] tracking-[-1.3px] text-cap-ink md:text-[64px] md:tracking-[-1.92px]">
            Welcome,
            <br />
            {teacher?.fullName ?? 'Teacher'}
          </h1>
          <p className="mt-4 text-base leading-[1.56] text-cap-graphite md:text-lg">Your classroom participation overview</p>
          <Link to="/sessions/new" className={`mt-8 ${buttonClass('primary')}`}>
            + Create new session <Icon name="arrowRight" />
          </Link>
        </div>
      </section>

      <div className={CONTAINER}>
        <SectionHeading>Previous sessions</SectionHeading>
        <div className="mt-6">
          {error && <EmptyState title="Could not load sessions" description={error} />}
          {!error && !sessions && <Spinner />}
          {!error && sessions && sessions.length === 0 && (
            <EmptyState title="No sessions yet" description="Create your first classroom session to start collecting student responses.">
              <Link to="/sessions/new" className={buttonClass('primary')}>
                Create session <Icon name="arrowRight" />
              </Link>
            </EmptyState>
          )}
          {!error && sessions && sessions.length > 0 && (
            <div className="grid grid-cols-1 gap-3">
              {sessions.map((s) => (
                <SessionCard
                  key={s.id}
                  to={`/history/${s.id}`}
                  title={s.title}
                  status={s.status}
                  meta={
                    <>
                      {s.course} · {new Date(s.createdAt).toLocaleString()} · Join code{' '}
                      <span className="font-cap-mono font-medium text-cap-ink">{s.joinCode}</span>
                    </>
                  }
                  stats={[
                    { label: 'participants', value: s.participantCount },
                    { label: 'questions', value: s.questionCount },
                    { label: 'responses', value: s.responseCount },
                  ]}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
