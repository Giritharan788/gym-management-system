import { useState, useEffect, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import {
  Zap,
  Building2,
  User,
  ArrowRight,
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Mail,
  X,
  Shield,
  Lock,
} from 'lucide-react'

// ── Shared field styles (touch-friendly, consistent focus) ─────────
const inputBase =
  'min-h-[44px] w-full rounded-xl border bg-white px-4 text-[15px] text-zinc-900 shadow-sm transition-all placeholder:text-zinc-400 hover:border-zinc-300 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/12 disabled:opacity-50'
const inputNeutral = `${inputBase} border-zinc-200`
const inputError = `${inputBase} border-red-300 focus:border-red-500 focus:ring-red-500/15`

function fieldBorderClass(hasError) {
  return hasError ? inputError : inputNeutral
}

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

// ── Step indicator (segmented, scan-friendly) ───────────────────────
function StepIndicator({ currentStep }) {
  const steps = [
    { num: 1, label: 'Workspace', hint: 'Gym & ID' },
    { num: 2, label: 'Admin', hint: 'Your login' },
    { num: 3, label: 'Review', hint: 'OTP verify' },
  ]

  return (
    <nav aria-label="Registration steps" className="mb-8">
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-zinc-200/90 bg-zinc-100/70 p-1 shadow-inner shadow-zinc-900/5">
        {steps.map((s) => {
          const active = currentStep === s.num
          const done = currentStep > s.num
          return (
            <div
              key={s.num}
              role="presentation"
              className={`rounded-xl px-2 py-2.5 text-center transition-all sm:px-3 ${
                active
                  ? 'bg-white text-zinc-900 shadow-md shadow-zinc-900/6 ring-1 ring-zinc-200/80'
                  : done
                    ? 'text-emerald-700/90'
                    : 'text-zinc-500'
              }`}
            >
              <p className="text-[11px] font-bold uppercase tracking-wide sm:text-xs">{s.label}</p>
              <p className="mt-0.5 hidden text-[10px] text-zinc-400 sm:block">{s.hint}</p>
            </div>
          )
        })}
      </div>
      <p className="mt-2 text-center text-xs text-zinc-500">
        Step {currentStep} of 3 — takes about a minute
      </p>
    </nav>
  )
}

// ── Toast ───────────────────────────────────
function Toast({ message, type, onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4500)
    return () => clearTimeout(timer)
  }, [onClose])

  const ok = type === 'success'

  return (
    <div
      role="status"
      className={`fixed top-5 right-5 z-50 flex max-w-sm items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm font-medium shadow-lg animate-slide-in ${
        ok
          ? 'border-emerald-200/80 bg-white text-emerald-900 shadow-emerald-900/10'
          : 'border-red-200/80 bg-white text-red-900 shadow-red-900/10'
      }`}
    >
      <span
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
          ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
        }`}
      >
        {ok ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
      </span>
      <span className="pt-1 leading-snug">{message}</span>
    </div>
  )
}

// ── Section shell (visual grouping) ─────────
function FormSection({ eyebrow, title, description, children }) {
  return (
    <section className="rounded-2xl border border-zinc-200/90 bg-gradient-to-b from-white to-zinc-50/40 p-5 shadow-sm sm:p-6">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">{eyebrow}</p>
      <h2 className="mt-1 text-base font-semibold text-zinc-900 sm:text-lg">{title}</h2>
      {description ? <p className="mt-1 text-sm leading-relaxed text-zinc-500">{description}</p> : null}
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  )
}

// ── Main Component ──────────────────────────
export default function OrganizationSignup() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [sendingOtp, setSendingOtp] = useState(false)
  const [showOtpModal, setShowOtpModal] = useState(false)
  const [otpValue, setOtpValue] = useState('')
  const [toast, setToast] = useState(null)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const [slugStatus, setSlugStatus] = useState(null)
  const slugDebounce = useRef(null)

  const [gymName, setGymName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugEdited, setSlugEdited] = useState(false)

  const [adminName, setAdminName] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  useEffect(() => {
    if (!slugEdited && gymName) {
      const newSlug = generateSlug(gymName)
      setSlug(newSlug)
    }
  }, [gymName, slugEdited])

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

  const step1Valid = gymName.length >= 2 && slug.length >= 3 && slugStatus === 'available'
  const passwordsMatch = adminPassword === confirmPassword
  const passwordLongEnough = adminPassword.length >= 8
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)
  const step2Valid = adminName.length >= 2 && emailValid && passwordLongEnough && passwordsMatch

  const emailShowError = Boolean(adminEmail && !emailValid)
  const pwLenError = Boolean(adminPassword && !passwordLongEnough)
  const pwMatchError = Boolean(confirmPassword && !passwordsMatch)

  const handleSlugChange = (val) => {
    const cleaned = val.toLowerCase().replace(/[^a-z0-9-]/g, '')
    setSlug(cleaned)
    setSlugEdited(true)
  }

  const handleRegisterGym = async () => {
    setSendingOtp(true)
    try {
      await api.post('/otp/send', { email: adminEmail })
      setOtpValue('')
      setShowOtpModal(true)
      setToast({ message: 'Verification code sent to your email.', type: 'success' })
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not send verification code. Try again.'
      setToast({ message: msg, type: 'error' })
    } finally {
      setSendingOtp(false)
    }
  }

  const handleVerifyAndComplete = async () => {
    const trimmed = otpValue.replace(/\D/g, '')
    if (trimmed.length !== 6) {
      setToast({ message: 'Please enter the 6-digit code.', type: 'error' })
      return
    }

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
        otp: trimmed,
      })

      const { accessToken, user } = res.data.data
      login(user, accessToken)

      setShowOtpModal(false)
      setToast({ message: 'Gym registered successfully! Redirecting...', type: 'success' })
      setTimeout(() => navigate('/dashboard', { replace: true }), 1500)
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed. Please try again.'
      setToast({ message: msg, type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  const fontStyle = {
    fontFamily: '"Poppins", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  }

  return (
    <div className="min-h-screen text-zinc-950" style={fontStyle}>
      <div className="absolute inset-0 bg-zinc-50">
        <div className="absolute inset-0 grid-bg" />
        <div className="absolute inset-0 bg-gradient-to-br from-white via-white to-zinc-100/90" />
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {showOtpModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-900/40 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="otp-modal-title"
        >
          <div className="relative w-full max-w-md rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-2xl shadow-zinc-900/15 sm:p-8">
            <button
              type="button"
              onClick={() => !loading && setShowOtpModal(false)}
              className="absolute right-4 top-4 rounded-lg p-2 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
                <Mail size={22} />
              </span>
              <div>
                <h2 id="otp-modal-title" className="text-lg font-semibold text-zinc-900">
                  Verify your email
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-zinc-600">
                  Enter the 6-digit code we sent to{' '}
                  <span className="font-medium text-zinc-900">{adminEmail}</span>.
                </p>
              </div>
            </div>

            <label htmlFor="otp-input" className="mt-6 block text-xs font-semibold uppercase tracking-wide text-zinc-500">
              One-time code
            </label>
            <input
              id="otp-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otpValue}
              onChange={(e) => setOtpValue(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="• • • • • •"
              className="mt-2 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 py-3.5 text-center text-2xl font-semibold tracking-[0.35em] text-zinc-900 placeholder:text-zinc-300 placeholder:tracking-normal focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/12"
              autoFocus
            />

            <button
              type="button"
              onClick={handleVerifyAndComplete}
              disabled={loading}
              className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/25 disabled:bg-zinc-300 disabled:shadow-none"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Verifying…
                </>
              ) : (
                <>
                  <Check size={18} />
                  Verify & complete
                </>
              )}
            </button>

            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-zinc-500">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden />
              Codes expire in 10 minutes. If you don’t see the email, check spam or promotions.
            </p>
          </div>
        </div>
      )}

      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-8 sm:px-6 sm:py-12 lg:py-14">
        {/* Top bar */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link
            to="/login"
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-700 shadow-sm transition-colors hover:border-zinc-300 hover:bg-zinc-50 focus:outline-none focus:ring-4 focus:ring-blue-500/15"
          >
            <ArrowLeft size={16} aria-hidden />
            Back to sign in
          </Link>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-zinc-900 text-white shadow-md shadow-zinc-900/15">
              <Zap size={18} aria-hidden />
            </div>
            <div>
              <p className="text-sm font-bold text-zinc-900">GymManager</p>
              <p className="text-xs text-zinc-500">Gym admin registration</p>
            </div>
          </div>
        </header>

        <div className="mt-8 grid flex-1 items-start gap-10 lg:grid-cols-[1fr,minmax(0,34rem)] lg:gap-14 xl:gap-16">
          {/* Hero / trust column */}
          <aside className="hidden lg:block">
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">New organization</p>
            <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-zinc-900 xl:text-4xl">
              Set up your gym workspace—professional, secure, fast.
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-zinc-600">
              We’ll create your gym record, your admin login, and send a quick email code so only you can finish
              signup.
            </p>
            {/* <ul className="mt-8 space-y-4">
              {[
                { icon: Shield, text: 'Email OTP before your gym is created', sub: 'Reduces fake signups and mistakes' },
                { icon: Lock, text: 'Passwords hashed on the server', sub: 'You choose a strong admin password' },
                { icon: CheckCircle2, text: 'You’re signed in right after verification', sub: 'No extra login step' },
              ].map(({ icon: Icon, text, sub }) => (
                <li key={text} className="flex gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-white shadow-sm">
                    <Icon className="h-5 w-5 text-blue-600" aria-hidden />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-zinc-900">{text}</p>
                    <p className="mt-0.5 text-xs text-zinc-500">{sub}</p>
                  </div>
                </li>
              ))}
            </ul> */}
          </aside>

          {/* Form card */}
          <main className="w-full lg:pt-2">
            <div className="rounded-3xl border border-zinc-200/90 bg-white/90 p-6 shadow-[0_24px_80px_-20px_rgba(15,23,42,0.12)] backdrop-blur-sm sm:p-8">
              <div className="lg:hidden">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">New organization</p>
                <h1 className="mt-1 text-2xl font-bold text-zinc-900">Create your gym</h1>
                <p className="mt-1 text-sm text-zinc-600">Three quick steps—finish with email verification.</p>
              </div>

              <div className="mt-2 hidden border-t border-zinc-100 pt-6 lg:block" />

              <StepIndicator currentStep={step} />

              {step === 1 && (
                <div className="animate-fade-in space-y-6">
                  <div className="grid gap-5 md:grid-cols-2 md:items-start">
                    <FormSection
                      eyebrow="Contact info"
                      title="Your gym"
                      description="This is how your gym appears in the app and on receipts."
                    >
                      <div>
                        <label htmlFor="gym-name" className="mb-1.5 block text-xs font-semibold text-zinc-700">
                          Gym name <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Building2
                            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                            aria-hidden
                          />
                          <input
                            id="gym-name"
                            type="text"
                            value={gymName}
                            onChange={(e) => setGymName(e.target.value)}
                            placeholder="Iron Fitness Gym"
                            autoComplete="organization"
                            className={`${fieldBorderClass(false)} pl-10`}
                          />
                        </div>
                      </div>
                    </FormSection>

                    <FormSection
                      eyebrow="Fitness profile"
                      title="Gym ID (slug)"
                      description="Staff use this ID when signing in. Keep it short and memorable."
                    >
                      <div>
                        <label htmlFor="gym-slug" className="mb-1.5 block text-xs font-semibold text-zinc-700">
                          URL ID <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <span
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-zinc-400"
                            aria-hidden
                          >
                            /
                          </span>
                          <input
                            id="gym-slug"
                            type="text"
                            value={slug}
                            onChange={(e) => handleSlugChange(e.target.value)}
                            placeholder="iron-fitness-gym"
                            autoComplete="off"
                            spellCheck="false"
                            aria-invalid={slugStatus === 'taken'}
                            aria-describedby="slug-help"
                            className={`${fieldBorderClass(slugStatus === 'taken')} pl-9 pr-10 font-mono text-sm`}
                          />
                          <div className="absolute right-3.5 top-1/2 flex -translate-y-1/2 items-center">
                            {slugStatus === 'checking' && <Loader2 size={16} className="animate-spin text-zinc-400" />}
                            {slugStatus === 'available' && <CheckCircle2 size={16} className="text-emerald-600" />}
                            {slugStatus === 'taken' && <AlertCircle size={16} className="text-red-600" />}
                          </div>
                        </div>
                        <p id="slug-help" className="mt-2 min-h-[1.25rem] text-xs text-zinc-500">
                          {slugStatus === 'available' && <span className="font-medium text-emerald-700">Available</span>}
                          {slugStatus === 'taken' && (
                            <span className="font-medium text-red-600">Already taken—try another ID</span>
                          )}
                          {!slugStatus && 'Lowercase letters, numbers, and hyphens only.'}
                        </p>
                      </div>
                    </FormSection>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    disabled={!step1Valid}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/25 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500 disabled:shadow-none"
                  >
                    Continue
                    <ArrowRight size={18} aria-hidden />
                  </button>
                </div>
              )}

              {step === 2 && (
                <div className="animate-fade-in space-y-6">
                  <FormSection
                    eyebrow="Admin account"
                    title="Owner login"
                    description="You’ll use this email for OTP and as your admin username. Choose a strong password."
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label htmlFor="admin-name" className="mb-1.5 block text-xs font-semibold text-zinc-700">
                          Full name <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <User
                            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                            aria-hidden
                          />
                          <input
                            id="admin-name"
                            type="text"
                            value={adminName}
                            onChange={(e) => setAdminName(e.target.value)}
                            placeholder="Rajesh Kumar"
                            autoComplete="name"
                            className={`${fieldBorderClass(false)} pl-10`}
                          />
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="admin-email" className="mb-1.5 block text-xs font-semibold text-zinc-700">
                          Email <span className="text-red-500">*</span>
                        </label>
                        <input
                          id="admin-email"
                          type="email"
                          value={adminEmail}
                          onChange={(e) => setAdminEmail(e.target.value)}
                          placeholder="admin@yourgym.com"
                          autoComplete="email"
                          aria-invalid={emailShowError}
                          className={fieldBorderClass(emailShowError)}
                        />
                        {emailShowError ? (
                          <p className="mt-1.5 text-xs font-medium text-red-600">Enter a valid email address</p>
                        ) : null}
                      </div>
                      <div>
                        <label htmlFor="admin-pass" className="mb-1.5 block text-xs font-semibold text-zinc-700">
                          Password <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            id="admin-pass"
                            type={showPassword ? 'text' : 'password'}
                            value={adminPassword}
                            onChange={(e) => setAdminPassword(e.target.value)}
                            placeholder="At least 8 characters"
                            autoComplete="new-password"
                            aria-invalid={pwLenError}
                            className={`${fieldBorderClass(pwLenError)} pr-11`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                          >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                        {pwLenError ? (
                          <p className="mt-1.5 text-xs font-medium text-red-600">Use at least 8 characters</p>
                        ) : (
                          <p className="mt-1.5 text-xs text-zinc-500">Tip: mix letters, numbers, and symbols</p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="admin-pass-confirm" className="mb-1.5 block text-xs font-semibold text-zinc-700">
                          Confirm password <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            id="admin-pass-confirm"
                            type={showConfirm ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter password"
                            autoComplete="new-password"
                            aria-invalid={pwMatchError}
                            className={`${fieldBorderClass(pwMatchError)} pr-11`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirm(!showConfirm)}
                            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
                            aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                          >
                            {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                        {pwMatchError ? (
                          <p className="mt-1.5 text-xs font-medium text-red-600">Passwords must match</p>
                        ) : confirmPassword && passwordsMatch && passwordLongEnough ? (
                          <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-emerald-700">
                            <Check size={14} aria-hidden />
                            Looks good
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </FormSection>

                  <div className="flex flex-col gap-3 sm:flex-row sm:flex-row-reverse">
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      disabled={!step2Valid}
                      className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/25 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500 disabled:shadow-none"
                    >
                      Review
                      <ArrowRight size={18} aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-800 shadow-sm transition-colors hover:bg-zinc-50 focus:outline-none focus:ring-4 focus:ring-blue-500/15"
                    >
                      <ArrowLeft size={18} aria-hidden />
                      Back
                    </button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="animate-fade-in space-y-6">
                  <FormSection eyebrow="Almost there" title="Review & send code" description="Check your details, then we’ll email a 6-digit code to verify ownership.">
                    <div className="divide-y divide-zinc-100 rounded-xl border border-zinc-200 bg-white overflow-hidden">
                      <div className="grid gap-1 px-4 py-3 sm:grid-cols-[8rem_1fr] sm:items-center sm:gap-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Gym</p>
                        <p className="text-sm font-medium text-zinc-900">{gymName}</p>
                      </div>
                      <div className="grid gap-1 px-4 py-3 sm:grid-cols-[8rem_1fr] sm:items-center sm:gap-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Gym ID</p>
                        <p className="font-mono text-sm font-medium text-blue-700">/{slug}</p>
                      </div>
                      <div className="grid gap-1 px-4 py-3 sm:grid-cols-[8rem_1fr] sm:items-center sm:gap-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Admin</p>
                        <p className="text-sm font-medium text-zinc-900">{adminName}</p>
                      </div>
                      <div className="grid gap-1 px-4 py-3 sm:grid-cols-[8rem_1fr] sm:items-center sm:gap-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Email</p>
                        <p className="text-sm font-medium text-zinc-900 break-all">{adminEmail}</p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3 text-sm text-zinc-700">
                      <strong className="font-semibold text-zinc-900">Staff login tip:</strong> trainers and members use{' '}
                      <span className="font-mono font-semibold text-blue-800">{slug}</span> as the Gym ID when signing in.
                    </div>
                  </FormSection>

                  <div className="flex flex-col gap-3 sm:flex-row sm:flex-row-reverse">
                    <button
                      type="button"
                      onClick={handleRegisterGym}
                      disabled={sendingOtp}
                      className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/25 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500 disabled:shadow-none"
                    >
                      {sendingOtp ? (
                        <>
                          <Loader2 size={18} className="animate-spin" />
                          Sending code…
                        </>
                      ) : (
                        <>
                          <Sparkles size={18} aria-hidden />
                          Send email code
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-800 shadow-sm transition-colors hover:bg-zinc-50 focus:outline-none focus:ring-4 focus:ring-blue-500/15"
                    >
                      <ArrowLeft size={18} aria-hidden />
                      Back
                    </button>
                  </div>
                </div>
              )}
            </div>

            <p className="mt-8 text-center text-xs text-zinc-500">
              © {new Date().getFullYear()} GymManager — multi-tenant gym platform
            </p>
          </main>
        </div>
      </div>

      <style>{`
        .grid-bg {
          background-color: #fafafa;
          background-image:
            linear-gradient(to right, rgba(24, 24, 27, 0.045) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(24, 24, 27, 0.045) 1px, transparent 1px);
          background-size: 48px 48px;
          background-position: center top;
        }
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slide-in {
          from { opacity: 0; transform: translateX(12px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .animate-fade-in { animation: fade-in 0.35s ease-out; }
        .animate-slide-in { animation: slide-in 0.35s ease-out; }
      `}</style>
    </div>
  )
}
