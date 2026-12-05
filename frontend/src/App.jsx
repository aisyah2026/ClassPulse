import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './services/AuthContext'
import TeacherNav from './components/TeacherNav'
import Landing from './pages/Landing'
import Register from './pages/teacher/Register'
import Login from './pages/teacher/Login'
import Dashboard from './pages/teacher/Dashboard'
import CreateSession from './pages/teacher/CreateSession'
import SessionOverview from './pages/teacher/SessionOverview'
import QuestionCreate from './pages/teacher/QuestionCreate'
import LiveClassroom from './pages/teacher/LiveClassroom'
import Analytics from './pages/teacher/Analytics'
import AiInsights from './pages/teacher/AiInsights'
import SessionDetail from './pages/teacher/SessionDetail'
import StudentJoin from './pages/student/StudentJoin'
import StudentAnswer from './pages/student/StudentAnswer'
import StudentDone from './pages/student/StudentDone'
import DiscordStudentPreview from './design-previews/DiscordStudentPreview' // TEMP design preview — remove after approval

// Guards teacher routes: unauthenticated users are redirected to login.
function TeacherRoute({ children }) {
  const { teacher } = useAuth()
  if (!teacher) return <Navigate to="/login" replace />
  return (
    <div className="min-h-screen">
      <TeacherNav teacher={teacher} />
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />

        <Route path="/dashboard" element={<TeacherRoute><Dashboard /></TeacherRoute>} />
        <Route path="/sessions/new" element={<TeacherRoute><CreateSession /></TeacherRoute>} />
        <Route path="/sessions/:sessionId" element={<TeacherRoute><SessionOverview /></TeacherRoute>} />
        <Route path="/sessions/:sessionId/questions/new" element={<TeacherRoute><QuestionCreate /></TeacherRoute>} />
        <Route path="/sessions/:sessionId/live" element={<TeacherRoute><LiveClassroom /></TeacherRoute>} />
        <Route path="/sessions/:sessionId/analytics" element={<TeacherRoute><Analytics /></TeacherRoute>} />
        <Route path="/sessions/:sessionId/questions/:questionId/ai" element={<TeacherRoute><AiInsights /></TeacherRoute>} />
        <Route path="/history/:sessionId" element={<TeacherRoute><SessionDetail /></TeacherRoute>} />

        {/* Student flow: no auth, mobile-first */}
        <Route path="/join" element={<StudentJoin />} />
        <Route path="/student/:sessionId" element={<StudentAnswer />} />
        <Route path="/student/:sessionId/done" element={<StudentDone />} />

        {/* TEMP design preview route — remove after approval */}
        <Route path="/preview/cosmic-student" element={<DiscordStudentPreview />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  )
}
