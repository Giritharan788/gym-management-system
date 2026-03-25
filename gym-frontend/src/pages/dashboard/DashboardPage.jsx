import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import { Users, UserCheck, CalendarCheck, Activity, AlertCircle, CheckCircle } from 'lucide-react'
import { LoadingState } from '../../components/ui'

function StatCard({ title, value, icon, iconBg, iconColor, borderColor, description }) {
  const Icon = icon
  return (
    <div className={`bg-white rounded-xl border border-l-4 ${borderColor} p-5 flex items-center gap-4`}>
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
        <Icon size={20} className={iconColor} />
      </div>
      <div>
        <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider">{title}</p>
        <p className="text-3xl font-black text-zinc-900 leading-tight mt-0.5">{value}</p>
        <p className="text-xs font-medium text-zinc-500 mt-0.5">{description}</p>
      </div>
    </div>
  )
}

function DashboardPage() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')

  const loading = user?.role === 'admin' && stats === null && error === ''

  useEffect(() => {
    if (user?.role !== 'admin') {
      return
    }

    api.get('/analytics/dashboard')
      .then(r => setStats(r.data.data))
      .catch(() => setError('Failed to load dashboard'))
  }, [user])

  if (user?.role !== 'admin') return <div className="bg-red-50 border border-red-100 text-red-600 text-sm px-4 py-3 rounded-xl">Unauthorized access</div>
  if (loading) return <LoadingState message="Loading dashboard..." />
  if (error) return <div className="bg-red-50 border border-red-100 text-red-600 text-sm px-4 py-3 rounded-xl">{error}</div>

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-black text-zinc-900 tracking-tight">Dashboard</h1>
        <p className="text-sm font-medium text-zinc-500 mt-0.5">Overview of your gym's activity</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          title="Total Members"
          value={stats?.overview?.totalMembers ?? 0}
          icon={Users}
          iconBg="bg-indigo-100"
          iconColor="text-indigo-600"
          borderColor="border-blue-700"
          description="Registered members"
        />
        <StatCard
          title="Total Trainers"
          value={stats?.overview?.totalTrainers ?? 0}
          icon={UserCheck}
          iconBg="bg-emerald-100"
          iconColor="text-emerald-600"
          borderColor="border-emerald-500"
          description="Active trainers"
        />
        <StatCard
          title="Today's Attendance"
          value={stats?.overview?.todayAttendance ?? 0}
          icon={CalendarCheck}
          iconBg="bg-violet-100"
          iconColor="text-violet-600"
          borderColor="border-violet-500"
          description="Check-ins today"
        />
        <StatCard
          title="Currently In Gym"
          value={stats?.overview?.currentlyInGym ?? 0}
          icon={Activity}
          iconBg="bg-sky-100"
          iconColor="text-sky-600"
          borderColor="border-sky-500"
          description="Members inside right now"
        />
        <StatCard
          title="Expiring Soon"
          value={stats?.overview?.expiringMemberships ?? 0}
          icon={AlertCircle}
          iconBg="bg-amber-100"
          iconColor="text-amber-600"
          borderColor="border-amber-500"
          description="Expiring in 7 days"
        />
        <StatCard
          title="Active Members"
          value={stats?.membershipStatus?.active ?? 0}
          icon={CheckCircle}
          iconBg="bg-teal-100"
          iconColor="text-teal-600"
          borderColor="border-teal-500"
          description="Active memberships"
        />
      </div>
    </div>
  )
}

export default DashboardPage