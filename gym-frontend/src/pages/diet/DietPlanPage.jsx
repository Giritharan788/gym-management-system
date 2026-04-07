import { useState, useEffect } from 'react'
import api from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import DietPlanForm from './DietPlanForm'
import { Card, Badge, Button, PageHeader, EmptyState, ConfirmModal, LoadingState, Toast } from '../../components/ui'
import { Plus, Trash2, Pencil, UtensilsCrossed } from 'lucide-react'

const MEAL_LABELS = {
  breakfast: '🌅 Breakfast',
  midMorning: '🍎 Mid-Morning',
  lunch: '🍛 Lunch',
  evening: '☕ Evening',
  dinner: '🌙 Dinner'
}

const DIET_TYPE_BADGE = {
  veg: { label: '🥬 Vegetarian', className: 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]' },
  nonveg: { label: '🍗 Non-Vegetarian', className: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]' }
}

function DietPlanPage() {
  const [plans, setPlans] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editData, setEditData] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [filterMemberId, setFilterMemberId] = useState('')
  const [expandedPlanId, setExpandedPlanId] = useState(null)
  const [toast, setToast] = useState(null)

  const { user } = useAuth()
  const role = user?.role

  useEffect(() => { fetchPlans(); if (role !== 'member') fetchMembers() }, [filterMemberId])

  const fetchPlans = async () => {
    try {
      setLoading(true)
      if (role === 'member') {
        try {
          const res = await api.get('/diet-plans/my-plan')
          setPlans(res.data.data.plans || [])
        } catch (err) {
          if (err.response?.status === 404) setPlans([])
          else setError('Failed to load diet plan')
        }
      } else {
        const res = await api.get('/diet-plans', {
          params: filterMemberId ? { memberId: filterMemberId } : {}
        })
        setPlans(res.data.data.plans)
      }
    } catch { setError('Failed to load diet plans') }
    finally { setLoading(false) }
  }

  const fetchMembers = async () => {
    try {
      const res = await api.get('/members', { params: { limit: 200 } })
      setMembers(res.data.data.members)
    } catch { /* ignore */ }
  }

  const handleDelete = async () => {
    try {
      await api.delete(`/diet-plans/${confirmDelete}`)
      setConfirmDelete(null)
      fetchPlans()
    } catch (err) {
      setConfirmDelete(null)
      const isDemo = err.response?.data?.isDemo;
      setToast({ message: err.response?.data?.message || 'Failed to delete diet plan', type: isDemo ? 'demo' : 'error' })
    }
  }

  if (loading) return <LoadingState message="Loading diet plans..." />
  if (error) return <div className="bg-[#F8F9FA] text-[#000000] text-sm px-4 py-3 rounded-xl border border-[#E5E7EB] font-medium">{error}</div>

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      {confirmDelete && (
        <ConfirmModal message="This will delete this diet plan." onConfirm={handleDelete} onCancel={() => setConfirmDelete(null)} />
      )}
      {showForm && (
        <DietPlanForm
          onClose={() => { setShowForm(false); setEditData(null) }}
          onSuccess={fetchPlans}
          editData={editData}
          members={members}
        />
      )}

      <PageHeader
        title={role === 'member' ? 'My Diet Plans' : 'Diet Plans'}
        count={role !== 'member' ? plans.length : undefined}
        action={
          role === 'trainer' && (
            <Button onClick={() => setShowForm(true)}>
              <Plus size={14} /> Create Plan
            </Button>
          )
        }
      />

      {role !== 'member' && (
        <div className="mb-5">
          <select
            value={filterMemberId}
            onChange={e => setFilterMemberId(e.target.value)}
            className="bg-white border border-[#E5E7EB] rounded-xl px-3.5 py-2.5 text-sm text-[#000000] font-medium focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all"
          >
            <option value="">All Members</option>
            {members.map(m => (
              <option key={m._id} value={m._id}>{m.userId?.name}</option>
            ))}
          </select>
        </div>
      )}

      {plans.length === 0 ? (
        <Card className="p-12 text-center">
          <UtensilsCrossed size={40} className="text-[#2A2A2A] mx-auto mb-3" />
          <p className="text-[#6B7280] font-medium">
            {role === 'member'
              ? 'No diet plan assigned to you yet. Your trainer will create one for you.'
              : 'No diet plans found.'
            }
          </p>
        </Card>
      ) : (
        <div className="space-y-5">
          {plans.map(plan => {
            const isExpanded = expandedPlanId === plan._id
            const dietBadge = DIET_TYPE_BADGE[plan.dietType] || DIET_TYPE_BADGE.veg
            return (
              <Card key={plan._id} className="overflow-hidden">
                <div
                  className="px-6 py-4 border-b border-[#E5E7EB] bg-[#F8F9FA] flex items-center justify-between cursor-pointer"
                  onClick={() => setExpandedPlanId(isExpanded ? null : plan._id)}
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="font-bold text-[#000000]">{plan.planName}</h3>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${dietBadge.className}`}>
                        {dietBadge.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      {role !== 'member' && (
                        <span className="text-xs text-[#6B7280] font-medium">
                          For: {plan.memberId?.userId?.name}
                        </span>
                      )}
                      <span className="text-xs text-[#6B7280] font-medium">
                        By: {plan.trainerId?.name}
                      </span>
                      <Badge variant="success">{plan.days?.length || 0} days</Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {role === 'trainer' && (
                      <>
                        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setEditData(plan); setShowForm(true) }}>
                          <Pencil size={13} />
                        </Button>
                        <Button variant="danger" size="sm" onClick={(e) => { e.stopPropagation(); setConfirmDelete(plan._id) }}>
                          <Trash2 size={13} />
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {(isExpanded || role === 'member') && (
                  <div className="p-6">
                    {plan.generalNotes && (
                      <div className="bg-[#F8F9FA] border border-[#E5E7EB] rounded-lg px-4 py-3 mb-5">
                        <p className="text-xs font-bold text-[#6B7280] uppercase mb-1">General Notes</p>
                        <p className="text-sm text-[#6B7280] whitespace-pre-line">{plan.generalNotes}</p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {plan.days?.sort((a, b) => a.dayNumber - b.dayNumber).map(day => (
                        <div key={day.dayNumber} className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
                          <div className="bg-[#000000] text-white border border-[#000000] px-4 py-2.5 border-b border-[#E5E7EB]">
                            <p className="text-xs font-bold text-white uppercase">
                              Day {day.dayNumber} — {day.dayName}
                            </p>
                          </div>
                          <div className="p-4 space-y-3">
                            {Object.entries(MEAL_LABELS).map(([key, label]) => (
                              <div key={key}>
                                <p className="text-xs font-semibold text-[#6B7280] mb-0.5">{label}</p>
                                <p className="text-sm text-[#000000] whitespace-pre-line">
                                  {day.meals?.[key] || <span className="text-[#6B7280]">—</span>}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default DietPlanPage
