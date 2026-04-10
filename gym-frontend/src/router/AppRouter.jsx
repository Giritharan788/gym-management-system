import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { usePlatformAuth } from '../context/PlatformAuthContext'
import { PlatformAuthProvider } from '../context/PlatformAuthContext'

// Regular gym pages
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

// Platform (Super Admin) pages
import PlatformLogin from '../pages/platform/PlatformLogin'
import SuperAdminLayout from '../pages/platform/SuperAdminLayout'
import OrganizationManager from '../pages/platform/OrganizationManager'

// ── Helpers ──────────────────────────────────────────────────────────

const getDefaultRouteForRole = (role) => {
  if (role === 'admin') return '/dashboard'
  if (role === 'trainer') return '/trainer-dashboard'
  if (role === 'member') return '/member-dashboard'
  return '/login'
}

// ── Gym Protected Route ───────────────────────────────────────────────

function ProtectedRoute({ children, allowedRoles }) {
  const { user, token } = useAuth()
  if (!token) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to={getDefaultRouteForRole(user?.role)} replace />
  }
  return children
}

// ── Platform Protected Route ──────────────────────────────────────────

function PlatformProtectedRoute({ children }) {
  const { token } = usePlatformAuth()
  if (!token) return <Navigate to="/platform/login" replace />
  return children
}

// ── Main Router ───────────────────────────────────────────────────────

function AppRouter() {
  return (
    <PlatformAuthProvider>
      <BrowserRouter>
        <Routes>
          {/* ── Public gym routes ── */}
          <Route path="/login" element={<Login />} />
          <Route path="/register-gym" element={<OrganizationSignup />} />

          {/* ── Reception (admin, no sidebar) ── */}
          <Route
            path="/kiosk"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <KioskPage />
              </ProtectedRoute>
            }
          />

          {/* ── Authenticated gym dashboard ── */}
          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard"           element={<ProtectedRoute allowedRoles={['admin']}><DashboardPage /></ProtectedRoute>} />
            <Route path="/org-settings"        element={<ProtectedRoute allowedRoles={['admin']}><OrganizationSettings /></ProtectedRoute>} />
            <Route path="/trainer-dashboard"   element={<ProtectedRoute allowedRoles={['trainer']}><TrainerDashboard /></ProtectedRoute>} />
            <Route path="/member-dashboard"    element={<ProtectedRoute allowedRoles={['member']}><MemberDashboard /></ProtectedRoute>} />
            <Route path="/members"             element={<ProtectedRoute allowedRoles={['admin','trainer']}><MembersPage /></ProtectedRoute>} />
            <Route path="/members/:id"         element={<ProtectedRoute allowedRoles={['admin','trainer']}><MemberDetailPage /></ProtectedRoute>} />
            <Route path="/trainers"            element={<ProtectedRoute allowedRoles={['admin']}><TrainersPage /></ProtectedRoute>} />
            <Route path="/trainers/:id"        element={<ProtectedRoute allowedRoles={['admin']}><TrainerDetailPage /></ProtectedRoute>} />
            <Route path="/attendance"          element={<ProtectedRoute allowedRoles={['admin','trainer']}><AttendancePage /></ProtectedRoute>} />
            <Route path="/progress"            element={<ProtectedRoute allowedRoles={['admin','trainer','member']}><ProgressPage /></ProtectedRoute>} />
            <Route path="/workout-plans"       element={<WorkoutPage />} />
            <Route path="/diet-plans"          element={<DietPlanPage />} />
            <Route path="/announcements"       element={<ProtectedRoute allowedRoles={['admin']}><AnnouncementManager /></ProtectedRoute>} />
            <Route path="/member-announcements" element={<ProtectedRoute allowedRoles={['member']}><MemberAnnouncements /></ProtectedRoute>} />
          </Route>

          {/* ── Super Admin / Platform routes ── */}
          <Route path="/platform/login" element={<PlatformLogin />} />

          <Route
            path="/platform"
            element={
              <PlatformProtectedRoute>
                <SuperAdminLayout />
              </PlatformProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/platform/dashboard" replace />} />
            <Route path="dashboard" element={<OrganizationManager />} />
          </Route>

          {/* ── Fallback ── */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </PlatformAuthProvider>
  )
}

export default AppRouter