import { useState, useEffect } from 'react'
import api from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import WorkoutPlanForm from './WorkoutPlanForm'
import { Card, Badge, Button, PageHeader, EmptyState, ConfirmModal, LoadingState, Toast } from '../../components/ui'
import Pagination from '../../components/ui/Pagination'
import { Plus, ChevronDown, ChevronUp } from 'lucide-react'

const ITEMS_PER_PAGE = 15

function WorkoutPage() {
  const [plans, setPlans] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterMemberId, setFilterMemberId] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editData, setEditData] = useState(null)
  const [expandedPlanId, setExpandedPlanId] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [toast, setToast] = useState(null)

  const [currentPage, setCurrentPage] = useState(1)
  const [pagination, setPagination] = useState({ totalPages: 1, totalPlans: 0 })

  const { user } = useAuth()
  const role = user?.role

  useEffect(() => {
    fetchPlans()
    if (role !== 'member') fetchMembers()
  }, [filterMemberId, currentPage])

  useEffect(() => {
    setCurrentPage(1)
  }, [filterMemberId])

  const fetchPlans = async () => {
    try {
      setLoading(true)
      if (role === 'member') {
        try {
          const res = await api.get('/workout-plans/my-plan')
          const plan = res.data.data.plan
          setPlans(plan ? [plan] : [])
          setPagination({ totalPages: 1, totalPlans: plan ? 1 : 0 })
        } catch (err) {
          if (err.response?.status === 404) {
            setPlans([])
            setPagination({ totalPages: 1, totalPlans: 0 })
          } else {
            setError('Failed to load workout plans')
          }
        }
      } else {
        const params = { page: currentPage, limit: ITEMS_PER_PAGE }
        if (filterMemberId) params.memberId = filterMemberId
        const res = await api.get('/workout-plans', { params })
        setPlans(res.data.data.plans)
        setPagination(res.data.data.pagination)
      }
    } catch { setError('Failed to load workout plans') }
    finally { setLoading(false) }
  }

  const fetchMembers = async () => {
    try {
      const res = await api.get('/members', { params: { limit: 200 } })
      setMembers(res.data.data.members)
    } catch { console.error('Failed to load members') }
  }

  const handleDelete = async () => {
    try {
      await api.delete(`/workout-plans/${confirmDelete}`)
      setConfirmDelete(null)
      fetchPlans()
    } catch (err) {
      setConfirmDelete(null)
      const isDemo = err.response?.data?.isDemo;
      setToast({ message: err.response?.data?.message || 'Failed to delete workout plan', type: isDemo ? 'demo' : 'error' })
    }
  }

  const toggleExpand = (id) => setExpandedPlanId(expandedPlanId === id ? null : id)

  const handlePageChange = (page) => {
    setCurrentPage(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (loading) return <LoadingState message="Loading workout plans..." />
  if (error) return <div className="bg-[#F8F9FA] text-[#000000] text-sm px-4 py-3 rounded-xl border border-[#E5E7EB] font-medium">{error}</div>

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      {confirmDelete && (
        <ConfirmModal
          message="This will deactivate the workout plan."
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
      {showForm && (
        <WorkoutPlanForm
          onClose={() => { setShowForm(false); setEditData(null) }}
          onSuccess={fetchPlans}
          editData={editData}
          members={members}
        />
      )}

      <PageHeader
        title={role === 'member' ? 'My Workout Plan' : 'Workout Plans'}
        count={role !== 'member' ? pagination.totalPlans : undefined}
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
            {members.map(m => <option key={m._id} value={m._id}>{m.userId?.name}</option>)}
          </select>
        </div>
      )}

      <div className="space-y-3">
        {plans.length === 0 ? (
          <Card className="p-12 text-center">
            <p className="text-[#6B7280] text-sm font-medium">
              {role === 'member' ? 'No workout plan assigned to you yet' : 'No workout plans found'}
            </p>
          </Card>
        ) : plans.map(plan => (
          <Card key={plan._id} className="overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4">
              <div>
                <h3 className="font-bold text-[#000000] text-sm">{plan.planName}</h3>
                <p className="text-xs text-[#6B7280] font-medium mt-0.5">
                  {role !== 'member' && `${plan.memberId?.userId?.name} · `}
                  {plan.days.length} day{plan.days.length !== 1 ? 's' : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={plan.isActive ? 'success' : 'default'}>
                  {plan.isActive ? 'Active' : 'Inactive'}
                </Badge>
                <Button variant="ghost" size="sm" onClick={() => toggleExpand(plan._id)}>
                  {expandedPlanId === plan._id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </Button>
                {role === 'trainer' && (
                  <Button variant="ghost" size="sm" onClick={() => { setEditData(plan); setShowForm(true) }}>Edit</Button>
                )}
                {(role === 'admin' || role === 'trainer') && (
                  <Button variant="danger" size="sm" onClick={() => setConfirmDelete(plan._id)}>Delete</Button>
                )}
              </div>
            </div>

            {expandedPlanId === plan._id && (
              <div className="border-t border-[#E5E7EB] px-6 py-5 bg-[#F8F9FA] space-y-3">
                {plan.days.map(day => (
                  <div key={day.dayNumber} className="bg-white rounded-xl p-4 border border-[#E5E7EB]">
                    <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wide mb-2">
                      Day {day.dayNumber} — {day.dayName}
                    </p>
                    <p className="text-sm text-[#6B7280] whitespace-pre-line leading-relaxed">{day.workout}</p>
                  </div>
                ))}
                {plan.generalNotes && (
                  <div className="bg-[#F8F9FA] rounded-xl p-4 border border-[#E5E7EB]">
                    <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wide mb-1">General Notes</p>
                    <p className="text-sm text-[#6B7280]">{plan.generalNotes}</p>
                  </div>
                )}
              </div>
            )}
          </Card>
        ))}
      </div>

      {role !== 'member' && (
        <Pagination
          currentPage={currentPage}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalPlans}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={handlePageChange}
        />
      )}
    </div>
  )
}

export default WorkoutPage