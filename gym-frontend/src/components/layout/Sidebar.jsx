import { NavLink } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const navItems = [
  { path: '/dashboard', label: 'Dashboard', role: ['admin'] },
  { path: '/trainer-dashboard', label: 'My Dashboard', role: ['trainer'] },
  { path: '/member-dashboard', label: 'My Dashboard', role: ['member'] },
  { path: '/members', label: 'Members', role: ['admin', 'trainer'] },
  { path: '/trainers', label: 'Trainers', role: ['admin'] },
  { path: '/attendance', label: 'Attendance', role: ['admin', 'trainer'] },
  { path: '/kiosk', label: 'Check In/Out', role: ['admin'] },
  { path: '/progress', label: 'Progress', role: ['admin', 'trainer', 'member'] },
  { path: '/workout-plans', label: 'Workout Plans', role: ['admin', 'trainer', 'member'] },
  { path: '/diet-plans', label: 'Diet Plans', role: ['admin', 'trainer', 'member'] },
  { path: '/announcements', label: 'Announcements', role: ['admin'] },
  { path: '/member-announcements', label: 'Announcements', role: ['member'] },
  { path: '/org-settings', label: 'Organization', role: ['admin'] },
]

function Sidebar() {
  const { user } = useAuth()

  const visibleItems = navItems.filter(item =>
    item.role.includes(user?.role)
  )

  return (
    <div className="w-64 min-h-screen bg-gray-900 text-white flex flex-col">
      <div className="p-6 border-b border-gray-700">
        <h1 className="text-xl font-bold">💪 Gym Manager</h1>
        <p className="text-gray-400 text-sm mt-1 capitalize">{user?.role}</p>
      </div>

      <nav className="flex-1 p-4">
        {visibleItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `block px-4 py-2 rounded mb-1 text-sm transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-700'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default Sidebar