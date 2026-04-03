import { useAuth } from '../../context/AuthContext'
import { useSidebar } from '../../context/SidebarContext'
import { Menu } from 'lucide-react'
import ThemeToggle from '../ui/ThemeToggle'

function Navbar() {
  const { user } = useAuth()
  const { toggle } = useSidebar()

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div
      className="h-14 flex items-center justify-between px-4 sm:px-6 shrink-0 sticky top-0 z-30 transition-colors duration-200"
      style={{
        backgroundColor: 'var(--bg-nav)',
        borderBottom: '1px solid var(--border-base)',
      }}
    >
      {/* Left: hamburger */}
      <button
        onClick={toggle}
        className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors duration-150"
        style={{ color: 'var(--text-secondary)' }}
        onMouseEnter={e => {
          e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)'
          e.currentTarget.style.color = 'var(--text-primary)'
        }}
        onMouseLeave={e => {
          e.currentTarget.style.backgroundColor = 'transparent'
          e.currentTarget.style.color = 'var(--text-secondary)'
        }}
        aria-label="Toggle sidebar"
      >
        <Menu size={20} />
      </button>

      {/* Right: theme toggle + user info */}
      <div className="flex items-center gap-2">
        <ThemeToggle />

        <div className="flex items-center gap-2.5 ml-1">
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center border"
            style={{
              backgroundColor: 'var(--bg-surface-sub)',
              borderColor: 'var(--border-base)',
            }}
          >
            <span
              className="text-[10px] font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              {initials}
            </span>
          </div>
          <span
            className="text-sm font-medium hidden sm:block"
            style={{ color: 'var(--text-primary)' }}
          >
            {user?.name}
          </span>
        </div>
      </div>
    </div>
  )
}

export default Navbar