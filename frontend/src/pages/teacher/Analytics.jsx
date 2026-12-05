// Analytics: participation stats, answer + confidence distributions (Recharts),
// anonymised short-answer responses.

import { useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from 'recharts'
import {
  CONTAINER,
  Card,
  CardTitle,
  PageHeader,
  MetricCard,
  Spinner,
  EmptyState,
  SectionHeading,
  QuoteCard,
  TextLink,
  CHART,
} from '../../components/TeacherUI'
import { fetchAnalytics } from '../../services/api'
import { usePolling } from '../../services/usePolling'
import { useAuthError } from '../../services/useAuthError'

const CONFIDENCE_COLORS = ['#1a1a1d', '#a7a2a1', '#945424', '#fde68a']

export default function Analytics() {
  const { sessionId } = useParams()
  const handleAuthError = useAuthError()
  // Stable fetcher so usePolling keeps its 2-second interval.
  const fetchSessionAnalytics = useCallback(() => fetchAnalytics(sessionId), [sessionId])
  const { data, error } = usePolling(fetchSessionAnalytics, 2000)

  // 401/403 -> re-login; other failures surface as "backend down".
  if (error && handleAuthError(error)) return null
  if (error) {
    return (
      <div className={CONTAINER}>
        <EmptyState
          title="Analytics unavailable"
          description="Could not reach the ClassPulse backend. Check that it is running, then refresh this page."
        />
      </div>
    )
  }
  if (!data) return <Spinner />

  const hasResponses = data.responsesSubmitted > 0

  return (
    <div className="pb-24">
      <PageHeader
        title="Classroom analytics"
        subtitle={
          data.focusQuestionText
            ? `Distributions for the current question: “${data.focusQuestionText}”`
            : 'Live participation and response distributions'
        }
        actions={<TextLink to={`/sessions/${sessionId}/live`}>Back to live classroom</TextLink>}
      />

      <div className={CONTAINER}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MetricCard icon="people" tone="blue" label="Participants joined" value={data.participantsJoined} />
          <MetricCard icon="inbox" tone="lilac" label="Responses submitted" value={data.responsesSubmitted} />
          <MetricCard
            icon="pulse"
            tone="butter"
            label="Participation rate"
            value={`${data.participationRate}%`}
            sub={`${data.responders ?? 0} of ${data.participantsJoined} participants responded`}
          />
        </div>

        {!hasResponses ? (
          <div className="mt-6">
            <EmptyState
              title="No responses yet"
              description={
                data.participantsJoined === 0
                  ? 'No students have joined this session yet. Share the join code or QR code to get started.'
                  : 'Students have joined but no one has submitted a response yet. Launch a question to collect answers.'
              }
            />
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
              {data.focusQuestionType === 'short' ? (
                <Card>
                  <CardTitle icon="shortText" tone="lilac" sub="Current question is short-answer — option chart does not apply">
                    Anonymised short-answer responses
                  </CardTitle>
                  <div className="mt-5 space-y-3">
                    {data.shortAnswers.length === 0 && (
                      <p className="text-[15px] text-cap-graphite">No responses yet for this question.</p>
                    )}
                    {data.shortAnswers.map((a) => (
                      <div key={a.label} className="rounded-[8px] border border-cap-stone bg-cap-paper px-4 py-3">
                        <p className="text-[15px] leading-[1.6] text-cap-ink">{a.answer}</p>
                        <p className="mt-1.5 text-[13px] text-cap-graphite">{a.label} · {a.confidence}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              ) : (
                <Card>
                  <CardTitle icon="chart" tone="blue" sub="Selected options across all responses for the current question">
                    Answer distribution (MCQ)
                  </CardTitle>
                  <div className="mt-6 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.answerDistribution} margin={{ top: 24, right: 8, left: -12, bottom: 0 }}>
                        <CartesianGrid vertical={false} stroke={CHART.grid} />
                        <XAxis dataKey="option" tick={CHART.xTick} axisLine={{ stroke: CHART.axis }} tickLine={false} />
                        <YAxis allowDecimals={false} tick={CHART.tick} axisLine={false} tickLine={false} />
                        <Tooltip {...CHART.tooltip} />
                        <Bar dataKey="count" fill={CHART.ink} radius={[6, 6, 0, 0]} label={CHART.barLabel} maxBarSize={56} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              )}

          <Card>
            <CardTitle icon="pulse" tone="butter" sub="How confident students felt when answering">
              Confidence distribution
            </CardTitle>
            <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
              <div className="h-60 w-full sm:w-1/2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.confidenceDistribution}
                      dataKey="count"
                      nameKey="level"
                      outerRadius={88}
                      stroke="#ffffff"
                      strokeWidth={2}
                      label={{ fill: CHART.ink, fontSize: 12, fontWeight: 600 }}
                      labelLine={{ stroke: CHART.axis }}
                    >
                      {data.confidenceDistribution.map((entry, i) => (
                        <Cell key={entry.level} fill={CONFIDENCE_COLORS[i % CONFIDENCE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip {...CHART.tooltip} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="w-full space-y-2.5 sm:w-1/2">
                {data.confidenceDistribution.map((entry, i) => (
                  <li key={entry.level} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2.5 text-cap-charcoal">
                      <span
                        className="h-3 w-3 shrink-0 rounded-[4px] border border-black/5"
                        style={{ background: CONFIDENCE_COLORS[i % CONFIDENCE_COLORS.length] }}
                        aria-hidden="true"
                      />
                      {entry.level}
                    </span>
                    <span className="font-semibold text-cap-ink">
                      {entry.count} <span className="font-normal text-cap-graphite">({entry.percent}%)</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
            </div>

            {data.shortAnswers.length > 0 && data.focusQuestionType !== 'short' && (
              <div className="mt-14">
                <SectionHeading sub="Only response content is shown — no student identities exist in ClassPulse.">
                  Anonymised short-answer responses
                </SectionHeading>
                <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {data.shortAnswers.map((a) => (
                    <QuoteCard key={a.label} answer={a.answer} label={a.label} confidence={a.confidence} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
