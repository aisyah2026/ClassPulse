// Post-submission confirmation / waiting screen.

import { useParams, Link } from 'react-router-dom'
import { Card, Button } from '../../components/ui'

export default function StudentDone() {
  const { sessionId } = useParams()
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <Card className="w-full max-w-sm text-center">
        <p className="text-4xl">🎉</p>
        <h1 className="mt-2 text-xl font-bold">Response received</h1>
        <p className="mt-1 text-sm text-slate-500">
          Your answer and confidence level were submitted anonymously for session <span className="font-mono">{sessionId}</span>.
        </p>
        <Link to={`/student/${sessionId}`} className="mt-5 inline-block w-full">
          <Button variant="secondary" className="w-full">Back to waiting screen</Button>
        </Link>
        <p className="mt-4 text-xs text-slate-400">ClassPulse — Making Every Voice Count</p>
      </Card>
    </div>
  )
}
