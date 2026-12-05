import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, PageHeader, StatusBadge, Spinner, EmptyState } from '../../components/ui'
import { fetchSessions } from '../../services/api'
import { useAuth } from '../../services/AuthContext'

export default function Dashboard() {
  const { teacher } = useAuth()
  const [sessions, setSessions] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchSessions().then(setSessions).catch((e) => setError(e.message))
  }, [])

  const active = sessions?.filter((s) => s.status === 'active') ?? []

  return (
    <>
      <PageHeader
        title={`Welcome, ${teacher?.fullName ?? 'Teacher'}`}
        subtitle="Your classroom participation overview"
        actions={<Link to="/sessions/new"><Button>+ Create new session</Button></Link>}
      />

      {active.length > 0 && (
        <Card className="mb-6 border-emerald-200 bg-emerald-50">
          <p className="text-sm font-semibold text-emerald-800">
            Live session in progress: {active[0].title} (join code {active[0].joinCode})
          </p>
          <Link to={`/sessions/${active[0].id}/live`} className="mt-2 inline-block text-sm font-medium text-emerald-700 hover:underline">
            Open live classroom →
          </Link>
        </Card>
      )}

      <h2 className="mb-3 text-lg font-semibold">Previous sessions</h2>
      {error && <EmptyState title="Could not load sessions" description={error} />}
      {!error && !sessions && <Spinner />}
      {!error && sessions && sessions.length === 0 && (
        <EmptyState title="No sessions yet" description="Create your first classroom session to start collecting student responses.">
          <Link to="/sessions/new" className="mt-3"><Button>Create session</Button></Link>
        </EmptyState>
      )}
      {!error && sessions && sessions.length > 0 && (
        <div className="grid gap-3">
          {sessions.map((s) => (
            <Link key={s.id} to={`/history/${s.id}`} className="block">
              <Card className="transition-shadow hover:shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-slate-800">{s.title}</h3>
                      <StatusBadge status={s.status} />
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      {s.course} · {new Date(s.createdAt).toLocaleString()} · Join code <span className="font-mono font-semibold">{s.joinCode}</span>
                    </p>
                  </div>
                  <div className="flex gap-6 text-center text-sm">
                    <div>
                      <div className="text-lg font-bold text-brand-600">{s.participantCount}</div>
                      <div className="text-xs text-slate-500">participants</div>
                    </div>
                    <div>
                      <div className="text-lg font-bold text-brand-600">{s.questionCount}</div>
                      <div className="text-xs text-slate-500">questions</div>
                    </div>
                    <div>
                      <div className="text-lg font-bold text-brand-600">{s.responseCount}</div>
                      <div className="text-xs text-slate-500">responses</div>
                    </div>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
