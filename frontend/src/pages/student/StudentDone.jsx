// Post-submission confirmation / waiting screen.

import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { StudentPage, StudentHeader, SessionPill, CelebrationPanel, MarkerWord, pillClass } from '../../components/StudentDecor'

export default function StudentDone() {
  const { sessionId } = useParams()
  // Show the join code, not the internal session id.
  const [joinCode, setJoinCode] = useState(null)
  useEffect(() => {
    try {
      setJoinCode(sessionStorage.getItem(`cp-joinCode-${sessionId}`))
    } catch {
      setJoinCode(null)
    }
  }, [sessionId])

  return (
    <StudentPage
      header={
        <StudentHeader>
          <SessionPill code={joinCode ?? sessionId} />
        </StudentHeader>
      }
    >
      <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-16">
        <div className="mt-4 lg:mt-0">
          <CelebrationPanel />
        </div>

        <div>
          <h1 className="cp-soft mt-8 text-[48px] font-semibold leading-[1.08] md:text-[64px] lg:mt-0 lg:text-[72px]">response received</h1>
          <p className="cp-soft mt-4 text-[20px] leading-[1.5] md:mt-6 md:text-[22px] lg:text-[24px]">
            Your answer and confidence level were submitted <MarkerWord>anonymously</MarkerWord> for session{' '}
            <span className="font-cp-mono text-[18px] font-medium tracking-[0.08em] md:text-[20px]">{joinCode ?? sessionId}</span>.
          </p>

          <Link to={`/student/${sessionId}`} className={`mt-8 md:mt-10 md:h-[58px] md:max-w-md ${pillClass(false)}`}>
            <span aria-hidden="true">←</span> back to waiting screen
          </Link>
        </div>
      </div>
    </StudentPage>
  )
}
