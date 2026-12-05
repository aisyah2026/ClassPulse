// AI insights: summary, misconceptions, recommendations, follow-up question.
// Advisory only — teacher reviews before using anything.

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CONTAINER, Button, Card, CardTitle, PageHeader, Spinner, Notice, Textarea, buttonClass } from '../../components/TeacherUI'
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
    <div className="pb-24">
      <PageHeader
        title="AI insights"
        subtitle="Generated after a question ends — advisory material for you to review"
        actions={
          <Link to={`/sessions/${sessionId}`} className={buttonClass('secondary')}>
            Back to session
          </Link>
        }
      />

      <div className={CONTAINER}>
        {insights.isMock && (
          <Notice kind="warm">
            <strong className="font-semibold">Mock analysis (offline mode).</strong> This placeholder output will be replaced by the Java backend's
            AI service in Part 6. Always review AI output before using it.
          </Notice>
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card>
            <CardTitle icon="sparkle" tone="lilac">
              AI summary
            </CardTitle>
            <p className="mt-4 text-[15px] leading-[1.7] text-cap-graphite">{insights.summary}</p>
          </Card>

          <Card>
            <CardTitle icon="warning" tone="butter">
              Potential misconceptions
            </CardTitle>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] leading-[1.6] text-cap-graphite marker:text-cap-ink">
              {insights.misconceptions.map((m, i) => <li key={i}>{m}</li>)}
            </ul>
          </Card>

          <Card>
            <CardTitle icon="bulb" tone="blue">
              Teaching recommendations
            </CardTitle>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] leading-[1.6] text-cap-graphite marker:text-cap-ink">
              {insights.recommendations.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </Card>

          <Card>
            <CardTitle icon="question" tone="lilac" sub="Editable — review and adjust before adding it to your session.">
              Suggested follow-up question
            </CardTitle>
            <div className="mt-4">
              <Textarea rows={3} aria-label="Suggested follow-up question" value={followUp} onChange={(e) => setFollowUp(e.target.value)} />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button>Add as new question</Button>
              <Button variant="secondary">Copy text</Button>
            </div>
          </Card>
        </div>

        <Notice kind="info" className="mt-6">
          AI analysis is advisory and is not a definitive grading of student understanding. MCQ results are marked
          deterministically; short-answer matching is preliminary.
        </Notice>
      </div>
    </div>
  )
}
