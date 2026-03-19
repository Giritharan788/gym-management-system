import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Login from '../pages/Login'
import DashboardLayout from '../components/layout/DashboardLayout'
import DashboardPage from '../pages/dashboard/DashboardPage'
import MembersPage from '../pages/members/MembersPage'
import TrainersPage from '../pages/trainers/TrainersPage'
import TrainerDetailPage from '../pages/trainers/TrainerDetailPage'
import AttendancePage from '../pages/attendance/AttendancePage'
import KioskPage from '../pages/kiosk/KioskPage'
import ProgressPage from '../pages/progress/ProgressPage'
import WorkoutPage from '../pages/workout/WorkoutPage'

function ProtectedRoute({ children, allowedRoles }) {
  const { user, token } = useAuth()

  if (!token) return <Navigate to="/login" />

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/dashboard" />
  }

  return children
}

function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* Kiosk — admin only, no sidebar/navbar */}
        <Route
          path="/kiosk"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <KioskPage />
            </ProtectedRoute>
          }
        />

        <Route
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/members" element={<MembersPage />} />
          <Route path="/trainers" element={<TrainersPage />} />
          <Route path="/trainers/:id" element={<TrainerDetailPage />} />
          <Route path="/attendance" element={<AttendancePage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/workout-plans" element={<WorkoutPage />} />
        </Route>

        <Route path="/" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  )
}

export default AppRouter