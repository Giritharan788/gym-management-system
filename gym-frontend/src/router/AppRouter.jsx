import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Login from '../pages/Login'
import OrganizationSignup from '../pages/OrganizationSignup'
import DashboardLayout from '../components/layout/DashboardLayout'
import DashboardPage from '../pages/dashboard/DashboardPage'
import OrganizationSettings from '../pages/dashboard/OrganizationSettings'
import TrainerDashboard from '../pages/trainer/TrainerDashboard'
import MemberDashboard from '../pages/member/MemberDashboard'
import MembersPage from '../pages/members/MembersPage'
import MemberDetailPage from '../pages/members/MemberDetailPage'
import TrainersPage from '../pages/trainers/TrainersPage'
import TrainerDetailPage from '../pages/trainers/TrainerDetailPage'
import AttendancePage from '../pages/attendance/AttendancePage'
import KioskPage from '../pages/kiosk/KioskPage'
import ProgressPage from '../pages/progress/ProgressPage'
import WorkoutPage from '../pages/workout/WorkoutPage'
import DietPlanPage from '../pages/diet/DietPlanPage'

import AnnouncementManager from '../pages/announcements/AnnouncementManager'
import MemberAnnouncements from '../pages/member/MemberAnnouncements'

const getDefaultRouteForRole = (role) => {
  if (role === 'admin') return '/dashboard'
  if (role === 'trainer') return '/trainer-dashboard'
  if (role === 'member') return '/member-dashboard'
  return '/login'
}

function ProtectedRoute({ children, allowedRoles }) {
  const { user, token } = useAuth()

  if (!token) return <Navigate to="/login" />

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to={getDefaultRouteForRole(user?.role)} replace />
  }

  return children
}

function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register-gym" element={<OrganizationSignup />} />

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
          <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><DashboardPage /></ProtectedRoute>} />
          <Route path="/org-settings" element={<ProtectedRoute allowedRoles={['admin']}><OrganizationSettings /></ProtectedRoute>} />
          <Route path="/trainer-dashboard" element={<ProtectedRoute allowedRoles={['trainer']}><TrainerDashboard /></ProtectedRoute>} />
          <Route path="/member-dashboard" element={<ProtectedRoute allowedRoles={['member']}><MemberDashboard /></ProtectedRoute>} />
          <Route path="/members" element={<ProtectedRoute allowedRoles={['admin','trainer']}><MembersPage /></ProtectedRoute>} />
          <Route path="/members/:id" element={<ProtectedRoute allowedRoles={['admin','trainer']}><MemberDetailPage /></ProtectedRoute>} />
          <Route path="/trainers" element={<ProtectedRoute allowedRoles={['admin']}><TrainersPage /></ProtectedRoute>} />
          <Route path="/trainers/:id" element={<ProtectedRoute allowedRoles={['admin']}><TrainerDetailPage /></ProtectedRoute>} />
          <Route path="/attendance" element={<ProtectedRoute allowedRoles={['admin','trainer']}><AttendancePage /></ProtectedRoute>} />
          <Route path="/progress" element={<ProtectedRoute allowedRoles={['admin','trainer','member']}><ProgressPage /></ProtectedRoute>} />
          <Route path="/workout-plans" element={<WorkoutPage />} />
          <Route path="/diet-plans" element={<DietPlanPage />} />

          <Route
            path="/announcements"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AnnouncementManager />
              </ProtectedRoute>
            }
          />
          <Route
            path="/member-announcements"
            element={
              <ProtectedRoute allowedRoles={['member']}>
                <MemberAnnouncements />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default AppRouter