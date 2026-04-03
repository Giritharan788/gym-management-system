import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import {
  Users, UserCheck, TrendingUp, AlertCircle, Activity, Clock,
} from 'lucide-react'
import { LoadingState, PageHeader } from '../../components/ui'

function StatCard({ title, value, icon: Icon, accentBorder, description, iconColor }) {
  return (
    <div className={`bg-white rounded-xl border border-[#E5E7EB] p-5 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow duration-200 ${accentBorder || ''}`}>
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconColor === 'blue' ? 'bg-[#EFF6FF] text-[#2563EB]' : iconColor === 'amber' ? 'bg-[#FFFBEB] text-[#D97706]' : iconColor === 'green' ? 'bg-[#F0FDF4] text-[#16A34A]' : iconColor === 'red' ? 'bg-[#FEF2F2] text-[#DC2626]' : 'bg-[#F8F9FA] text-[#6B7280]'}`}>
        <Icon size={20} />
      </div>
      <div>
        <p className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">{title}</p>
        <p className="text-3xl font-black text-[#000000] leading-tight mt-0.5">{value}</p>
        <p className="text-xs font-medium text-[#6B7280] mt-0.5">{description}</p>
      </div>
    </div>
  )
}

function TrainerDashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      const trainersRes = await api.get('/trainers')
      const allTrainers = trainersRes.data.data.trainers || []
      const currentUserId = user?._id || user?.id

      const currentTrainer = allTrainers.find(t => {
        const trainerUserId = t.userId?._id || t.userId?.id
        return trainerUserId && currentUserId && trainerUserId.toString() === currentUserId.toString()
      })

      if (!currentTrainer) {
        setError('Trainer profile not found')
        setLoading(false)
        return
      }

      const membersRes = await api.get(`/trainers/${currentTrainer._id}/members`)
      const trainerMembers = membersRes.data.data.members || []
      const attendanceRes = await api.get('/attendance/today')
      const todayData = attendanceRes.data.data || {}

      const stats = calculateStats(trainerMembers, todayData, currentTrainer)
      setStats(stats)
    } catch (err) {
      console.error('Error fetching dashboard data:', err)
      setError('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  const calculateStats = (trainerMembers, todayData, currentTrainer) => {
    const totalMembers = trainerMembers.length
    const checkedInToday = (todayData.todayAttendance || []).filter((att) =>
      trainerMembers.some((m) => m._id === att.memberId)
    ).length

    const now = new Date()
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
    const expiringMembers = trainerMembers.filter((m) => {
      const expireDate = new Date(m.subscriptionEnd)
      return expireDate >= now && expireDate <= nextWeek
    }).length

    const maxMembers = currentTrainer.maxMembers || 20
    const capacityUsage = maxMembers > 0 ? Math.round((totalMembers / maxMembers) * 100) : 0

    return { totalMembers, checkedInToday, expiringMembers, capacityUsage, maxMembers }
  }

  if (loading) return <LoadingState message="Loading your dashboard..." />
  if (error) return <div className="bg-[#F8F9FA] border border-[#E5E7EB] text-[#000000] text-sm px-4 py-3 rounded-xl">{error}</div>

  return (
    <div className="animate-fade-in">
      <PageHeader title="My Dashboard" count={stats?.totalMembers} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="My Members"
          value={stats?.totalMembers ?? 0}
          icon={Users}
          iconColor="blue"
          description="Total assigned members"
        />
        <StatCard
          title="Checked In Today"
          value={stats?.checkedInToday ?? 0}
          icon={UserCheck}
          iconColor="green"
          description="Members in gym right now"
        />
        <StatCard
          title="Expiring Soon"
          value={stats?.expiringMembers ?? 0}
          icon={AlertCircle}
          iconColor="amber"
          description="Within 7 days"
        />
        <StatCard
          title="Capacity Usage"
          value={`${stats?.capacityUsage ?? 0}%`}
          icon={Activity}
          iconColor={stats?.capacityUsage >= 90 ? 'red' : stats?.capacityUsage >= 60 ? 'amber' : 'green'}
          accentBorder={stats?.capacityUsage >= 90 ? 'border-l-4 border-l-[#DC2626]' : stats?.capacityUsage >= 60 ? 'border-l-4 border-l-[#D97706]' : 'border-l-4 border-l-[#16A34A]'}
          description={`${stats?.totalMembers ?? 0} of ${stats?.maxMembers ?? 0} slots filled`}
        />
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        <a
          href="/members"
          className="bg-white border border-[#E5E7EB] rounded-xl p-6 hover:border-[#D1D5DB] hover:shadow-md transition-all duration-200 cursor-pointer group"
        >
          <Users size={24} className="text-[#000000] mb-2 group-hover:text-[#6B7280] transition-colors" />
          <p className="font-semibold text-[#000000]">View All Members</p>
          <p className="text-xs text-[#6B7280] mt-1">See complete member list</p>
        </a>
        <a
          href="/attendance"
          className="bg-white border border-[#E5E7EB] rounded-xl p-6 hover:border-[#D1D5DB] hover:shadow-md transition-all duration-200 cursor-pointer group"
        >
          <Clock size={24} className="text-[#000000] mb-2 group-hover:text-[#6B7280] transition-colors" />
          <p className="font-semibold text-[#000000]">View Attendance</p>
          <p className="text-xs text-[#6B7280] mt-1">View your members' attendance</p>
        </a>
        <a
          href="/progress"
          className="bg-white border border-[#E5E7EB] rounded-xl p-6 hover:border-[#D1D5DB] hover:shadow-md transition-all duration-200 cursor-pointer group"
        >
          <TrendingUp size={24} className="text-[#000000] mb-2 group-hover:text-[#6B7280] transition-colors" />
          <p className="font-semibold text-[#000000]">Track Progress</p>
          <p className="text-xs text-[#6B7280] mt-1">Log member progress data</p>
        </a>
      </div>
    </div>
  )
}

export default TrainerDashboard
