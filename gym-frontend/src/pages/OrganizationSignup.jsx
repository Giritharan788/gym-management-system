import { useState, useEffect, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import {
  Zap, Building2, User, ArrowRight, ArrowLeft, Check,
  Eye, EyeOff, Loader2, AlertCircle, CheckCircle2, Sparkles
} from 'lucide-react'

// ── Slug generator ──────────────────────────
function generateSlug(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

// ── Step indicator ──────────────────────────
function StepIndicator({ currentStep }) {
  const steps = [
    { num: 1, label: 'Gym Details' },
    { num: 2, label: 'Admin Account' },
    { num: 3, label: 'Review' },
  ]

  return (
    <div className="flex items-center justify-center gap-2 mb-8">
      {steps.map((step, i) => (
        <div key={step.num} className="flex items-center gap-2">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
              currentStep > step.num
                ? 'bg-emerald-500 text-white scale-95'
                : currentStep === step.num
                ? 'bg-indigo-600 text-white ring-4 ring-indigo-100 scale-110'
                : 'bg-zinc-100 text-zinc-400'
            }`}
          >
            {currentStep > step.num ? <Check size={14} /> : step.num}
          </div>
          {i < steps.length - 1 && (
            <div
              className={`w-12 h-0.5 rounded-full transition-all duration-500 ${
                currentStep > step.num ? 'bg-emerald-500' : 'bg-zinc-200'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  )
}

// ── Toast notification ──────────────────────
function Toast({ message, type, onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000)
    return () => clearTimeout(timer)
  }, [onClose])

  return (
    <div
      className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-medium transform transition-all duration-300 animate-slide-in ${
        type === 'success'
          ? 'bg-emerald-600 text-white shadow-emerald-200'
          : 'bg-red-600 text-white shadow-red-200'
      }`}
    >
      {type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
      {message}
    </div>
  )
}

// ── Main Component ──────────────────────────
export default function OrganizationSignup() {
  const navigate = useNavigate()
  const { login } = useAuth()

  // Form state
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState(null)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  // Slug availability
  const [slugStatus, setSlugStatus] = useState(null) // null | 'checking' | 'available' | 'taken'
  const slugDebounce = useRef(null)

  // Step 1: Gym details
  const [gymName, setGymName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugEdited, setSlugEdited] = useState(false)

  // Step 2: Admin details
  const [adminName, setAdminName] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // Auto-generate slug from gym name (unless user manually edited)
  useEffect(() => {
    if (!slugEdited && gymName) {
      const newSlug = generateSlug(gymName)
      setSlug(newSlug)
    }
  }, [gymName, slugEdited])

  // Check slug availability with debounce
  useEffect(() => {
    if (!slug || slug.length < 3) {
      setSlugStatus(null)
      return
    }

    setSlugStatus('checking')
    clearTimeout(slugDebounce.current)
    slugDebounce.current = setTimeout(async () => {
      try {
        const res = await api.get(`/organizations/check-slug/${slug}`)
        setSlugStatus(res.data.data.available ? 'available' : 'taken')
      } catch {
        setSlugStatus(null)
      }
    }, 500)
  }, [slug])

  // Validation helpers
  const step1Valid = gymName.length >= 2 && slug.length >= 3 && slugStatus === 'available'
  const passwordsMatch = adminPassword === confirmPassword
  const passwordLongEnough = adminPassword.length >= 8
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)
  const step2Valid = adminName.length >= 2 && emailValid && passwordLongEnough && passwordsMatch

  const handleSlugChange = (val) => {
    const cleaned = val.toLowerCase().replace(/[^a-z0-9-]/g, '')
    setSlug(cleaned)
    setSlugEdited(true)
  }

  const handleSubmit = async () => {
    setLoading(true)
    try {
      const res = await api.post('/organizations', {
        gymName,
        slug,
        ownerName: adminName,
        email: `${slug}@gym.com`,
        phone: '0000000000',
        adminName,
        adminEmail,
        adminPassword,
      })

      const { accessToken, user } = res.data.data
      login(user, accessToken)

      setToast({ message: 'Gym registered successfully! Redirecting...', type: 'success' })
      setTimeout(() => navigate('/dashboard', { replace: true }), 1500)
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed. Please try again.'
      setToast({ message: msg, type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background gradients */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-violet-600/15 rounded-full blur-3xl animate-pulse delay-1000" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-3xl" />
      </div>

      {/* Toast */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Card */}
      <div className="relative w-full max-w-lg">
        {/* Back to login */}
        <div className="flex items-center justify-between mb-6">
          <Link
            to="/login"
            className="flex items-center gap-2 text-zinc-500 hover:text-white text-sm transition-colors"
          >
            <ArrowLeft size={16} />
            Back to Sign In
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-indigo-600 flex items-center justify-center">
              <Zap size={12} className="text-white" />
            </div>
            <span className="text-white font-bold text-xs tracking-tight">GymManager</span>
          </div>
        </div>

        {/* Glass card */}
        <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-3xl p-8 shadow-2xl shadow-black/20">
          {/* Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-2 bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium px-3 py-1.5 rounded-full mb-4">
              <Sparkles size={12} />
              Create your gym platform
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight">
              Register Your Gym
            </h1>
            <p className="text-zinc-500 text-sm mt-1">
              Set up your gym management platform in minutes
            </p>
          </div>

          <StepIndicator currentStep={step} />

          {/* ── Step 1: Gym Details ── */}
          {step === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-zinc-400 uppercase tracking-wide">
                  Gym Name *
                </label>
                <div className="relative">
                  <Building2 size={16} className="absolute left-3.5 top-3 text-zinc-500" />
                  <input
                    type="text"
                    value={gymName}
                    onChange={(e) => setGymName(e.target.value)}
                    placeholder="Iron Fitness Gym"
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-zinc-400 uppercase tracking-wide">
                  Gym Slug (URL ID) *
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-zinc-600 text-sm">/</span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => handleSlugChange(e.target.value)}
                    placeholder="iron-fitness-gym"
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-8 pr-10 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                  />
                  {/* Status indicator */}
                  <div className="absolute right-3.5 top-2.5">
                    {slugStatus === 'checking' && <Loader2 size={16} className="text-zinc-400 animate-spin" />}
                    {slugStatus === 'available' && <CheckCircle2 size={16} className="text-emerald-500" />}
                    {slugStatus === 'taken' && <AlertCircle size={16} className="text-red-500" />}
                  </div>
                </div>
                <p className="text-xs text-zinc-600">
                  {slugStatus === 'available' && <span className="text-emerald-500">✓ This slug is available</span>}
                  {slugStatus === 'taken' && <span className="text-red-400">✗ This slug is already taken</span>}
                  {!slugStatus && 'Used for login — only lowercase letters, numbers, and hyphens'}
                </p>
              </div>

              <button
                onClick={() => setStep(2)}
                disabled={!step1Valid}
                className="w-full mt-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-medium py-2.5 rounded-full text-sm transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2"
              >
                Continue
                <ArrowRight size={16} />
              </button>
            </div>
          )}

          {/* ── Step 2: Admin Account ── */}
          {step === 2 && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-zinc-400 uppercase tracking-wide">
                  Admin Full Name *
                </label>
                <div className="relative">
                  <User size={16} className="absolute left-3.5 top-3 text-zinc-500" />
                  <input
                    type="text"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="Rajesh Kumar"
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-zinc-400 uppercase tracking-wide">
                  Admin Email *
                </label>
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@yourgym.com"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                />
                {adminEmail && !emailValid && (
                  <p className="text-xs text-red-400">Please enter a valid email address</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-zinc-400 uppercase tracking-wide">
                  Password *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Min 8 characters"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 pr-10 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-2.5 text-zinc-500 hover:text-zinc-300 transition-colors"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {adminPassword && !passwordLongEnough && (
                  <p className="text-xs text-amber-400">Password must be at least 8 characters</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-zinc-400 uppercase tracking-wide">
                  Confirm Password *
                </label>
                <div className="relative">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 pr-10 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3.5 top-2.5 text-zinc-500 hover:text-zinc-300 transition-colors"
                  >
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {confirmPassword && !passwordsMatch && (
                  <p className="text-xs text-red-400">Passwords do not match</p>
                )}
                {confirmPassword && passwordsMatch && passwordLongEnough && (
                  <p className="text-xs text-emerald-500 flex items-center gap-1">
                    <Check size={12} /> Passwords match
                  </p>
                )}
              </div>

              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-zinc-300 font-medium py-2.5 rounded-full text-sm transition-all duration-200 flex items-center justify-center gap-2"
                >
                  <ArrowLeft size={16} />
                  Back
                </button>
                <button
                  onClick={() => setStep(3)}
                  disabled={!step2Valid}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-medium py-2.5 rounded-full text-sm transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  Review
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ── Step 3: Review & Submit ── */}
          {step === 3 && (
            <div className="space-y-5 animate-fade-in">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4">
                <div>
                  <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide mb-1">Gym Name</p>
                  <p className="text-white font-semibold">{gymName}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide mb-1">Gym Slug</p>
                  <p className="text-indigo-400 font-mono text-sm">/{slug}</p>
                </div>
                <hr className="border-white/5" />
                <div>
                  <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide mb-1">Admin Name</p>
                  <p className="text-white">{adminName}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide mb-1">Admin Email</p>
                  <p className="text-white">{adminEmail}</p>
                </div>
              </div>

              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-3 text-xs text-amber-400">
                <strong>Note:</strong> Your staff will use <span className="font-mono font-bold">{slug}</span> as their Gym ID when logging in.
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(2)}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-zinc-300 font-medium py-2.5 rounded-full text-sm transition-all duration-200 flex items-center justify-center gap-2"
                >
                  <ArrowLeft size={16} />
                  Back
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="flex-1 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:from-zinc-700 disabled:to-zinc-700 text-white font-semibold py-2.5 rounded-full text-sm transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} />
                      Create Gym
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-zinc-700 text-xs mt-6">
          © 2025 GymManager — Multi-tenant SaaS Platform
        </p>
      </div>

      {/* CSS animations */}
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slide-in {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .animate-fade-in { animation: fade-in 0.3s ease-out; }
        .animate-slide-in { animation: slide-in 0.3s ease-out; }
        .delay-1000 { animation-delay: 1s; }
      `}</style>
    </div>
  )
}
