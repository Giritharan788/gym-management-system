import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import ProfileEditForm from './ProfileEditForm'

import { Card, Badge, Button, LoadingState, PageHeader } from '../../components/ui'
import {
  User, Calendar, Activity, TrendingUp,
  Dumbbell, ChevronLeft, ChevronRight, Shield, Pencil
} from 'lucide-react'


function StatCard({ title, value, icon: Icon, accentBorder, description, iconColor }) {
  return (
    <div className={`bg-white rounded-xl border border-[#E5E7EB] p-5 shadow-sm hover:shadow-md transition-shadow duration-200 ${accentBorder || ''}`}>
      <div className="flex items-center gap-4">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconColor === 'blue' ? 'bg-[#EFF6FF] text-[#2563EB]' : iconColor === 'amber' ? 'bg-[#FFFBEB] text-[#D97706]' : iconColor === 'green' ? 'bg-[#F0FDF4] text-[#16A34A]' : iconColor === 'red' ? 'bg-[#FEF2F2] text-[#DC2626]' : 'bg-[#F8F9FA] text-[#6B7280]'}`}>
          <Icon size={20} />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">{title}</p>
          <p className="text-2xl font-black text-[#000000] leading-tight mt-0.5 truncate">{value}</p>
        </div>
      </div>
      <div className="mt-3 pl-15">
        <span className="text-xs font-medium text-[#6B7280]">{description}</span>
      </div>
    </div>
  )
}


function MemberDashboard() {
  const { user } = useAuth()

  const [profile, setProfile] = useState(null)
  const [stats, setStats] = useState(null)
  const [attendances, setAttendances] = useState([])
  const [attPage, setAttPage] = useState(1)
  const [attTotalPages, setAttTotalPages] = useState(1)
  const [attTotal, setAttTotal] = useState(0)
  const [progressData, setProgressData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showEditProfile, setShowEditProfile] = useState(false)

  const ATTENDANCE_LIMIT = 10

  useEffect(() => {
    fetchDashboardData()
  }, [])

  useEffect(() => {
    if (profile) fetchAttendance()
  }, [attPage, profile])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      const [profileRes, progressRes] = await Promise.all([
        api.get('/members/me'),
        api.get('/progress/my-progress').catch(() => ({ data: { data: null } }))
      ])

      setProfile(profileRes.data.data.member)
      setStats(profileRes.data.data.stats)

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

  if (loading) return <LoadingState message="Loading your dashboard..." />
  if (error) return (
    <div className="bg-[#F8F9FA] border border-[#E5E7EB] text-[#000000] text-sm px-4 py-3 rounded-xl">
      {error}
    </div>
  )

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
    <div className="animate-fade-in">
      <PageHeader title={`Welcome, ${memberName.split(' ')[0]}`} />

      {membershipStatus !== 'active' && (
        <div className={`mb-6 px-5 py-4 rounded-xl border ${
          membershipStatus === 'expired'
            ? 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
            : 'bg-[#FFFBEB] border-[#FDE68A] text-[#D97706]'
        }`}>
          <p className="text-sm font-semibold">
            {membershipStatus === 'expired'
              ? '⚠️ Your membership has expired. Please contact the front desk to renew.'
              : '⏸️ Your membership is currently paused.'}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Membership"
          value={membershipType.charAt(0).toUpperCase() + membershipType.slice(1)}
          icon={Shield}
          iconColor="blue"
          description={<Badge variant={statusVariant}>{membershipStatus}</Badge>}
        />
        <StatCard
          title="Days Left"
          value={daysLeft}
          icon={Calendar}
          iconColor={daysLeft <= 7 ? 'red' : daysLeft <= 30 ? 'amber' : 'green'}
          accentBorder={daysLeft <= 7 ? 'border-l-4 border-l-[#DC2626]' : daysLeft <= 30 ? 'border-l-4 border-l-[#D97706]' : 'border-l-4 border-l-[#16A34A]'}
          description={`Expires ${subscriptionEnd}`}
        />
        <StatCard
          title="Total Visits"
          value={stats?.totalVisits ?? 0}
          icon={Activity}
          iconColor="green"
          description={`${stats?.thisMonth ?? 0} this month`}
        />
        <StatCard
          title="Current Weight"
          value={progressData?.latestWeight ? `${progressData.latestWeight} kg` : '—'}
          icon={TrendingUp}
          iconColor="blue"
          description={
            progressData?.weightChange
              ? <span className={progressData.weightChange < 0 ? 'text-[#16A34A]' : progressData.weightChange > 0 ? 'text-[#DC2626]' : ''}>{progressData.weightChange > 0 ? '+' : ''}{progressData.weightChange} kg change</span>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-8">
        <Card className="p-6 lg:col-span-1">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-[#000000] text-white border border-[#000000] flex items-center justify-center">
                <User size={24} className="text-white" />
              </div>
              <div>
                <p className="font-bold text-[#000000] text-lg">{memberName}</p>
                <p className="text-sm text-[#6B7280] font-medium">{memberEmail}</p>
              </div>
            </div>
            <button
              onClick={() => setShowEditProfile(true)}
              className="p-2 rounded-lg text-[#6B7280] hover:text-[#000000] hover:bg-[#F8F9FA] transition-all"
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
              <div key={label} className="flex items-center justify-between py-2 border-b border-[#E5E7EB] last:border-0">
                <span className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide">{label}</span>
                <span className="text-sm font-semibold text-[#000000]">{value}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-2 overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E5E7EB] bg-[#F8F9FA] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#6B7280]">
              Attendance History
            </h2>
            <span className="text-xs font-medium text-[#6B7280]">
              {attTotal} total visit{attTotal !== 1 ? 's' : ''}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB]">
                  {['Date', 'Check In', 'Check Out', 'Status'].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5]">
                {attendances.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-16 text-[#6B7280] text-sm font-medium">
                      No attendance records yet
                    </td>
                  </tr>
                ) : (
                  attendances.map(record => (
                    <tr key={record._id} className="hover:bg-[#F8F9FA] transition-colors">
                      <td className="px-5 py-4 font-semibold text-[#000000]">
                        {new Date(record.date).toLocaleDateString('en-GB', {
                          day: '2-digit', month: 'short', year: 'numeric'
                        })}
                      </td>
                      <td className="px-5 py-4 text-[#6B7280] font-medium">
                          {record.checkInTime}
                      </td>
                      <td className="px-5 py-4 text-[#6B7280] font-medium">
                          {record.checkOutTime || '—'}
                      </td>
                      <td className="px-5 py-4">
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

          {attTotalPages > 1 && (
            <div className="px-6 py-4 border-t border-[#E5E7EB] flex items-center justify-between">
              <p className="text-xs font-medium text-[#6B7280]">
                Page {attPage} of {attTotalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setAttPage(p => p - 1)}
                  disabled={attPage === 1}
                  className="flex items-center gap-1 text-sm font-medium text-[#6B7280]
                    hover:text-[#000000] disabled:opacity-40 disabled:cursor-not-allowed
                    bg-white border border-[#E5E7EB] hover:bg-[#F8F9FA] px-3 py-1.5
                    rounded-lg transition-all"
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <button
                  onClick={() => setAttPage(p => p + 1)}
                  disabled={attPage === attTotalPages}
                  className="flex items-center gap-1 text-sm font-medium text-[#6B7280]
                    hover:text-[#000000] disabled:opacity-40 disabled:cursor-not-allowed
                    bg-white border border-[#E5E7EB] hover:bg-[#F8F9FA] px-3 py-1.5
                    rounded-lg transition-all"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <a
          href="/progress"
          className="bg-white border border-[#E5E7EB] rounded-xl p-6 hover:border-[#D1D5DB] hover:shadow-md transition-all duration-200 cursor-pointer group"
        >
          <TrendingUp size={24} className="text-[#000000] mb-2 group-hover:text-[#6B7280] transition-colors" />
          <p className="font-semibold text-[#000000]">My Progress</p>
          <p className="text-xs text-[#6B7280] mt-1">Track weight & measurements</p>
        </a>
        <a
          href="/workout-plans"
          className="bg-white border border-[#E5E7EB] rounded-xl p-6 hover:border-[#D1D5DB] hover:shadow-md transition-all duration-200 cursor-pointer group"
        >
          <Dumbbell size={24} className="text-[#000000] mb-2 group-hover:text-[#6B7280] transition-colors" />
          <p className="font-semibold text-[#000000]">My Workout Plan</p>
          <p className="text-xs text-[#6B7280] mt-1">View your assigned workout plan</p>
        </a>
      </div>
    </div>
  )
}

export default MemberDashboard
