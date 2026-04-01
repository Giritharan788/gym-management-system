import { useState, useEffect, useRef } from 'react'
import api from '../../api/axios'
import {
  Building2, Save, Loader2, AlertCircle, CheckCircle2,
  AlertTriangle, X, Check
} from 'lucide-react'

// ── Toast notification ──────────────────────
function Toast({ message, type, onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000)
    return () => clearTimeout(timer)
  }, [onClose])

  return (
    <div
      className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-medium transition-all duration-300 ${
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

// ── Warning Modal ───────────────────────────
function SlugWarningModal({ newSlug, onConfirm, onCancel, loading }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-scale-in">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
            <AlertTriangle size={20} className="text-amber-600" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-zinc-900">Change Gym Slug?</h3>
            <p className="text-sm text-zinc-500 mt-1">
              You are about to change your gym's login ID to <strong className="text-indigo-600 font-mono">/{newSlug}</strong>.
            </p>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 mb-5 text-sm text-amber-700">
          <strong>⚠️ Important:</strong> All your trainers and staff will need to use the
          new slug <strong className="font-mono">{newSlug}</strong> when logging in. Make sure to
          notify everyone before making this change.
        </div>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-medium py-2.5 rounded-xl text-sm transition-all"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-medium py-2.5 rounded-xl text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
            Confirm Change
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main Component ──────────────────────────
export default function OrganizationSettings() {
  const [org, setOrg] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)
  const [showSlugWarning, setShowSlugWarning] = useState(false)

  // Editable fields
  const [gymName, setGymName] = useState('')
  const [slug, setSlug] = useState('')
  const [ownerName, setOwnerName] = useState('')
  const [phone, setPhone] = useState('')

  // Original slug (to detect changes)
  const [originalSlug, setOriginalSlug] = useState('')

  // Slug status
  const [slugStatus, setSlugStatus] = useState(null)
  const slugDebounce = useRef(null)

  // Fetch org settings
  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    try {
      const res = await api.get('/organizations/settings')
      const data = res.data.data.organization

      setOrg(data)
      setGymName(data.gymName)
      setSlug(data.slug)
      setOriginalSlug(data.slug)
      setOwnerName(data.ownerName)
      setPhone(data.phone)
    } catch (err) {
      setToast({ message: 'Failed to load organization settings', type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  // Check slug availability when slug changes
  useEffect(() => {
    if (!slug || slug === originalSlug) {
      setSlugStatus(null)
      return
    }
    if (slug.length < 3) {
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
  }, [slug, originalSlug])

  const handleSlugChange = (val) => {
    setSlug(val.toLowerCase().replace(/[^a-z0-9-]/g, ''))
  }

  const handleSave = async () => {
    // If slug changed, show warning first
    if (slug !== originalSlug && !showSlugWarning) {
      setShowSlugWarning(true)
      return
    }

    setSaving(true)
    try {
      const res = await api.patch('/organizations/settings', {
        gymName,
        slug,
        ownerName,
        phone
      })

      const updated = res.data.data.organization
      setOrg(updated)
      setOriginalSlug(updated.slug)
      setShowSlugWarning(false)
      setToast({ message: 'Settings updated successfully!', type: 'success' })
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update settings'
      setToast({ message: msg, type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const hasChanges = org && (
    gymName !== org.gymName ||
    slug !== originalSlug ||
    ownerName !== org.ownerName ||
    phone !== org.phone
  )

  const slugIsValid = slug === originalSlug || slugStatus === 'available'

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 size={32} className="animate-spin text-indigo-500" />
      </div>
    )
  }

  return (
    <div className="max-w-2xl">
      {/* Toast */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Slug warning modal */}
      {showSlugWarning && (
        <SlugWarningModal
          newSlug={slug}
          onConfirm={handleSave}
          onCancel={() => setShowSlugWarning(false)}
          loading={saving}
        />
      )}

      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
            <Building2 size={20} className="text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Organization Settings</h1>
            <p className="text-sm text-zinc-500">Manage your gym's identity and configuration</p>
          </div>
        </div>
      </div>

      {/* Settings form */}
      <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm">
        <div className="p-6 space-y-5">
          {/* Gym Name */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-zinc-500 uppercase tracking-wide">
              Gym Name
            </label>
            <input
              type="text"
              value={gymName}
              onChange={(e) => setGymName(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all"
            />
          </div>

          {/* Slug */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-zinc-500 uppercase tracking-wide">
              Gym Slug (Login ID)
            </label>
            <div className="relative">
              <span className="absolute left-4 top-2.5 text-zinc-400 text-sm">/</span>
              <input
                type="text"
                value={slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl pl-8 pr-10 py-2.5 text-sm text-zinc-900 font-mono focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all"
              />
              {slug !== originalSlug && (
                <div className="absolute right-3.5 top-2.5">
                  {slugStatus === 'checking' && <Loader2 size={16} className="text-zinc-400 animate-spin" />}
                  {slugStatus === 'available' && <CheckCircle2 size={16} className="text-emerald-500" />}
                  {slugStatus === 'taken' && <AlertCircle size={16} className="text-red-500" />}
                </div>
              )}
            </div>
            {slug !== originalSlug && (
              <p className="text-xs">
                {slugStatus === 'available' && <span className="text-emerald-600">✓ This slug is available</span>}
                {slugStatus === 'taken' && <span className="text-red-500">✗ This slug is already taken</span>}
              </p>
            )}
            {slug === originalSlug && (
              <p className="text-xs text-zinc-400">
                Your staff uses this to log in. Changing it requires notifying everyone.
              </p>
            )}
          </div>

          {/* Owner Name */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-zinc-500 uppercase tracking-wide">
              Owner Name
            </label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all"
            />
          </div>

          {/* Phone */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-zinc-500 uppercase tracking-wide">
              Phone
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all"
            />
          </div>

          {/* Read-only info */}
          <div className="bg-zinc-50 border border-zinc-100 rounded-xl p-4 space-y-2">
            <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide mb-2">Organization Info</p>
            <div className="flex justify-between text-sm">
              <span className="text-zinc-500">Email</span>
              <span className="text-zinc-900 font-medium">{org?.email}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-zinc-500">Total Members</span>
              <span className="text-zinc-900 font-medium">{org?.totalMembers}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-zinc-500">Total Trainers</span>
              <span className="text-zinc-900 font-medium">{org?.totalTrainers}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-zinc-500">Created</span>
              <span className="text-zinc-900 font-medium">
                {org?.createdAt ? new Date(org.createdAt).toLocaleDateString() : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Footer with save button */}
        <div className="border-t border-zinc-100 px-6 py-4 flex items-center justify-end gap-3">
          {hasChanges && (
            <span className="text-xs text-amber-600 flex items-center gap-1 mr-auto">
              <AlertCircle size={12} />
              You have unsaved changes
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={!hasChanges || saving || (slug !== originalSlug && !slugIsValid)}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-zinc-200 disabled:text-zinc-400 text-white font-medium px-6 py-2.5 rounded-xl text-sm transition-all duration-200 active:scale-[0.98] flex items-center gap-2"
          >
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save size={16} />
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>

      {/* CSS */}
      <style>{`
        @keyframes scale-in {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-scale-in { animation: scale-in 0.2s ease-out; }
      `}</style>
    </div>
  )
}
