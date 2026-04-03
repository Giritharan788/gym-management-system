import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import { Badge, Card, LoadingState } from '../../components/ui'
import {
  ArrowLeft,
  Calendar,
  Heart,
  Zap,
  Mail,
  Phone,
  MapPin,
  TrendingUp,
  AlertCircle,
  CheckCircle,
} from 'lucide-react'

function MemberDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [member, setMember] = useState(null)
  const [progressStats, setProgressStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchMemberData = async () => {
      try {
        setLoading(true)

        // Fetch member details
        const memberRes = await api.get(`/members/${id}`)
        const memberData = memberRes.data.data.member

        // Check access: admin can view all, trainer can only view their assigned members
        if (user?.role === 'trainer') {
          const trainerId = user?.id || user?._id
          const memberTrainerId = memberData.assignedTrainerId?._id || memberData.assignedTrainerId
          if (memberTrainerId !== trainerId) {
            setError('You can only view profiles of your assigned members')
            setLoading(false)
            return
          }
        }

        setMember(memberData)

        // Fetch progress stats for this member
        try {
          const progressRes = await api.get(`/progress?memberId=${id}`)
          setProgressStats(progressRes.data.data)
        } catch (err) {
          console.log('No progress data available')
        }
      } catch (err) {
        console.error('Error fetching member details:', err)
        setError(err.response?.data?.message || 'Failed to load member details')
      } finally {
        setLoading(false)
      }
    }

    fetchMemberData()
  }, [id, user?.id, user?.role])

  if (loading) return <LoadingState message="Loading member profile..." />

  if (error) {
    return (
      <div className="bg-[#F8F9FA] text-[#000000] text-sm px-4 py-3 rounded-xl border border-[#E5E7EB] font-medium">
        {error}
      </div>
    )
  }

  if (!member) return null

  const membershipStatus =
    member.membershipStatus === 'active'
      ? 'success'
      : member.membershipStatus === 'expired'
        ? 'danger'
        : 'warning'

  const daysUntilExpiry = Math.ceil(
    (new Date(member.subscriptionEnd) - new Date()) / (1000 * 60 * 60 * 24)
  )

  const isExpiringSoon = daysUntilExpiry <= 7 && daysUntilExpiry > 0
  const isExpired = daysUntilExpiry <= 0

  return (
    <div>
      {/* Back button + header */}
      <div className="mb-6">
        <button
          onClick={() => navigate('/members')}
          className="flex items-center gap-1.5 text-sm font-medium text-[#6B7280] hover:text-[#000000] transition-colors mb-4"
        >
          <ArrowLeft size={14} /> Back to Members
        </button>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-[#000000] tracking-tight sm:text-2xl">
              {member.userId?.name}
            </h1>
            <p className="text-sm font-medium text-[#6B7280] mt-0.5 flex items-center gap-1.5">
              <Mail size={12} /> {member.userId?.email}
            </p>
          </div>
          <Badge variant={membershipStatus}>
            {member.membershipStatus}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left column — membership info */}
        <div className="lg:col-span-1 space-y-4">
          {/* Subscription Status */}
          <Card className="p-5">
            <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Calendar size={12} /> Subscription
            </p>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-[#6B7280] font-medium">Type</p>
                <p className="text-sm font-semibold text-[#000000] capitalize">
                  {member.membershipType}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280] font-medium">Expires</p>
                <p className="text-sm font-semibold text-[#000000]">
                  {new Date(member.subscriptionEnd).toLocaleDateString('en-GB')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {isExpired ? (
                  <>
                    <AlertCircle size={16} className="text-[#DC2626]" />
                    <span className="text-sm font-medium text-[#DC2626]">
                      Expired {Math.abs(daysUntilExpiry)} days ago
                    </span>
                  </>
                ) : isExpiringSoon ? (
                  <>
                    <AlertCircle size={16} className="text-[#D97706]" />
                    <span className="text-sm font-medium text-[#D97706]">
                      Expires in {daysUntilExpiry} days
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle size={16} className="text-[#16A34A]" />
                    <span className="text-sm font-medium text-[#16A34A]">
                      Active for {daysUntilExpiry} days
                    </span>
                  </>
                )}
              </div>
            </div>
          </Card>

          {/* Physical Info */}
          <Card className="p-5">
            <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Heart size={12} /> Physical Info
            </p>
            <div className="space-y-2">
              <div>
                <p className="text-xs text-[#6B7280] font-medium">Height</p>
                <p className="text-sm font-semibold text-[#000000]">
                  {member.height ? `${member.height} cm` : 'Not recorded'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280] font-medium">Initial Weight</p>
                <p className="text-sm font-semibold text-[#000000]">
                  {member.initialWeight ? `${member.initialWeight} kg` : 'Not recorded'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280] font-medium">Blood Group</p>
                <p className="text-sm font-semibold text-[#000000]">
                  {member.bloodGroup || 'Not recorded'}
                </p>
              </div>
            </div>
          </Card>

          {/* Member Code */}
          <Card className="p-5">
            <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">
              Member Code
            </p>
            <div className="bg-[#000000] text-white border border-[#000000] rounded-lg px-3 py-2 text-center">
              <p className="text-lg font-black text-white">#{member.memberCode}</p>
            </div>
          </Card>
        </div>

        {/* Right column — trainer assignment and progress */}
        <div className="lg:col-span-2 space-y-4">
          {/* Assigned Trainer */}
          <Card className="p-5">
            <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Zap size={12} /> Assigned Trainer
            </p>
            {member.assignedTrainerId ? (
              <div className="bg-[#F8F9FA] rounded-xl p-4 border border-[#E5E7EB]">
                <p className="text-sm font-semibold text-[#000000]">
                  {member.assignedTrainerId.name || 'Unknown Trainer'}
                </p>
                <p className="text-xs text-[#6B7280] mt-1">
                  {member.assignedTrainerId.email || 'No email'}
                </p>
                {member.assignedTrainerId.specialization && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {member.assignedTrainerId.specialization.map((spec) => (
                      <Badge key={spec} variant="info">
                        {spec}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-4 text-[#6B7280] text-sm font-medium">
                No trainer currently assigned
              </div>
            )}
          </Card>

          {/* Progress Summary */}
          {progressStats && progressStats.logs && progressStats.logs.length > 0 ? (
            <Card className="p-5">
              <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <TrendingUp size={12} /> Recent Progress
              </p>
              <div className="space-y-2">
                {progressStats.logs.slice(0, 3).map((log, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 bg-[#F8F9FA] rounded-lg border border-[#E5E7EB]"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#6B7280] uppercase">
                        {new Date(log.date).toLocaleDateString('en-GB')}
                      </p>
                      <p className="text-sm font-semibold text-[#000000] mt-0.5">
                        {log.currentWeight ? `${log.currentWeight} kg` : 'No data'}
                      </p>
                    </div>
                    {log.currentWeight && member.initialWeight && (
                      <div className="text-right">
                        <p className="text-xs text-[#6B7280] font-medium">Change</p>
                        <p
                          className={`text-sm font-bold ${
                            log.currentWeight < member.initialWeight
                              ? 'text-[#16A34A]'
                              : log.currentWeight > member.initialWeight
                                ? 'text-[#DC2626]'
                                : 'text-[#6B7280]'
                          }`}
                        >
                          {Math.abs(log.currentWeight - member.initialWeight).toFixed(1)} kg{' '}
                          {log.currentWeight < member.initialWeight ? '↓' : '↑'}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          ) : (
            <Card className="p-5">
              <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-3">
                <TrendingUp size={14} className="text-[#6B7280]" />
                Progress
              </p>
              <div className="text-center py-8 text-[#6B7280]">
                <p className="text-sm font-medium">No progress records yet</p>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

export default MemberDetailPage
