import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import TrainerForm from './TrainerForm'
import { Button, Badge, Table, PageHeader, EmptyState, ConfirmModal, LoadingState, Toast } from '../../components/ui'
import { Search, Plus } from 'lucide-react'

function TrainersPage() {
  const [trainers, setTrainers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editTrainer, setEditTrainer] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [toast, setToast] = useState(null)

  useEffect(() => { fetchTrainers() }, [])

  const fetchTrainers = async () => {
    try {
      setLoading(true)
      const res = await api.get('/trainers')
      setTrainers(res.data.data.trainers)
    } catch { setError('Failed to load trainers') }
    finally { setLoading(false) }
  }

  const handleDelete = async () => {
    try {
      await api.delete(`/trainers/${confirmDelete}`)
      setConfirmDelete(null)
      fetchTrainers()
    } catch (err) {
      setConfirmDelete(null)
      const isDemo = err.response?.data?.isDemo;
      setToast({ message: err.response?.data?.message || 'Failed to delete trainer', type: isDemo ? 'demo' : 'error' })
    }
  }

  const filtered = trainers.filter(t =>
    t.userId?.name?.toLowerCase().includes(search.toLowerCase()) ||
    t.userId?.email?.toLowerCase().includes(search.toLowerCase()) ||
    String(t.trainerCode || '').includes(search)
  )

  const navigate = useNavigate()
  const employmentVariant = (e) => e === 'full-time' ? 'info' : e === 'part-time' ? 'warning' : 'default'

  if (loading) return <LoadingState message="Loading trainers..." />
  if (error) return <div className="bg-[#F8F9FA] text-[#000000] text-sm px-4 py-3 rounded-xl border border-[#E5E7EB] font-medium">{error}</div>

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      {confirmDelete && (
        <ConfirmModal
          message="This will permanently delete the trainer."
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
      {showForm && (
        <TrainerForm
          onClose={() => { setShowForm(false); setEditTrainer(null) }}
          onSuccess={fetchTrainers}
          editData={editTrainer}
        />
      )}

      <PageHeader
        title="Trainers"
        count={filtered.length}
        action={
          <Button onClick={() => setShowForm(true)}>
            <Plus size={14} /> Add Trainer
          </Button>
        }
      />

      <div className="relative mb-5 max-w-sm">
        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280]" />
        <input
          type="text"
          placeholder="Search by name, email, or code..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full bg-white border border-[#E5E7EB] rounded-xl pl-9 pr-4 py-2.5 text-sm text-[#000000] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all"
        />
      </div>

      <Table headers={['Name', 'Email', 'Code', 'Specialization', 'Employment', 'Members', 'Actions']}>
        {filtered.length === 0 ? <EmptyState message="No trainers found" /> : filtered.map(trainer => (
          <tr key={trainer._id} className="hover:bg-[#F8F9FA] transition-colors">
            <td className="px-6 py-4 font-semibold text-[#000000] text-sm">{trainer.userId?.name}</td>
            <td className="px-6 py-4 text-[#6B7280] text-sm">{trainer.userId?.email}</td>
            <td className="px-6 py-4">
              {trainer.trainerCode
                ? <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#000000] text-white text-sm font-black tracking-widest">{trainer.trainerCode}</span>
                : <span className="text-[#6B7280] text-xs">—</span>}
            </td>
            <td className="px-6 py-4 text-[#6B7280] text-sm font-medium">{trainer.specialization?.join(', ')}</td>
            <td className="px-6 py-4">
              <Badge variant={employmentVariant(trainer.employmentType)}>{trainer.employmentType}</Badge>
            </td>
            <td className="px-6 py-4 text-sm">
              <span className="font-bold text-[#000000]">{trainer.currentMembers}</span>
              <span className="text-[#6B7280] mx-1">/</span>
              <span className="text-[#6B7280] font-medium">{trainer.maxMembers}</span>
            </td>
            <td className="px-6 py-4">
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="sm" onClick={() => navigate(`/trainers/${trainer._id}`)}>View</Button>
                <Button variant="ghost" size="sm" onClick={() => { setEditTrainer(trainer); setShowForm(true) }}>Edit</Button>
                <Button variant="danger" size="sm" onClick={() => setConfirmDelete(trainer._id)}>Delete</Button>
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </div>
  )
}

export default TrainersPage