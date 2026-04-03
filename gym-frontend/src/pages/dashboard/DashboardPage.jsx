import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import {
  Users, UserCheck, CalendarDays, Activity,
  AlertCircle, ShieldCheck
} from 'lucide-react'
import { LoadingState } from '../../components/ui'

// Classic SaaS style card
function SaasCard({ title, value, icon: Icon, trend, trendUp, tooltip, iconColor }) {
  return (
    <div className="bg-white rounded-xl border border-[#D1D5DB] p-6 flex flex-col justify-between hover:border-[#9CA3AF] transition-colors shadow-md hover:shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-[#6B7280]">{title}</h3>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${iconColor === 'amber' ? 'bg-[#FFFBEB] text-[#D97706]' : iconColor === 'green' ? 'bg-[#F0FDF4] text-[#16A34A]' : iconColor === 'blue' ? 'bg-[#EFF6FF] text-[#2563EB]' : 'bg-[#F8F9FA] text-[#6B7280]'}`}>
          <Icon size={16} />
        </div>
      </div>
      <div>
        <p className="text-3xl font-semibold text-[#000000] tracking-tight">{value}</p>
        {trend && (
          <div className="flex items-center gap-1.5 mt-3">
            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${trendUp ? 'bg-[#F0FDF4] text-[#16A34A]' : 'bg-[#F8F9FA] text-[#6B7280]'}`}>
              {trendUp ? '↑' : '→'} {trend}
            </span>
            <span className="text-[11px] text-[#9CA3AF] font-medium">{tooltip}</span>
          </div>
        )}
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
    if (user?.role !== 'admin') return
    api.get('/analytics/dashboard')
      .then(r => setStats(r.data.data))
      .catch(() => setError('Failed to load dashboard'))
  }, [user])

  if (user?.role !== 'admin') return <div className="p-4 bg-[#F8F9FA] text-[#000000] rounded-lg text-sm">Unauthorized access</div>
  if (loading) return <LoadingState message="Loading dashboard..." />
  if (error) return <div className="p-4 bg-[#F8F9FA] text-[#000000] rounded-lg text-sm">{error}</div>

  return (
    <div className="animate-fade-in max-w-6xl mx-auto pb-10">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-[#000000] tracking-tight">Overview</h1>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <SaasCard
          title="Total Members"
          value={stats?.overview?.totalMembers ?? 0}
          icon={Users}
          iconColor="blue"
          trend="12%" trendUp={true} tooltip="vs last month"
        />
        <SaasCard
          title="Active Memberships"
          value={stats?.membershipStatus?.active ?? 0}
          icon={ShieldCheck}
          iconColor="green"
          trend="94%" trendUp={true} tooltip="retention rate"
        />
        <SaasCard
          title="Total Trainers"
          value={stats?.overview?.totalTrainers ?? 0}
          icon={UserCheck}
          trend="Stable" trendUp={false} tooltip="vs last month"
        />
        <SaasCard
          title="Currently In Gym"
          value={stats?.overview?.currentlyInGym ?? 0}
          icon={Activity}
          iconColor="green"
          trend="Live" trendUp={true} tooltip="tracked correctly"
        />
        <SaasCard
          title="Today's Attendance"
          value={stats?.overview?.todayAttendance ?? 0}
          icon={CalendarDays}
          iconColor="blue"
          trend="8%" trendUp={true} tooltip="vs yesterday"
        />
        <SaasCard
          title="Expiring Soon"
          value={stats?.overview?.expiringMemberships ?? 0}
          icon={AlertCircle}
          iconColor="amber"
          trend="Action required" trendUp={false} tooltip="within 7 days"
        />
      </div>

    </div>
  )
}

export default DashboardPage