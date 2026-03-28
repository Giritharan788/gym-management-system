import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import {
  Users,
  UserCheck,
  TrendingUp,
  AlertCircle,
  Activity,
  Clock,
} from 'lucide-react'
import { LoadingState, PageHeader } from '../../components/ui'

function StatCard({ title, value, icon: Icon, iconBg, iconColor, borderColor, description }) {
  const IconComponent = Icon
  return (
    <div className={`bg-white rounded-xl border border-l-4 ${borderColor} p-5 flex items-center gap-4`}>
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
        <IconComponent size={20} className={iconColor} />
      </div>
      <div>
        <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider">{title}</p>
        <p className="text-3xl font-black text-zinc-900 leading-tight mt-0.5">{value}</p>
        <p className="text-xs font-medium text-zinc-500 mt-0.5">{description}</p>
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)

      // First, fetch all trainers to find the current trainer's record
      const trainersRes = await api.get('/trainers')
      const allTrainers = trainersRes.data.data.trainers || []
      
      // Find the current trainer's record by matching userId from auth user data.
      // The auth object uses `id`, while API trainer.userId may be `_id`.
      const currentUserId = user?._id || user?.id

      const currentTrainer = allTrainers.find(t => {
        const trainerUserId = t.userId?._id || t.userId?.id
        return (
          trainerUserId && currentUserId && trainerUserId.toString() === currentUserId.toString()
        )
      })

      if (!currentTrainer) {
        setError('Trainer profile not found')
        setLoading(false)
        return
      }

      // Now fetch the trainer's members using the Trainer document ID
      const membersRes = await api.get(`/trainers/${currentTrainer._id}/members`)
      const trainerMembers = membersRes.data.data.members || []

      // Get today's attendance
      const attendanceRes = await api.get('/attendance/today')
      const todayData = attendanceRes.data.data || {}

      // Calculate stats for trainer's members
      // Pass currentTrainer so we can use its maxMembers for capacity calculation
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

    // Count members checked in today (from trainer's members)
    const checkedInToday = (todayData.todayAttendance || []).filter((att) => {
      return trainerMembers.some((m) => m._id === att.memberId)
    }).length

    // Count expiring memberships (within 7 days)
    const now = new Date()
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

    const expiringMembers = trainerMembers.filter((m) => {
      const expireDate = new Date(m.subscriptionEnd)
      return expireDate >= now && expireDate <= nextWeek
    }).length

    // Capacity = how many of the trainer's max slots are filled
    const maxMembers = currentTrainer.maxMembers || 20
    const capacityUsage = maxMembers > 0 ? Math.round((totalMembers / maxMembers) * 100) : 0

    return {
      totalMembers,
      checkedInToday,
      expiringMembers,
      capacityUsage,
      maxMembers,
    }
  }

  if (loading) return <LoadingState message="Loading your dashboard..." />

  if (error)
    return (
      <div className="bg-red-50 border border-red-100 text-red-600 text-sm px-4 py-3 rounded-xl">
        {error}
      </div>
    )

  return (
    <div>
      <PageHeader
        title="My Dashboard"
        count={stats?.totalMembers}
      />

      {/* Overview Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="My Members"
          value={stats?.totalMembers ?? 0}
          icon={Users}
          iconBg="bg-indigo-100"
          iconColor="text-indigo-600"
          borderColor="border-indigo-500"
          description="Total assigned members"
        />
        <StatCard
          title="Checked In Today"
          value={stats?.checkedInToday ?? 0}
          icon={UserCheck}
          iconBg="bg-emerald-100"
          iconColor="text-emerald-600"
          borderColor="border-emerald-500"
          description="Members in gym right now"
        />
        <StatCard
          title="Expiring Soon"
          value={stats?.expiringMembers ?? 0}
          icon={AlertCircle}
          iconBg="bg-amber-100"
          iconColor="text-amber-600"
          borderColor="border-amber-500"
          description="Within 7 days"
        />
        <StatCard
          title="Capacity Usage"
          value={`${stats?.capacityUsage ?? 0}%`}
          icon={Activity}
          iconBg="bg-sky-100"
          iconColor="text-sky-600"
          borderColor="border-sky-500"
          description={`${stats?.totalMembers ?? 0} of ${stats?.maxMembers ?? 0} slots filled`}
        />
      </div>



      {/* Quick Actions */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        <a
          href="/members"
          className="bg-indigo-50 border border-indigo-200 rounded-xl p-6 hover:bg-indigo-100 transition-colors cursor-pointer"
        >
          <Users size={24} className="text-indigo-600 mb-2" />
          <p className="font-semibold text-indigo-900">View All Members</p>
          <p className="text-xs text-indigo-700 mt-1">See complete member list</p>
        </a>

        <a
          href="/attendance"
          className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 hover:bg-emerald-100 transition-colors cursor-pointer"
        >
          <Clock size={24} className="text-emerald-600 mb-2" />
          <p className="font-semibold text-emerald-900">View Attendance</p>
          <p className="text-xs text-emerald-700 mt-1">View your members' attendance</p>
        </a>

        <a
          href="/progress"
          className="bg-sky-50 border border-sky-200 rounded-xl p-6 hover:bg-sky-100 transition-colors cursor-pointer"
        >
          <TrendingUp size={24} className="text-sky-600 mb-2" />
          <p className="font-semibold text-sky-900">Track Progress</p>
          <p className="text-xs text-sky-700 mt-1">Log member progress data</p>
        </a>
      </div>
    </div>
  )
}

export default TrainerDashboard
