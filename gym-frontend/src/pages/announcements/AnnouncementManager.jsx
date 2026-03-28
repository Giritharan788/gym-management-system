import { useState, useEffect } from 'react'
import api from '../../api/axios'
import { Card, Badge, Button, PageHeader, ConfirmModal, LoadingState, FormModal, Input, Select, Textarea, ErrorBanner } from '../../components/ui'
import { Plus, Trash2 } from 'lucide-react'

function AnnouncementManager() {
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)

  // Form state
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [priority, setPriority] = useState('normal')
  const [formLoading, setFormLoading] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => { fetchAll() }, [])

  const fetchAll = async () => {
    try {
      setLoading(true)
      const res = await api.get('/announcements/admin')
      setAnnouncements(res.data.data.announcements || [])
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setFormLoading(true)
    setFormError('')
    try {
      await api.post('/announcements', { title, content, priority })
      setShowForm(false)
      setTitle(''); setContent(''); setPriority('normal')
      fetchAll()
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create')
    } finally { setFormLoading(false) }
  }

  const handleDelete = async () => {
    try {
      await api.delete(`/announcements/${confirmDelete}`)
      setConfirmDelete(null)
      fetchAll()
    } catch { setConfirmDelete(null) }
  }

  const PRIORITY_COLORS = {
    urgent: 'danger',
    important: 'warning',
    normal: 'info'
  }

  if (loading) return <LoadingState message="Loading announcements..." />

  return (
    <div>
      {confirmDelete && (
        <ConfirmModal message="Delete this announcement?" onConfirm={handleDelete} onCancel={() => setConfirmDelete(null)} />
      )}
      {showForm && (
        <FormModal title="New Announcement" onClose={() => setShowForm(false)}>
          {formError && <ErrorBanner message={formError} />}
          <form onSubmit={handleCreate} className="space-y-4">
            <Input label="Title" value={title} onChange={e => setTitle(e.target.value)} required placeholder="Holiday closure, New batch..." />
            <Textarea label="Content" value={content} onChange={e => setContent(e.target.value)} required rows={4} placeholder="Write your announcement..." />
            <Select label="Priority" value={priority} onChange={e => setPriority(e.target.value)}>
              <option value="normal">Normal</option>
              <option value="important">Important</option>
              <option value="urgent">Urgent</option>
            </Select>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="secondary" className="flex-1" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" className="flex-1" disabled={formLoading}>
                {formLoading ? 'Posting...' : 'Post Announcement'}
              </Button>
            </div>
          </form>
        </FormModal>
      )}

      <PageHeader
        title="Announcements"
        count={announcements.length}
        action={
          <Button onClick={() => setShowForm(true)}>
            <Plus size={14} /> New Announcement
          </Button>
        }
      />

      <div className="space-y-3">
        {announcements.length === 0 ? (
          <Card className="p-12 text-center">
            <p className="text-zinc-500 font-medium">No announcements yet.</p>
          </Card>
        ) : announcements.map(a => (
          <Card key={a._id} className="px-6 py-4 flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <p className="font-semibold text-zinc-900">{a.title}</p>
                <Badge variant={PRIORITY_COLORS[a.priority]}>{a.priority}</Badge>
                {!a.isActive && <Badge variant="default">Inactive</Badge>}
              </div>
              <p className="text-sm text-zinc-600 whitespace-pre-line">{a.content}</p>
              <p className="text-xs text-zinc-400 mt-2 font-medium">
                {new Date(a.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                {a.createdBy?.name && ` · ${a.createdBy.name}`}
              </p>
            </div>
            <Button variant="danger" size="sm" onClick={() => setConfirmDelete(a._id)}>
              <Trash2 size={13} />
            </Button>
          </Card>
        ))}
      </div>
    </div>
  )
}

export default AnnouncementManager
