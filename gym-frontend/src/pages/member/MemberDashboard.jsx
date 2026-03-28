// gym-frontend/src/pages/member/MemberDashboard.jsx

import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import ProfileEditForm from './ProfileEditForm'
import AnnouncementFeed from '../../components/AnnouncementFeed'
import { Card, Badge, Button, LoadingState, PageHeader } from '../../components/ui'
import {
  User, Calendar, Clock, Activity, TrendingUp,
  Dumbbell, ChevronLeft, ChevronRight, Shield, Pencil
} from 'lucide-react'


// ─── STAT CARD ────────────────────────────────────────────────────────────────
function StatCard({ title, value, icon: Icon, iconBg, iconColor, borderColor, description }) {
  return (
    <div className={`bg-white rounded-xl border border-l-4 ${borderColor} p-5`}>
      <div className="flex items-center gap-4">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
          <Icon size={20} className={iconColor} />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider">{title}</p>
          <p className="text-2xl font-black text-zinc-900 leading-tight mt-0.5 truncate">{value}</p>
        </div>
      </div>
      <div className="mt-3 pl-15">
        <span className="text-xs font-medium text-zinc-500">{description}</span>
      </div>
    </div>
  )
}


// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
function MemberDashboard() {
  const { user } = useAuth()

  // Profile & stats from /members/me
  const [profile, setProfile] = useState(null)
  const [stats, setStats] = useState(null)

  // Attendance history (paginated)
  const [attendances, setAttendances] = useState([])
  const [attPage, setAttPage] = useState(1)
  const [attTotalPages, setAttTotalPages] = useState(1)
  const [attTotal, setAttTotal] = useState(0)

  // Progress quick stats
  const [progressData, setProgressData] = useState(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showEditProfile, setShowEditProfile] = useState(false)

  const ATTENDANCE_LIMIT = 10

  // ── Fetch profile + progress on mount ──────────────────────────────────────
  useEffect(() => {
    fetchDashboardData()
  }, [])

  // ── Fetch attendance whenever page changes ─────────────────────────────────
  useEffect(() => {
    if (profile) fetchAttendance()
  }, [attPage, profile])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)

      // Fetch profile + progress in parallel
      const [profileRes, progressRes] = await Promise.all([
        api.get('/members/me'),
        api.get('/progress/my-progress').catch(() => ({ data: { data: null } }))
      ])

      setProfile(profileRes.data.data.member)
      setStats(profileRes.data.data.stats)

      // Process progress data
      const pData = progressRes.data.data
      if (pData && pData.logs && pData.logs.length > 0) {
        const latest = pData.logs[0]
        const first = pData.logs[pData.logs.length - 1]
        setProgressData({
          totalLogs: pData.totalLogs || pData.logs.length,
          latestWeight: latest.weight,
          weightChange: pData.differences?.weight || null,
          firstWeight: first.weight,
          latestDate: latest.date
        })
      }

    } catch (err) {
      console.error('Dashboard error:', err)
      setError('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  const fetchAttendance = async () => {
    try {
      const res = await api.get('/attendance/my-history', {
        params: { limit: ATTENDANCE_LIMIT, page: attPage }
      })
      const data = res.data.data
      setAttendances(data.attendances || [])
      setAttTotal(data.statistics?.totalVisits || data.attendances?.length || 0)
      setAttTotalPages(Math.ceil((data.statistics?.totalVisits || 0) / ATTENDANCE_LIMIT) || 1)
    } catch (err) {
      console.error('Attendance fetch error:', err)
    }
  }

  // ── Loading / Error ────────────────────────────────────────────────────────
  if (loading) return <LoadingState message="Loading your dashboard..." />
  if (error) return (
    <div className="bg-red-50 border border-red-100 text-red-600 text-sm px-4 py-3 rounded-xl">
      {error}
    </div>
  )

  // ── Derived values ─────────────────────────────────────────────────────────
  const member = profile
  const memberName = member?.userId?.name || user?.name || 'Member'
  const memberEmail = member?.userId?.email || ''
  const membershipType = member?.membershipType || 'monthly'
  const membershipStatus = member?.membershipStatus || 'active'
  const subscriptionEnd = member?.subscriptionEnd
    ? new Date(member.subscriptionEnd).toLocaleDateString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric'
      })
    : '—'
  const subscriptionStart = member?.subscriptionStart
    ? new Date(member.subscriptionStart).toLocaleDateString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric'
      })
    : '—'
  const daysLeft = stats?.daysLeft ?? 0
  const trainerName = member?.assignedTrainerId?.name || 'Not assigned'
  const memberCode = member?.memberCode || '—'

  const statusVariant = membershipStatus === 'active' ? 'success'
    : membershipStatus === 'expired' ? 'danger' : 'warning'

  return (
    <div>
      <PageHeader title={`Welcome, ${memberName.split(' ')[0]}`} />

      {/* ── Announcements ──────────────────────────────────────────────── */}
      <AnnouncementFeed />

      {/* ── Membership Status Banner ──────────────────────────────────── */}
      {membershipStatus !== 'active' && (
        <div className={`mb-6 px-5 py-4 rounded-xl border ${
          membershipStatus === 'expired'
            ? 'bg-red-50 border-red-200 text-red-700'
            : 'bg-amber-50 border-amber-200 text-amber-700'
        }`}>
          <p className="text-sm font-semibold">
            {membershipStatus === 'expired'
              ? '⚠️ Your membership has expired. Please contact the front desk to renew.'
              : '⏸️ Your membership is currently paused.'}
          </p>
        </div>
      )}

      {/* ── Stat Cards ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Membership"
          value={membershipType.charAt(0).toUpperCase() + membershipType.slice(1)}
          icon={Shield}
          iconBg="bg-indigo-100"
          iconColor="text-indigo-600"
          borderColor="border-indigo-500"
          description={<Badge variant={statusVariant}>{membershipStatus}</Badge>}
        />
        <StatCard
          title="Days Left"
          value={daysLeft}
          icon={Calendar}
          iconBg="bg-emerald-100"
          iconColor="text-emerald-600"
          borderColor="border-emerald-500"
          description={`Expires ${subscriptionEnd}`}
        />
        <StatCard
          title="Total Visits"
          value={stats?.totalVisits ?? 0}
          icon={Activity}
          iconBg="bg-sky-100"
          iconColor="text-sky-600"
          borderColor="border-sky-500"
          description={`${stats?.thisMonth ?? 0} this month`}
        />
        <StatCard
          title="Current Weight"
          value={progressData?.latestWeight ? `${progressData.latestWeight} kg` : '—'}
          icon={TrendingUp}
          iconBg="bg-amber-100"
          iconColor="text-amber-600"
          borderColor="border-amber-500"
          description={
            progressData?.weightChange
              ? `${progressData.weightChange > 0 ? '+' : ''}${progressData.weightChange} kg change`
              : 'No progress logged yet'
          }
        />
      </div>

      {showEditProfile && (
        <ProfileEditForm
          profile={profile}
          onClose={() => setShowEditProfile(false)}
          onSuccess={fetchDashboardData}
        />
      )}

      {/* ── Profile Card ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-8">
        <Card className="p-6 lg:col-span-1">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-indigo-100 flex items-center justify-center">
                <User size={24} className="text-indigo-600" />
              </div>
              <div>
                <p className="font-bold text-zinc-900 text-lg">{memberName}</p>
                <p className="text-sm text-zinc-500 font-medium">{memberEmail}</p>
              </div>
            </div>
            <button
              onClick={() => setShowEditProfile(true)}
              className="p-2 rounded-lg text-zinc-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all"
              title="Edit Profile"
            >
              <Pencil size={16} />
            </button>
          </div>

          <div className="space-y-3">
            {[
              { label: 'Member Code', value: memberCode },
              { label: 'Trainer', value: trainerName },
              { label: 'Membership', value: `${membershipType.charAt(0).toUpperCase() + membershipType.slice(1)}` },
              { label: 'Start Date', value: subscriptionStart },
              { label: 'End Date', value: subscriptionEnd },
              { label: 'Height', value: member?.height ? `${member.height} cm` : '—' },
              { label: 'Blood Group', value: member?.bloodGroup || '—' },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-zinc-100 last:border-0">
                <span className="text-xs font-bold text-zinc-500 uppercase tracking-wide">{label}</span>
                <span className="text-sm font-semibold text-zinc-900">{value}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* ── Attendance History Table ─────────────────────────────────── */}
        <Card className="lg:col-span-2 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-800">
              Attendance History
            </h2>
            <span className="text-xs font-medium text-zinc-500">
              {attTotal} total visit{attTotal !== 1 ? 's' : ''}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200">
                  {['Date', 'Check In', 'Check Out', 'Status'].map(h => (
                    <th key={h} className="text-left px-6 py-3.5 text-xs font-bold text-zinc-600 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {attendances.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-16 text-zinc-500 text-sm font-medium">
                      No attendance records yet
                    </td>
                  </tr>
                ) : (
                  attendances.map(record => (
                    <tr key={record._id} className="hover:bg-zinc-50 transition-colors">
                      <td className="px-6 py-4 font-semibold text-zinc-900">
                        {new Date(record.date).toLocaleDateString('en-GB', {
                          day: '2-digit', month: 'short', year: 'numeric'
                        })}
                      </td>
                      <td className="px-6 py-4 text-zinc-700 font-medium">
                        <span className="flex items-center gap-1">
                          <Clock size={11} className="text-zinc-400" />
                          {record.checkInTime}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-zinc-700 font-medium">
                        {record.checkOutTime
                          ? (
                            <span className="flex items-center gap-1">
                              <Clock size={11} className="text-zinc-400" />
                              {record.checkOutTime}
                            </span>
                          )
                          : <span className="text-zinc-400">—</span>
                        }
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={record.checkOutTime ? 'default' : 'success'}>
                          {record.checkOutTime ? 'Completed' : 'Active'}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {attTotalPages > 1 && (
            <div className="px-6 py-4 border-t border-zinc-200 flex items-center justify-between">
              <p className="text-xs font-medium text-zinc-500">
                Page {attPage} of {attTotalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setAttPage(p => p - 1)}
                  disabled={attPage === 1}
                  className="flex items-center gap-1 text-sm font-medium text-zinc-600
                    hover:text-zinc-900 disabled:opacity-40 disabled:cursor-not-allowed
                    bg-white border border-zinc-200 hover:bg-zinc-50 px-3 py-1.5
                    rounded-lg transition-all"
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <button
                  onClick={() => setAttPage(p => p + 1)}
                  disabled={attPage === attTotalPages}
                  className="flex items-center gap-1 text-sm font-medium text-zinc-600
                    hover:text-zinc-900 disabled:opacity-40 disabled:cursor-not-allowed
                    bg-white border border-zinc-200 hover:bg-zinc-50 px-3 py-1.5
                    rounded-lg transition-all"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* ── Quick Actions ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <a
          href="/progress"
          className="bg-indigo-50 border border-indigo-200 rounded-xl p-6 hover:bg-indigo-100 transition-colors cursor-pointer"
        >
          <TrendingUp size={24} className="text-indigo-600 mb-2" />
          <p className="font-semibold text-indigo-900">My Progress</p>
          <p className="text-xs text-indigo-700 mt-1">Track weight & measurements</p>
        </a>

        <a
          href="/workout-plans"
          className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 hover:bg-emerald-100 transition-colors cursor-pointer"
        >
          <Dumbbell size={24} className="text-emerald-600 mb-2" />
          <p className="font-semibold text-emerald-900">My Workout Plan</p>
          <p className="text-xs text-emerald-700 mt-1">View your assigned workout plan</p>
        </a>
      </div>
    </div>
  )
}

export default MemberDashboard
