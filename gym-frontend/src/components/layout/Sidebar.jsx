import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useSidebar } from '../../context/SidebarContext'
import {
  LayoutDashboard, Users, UserCheck, CalendarCheck, ScanLine,
  TrendingUp, Dumbbell, Salad, Megaphone, Building2, X, LogOut, Zap
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import ThemeToggle from '../ui/ThemeToggle'

const navItems = [
  { path: '/dashboard',          label: 'Dashboard',    icon: LayoutDashboard, role: ['admin'] },
  { path: '/trainer-dashboard',  label: 'My Dashboard', icon: LayoutDashboard, role: ['trainer'] },
  { path: '/member-dashboard',   label: 'My Dashboard', icon: LayoutDashboard, role: ['member'] },
  { path: '/members',            label: 'Members',      icon: Users,           role: ['admin', 'trainer'] },
  { path: '/trainers',           label: 'Trainers',     icon: UserCheck,       role: ['admin'] },
  { path: '/attendance',         label: 'Attendance',   icon: CalendarCheck,   role: ['admin', 'trainer'] },
  { path: '/kiosk',              label: 'Check In/Out', icon: ScanLine,        role: ['admin'] },
  { path: '/progress',           label: 'Progress',     icon: TrendingUp,      role: ['admin', 'trainer', 'member'] },
  { path: '/workout-plans',      label: 'Workout Plans',icon: Dumbbell,        role: ['admin', 'trainer', 'member'] },
  { path: '/diet-plans',         label: 'Diet Plans',   icon: Salad,           role: ['admin', 'trainer', 'member'] },
  { path: '/announcements',      label: 'Announcements',icon: Megaphone,       role: ['admin'] },
  { path: '/member-announcements',label:'Announcements',icon: Megaphone,       role: ['member'] },
  { path: '/org-settings',       label: 'Organization', icon: Building2,       role: ['admin'] },
]

function Sidebar() {
  const { user, logout } = useAuth()
  const { isOpen, close } = useSidebar()
  const navigate = useNavigate()
  useLocation() // keep for reactivity

  const visibleItems = navItems.filter(item => item.role.includes(user?.role))

  const handleLogout = async () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('user')
    try { await api.post('/auth/logout') } catch { }
    logout()
    navigate('/login')
  }

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

  return (
    <>
      {/* Backdrop — mobile only */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden"
          onClick={close}
        />
      )}

      {/* Sidebar panel */}
      <aside
        className="fixed top-0 left-0 z-50 h-screen w-64 flex flex-col border-r shadow-[4px_0_24px_rgba(0,0,0,0.08)] transform transition-transform duration-300 ease-in-out"
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          borderColor: 'var(--border-base)',
          transform: isOpen ? 'translateX(0)' : 'translateX(-100%)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 h-16 shrink-0 border-b"
          style={{ borderColor: 'var(--border-base)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shadow-sm"
              style={{ backgroundColor: 'var(--btn-bg)' }}
            >
              <Zap size={16} style={{ color: 'var(--btn-text)' }} />
            </div>
            <span
              className="font-bold text-base tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              GymManager
            </span>
          </div>
          <button
            onClick={close}
            className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors lg:hidden"
            style={{ color: 'var(--text-muted)' }}
            onMouseEnter={e => {
              e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)'
              e.currentTarget.style.color = 'var(--text-primary)'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.backgroundColor = 'transparent'
              e.currentTarget.style.color = 'var(--text-muted)'
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-5 px-4 scrollbar-hide">
          <p
            className="text-[11px] font-bold uppercase tracking-widest px-4 mb-3"
            style={{ color: 'var(--text-muted)' }}
          >
            Menu
          </p>
          {visibleItems.map(item => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => { if (window.innerWidth < 1024) close() }}
                className="flex items-center gap-3.5 px-4 py-2.5 rounded-xl mb-1 text-sm font-medium transition-all duration-200"
                style={({ isActive }) => ({
                  backgroundColor: isActive ? 'var(--btn-bg)' : 'transparent',
                  color: isActive ? 'var(--btn-text)' : 'var(--text-secondary)',
                })}
                onMouseEnter={e => {
                  if (!e.currentTarget.classList.contains('active')) {
                    e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)'
                    e.currentTarget.style.color = 'var(--text-primary)'
                  }
                }}
                onMouseLeave={e => {
                  const isActive = e.currentTarget.getAttribute('aria-current') === 'page'
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = 'transparent'
                    e.currentTarget.style.color = 'var(--text-secondary)'
                  }
                }}
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      size={18}
                      style={{ color: isActive ? 'var(--btn-text)' : 'var(--text-muted)' }}
                    />
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>

        {/* Bottom: theme toggle + user section */}
        <div
          className="border-t shrink-0"
          style={{ borderColor: 'var(--border-base)' }}
        >
          {/* Theme toggle row */}
          <div
            className="flex items-center justify-between px-6 py-3 border-b"
            style={{ borderColor: 'var(--border-light)' }}
          >
            <span
              className="text-xs font-medium"
              style={{ color: 'var(--text-muted)' }}
            >
              Appearance
            </span>
            <ThemeToggle />
          </div>

          {/* User row */}
          <div className="flex items-center gap-3 px-4 py-3">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: 'var(--bg-surface-sub)',
                borderColor: 'var(--border-base)',
              }}
            >
              <span
                className="text-xs font-bold"
                style={{ color: 'var(--text-primary)' }}
              >
                {initials}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p
                className="text-[14px] font-semibold truncate"
                style={{ color: 'var(--text-primary)' }}
              >
                {user?.name}
              </p>
              <p
                className="text-[11px] font-medium uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                {user?.role}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
              style={{ color: 'var(--text-muted)' }}
              onMouseEnter={e => {
                e.currentTarget.style.color = '#EF4444'
                e.currentTarget.style.backgroundColor = '#FEF2F2'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.color = 'var(--text-muted)'
                e.currentTarget.style.backgroundColor = 'transparent'
              }}
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}

export default Sidebar