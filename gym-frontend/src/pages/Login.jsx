import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import { Zap, Building2, Eye, EyeOff } from "lucide-react";
import ThemeToggle from "../components/ui/ThemeToggle";

function Login() {
  const [slug, setSlug] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const getHomeRoute = (role) => {
    if (role === "admin") return "/dashboard"
    if (role === "trainer") return "/trainer-dashboard"
    if (role === "member") return "/member-dashboard"
    return "/dashboard"
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    window.__sessionExpired = false
    try {
      const response = await api.post("/auth/login", { email, password, slug });
      const { accessToken, user } = response.data.data;
      login(user, accessToken);
      navigate(getHomeRoute(user?.role), { replace: true });
    } catch (err) {
      if (err.response?.status === 429) {
        setError("Too many attempts — restart your backend server")
      } else {
        setError(err.response?.data?.message || "Login failed")
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex transition-colors duration-200"
      style={{ backgroundColor: 'var(--bg-base)' }}
    >
      {/* Left panel — hero image */}
      <div className="hidden lg:flex w-1/2 flex-col justify-between p-12 bg-[url('/images/login-masculine.png')] bg-cover bg-center relative z-0">
        <div className="absolute inset-0 bg-black/40 bg-gradient-to-t from-black/70 to-transparent -z-10" />
        <div className="flex items-center gap-2.5 relative z-10">
          <div className="w-8 h-8 rounded-lg bg-white/90 flex items-center justify-center">
            <Zap size={16} className="text-black" />
          </div>
          <span className="text-white font-black text-lg tracking-tight">GymManager</span>
        </div>
        <div className="relative z-10">
          <p className="text-4xl font-black text-white tracking-tight leading-tight">
            Built for those who<br />show up every day.
          </p>
          <p className="text-white/70 mt-4 text-sm font-medium leading-relaxed max-w-xs">
            Track members, trainers, attendance, and progress — all in one streamlined platform.
          </p>
        </div>
        <p className="text-white/50 font-semibold text-xs relative z-10">© 2025 GymManager</p>
      </div>

      {/* Right panel */}
      <div
        className="flex-1 flex items-center justify-center p-8 relative"
        style={{ backgroundColor: 'var(--bg-base)' }}
      >
        {/* Top-right controls */}
        <div className="absolute top-6 right-6 flex items-center gap-2">
          <ThemeToggle />
          <Link
            to="/register-gym"
            className="flex items-center gap-2 border text-xs font-bold px-4 py-2 rounded-full shadow-sm transition-all duration-200 hover:shadow-md"
            style={{
              backgroundColor: 'var(--bg-surface-sub)',
              borderColor: 'var(--border-input)',
              color: 'var(--text-primary)',
            }}
          >
            <Building2 size={14} />
            Register Your Gym
          </Link>
        </div>

        <div className="w-full max-w-sm">
          <div className="mb-8">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center mb-4 lg:hidden"
              style={{ backgroundColor: 'var(--btn-bg)' }}
            >
              <Zap size={18} style={{ color: 'var(--btn-text)' }} />
            </div>
            <h2
              className="text-2xl font-black tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              Sign in
            </h2>
            <p className="text-sm mt-1 font-medium" style={{ color: 'var(--text-secondary)' }}>
              Enter your credentials to continue
            </p>
          </div>

          {error && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-sm font-semibold px-4 py-3 rounded-xl mb-6">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Gym ID */}
            <div className="flex flex-col gap-1.5">
              <label
                className="text-xs font-bold uppercase tracking-wide"
                style={{ color: 'var(--text-secondary)' }}
              >
                Gym ID (Slug)
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                required
                placeholder="e.g. iron-fitness-gym"
                className="w-full rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-black/10"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-input)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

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
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="admin@demogym.com"
                className="w-full rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-black/10"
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
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="w-full rounded-xl px-3.5 py-2.5 pr-11 text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-black/10"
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
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-150"
                  style={{ color: 'var(--text-secondary)' }}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full font-bold py-2.5 rounded-xl text-sm transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed mt-2 shadow-sm"
              style={{
                backgroundColor: 'var(--btn-bg)',
                color: 'var(--btn-text)',
              }}
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          {/* Link to platform login */}
          <p className="text-center mt-6 text-xs" style={{ color: 'var(--text-muted)' }}>
            Platform admin?{' '}
            <Link
              to="/platform/login"
              className="font-semibold underline underline-offset-2"
              style={{ color: 'var(--text-secondary)' }}
            >
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
