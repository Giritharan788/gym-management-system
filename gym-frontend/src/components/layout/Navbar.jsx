import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import { LogOut } from 'lucide-react'

function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

 const handleLogout = async () => {
  localStorage.removeItem('accessToken')
  localStorage.removeItem('user')
  try { await api.post('/auth/logout') } catch {}
  logout()
  navigate('/login')
}

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div className="h-14 bg-white border-b border-zinc-100 flex items-center justify-between px-6">
      <div />
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center">
            <span className="text-xs font-bold text-indigo-600">{initials}</span>
          </div>
          <span className="text-sm font-medium text-zinc-800">{user?.name}</span>
        </div>
        <div className="w-px h-4 bg-zinc-200" />
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-sm text-zinc-700 hover:text-red-500 transition-colors duration-150"
        >
          <LogOut size={13} />
          Logout
        </button>
      </div>
    </div>
  )
}

export default Navbar