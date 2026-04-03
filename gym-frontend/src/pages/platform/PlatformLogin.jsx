import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePlatformAuth } from '../../context/PlatformAuthContext'
import platformApi from '../../api/platformAxios'
import ThemeToggle from '../../components/ui/ThemeToggle'
import { Shield, Eye, EyeOff, Zap } from 'lucide-react'

export default function PlatformLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const { platformLogin } = usePlatformAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await platformApi.post('/login', { email, password })
      const { user, accessToken } = res.data.data
      platformLogin(user, accessToken)
      navigate('/platform/dashboard', { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-6 transition-colors duration-200"
      style={{ backgroundColor: 'var(--bg-base)' }}
    >
      {/* Theme toggle — top right */}
      <div className="fixed top-5 right-5">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-sm animate-fade-in">
        {/* Icon + brand */}
        <div className="flex flex-col items-center mb-10">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 shadow-lg"
            style={{ backgroundColor: 'var(--btn-bg)' }}
          >
            <Shield size={26} style={{ color: 'var(--btn-text)' }} />
          </div>
          <div className="flex items-center gap-2 mb-1">
            <Zap size={14} style={{ color: 'var(--text-muted)' }} />
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
              GymManager
            </span>
          </div>
          <h1
            className="text-2xl font-black tracking-tight text-center"
            style={{ color: 'var(--text-primary)' }}
          >
            Platform Admin
          </h1>
          <p className="text-sm mt-1 text-center" style={{ color: 'var(--text-secondary)' }}>
            Restricted access — authorized personnel only
          </p>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl border p-6 shadow-sm"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-base)',
          }}
        >
          {error && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-sm font-semibold px-4 py-3 rounded-xl mb-5">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div className="flex flex-col gap-1.5">
              <label
                className="text-xs font-bold uppercase tracking-wide"
                style={{ color: 'var(--text-secondary)' }}
              >
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="superadmin@gymmanager.com"
                className="w-full rounded-xl px-4 py-2.5 text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-black/10"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-input)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <label
                className="text-xs font-bold uppercase tracking-wide"
                style={{ color: 'var(--text-secondary)' }}
              >
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="w-full rounded-xl px-4 py-2.5 pr-11 text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-black/10"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-input)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full font-bold py-2.5 rounded-xl text-sm transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed mt-1 shadow-sm"
              style={{
                backgroundColor: 'var(--btn-bg)',
                color: 'var(--btn-text)',
              }}
            >
              {loading ? 'Signing in…' : 'Access Platform'}
            </button>
          </form>
        </div>

        {/* Back to gym login */}
        <p className="text-center mt-5 text-xs" style={{ color: 'var(--text-muted)' }}>
          Not a platform admin?{' '}
          <a
            href="/login"
            className="font-semibold underline underline-offset-2"
            style={{ color: 'var(--text-secondary)' }}
          >
            Gym login
          </a>
        </p>
      </div>
    </div>
  )
}
