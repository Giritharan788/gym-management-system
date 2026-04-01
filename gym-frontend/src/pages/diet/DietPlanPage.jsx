import { useState, useEffect } from 'react'
import api from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import DietPlanForm from './DietPlanForm'
import { Card, Badge, Button, PageHeader, EmptyState, ConfirmModal, LoadingState } from '../../components/ui'
import { Plus, Trash2, Pencil, UtensilsCrossed } from 'lucide-react'

const MEAL_LABELS = {
  breakfast: '🌅 Breakfast',
  midMorning: '🍎 Mid-Morning',
  lunch: '🍛 Lunch',
  evening: '☕ Evening',
  dinner: '🌙 Dinner'
}

const DIET_TYPE_BADGE = {
  veg: { label: '🥬 Vegetarian', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  nonveg: { label: '🍗 Non-Vegetarian', className: 'bg-red-50 text-red-700 border-red-200' }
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

  const { user } = useAuth()
  const role = user?.role

  useEffect(() => { fetchPlans(); if (role !== 'member') fetchMembers() }, [filterMemberId])

  const fetchPlans = async () => {
    try {
      setLoading(true)
      if (role === 'member') {
        try {
          const res = await api.get('/diet-plans/my-plan')
          // Now returns { plans: [...] } — an array of active plans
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
      // Load all members for the dropdown filter
      const res = await api.get('/members', { params: { limit: 200 } })
      setMembers(res.data.data.members)
    } catch { /* ignore */ }
  }

  const handleDelete = async () => {
    try {
      await api.delete(`/diet-plans/${confirmDelete}`)
      setConfirmDelete(null)
      fetchPlans()
    } catch { setConfirmDelete(null) }
  }

  if (loading) return <LoadingState message="Loading diet plans..." />
  if (error) return <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-xl border border-red-200 font-medium">{error}</div>

  return (
    <div>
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

      {/* Filter (admin/trainer only) */}
      {role !== 'member' && (
        <div className="mb-5">
          <select
            value={filterMemberId}
            onChange={e => setFilterMemberId(e.target.value)}
            className="bg-white border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm text-zinc-800 font-medium focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all"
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
          <UtensilsCrossed size={40} className="text-zinc-300 mx-auto mb-3" />
          <p className="text-zinc-500 font-medium">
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
                {/* Plan header */}
                <div
                  className="px-6 py-4 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between cursor-pointer"
                  onClick={() => setExpandedPlanId(isExpanded ? null : plan._id)}
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="font-bold text-zinc-900">{plan.planName}</h3>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${dietBadge.className}`}>
                        {dietBadge.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      {role !== 'member' && (
                        <span className="text-xs text-zinc-500 font-medium">
                          For: {plan.memberId?.userId?.name}
                        </span>
                      )}
                      <span className="text-xs text-zinc-500 font-medium">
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

                {/* Expanded: show all days */}
                {(isExpanded || role === 'member') && (
                  <div className="p-6">
                    {plan.generalNotes && (
                      <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 mb-5">
                        <p className="text-xs font-bold text-amber-700 uppercase mb-1">General Notes</p>
                        <p className="text-sm text-amber-800 whitespace-pre-line">{plan.generalNotes}</p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {plan.days?.sort((a, b) => a.dayNumber - b.dayNumber).map(day => (
                        <div key={day.dayNumber} className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
                          <div className="bg-indigo-50 px-4 py-2.5 border-b border-indigo-100">
                            <p className="text-xs font-bold text-indigo-700 uppercase">
                              Day {day.dayNumber} — {day.dayName}
                            </p>
                          </div>
                          <div className="p-4 space-y-3">
                            {Object.entries(MEAL_LABELS).map(([key, label]) => (
                              <div key={key}>
                                <p className="text-xs font-semibold text-zinc-500 mb-0.5">{label}</p>
                                <p className="text-sm text-zinc-800 whitespace-pre-line">
                                  {day.meals?.[key] || <span className="text-zinc-400">—</span>}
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
