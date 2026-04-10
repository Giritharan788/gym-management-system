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
import ThemeToggle from '../components/ui/ThemeToggle'

// ── Shared field styles (clean white & black) ───────────────────────
const inputBase =
  'min-h-[44px] w-full rounded-xl border bg-[#FCFCFC] px-4 text-[15px] text-[#000000] shadow-sm transition-all placeholder:text-[#6B7280] hover:border-[#9CA3AF] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 disabled:opacity-50'
const inputNeutral = `${inputBase} border-[#D1D5DB]`
const inputError = `${inputBase} border-[#FECACA] focus:border-[#EF4444] focus:ring-[#EF4444]/15`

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

// ── Step indicator (clean monochrome) ───────────────────────
function StepIndicator({ currentStep }) {
  const steps = [
    { num: 1, label: 'Workspace', hint: 'Gym & ID' },
    { num: 2, label: 'Admin', hint: 'Your login' },
    { num: 3, label: 'Review', hint: 'OTP verify' },
  ]

  return (
    <nav aria-label="Registration steps" className="mb-8">
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-[#E5E7EB] bg-[#F8F9FA] p-1 shadow-inner shadow-sm">
        {steps.map((s) => {
          const active = currentStep === s.num
          const done = currentStep > s.num
          return (
            <div
              key={s.num}
              role="presentation"
              className={`rounded-xl px-2 py-2.5 text-center transition-all sm:px-3 ${active
                  ? 'bg-white text-[#000000] shadow-md ring-1 ring-[#2563EB]/20'
                  : done
                    ? 'text-[#16A34A]'
                    : 'text-[#6B7280]'
                }`}
            >
              <p className="text-[11px] font-bold uppercase tracking-wide sm:text-xs">{s.label}</p>
              <p className="mt-0.5 hidden text-[10px] text-[#6B7280] sm:block">{s.hint}</p>
            </div>
          )
        })}
      </div>
      <p className="mt-2 text-center text-xs text-[#6B7280]">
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
      className={`fixed top-5 right-5 z-50 flex max-w-sm items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm font-medium shadow-lg animate-slide-in ${ok
          ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A] shadow-sm'
          : 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] shadow-sm'
        }`}
    >
      <span
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${ok ? 'bg-[#DCFCE7] text-[#16A34A]' : 'bg-[#FEE2E2] text-[#DC2626]'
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
    <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm sm:p-6">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">{eyebrow}</p>
      <h2 className="mt-1 text-base font-semibold text-[#000000] sm:text-lg">{title}</h2>
      {description ? <p className="mt-1 text-sm leading-relaxed text-[#6B7280]">{description}</p> : null}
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
    <div className="min-h-screen text-[#000000]" style={fontStyle}>
      <div className="absolute inset-0 bg-white">
        <div className="absolute inset-0 grid-bg" />
        <div className="absolute inset-0 bg-white" />
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {showOtpModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#000000]/30 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="otp-modal-title"
        >
          <div className="relative w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xl shadow-sm sm:p-8">
            <button
              type="button"
              onClick={() => !loading && setShowOtpModal(false)}
              className="absolute right-4 top-4 rounded-lg p-2 text-[#6B7280] transition-colors hover:bg-[#F8F9FA] hover:text-[#000000]"
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#000000] shadow-lg shadow-sm">
                <Mail size={22} />
              </span>
              <div>
                <h2 id="otp-modal-title" className="text-lg font-semibold text-[#000000]">
                  Verify your email
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-[#6B7280]">
                  Enter the 6-digit code we sent to{' '}
                  <span className="font-medium text-[#000000]">{adminEmail}</span>.
                </p>
              </div>
            </div>

            <label htmlFor="otp-input" className="mt-6 block text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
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
              className="mt-2 w-full rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] py-3.5 text-center text-2xl font-semibold tracking-[0.35em] text-[#000000] placeholder:text-[#9CA3AF] placeholder:tracking-normal focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
              autoFocus
            />

            <button
              type="button"
              onClick={handleVerifyAndComplete}
              disabled={loading}
              className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#000000] text-sm font-semibold text-white shadow-lg shadow-sm transition-all hover:bg-[#2D3139] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 disabled:bg-[#E5E7EB] disabled:text-[#9CA3AF] disabled:shadow-none"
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

            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-[#6B7280]">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B7280]" aria-hidden />
              Codes expire in 10 minutes. If you don't see the email, check spam or promotions.
            </p>
          </div>
        </div>
      )}

      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-8 sm:px-6 sm:py-12 lg:py-14">
        {/* Top bar */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link
            to="/login"
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#D1D5DB] bg-[#FCFCFC] px-3 py-2 text-sm font-medium text-[#4B5563] shadow-sm transition-colors hover:border-[#9CA3AF] hover:bg-[#F3F4F6] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
          >
            <ArrowLeft size={16} aria-hidden />
            Back to sign in
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-[#000000] shadow-md shadow-sm">
              <Zap size={18} aria-hidden />
            </div>
            <div>
              <p className="text-sm font-bold text-[#000000]">GymManager</p>
              <p className="text-xs text-[#6B7280]">Gym admin registration</p>
            </div>
          </div>
          </div>
        </header>

        <div className="mt-8 grid flex-1 items-start gap-10 lg:grid-cols-[1fr,minmax(0,34rem)] lg:gap-14 xl:gap-16">
          {/* Hero / trust column */}
          <aside className="hidden lg:block">
            <p className="text-sm font-semibold uppercase tracking-wider text-[#6B7280]">New organization</p>
            <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-[#000000] xl:text-4xl">
              Set up your gym workspace—professional, secure, fast.
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-[#6B7280]">
              We'll create your gym record, your admin login, and send a quick email code so only you can finish
              signup.
            </p>
          </aside>

          {/* Form card */}
          <main className="w-full lg:pt-2">
            <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.08)] backdrop-blur-sm sm:p-8">
              <div className="lg:hidden">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">New organization</p>
                <h1 className="mt-1 text-2xl font-bold text-[#000000]">Create your gym</h1>
                <p className="mt-1 text-sm text-[#6B7280]">Three quick steps—finish with email verification.</p>
              </div>

              <div className="mt-2 hidden border-t border-[#E5E7EB] pt-6 lg:block" />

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
                        <label htmlFor="gym-name" className="mb-1.5 block text-xs font-semibold text-[#6B7280]">
                          Gym name <span className="text-[#000000]">*</span>
                        </label>
                        <div className="relative">
                          <Building2
                            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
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
                        <label htmlFor="gym-slug" className="mb-1.5 block text-xs font-semibold text-[#6B7280]">
                          URL ID <span className="text-[#000000]">*</span>
                        </label>
                        <div className="relative">
                          <span
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#6B7280]"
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
                            {slugStatus === 'checking' && <Loader2 size={16} className="animate-spin text-[#6B7280]" />}
                            {slugStatus === 'available' && <CheckCircle2 size={16} className="text-[#16A34A]" />}
                            {slugStatus === 'taken' && <AlertCircle size={16} className="text-[#000000]" />}
                          </div>
                        </div>
                        <p id="slug-help" className="mt-2 min-h-[1.25rem] text-xs text-[#6B7280]">
                          {slugStatus === 'available' && <span className="font-medium text-[#16A34A]">Available</span>}
                          {slugStatus === 'taken' && (
                            <span className="font-medium text-[#EF4444]">Already taken—try another ID</span>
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
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#000000] text-sm font-semibold text-white shadow-lg shadow-sm transition-all hover:bg-[#2D3139] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 disabled:cursor-not-allowed disabled:bg-[#E5E7EB] disabled:text-[#9CA3AF] disabled:shadow-none"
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
                    description="You'll use this email for OTP and as your admin username. Choose a strong password."
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label htmlFor="admin-name" className="mb-1.5 block text-xs font-semibold text-[#6B7280]">
                          Full name <span className="text-[#000000]">*</span>
                        </label>
                        <div className="relative">
                          <User
                            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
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
                        <label htmlFor="admin-email" className="mb-1.5 block text-xs font-semibold text-[#6B7280]">
                          Email <span className="text-[#000000]">*</span>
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
                          <p className="mt-1.5 text-xs font-medium text-[#EF4444]">Enter a valid email address</p>
                        ) : null}
                      </div>
                      <div>
                        <label htmlFor="admin-pass" className="mb-1.5 block text-xs font-semibold text-[#6B7280]">
                          Password <span className="text-[#000000]">*</span>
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
                            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F8F9FA] hover:text-[#000000]"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                          >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                        {pwLenError ? (
                          <p className="mt-1.5 text-xs font-medium text-[#EF4444]">Use at least 8 characters</p>
                        ) : (
                          <p className="mt-1.5 text-xs text-[#6B7280]">Tip: mix letters, numbers, and symbols</p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="admin-pass-confirm" className="mb-1.5 block text-xs font-semibold text-[#6B7280]">
                          Confirm password <span className="text-[#000000]">*</span>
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
                            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F8F9FA] hover:text-[#000000]"
                            aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                          >
                            {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                        {pwMatchError ? (
                          <p className="mt-1.5 text-xs font-medium text-[#EF4444]">Passwords must match</p>
                        ) : confirmPassword && passwordsMatch && passwordLongEnough ? (
                          <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[#16A34A]">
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
                      className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#000000] text-sm font-semibold text-white shadow-lg shadow-sm transition-all hover:bg-[#2D3139] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 disabled:cursor-not-allowed disabled:bg-[#E5E7EB] disabled:text-[#9CA3AF] disabled:shadow-none"
                    >
                      Review
                      <ArrowRight size={18} aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#D1D5DB] bg-[#FCFCFC] text-sm font-semibold text-[#4B5563] shadow-sm transition-colors hover:bg-[#F3F4F6] hover:border-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                    >
                      <ArrowLeft size={18} aria-hidden />
                      Back
                    </button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="animate-fade-in space-y-6">
                  <FormSection eyebrow="Almost there" title="Review & send code" description="Check your details, then we'll email a 6-digit code to verify ownership.">
                    <div className="divide-y divide-[#F1F3F5] rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] overflow-hidden">
                      <div className="grid gap-1 px-4 py-3 sm:grid-cols-[8rem_1fr] sm:items-center sm:gap-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Gym</p>
                        <p className="text-sm font-medium text-[#000000]">{gymName}</p>
                      </div>
                      <div className="grid gap-1 px-4 py-3 sm:grid-cols-[8rem_1fr] sm:items-center sm:gap-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Gym ID</p>
                        <p className="font-mono text-sm font-medium text-[#000000]">/{slug}</p>
                      </div>
                      <div className="grid gap-1 px-4 py-3 sm:grid-cols-[8rem_1fr] sm:items-center sm:gap-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Admin</p>
                        <p className="text-sm font-medium text-[#000000]">{adminName}</p>
                      </div>
                      <div className="grid gap-1 px-4 py-3 sm:grid-cols-[8rem_1fr] sm:items-center sm:gap-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Email</p>
                        <p className="text-sm font-medium text-[#000000] break-all">{adminEmail}</p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-3 text-sm text-[#6B7280]">
                      <strong className="font-semibold text-[#000000]">Staff login tip:</strong> trainers and members use{' '}
                      <span className="font-mono font-semibold text-[#000000]">{slug}</span> as the Gym ID when signing in.
                    </div>
                  </FormSection>

                  <div className="flex flex-col gap-3 sm:flex-row sm:flex-row-reverse">
                    <button
                      type="button"
                      onClick={handleRegisterGym}
                      disabled={sendingOtp}
                      className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#000000] text-sm font-semibold text-white shadow-lg shadow-sm transition-all hover:bg-[#2D3139] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 disabled:cursor-not-allowed disabled:bg-[#E5E7EB] disabled:text-[#9CA3AF] disabled:shadow-none"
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
                      className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#D1D5DB] bg-[#FCFCFC] text-sm font-semibold text-[#4B5563] shadow-sm transition-colors hover:bg-[#F3F4F6] hover:border-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                    >
                      <ArrowLeft size={18} aria-hidden />
                      Back
                    </button>
                  </div>
                </div>
              )}
            </div>

            <p className="mt-8 text-center text-xs text-[#6B7280]">
              © {new Date().getFullYear()} GymManager — multi-tenant gym platform
            </p>
          </main>
        </div>
      </div>

      <style>{`
        .grid-bg {
          background-color: #FFFFFF;
          background-image:
            linear-gradient(to right, rgba(26, 29, 33, 0.04) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(26, 29, 33, 0.04) 1px, transparent 1px);
          background-size: 48px 48px;
          background-position: center top;
        }
        .dark .grid-bg {
          background-color: var(--bg-base);
          background-image:
            linear-gradient(to right, rgba(255, 255, 255, 0.04) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.04) 1px, transparent 1px);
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
