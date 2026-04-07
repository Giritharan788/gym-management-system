import { useState, useEffect } from 'react'
import api from '../../api/axios'
import { Card, Badge, Button, PageHeader, FormModal, Input, Select, Textarea, ConfirmModal, LoadingState, Toast } from '../../components/ui'
import { Plus, Trash2, Megaphone } from 'lucide-react'

// Monochrome badging for priorities
const PRIORITY_STYLES = {
  high: { label: 'High Priority', className: 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]' },
  medium: { label: 'Important', className: 'bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]' },
  low: { label: 'General', className: 'bg-[#F8F9FA] border-[#E5E7EB] text-[#6B7280]' }
}

function AnnouncementManager() {
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [deleteId, setDeleteId] = useState(null)
  const [toast, setToast] = useState(null)

  useEffect(() => { fetchAnnouncements() }, [])

  const fetchAnnouncements = async () => {
    try {
      setLoading(true)
      const res = await api.get('/announcements')
      setAnnouncements(res.data.data.announcements)
    } catch {
      setError('Failed to load announcements')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    try {
      await api.delete(`/announcements/${deleteId}`)
      setDeleteId(null)
      fetchAnnouncements()
    } catch (err) {
      setDeleteId(null)
      const isDemo = err.response?.data?.isDemo;
      setToast({ message: err.response?.data?.message || 'Failed to delete announcement', type: isDemo ? 'demo' : 'error' })
    }
  }

  if (loading) return <LoadingState message="Loading announcements..." />
  if (error) return <div className="bg-[#F8F9FA] text-[#000000] text-sm px-4 py-3 rounded-xl border border-[#E5E7EB] font-medium">{error}</div>

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      {deleteId && (
        <ConfirmModal
          message="This will permanently delete this announcement."
          onConfirm={handleDelete}
          onCancel={() => setDeleteId(null)}
        />
      )}
      {showForm && <AnnouncementForm onClose={() => setShowForm(false)} onSuccess={fetchAnnouncements} onDemoError={(msg) => { setShowForm(false); setToast({ message: msg, type: 'demo' }) }} />}

      <PageHeader
        title="Announcements"
        count={announcements.length}
        action={
          <Button onClick={() => setShowForm(true)}>
            <Plus size={14} /> New Announcement
          </Button>
        }
      />

      <div className="space-y-4 max-w-4xl">
        {announcements.length === 0 ? (
          <Card className="p-12 text-center border-dashed">
            <Megaphone size={40} className="text-[#2A2A2A] mx-auto mb-3" />
            <p className="text-[#6B7280] font-medium">No announcements published yet.</p>
          </Card>
        ) : (
          announcements.map(ann => {
            const style = PRIORITY_STYLES[ann.priority] || PRIORITY_STYLES.low
            return (
              <Card key={ann._id} className="p-5 flex flex-col sm:flex-row sm:items-start gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2.5 mb-2">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${style.className}`}>
                      {style.label}
                    </span>
                    <span className="text-xs text-[#6B7280] font-medium">
                      {new Date(ann.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#000000] mb-1">{ann.title}</h3>
                  <p className="text-sm text-[#6B7280] whitespace-pre-line leading-relaxed">{ann.content}</p>
                </div>
                <Button variant="danger" size="sm" onClick={() => setDeleteId(ann._id)} className="shrink-0 self-start sm:self-center">
                  <Trash2 size={14} /> <span className="sm:hidden ml-1">Delete</span>
                </Button>
              </Card>
            )
          })
        )}
      </div>
    </div>
  )
}

function AnnouncementForm({ onClose, onSuccess, onDemoError }) {
  const [formData, setFormData] = useState({ title: '', content: '', priority: 'low' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const set = (e) => setFormData({ ...formData, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await api.post('/announcements', formData)
      onSuccess()
      onClose()
    } catch (err) {
      if (err.response?.data?.isDemo) {
        onClose()
        onDemoError(err.response.data.message)
      } else {
        setError(err.response?.data?.message || 'Something went wrong')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <FormModal title="New Announcement" onClose={onClose}>
      {error && <div className="bg-[#FEF2F2] text-[#DC2626] text-sm px-4 py-3 rounded-xl border border-[#FECACA] font-medium mb-4">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Title" name="title" value={formData.title} onChange={set} required placeholder="e.g. Gym closure on holiday" />
        <Textarea label="Content" name="content" value={formData.content} onChange={set} required rows={4} placeholder="Type the announcement details here..." />
        <Select label="Priority" name="priority" value={formData.priority} onChange={set}>
          <option value="low">General (Low)</option>
          <option value="medium">Important (Medium)</option>
          <option value="high">Urgent (High)</option>
        </Select>
        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button type="submit" className="flex-1" disabled={loading}>
            {loading ? 'Publishing...' : 'Publish Announcement'}
          </Button>
        </div>
      </form>
    </FormModal>
  )
}

export default AnnouncementManager
