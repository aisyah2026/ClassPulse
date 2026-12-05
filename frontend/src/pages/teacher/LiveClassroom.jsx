// Live classroom: current question, live response counter, launch/end controls.
// Polls every 2 seconds (mock-backed in Part 1; Java backend in Part 4+).

import { Link, useParams } from 'react-router-dom'
import { Button, Card, PageHeader, StatusBadge, Spinner, StatCard } from '../../components/ui'
import { fetchQuestions, fetchAnalytics } from '../../services/api'
import { usePolling } from '../../services/usePolling'

export default function LiveClassroom() {
  const { sessionId } = useParams()
  const { data: questions } = usePolling(() => fetchQuestions(sessionId), 2000)
  const { data: stats } = usePolling(() => fetchAnalytics(sessionId), 2000)

  if (!questions || !stats) return <Spinner />
  const active = questions.find((q) => q.status === 'active')

  return (
    <>
      <PageHeader
        title="Live classroom"
        subtitle="Question state and participation refresh automatically every 2 seconds"
        actions={<Link to={`/sessions/${sessionId}/questions/new`}><Button variant="secondary">+ New question</Button></Link>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Participants joined" value={stats.participantsJoined} />
        <StatCard label="Responses submitted" value={stats.responsesSubmitted} />
        <StatCard label="Participation" value={`${stats.participationRate}%`} sub="of joined participants" />
      </div>

      <Card className="mt-4">
        <h3 className="font-semibold">Current question</h3>
        {active ? (
          <div className="mt-3">
            <div className="flex items-center gap-2">
              <StatusBadge status="launched" />
              <span className="text-xs text-slate-500">{active.type === 'mcq' ? 'Multiple choice' : 'Short answer'}</span>
            </div>
            <p className="mt-2 text-lg font-medium text-slate-800">{active.text}</p>
            {active.options && (
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {active.options.map((o, i) => (
                  <li key={i} className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
                    {'ABCD'[i]}. {o}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 flex gap-2">
              <Button variant="danger">End question</Button>
              <span className="text-xs text-slate-500 self-center">
                Answer key stays private until the question ends.
              </span>
            </div>
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-500">
            No question is currently launched. Create and launch a question from the question editor, or relaunch from the list in{' '}
            <Link to={`/sessions/${sessionId}`} className="text-brand-600 hover:underline">session overview</Link>.
          </p>
        )}
      </Card>

      <Card className="mt-4">
        <h3 className="font-semibold">Question queue</h3>
        <div className="mt-3 space-y-2">
          {questions.map((q, i) => (
            <div key={q.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-2.5">
              <span className="truncate text-sm text-slate-700">{i + 1}. {q.text}</span>
              <div className="flex shrink-0 items-center gap-2">
                <span className="text-xs text-slate-500">{q.responses} responses</span>
                <StatusBadge status={q.status} />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}
