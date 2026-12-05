// AI insights: summary, misconceptions, recommendations, follow-up question.
// Advisory only — teacher reviews before using anything.

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button, Card, PageHeader, Spinner, Alert, Textarea } from '../../components/ui'
import { fetchAiInsights } from '../../services/api'

export default function AiInsights() {
  const { sessionId, questionId } = useParams()
  const [insights, setInsights] = useState(null)
  const [followUp, setFollowUp] = useState('')

  useEffect(() => {
    fetchAiInsights(questionId).then((res) => {
      setInsights(res)
      setFollowUp(res.followUpQuestion ?? '')
    })
  }, [questionId])

  if (!insights) return <Spinner />

  return (
    <>
      <PageHeader
        title="AI insights"
        subtitle="Generated after a question ends — advisory material for you to review"
        actions={<Link to={`/sessions/${sessionId}`}><Button variant="secondary">Back to session</Button></Link>}
      />

      {insights.isMock && (
        <Alert kind="warning" >
          <strong>Mock analysis (offline mode).</strong> This placeholder output will be replaced by the Java backend's
          AI service in Part 6. Always review AI output before using it.
        </Alert>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="font-semibold">AI summary</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{insights.summary}</p>
        </Card>

        <Card>
          <h3 className="font-semibold">Potential misconceptions</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
            {insights.misconceptions.map((m, i) => <li key={i}>{m}</li>)}
          </ul>
        </Card>

        <Card>
          <h3 className="font-semibold">Teaching recommendations</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
            {insights.recommendations.map((r, i) => <li key={i}>{r}</li>)}
          </ul>
        </Card>

        <Card>
          <h3 className="font-semibold">Suggested follow-up question</h3>
          <p className="mt-1 text-xs text-slate-500">Editable — review and adjust before adding it to your session.</p>
          <Textarea rows={2} className="mt-2" value={followUp} onChange={(e) => setFollowUp(e.target.value)} />
          <div className="mt-3 flex gap-2">
            <Button>Add as new question</Button>
            <Button variant="secondary">Copy text</Button>
          </div>
        </Card>
      </div>

      <Alert kind="info">
        AI analysis is advisory and is not a definitive grading of student understanding. MCQ results are marked
        deterministically; short-answer matching is preliminary.
      </Alert>
    </>
  )
}
