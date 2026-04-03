import { useState, useEffect, useCallback } from 'react'
import platformApi from '../../api/platformAxios'
import {
  Building2, Users, UserCheck, CheckCircle2, XCircle,
  RefreshCw, Shield, Calendar, Mail, Phone, AlertTriangle
} from 'lucide-react'

function StatusBadge({ isActive }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold"
      style={
        isActive
          ? { backgroundColor: '#F0FDF4', color: '#16A34A', border: '1px solid #BBF7D0' }
          : { backgroundColor: '#FEF2F2', color: '#DC2626', border: '1px solid #FECACA' }
      }
    >
      {isActive ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
      {isActive ? 'Active' : 'Suspended'}
    </span>
  )
}

function DemoBadge() {
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide"
      style={{
        backgroundColor: 'var(--bg-surface-hover)',
        color: 'var(--text-muted)',
        border: '1px solid var(--border-base)',
      }}
    >
      <Shield size={9} />
      Demo
    </span>
  )
}

function StatCard({ icon: Icon, label, value }) {
  return (
    <div
      className="rounded-2xl border p-5 flex items-center gap-4 transition-colors duration-200"
      style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-base)' }}
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
        style={{ backgroundColor: 'var(--bg-surface-sub)', color: 'var(--text-primary)' }}
      >
        <Icon size={18} />
      </div>
      <div>
        <p className="text-2xl font-black" style={{ color: 'var(--text-primary)' }}>{value}</p>
        <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>{label}</p>
      </div>
    </div>
  )
}

export default function OrganizationManager() {
  const [orgs, setOrgs] = useState([])
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState(null)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  const fetchOrgs = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await platformApi.get('/organizations')
      setOrgs(res.data.data.organizations)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch organizations')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchOrgs()
  }, [fetchOrgs])

  const handleToggleStatus = async (org) => {
    setToggling(org.id)
    try {
      const res = await platformApi.patch(`/organizations/${org.id}/toggle-status`)
      setOrgs(prev =>
        prev.map(o =>
          o.id === org.id ? { ...o, isActive: res.data.data.isActive } : o
        )
      )
    } catch (err) {
      alert(err.response?.data?.message || 'Toggle failed')
    } finally {
      setToggling(null)
    }
  }

  const filtered = orgs.filter(o =>
    o.gymName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    o.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
    o.owner?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const totalActive = orgs.filter(o => o.isActive).length
  const totalMembers = orgs.reduce((acc, o) => acc + o.totalMembers, 0)

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>
            Platform Overview
          </p>
          <h1 className="text-2xl font-black tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Organization Manager
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Monitor and control all registered gyms across the platform.
          </p>
        </div>
        <button
          onClick={fetchOrgs}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold transition-all disabled:opacity-50"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-base)',
            color: 'var(--text-secondary)',
          }}
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Building2} label="Total Orgs"    value={orgs.length} />
        <StatCard icon={CheckCircle2} label="Active"     value={totalActive} />
        <StatCard icon={XCircle} label="Suspended"       value={orgs.length - totalActive} />
        <StatCard icon={Users} label="Total Members"     value={totalMembers} />
      </div>

      {/* Error state */}
      {error && (
        <div className="flex items-center gap-3 bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] px-4 py-3 rounded-xl text-sm font-medium">
          <AlertTriangle size={16} />
          {error}
        </div>
      )}

      {/* Table card */}
      <div
        className="rounded-2xl border overflow-hidden shadow-sm"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-base)' }}
      >
        {/* Table header / search */}
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-4 border-b"
          style={{ borderColor: 'var(--border-base)' }}
        >
          <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
            All Gyms
            <span
              className="ml-2 px-2 py-0.5 rounded-full text-[11px] font-bold"
              style={{ backgroundColor: 'var(--bg-surface-sub)', color: 'var(--text-muted)' }}
            >
              {filtered.length}
            </span>
          </h2>
          <input
            type="text"
            placeholder="Search gyms, slugs, owners…"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full sm:w-60 rounded-xl px-3.5 py-2 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-black/10"
            style={{
              backgroundColor: 'var(--bg-input)',
              border: '1px solid var(--border-input)',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div className="space-y-0">
            {[1, 2, 3].map(i => (
              <div
                key={i}
                className="px-6 py-5 border-b animate-pulse flex items-center gap-4"
                style={{ borderColor: 'var(--border-light)' }}
              >
                <div className="w-10 h-10 rounded-xl" style={{ backgroundColor: 'var(--bg-surface-hover)' }} />
                <div className="flex-1 space-y-2">
                  <div className="h-3 rounded w-48" style={{ backgroundColor: 'var(--bg-surface-hover)' }} />
                  <div className="h-2 rounded w-32" style={{ backgroundColor: 'var(--bg-surface-hover)' }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Building2 size={32} style={{ color: 'var(--text-muted)' }} />
            <p className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
              {searchQuery ? 'No gyms match your search.' : 'No organizations found.'}
            </p>
          </div>
        )}

        {/* Table rows */}
        {!loading && filtered.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-base)' }}>
                  {['Gym', 'Owner', 'Members', 'Trainers', 'Joined', 'Status', 'Action'].map(h => (
                    <th
                      key={h}
                      className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-surface-sub)' }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((org, idx) => (
                  <tr
                    key={org.id}
                    className="transition-colors duration-150"
                    style={{
                      borderBottom: idx < filtered.length - 1 ? '1px solid var(--border-light)' : 'none',
                    }}
                    onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)'}
                    onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    {/* Gym */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-xs font-black"
                          style={{ backgroundColor: 'var(--bg-surface-sub)', color: 'var(--text-primary)' }}
                        >
                          {org.gymName.charAt(0)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                              {org.gymName}
                            </p>
                            {org.isDemo && <DemoBadge />}
                          </div>
                          <p className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                            /{org.slug}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Owner */}
                    <td className="px-6 py-4">
                      {org.owner ? (
                        <div>
                          <p className="font-medium" style={{ color: 'var(--text-primary)' }}>
                            {org.owner.name}
                          </p>
                          <p className="text-[11px] flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                            <Mail size={10} />
                            {org.owner.email}
                          </p>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>

                    {/* Members */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5">
                        <Users size={13} style={{ color: 'var(--text-muted)' }} />
                        <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {org.totalMembers}
                        </span>
                      </div>
                    </td>

                    {/* Trainers */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5">
                        <UserCheck size={13} style={{ color: 'var(--text-muted)' }} />
                        <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {org.totalTrainers}
                        </span>
                      </div>
                    </td>

                    {/* Joined */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5">
                        <Calendar size={12} style={{ color: 'var(--text-muted)' }} />
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {new Date(org.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric', month: 'short', year: 'numeric'
                          })}
                        </span>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4">
                      <StatusBadge isActive={org.isActive} />
                    </td>

                    {/* Action */}
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleToggleStatus(org)}
                        disabled={toggling === org.id}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold border transition-all disabled:opacity-50"
                        style={{
                          backgroundColor: org.isActive ? '#FEF2F2' : '#F0FDF4',
                          color: org.isActive ? '#DC2626' : '#16A34A',
                          borderColor: org.isActive ? '#FECACA' : '#BBF7D0',
                        }}
                      >
                        {toggling === org.id
                          ? '…'
                          : org.isActive
                            ? 'Suspend'
                            : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Footer note */}
      <p className="text-center text-xs pb-4" style={{ color: 'var(--text-muted)' }}>
        Platform Admin — GymManager &copy; {new Date().getFullYear()}
      </p>
    </div>
  )
}
