import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { usePlatformAuth } from '../../context/PlatformAuthContext'
import platformApi from '../../api/platformAxios'
import ThemeToggle from '../../components/ui/ThemeToggle'
import { Shield, Building2, LogOut, Zap } from 'lucide-react'

export default function SuperAdminLayout() {
  const { admin, platformLogout } = usePlatformAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    try { await platformApi.post('/logout') } catch {}
    platformLogout()
    navigate('/platform/login')
  }

  const initials = admin?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div
      className="min-h-screen flex flex-col transition-colors duration-200"
      style={{ backgroundColor: 'var(--bg-surface-sub)' }}
    >
      {/* Top Navigation Bar */}
      <header
        className="h-14 border-b flex items-center justify-between px-6 shrink-0 sticky top-0 z-30 transition-colors duration-200"
        style={{
          backgroundColor: 'var(--bg-nav)',
          borderColor: 'var(--border-base)',
        }}
      >
        {/* Left: brand + nav */}
        <div className="flex items-center gap-6">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: 'var(--btn-bg)' }}
            >
              <Zap size={14} style={{ color: 'var(--btn-text)' }} />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-black text-sm tracking-tight" style={{ color: 'var(--text-primary)' }}>
                GymManager
              </span>
              <span
                className="text-[10px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-md border"
                style={{
                  backgroundColor: 'var(--bg-surface-sub)',
                  borderColor: 'var(--border-base)',
                  color: 'var(--text-muted)',
                }}
              >
                Platform
              </span>
            </div>
          </div>

          {/* Nav links */}
          <nav className="hidden sm:flex items-center gap-1">
            <NavLink
              to="/platform/dashboard"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
              style={({ isActive }) => ({
                backgroundColor: isActive ? 'var(--bg-surface-hover)' : 'transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
              })}
            >
              <Building2 size={15} />
              Organizations
            </NavLink>
          </nav>
        </div>

        {/* Right: theme + admin */}
        <div className="flex items-center gap-3">
          <ThemeToggle />

          <div
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl border"
            style={{
              backgroundColor: 'var(--bg-surface-sub)',
              borderColor: 'var(--border-base)',
            }}
          >
            <div
              className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--btn-bg)' }}
            >
              <span className="text-[9px] font-bold" style={{ color: 'var(--btn-text)' }}>
                {initials}
              </span>
            </div>
            <div>
              <p className="text-xs font-semibold leading-none" style={{ color: 'var(--text-primary)' }}>
                {admin?.name}
              </p>
              <p className="text-[10px] leading-none mt-0.5 flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                <Shield size={9} />
                Super Admin
              </p>
            </div>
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
      </header>

      {/* Page content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
    </div>
  )
}
