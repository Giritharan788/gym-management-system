import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import TrainerForm from './TrainerForm'
import { Button, Badge, Table, PageHeader, EmptyState, ConfirmModal, LoadingState } from '../../components/ui'
import { Search, Plus } from 'lucide-react'

function TrainersPage() {
  const [trainers, setTrainers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editTrainer, setEditTrainer] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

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
    } catch { setConfirmDelete(null) }
  }

  const filtered = trainers.filter(t =>
    t.userId?.name?.toLowerCase().includes(search.toLowerCase()) ||
    t.userId?.email?.toLowerCase().includes(search.toLowerCase())
  )

  const navigate = useNavigate()
  const employmentVariant = (e) => e === 'full-time' ? 'info' : e === 'part-time' ? 'warning' : 'default'

  if (loading) return <LoadingState message="Loading trainers..." />
  if (error) return <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-xl border border-red-200 font-medium">{error}</div>

  return (
    <div>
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
        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          placeholder="Search by name or email..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full bg-white border border-zinc-300 rounded-xl pl-9 pr-4 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all"
        />
      </div>

      <Table headers={['Name', 'Email', 'Specialization', 'Employment', 'Members', 'Actions']}>
        {filtered.length === 0 ? <EmptyState message="No trainers found" /> : filtered.map(trainer => (
          <tr key={trainer._id} className="hover:bg-zinc-50 transition-colors">
            <td className="px-6 py-4 font-semibold text-zinc-900 text-sm">{trainer.userId?.name}</td>
            <td className="px-6 py-4 text-zinc-600 text-sm">{trainer.userId?.email}</td>
            <td className="px-6 py-4 text-zinc-700 text-sm font-medium">{trainer.specialization?.join(', ')}</td>
            <td className="px-6 py-4">
              <Badge variant={employmentVariant(trainer.employmentType)}>{trainer.employmentType}</Badge>
            </td>
            <td className="px-6 py-4 text-sm">
              <span className="font-bold text-zinc-900">{trainer.currentMembers}</span>
              <span className="text-zinc-400 mx-1">/</span>
              <span className="text-zinc-600 font-medium">{trainer.maxMembers}</span>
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