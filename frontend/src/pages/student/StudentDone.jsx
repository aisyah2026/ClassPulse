// Post-submission confirmation / waiting screen.

import { useParams, Link } from 'react-router-dom'
import { StudentShell, FeatureCard, pillButtonClass, Motto } from '../../components/StudentShell'

export default function StudentDone() {
  const { sessionId } = useParams()
  return (
    <StudentShell sessionId={sessionId} center>
      <FeatureCard tone="cyan">
        <p className="text-5xl">🎉</p>
        <h1 className="mt-4 text-2xl font-bold leading-8 text-ink">Response received</h1>
        <p className="mx-auto mt-2 max-w-[300px] text-base leading-6 text-slate-veil">
          Your answer and confidence level were submitted anonymously for session{' '}
          <span className="rounded-[4px] bg-chalk px-1.5 py-0.5 font-mono font-semibold text-ink">{sessionId}</span>.
        </p>
        <Link to={`/student/${sessionId}`} className={`mt-6 ${pillButtonClass('outline')}`}>
          Back to waiting screen
        </Link>
      </FeatureCard>
      <Motto className="mt-8" />
    </StudentShell>
  )
}
