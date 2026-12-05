// Post-submission confirmation / waiting screen.

import { useParams, Link } from 'react-router-dom'
import { StudentPage, StudentHeader, SessionPill, CelebrationPanel, MarkerWord, pillClass } from '../../components/StudentDecor'

export default function StudentDone() {
  const { sessionId } = useParams()
  return (
    <StudentPage
      header={
        <StudentHeader>
          <SessionPill code={sessionId} />
        </StudentHeader>
      }
    >
      <div className="mt-4">
        <CelebrationPanel />
      </div>

      <h1 className="cp-soft mt-8 text-[48px] font-semibold leading-[1.08]">response received</h1>
      <p className="cp-soft mt-4 text-[20px] leading-[1.5]">
        Your answer and confidence level were submitted <MarkerWord>anonymously</MarkerWord> for session{' '}
        <span className="font-cp-mono text-[18px] font-medium tracking-[0.08em]">{sessionId}</span>.
      </p>

      <Link to={`/student/${sessionId}`} className={`mt-8 ${pillClass(false)}`}>
        <span aria-hidden="true">←</span> back to waiting screen
      </Link>
    </StudentPage>
  )
}
