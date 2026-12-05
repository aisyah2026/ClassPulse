// Live classroom: current question, live response counter, launch/end controls.
// Polls every 2 seconds (mock-backed in Part 1; Java backend in Part 4+).

import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  CONTAINER,
  Button,
  Card,
  CardTitle,
  PageHeader,
  StatusBadge,
  Spinner,
  EmptyState,
  MetricCard,
  QuestionRow,
  Notice,
  LiveDot,
  TextLink,
  Icon,
  buttonClass,
} from '../../components/TeacherUI'
import { fetchQuestions, fetchAnalytics, endQuestion } from '../../services/api'
import { usePolling } from '../../services/usePolling'
import { useAuthError } from '../../services/useAuthError'

export default function LiveClassroom() {
  const { sessionId } = useParams()
  const handleAuthError = useAuthError()
  const [actionError, setActionError] = useState(null)
  // Stable fetchers so each usePolling keeps its 2-second interval.
  const fetchSessionQuestions = useCallback(() => fetchQuestions(sessionId), [sessionId])
  const fetchSessionStats = useCallback(() => fetchAnalytics(sessionId), [sessionId])
  const { data: questions, error: questionsError } = usePolling(fetchSessionQuestions, 2000)
  const { data: stats, error: statsError } = usePolling(fetchSessionStats, 2000)

  const handleEndQuestion = async (questionId) => {
    setActionError(null)
    try {
      await endQuestion(questionId)
    } catch (err) {
      if (!handleAuthError(err)) setActionError(err.message)
    }
  }

  // 401/403 -> re-login; other failures surface as "backend down".
  if ((questionsError && handleAuthError(questionsError)) || (statsError && !questionsError && handleAuthError(statsError))) {
    return null
  }
  if (questionsError || statsError) {
    return (
      <div className={CONTAINER}>
        <EmptyState
          title="Live updates unavailable"
          description="Could not reach the ClassPulse backend. Check that it is running, then refresh this page."
        />
      </div>
    )
  }
  if (!questions || !stats) return <Spinner />
  const active = questions.find((q) => q.status === 'active')

  return (
    <div className="pb-24">
      <PageHeader
        title="Live classroom"
        titleAfter={<LiveDot pulse className="h-2.5 w-2.5" />}
        subtitle="Question state and participation refresh automatically every 2 seconds"
        actions={
          <Link to={`/sessions/${sessionId}/questions/new`} className={buttonClass('secondary')}>
            + New question
          </Link>
        }
      />

      <div className={CONTAINER}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MetricCard icon="people" tone="blue" label="Participants joined" value={stats.participantsJoined} />
          <MetricCard icon="inbox" tone="lilac" label="Responses submitted" value={stats.responsesSubmitted} />
          <MetricCard icon="pulse" tone="butter" label="Participation" value={`${stats.participationRate}%`} sub="of joined participants" />
        </div>

        <Card className="mt-4">
          <CardTitle icon="pulse" tone="butter">
            Current question
          </CardTitle>
          {active ? (
            <div className="cap-glow-soft mt-5 rounded-xl border border-cap-honey p-5 md:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status="launched" />
                <span className="text-[13px] text-cap-graphite">{active.type === 'mcq' ? 'Multiple choice' : 'Short answer'}</span>
              </div>
              <p className="mt-3 font-cap-display text-[22px] font-bold leading-[1.25] tracking-[-0.5px] text-cap-ink md:text-[28px] md:tracking-[-0.7px]">
                {active.text}
              </p>
              {active.options && (
                <ul className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {active.options.map((o, i) => (
                    <li key={i} className="rounded-[8px] border border-cap-stone bg-cap-paper px-3 py-2.5 text-sm text-cap-ink">
                      <span className="font-semibold">{'ABCD'[i]}.</span> <span className="font-cap-mono">{o}</span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button variant="secondary" onClick={() => handleEndQuestion(active.id)}>
                  <Icon name="stop" className="h-3.5 w-3.5" /> End question
                </Button>
                <span className="text-[13px] text-cap-graphite">Answer key stays private until the question ends.</span>
              </div>
              {actionError && (
                <Notice kind="warm" role="alert" className="mt-3">
                  {actionError}
                </Notice>
              )}
            </div>
          ) : (
            <p className="mt-4 text-[15px] leading-[1.6] text-cap-graphite">
              No question is currently launched. Create and launch a question from the question editor, or relaunch from the list in{' '}
              <TextLink to={`/sessions/${sessionId}`}>session overview</TextLink>.
            </p>
          )}
        </Card>

        <Card className="mt-4">
          <CardTitle icon="list" tone="blue">
            Question queue
          </CardTitle>
          <div className="mt-5 space-y-2">
            {questions.map((q, i) => (
              <QuestionRow
                key={q.id}
                index={i}
                question={q}
                meta={q.type === 'mcq' ? 'Multiple choice' : 'Short answer'}
                right={
                  <>
                    <span className="text-[13px] text-cap-graphite">{q.responses} responses</span>
                    <StatusBadge status={q.status} />
                  </>
                }
              />
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
