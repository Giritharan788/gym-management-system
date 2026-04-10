import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import { Badge, Card, LoadingState } from '../../components/ui'
import { ArrowLeft, Users, Briefcase, Star, Award, Mail, TrendingUp } from 'lucide-react'

function TrainerDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [trainer, setTrainer] = useState(null)
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchAll = async () => {
      try {
        setLoading(true)
        const [trainerRes, membersRes] = await Promise.all([
          api.get(`/trainers/${id}`),
          api.get(`/trainers/${id}/members`)
        ])
        setTrainer(trainerRes.data.data.trainer)
        setMembers(membersRes.data.data.members)
      } catch {
        setError('Failed to load trainer details')
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [id])

  if (loading) return <LoadingState message="Loading trainer profile..." />
  if (error) return <div className="bg-[#F8F9FA] text-[#000000] text-sm px-4 py-3 rounded-xl border border-[#E5E7EB] font-medium">{error}</div>
  if (!trainer) return null

  const employmentVariant = (e) => e === 'full-time' ? 'info' : e === 'part-time' ? 'warning' : 'default'
  const maxCapacity = trainer.maxMembers && trainer.maxMembers > 0 ? trainer.maxMembers : 1
  const capacityPercent = Math.round((members.length / maxCapacity) * 100)

  return (
    <div>
      {/* Back button + header */}
      <div className="mb-6">
        <button
          onClick={() => navigate('/trainers')}
          className="flex items-center gap-1.5 text-sm font-medium text-[#6B7280] hover:text-[#000000] transition-colors mb-4"
        >
          <ArrowLeft size={14} /> Back to Trainers
        </button>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-[#000000] tracking-tight sm:text-2xl">
              {trainer.userId?.name}
            </h1>
            <p className="text-sm font-medium text-[#6B7280] mt-0.5 flex items-center gap-1.5">
              <Mail size={12} /> {trainer.userId?.email}
            </p>
          </div>
          <Badge variant={employmentVariant(trainer.employmentType)}>
            {trainer.employmentType}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Left column — profile info */}
        <div className="lg:col-span-1 space-y-4">

          {/* Capacity card */}
          <Card className="p-5">
            <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Users size={12} /> Member Capacity
            </p>
            <div className="flex items-end gap-2 mb-3">
              <span className="text-3xl font-black text-[#000000]">{members.length}</span>
              <span className="text-[#6B7280] font-medium mb-1">/ {trainer.maxMembers}</span>
            </div>
            {/* Progress bar */}
            <div className="w-full bg-[#E5E7EB] rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${
                  capacityPercent >= 90 ? 'bg-[#DC2626]' :
                  capacityPercent >= 60 ? 'bg-[#D97706]' : 'bg-[#16A34A]'
                }`}
                style={{ width: `${capacityPercent}%` }}
              />
            </div>
            <p className="text-xs text-[#6B7280] font-medium mt-2">{capacityPercent}% capacity used</p>
          </Card>

          {/* Reception Code */}
          <Card className="p-5">
            <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-3">
              Reception Code
            </p>
            {trainer.trainerCode ? (
              <span className="inline-flex items-center px-4 py-2 rounded-xl bg-[#000000] text-white text-3xl font-black tracking-widest">
                {trainer.trainerCode}
              </span>
            ) : (
              <p className="text-sm text-[#6B7280]">No code assigned</p>
            )}
            <p className="text-xs text-[#6B7280] font-medium mt-2">
              Use this code at reception for check-in
            </p>
          </Card>

          {/* Experience */}
          <Card className="p-5">
            <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Briefcase size={12} /> Experience
            </p>
            <p className="text-2xl font-black text-[#000000]">
              {trainer.experience}
              <span className="text-sm font-medium text-[#6B7280] ml-1">years</span>
            </p>
          </Card>

          {/* Specializations */}
          {trainer.specialization?.length > 0 && (
            <Card className="p-5">
              <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Star size={12} /> Specializations
              </p>
              <div className="flex flex-wrap gap-2">
                {trainer.specialization.map(s => (
                  <Badge key={s} variant="info">{s}</Badge>
                ))}
              </div>
            </Card>
          )}

          {/* Certifications */}
          {trainer.certifications?.length > 0 && (
            <Card className="p-5">
              <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Award size={12} /> Certifications
              </p>
              <div className="flex flex-wrap gap-2">
                {trainer.certifications.map(c => (
                  <Badge key={c} variant="default">{c}</Badge>
                ))}
              </div>
            </Card>
          )}

          {/* Bio */}
          {trainer.bio && (
            <Card className="p-5">
              <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">Bio</p>
              <p className="text-sm text-[#6B7280] leading-relaxed">{trainer.bio}</p>
            </Card>
          )}
        </div>

        {/* Right column — assigned members */}
        <div className="lg:col-span-2">
          <Card className="overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB] bg-[#F8F9FA] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#6B7280] flex items-center gap-2">
                <TrendingUp size={14} className="text-[#6B7280]" />
                Assigned Members
              </h2>
              <Badge variant={members.length === 0 ? 'default' : 'success'}>
                {members.length} member{members.length !== 1 ? 's' : ''}
              </Badge>
            </div>
            <div className='overflow-auto'>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB]">
                  {['Name', 'Email', 'Code', 'Membership', 'Status'].map(h => (
                    <th key={h} className="text-left px-6 py-3.5 text-xs font-bold text-[#6B7280] uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5]">
                {members.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-16 text-[#6B7280] text-sm font-medium">
                      No members assigned yet
                    </td>
                  </tr>
                ) : members.map(member => (
                  <tr key={member._id} className="hover:bg-[#F8F9FA] transition-colors">
                    <td className="px-6 py-4 font-semibold text-[#000000]">{member.userId?.name}</td>
                    <td className="px-6 py-4 text-[#6B7280]">{member.userId?.email}</td>
                    <td className="px-6 py-4">
                      {member.memberCode
                        ? <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#000000] text-white border border-[#000000]  text-sm font-black tracking-widest border border-[#E5E7EB]">{member.memberCode}</span>
                        : <span className="text-[#6B7280] text-xs">—</span>}
                    </td>
                    <td className="px-6 py-4 text-[#6B7280] font-medium capitalize">{member.membershipType}</td>
                    <td className="px-6 py-4">
                      <Badge variant={member.membershipStatus === 'active' ? 'success' : member.membershipStatus === 'expired' ? 'danger' : 'warning'}>
                        {member.membershipStatus}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default TrainerDetailPage