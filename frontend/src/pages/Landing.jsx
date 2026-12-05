import { Link } from 'react-router-dom'
import { Button, Card } from '../components/ui'

export default function Landing() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2 font-bold text-slate-800">
          <img src="/pulse.svg" alt="ClassPulse logo" className="h-8 w-8" />
          <span className="text-lg">
            Class<span className="text-brand-600">Pulse</span>
          </span>
        </div>
        <div className="flex gap-2">
          <Link to="/login"><Button variant="secondary">Log in</Button></Link>
          <Link to="/register"><Button>Register</Button></Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-10 text-center">
        <h1 className="max-w-2xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Making Every Voice Count
        </h1>
        <p className="mt-4 max-w-xl text-lg text-slate-600">
          AI-powered classroom participation and understanding analysis. Teachers create questions in seconds;
          students answer anonymously and confidently.
        </p>
        <div className="mt-8 grid w-full max-w-3xl gap-4 sm:grid-cols-3">
          <Card>
            <div className="text-3xl">🎙️</div>
            <h3 className="mt-2 font-semibold">Voice dictation</h3>
            <p className="mt-1 text-sm text-slate-500">Teachers speak questions aloud and edit the transcription.</p>
          </Card>
          <Card>
            <div className="text-3xl">📱</div>
            <h3 className="mt-2 font-semibold">Anonymous answers</h3>
            <p className="mt-1 text-sm text-slate-500">Students join by QR code — no accounts, no judgement.</p>
          </Card>
          <Card>
            <div className="text-3xl">🧠</div>
            <h3 className="mt-2 font-semibold">AI insights</h3>
            <p className="mt-1 text-sm text-slate-500">Spot misconceptions and get teaching recommendations.</p>
          </Card>
        </div>
        <Link to="/join" className="mt-8 text-sm font-medium text-brand-600 hover:underline">
          Student? Join a classroom →
        </Link>
      </main>

      <footer className="py-4 text-center text-xs text-slate-400">
        ClassPulse — FOP Group Project · Track 1: Student Learning &amp; Education
      </footer>
    </div>
  )
}
