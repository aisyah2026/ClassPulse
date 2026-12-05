// Post-submission confirmation / waiting screen.

import { useParams, Link } from 'react-router-dom'
import { StudentShell, Panel, cosmicButtonClass, Motto } from '../../components/StudentShell'

export default function StudentDone() {
  const { sessionId } = useParams()
  return (
    <StudentShell sessionId={sessionId} center>
      <Panel tone="green" className="text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white/15">
          <span className="text-4xl">🎉</span>
        </div>
        <h1 className="cosmic-display mt-6 text-[40px] text-white">Response received</h1>
        <p className="mx-auto mt-4 max-w-[300px] text-base leading-[1.5] text-white/85">
          Your answer and confidence level were submitted anonymously for session{' '}
          <span className="rounded-md bg-black/20 px-1.5 py-0.5 font-mono font-bold text-white">{sessionId}</span>.
        </p>
        <Link to={`/student/${sessionId}`} className={`mt-8 ${cosmicButtonClass('secondary')}`}>
          Back to waiting screen
        </Link>
      </Panel>
      <Motto className="mt-8" />
    </StudentShell>
  )
}
