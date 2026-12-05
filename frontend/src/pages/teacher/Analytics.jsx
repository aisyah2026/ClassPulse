// Analytics: participation stats, answer + confidence distributions (Recharts),
// anonymised short-answer responses.

import { useParams, Link } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts'
import { Card, PageHeader, StatCard, Spinner } from '../../components/ui'
import { fetchAnalytics } from '../../services/api'
import { usePolling } from '../../services/usePolling'

const CONFIDENCE_COLORS = ['#4f46e5', '#818cf8', '#f59e0b', '#94a3b8']

export default function Analytics() {
  const { sessionId } = useParams()
  const { data } = usePolling(() => fetchAnalytics(sessionId), 2000)

  if (!data) return <Spinner />

  return (
    <>
      <PageHeader
        title="Classroom analytics"
        subtitle="Live participation and response distributions"
        actions={<Link to={`/sessions/${sessionId}/live`} className="text-sm font-medium text-brand-600 hover:underline self-center">Back to live classroom</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Participants joined" value={data.participantsJoined} />
        <StatCard label="Responses submitted" value={data.responsesSubmitted} />
        <StatCard label="Participation rate" value={`${data.participationRate}%`} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="font-semibold">Answer distribution (MCQ)</h3>
          <p className="text-xs text-slate-500">Selected options across all responses for the active question</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.answerDistribution}>
                <XAxis dataKey="option" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h3 className="font-semibold">Confidence distribution</h3>
          <p className="text-xs text-slate-500">How confident students felt when answering</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.confidenceDistribution} dataKey="count" nameKey="level" outerRadius={90} label>
                  {data.confidenceDistribution.map((entry, i) => (
                    <Cell key={entry.level} fill={CONFIDENCE_COLORS[i % CONFIDENCE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <h3 className="font-semibold">Anonymised short-answer responses</h3>
        <p className="text-xs text-slate-500">Only response content is shown — no student identities exist in ClassPulse.</p>
        <div className="mt-3 space-y-2">
          {data.shortAnswers.map((a) => (
            <div key={a.id} className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-slate-200 px-4 py-3">
              <p className="text-sm text-slate-700">{a.answer}</p>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>participant {a.id}</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-500">{a.confidence}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}
