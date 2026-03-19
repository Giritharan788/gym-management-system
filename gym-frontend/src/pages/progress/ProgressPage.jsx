import { useState, useEffect } from 'react'
import api from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import ProgressForm from './ProgressForm'
import { Button, Badge, Table, PageHeader, EmptyState, ConfirmModal, LoadingState } from '../../components/ui'
import { Plus } from 'lucide-react'

function ProgressPage() {
  const [logs, setLogs] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterMemberId, setFilterMemberId] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editData, setEditData] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const { user } = useAuth()
  const role = user?.role

  useEffect(() => { fetchLogs(); fetchMembers() }, [filterMemberId])

  const fetchLogs = async () => {
    try {
      setLoading(true)
      const res = await api.get('/progress', {
        params: filterMemberId ? { memberId: filterMemberId } : {}
      })
      setLogs(res.data.data.logs)
    } catch { setError('Failed to load progress logs') }
    finally { setLoading(false) }
  }

  const fetchMembers = async () => {
    try {
      const res = await api.get('/members')
      setMembers(res.data.data.members)
    } catch { console.error('Failed to load members') }
  }

  const handleDelete = async () => {
    try {
      await api.delete(`/progress/${confirmDelete}`)
      setConfirmDelete(null)
      fetchLogs()
    } catch { setConfirmDelete(null) }
  }

  if (loading) return <LoadingState message="Loading progress logs..." />
  if (error) return <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-xl border border-red-200 font-medium">{error}</div>

  return (
    <div>
      {confirmDelete && (
        <ConfirmModal
          message="This will permanently delete this progress log."
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
      {showForm && (
        <ProgressForm
          onClose={() => { setShowForm(false); setEditData(null) }}
          onSuccess={fetchLogs}
          editData={editData}
          members={members}
        />
      )}

      <PageHeader
        title="Progress Logs"
        count={logs.length}
        action={
          (role === 'trainer' || role === 'member') && (
            <Button onClick={() => setShowForm(true)}>
              <Plus size={14} /> Add Log
            </Button>
          )
        }
      />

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

      <Table headers={['Member', 'Date', 'Weight', 'Logged By', 'Actions']}>
        {logs.length === 0 ? <EmptyState message="No progress logs found" /> : logs.map(log => (
          <tr key={log._id} className="hover:bg-zinc-50 transition-colors">
            <td className="px-6 py-4 font-semibold text-zinc-900 text-sm">{log.memberId?.userId?.name}</td>
            <td className="px-6 py-4 text-zinc-700 text-sm font-medium">{new Date(log.date).toLocaleDateString()}</td>
            <td className="px-6 py-4 text-sm">
              <span className="font-bold text-zinc-900">{log.weight}</span>
              <span className="text-zinc-600 ml-1 font-medium">kg</span>
            </td>
            <td className="px-6 py-4 text-sm">
              {log.trainerId ? <Badge variant="info">Trainer</Badge> : <Badge variant="default">Self</Badge>}
            </td>
            <td className="px-6 py-4">
              <div className="flex items-center gap-1">
                {(role === 'trainer' || role === 'member') && (
                  <Button variant="ghost" size="sm" onClick={() => { setEditData(log); setShowForm(true) }}>Edit</Button>
                )}
                <Button variant="danger" size="sm" onClick={() => setConfirmDelete(log._id)}>Delete</Button>
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </div>
  )
}

export default ProgressPage